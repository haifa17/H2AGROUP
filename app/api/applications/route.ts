import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { NextRequest, NextResponse } from "next/server";
import { APPLICATION_DEPARTMENTS, APPLICATION_EMAIL, DOCUMENT_TYPES, INTERNSHIP_TYPES, MAX_DOCUMENT_SIZE, MAX_MESSAGE_LENGTH, documentError } from "@/lib/applications";
import copy from "@/lib/internship-copy.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_SIZE = MAX_DOCUMENT_SIZE * 2 + 64 * 1024;
const rateWindows = new Map<string, { count: number; expires: number }>();

function smtpConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM);
}

function deliveryMode() {
  if (smtpConfigured()) return "email";
  return process.env.NODE_ENV === "development" ? "preview" : "unavailable";
}

function error(code: string, status = 400) {
  return NextResponse.json({ error: code }, { status });
}

export async function GET() {
  return NextResponse.json({ delivery: deliveryMode() }, { headers: { "Cache-Control": "no-store" } });
}

function rateLimited(request: NextRequest) {
  // This is per server instance. Use a shared store when deploying multiple instances.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  rateWindows.forEach((value, key) => { if (value.expires <= now) rateWindows.delete(key); });
  const current = rateWindows.get(ip);
  if (current && current.count >= 20) return true;
  if (!current && rateWindows.size >= 10000) return true;
  rateWindows.set(ip, { count: (current?.count ?? 0) + 1, expires: current?.expires ?? now + 15 * 60 * 1000 });
  return false;
}

function hasDocumentSignature(extension: string, content: Buffer) {
  switch (extension) {
    case "pdf": return content.subarray(0, 5).toString() === "%PDF-";
    case "doc": return content.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
    case "docx":
    case "odt": return content.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
    case "rtf": return content.subarray(0, 5).toString() === "{\\rtf";
    case "jpg":
    case "jpeg": return content.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
    case "png": return content.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    default: return false;
  }
}

async function readForm(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("invalidFields");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_SIZE) {
      await reader.cancel();
      throw new Error("tooLarge");
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks), { headers: { "Content-Type": request.headers.get("content-type")! } }).formData();
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try { if (new URL(origin).host !== request.headers.get("host")) return error("invalidFields", 403); }
    catch { return error("invalidFields", 403); }
  }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return error("invalidFields", 415);
  if (Number(request.headers.get("content-length")) > MAX_BODY_SIZE) return error("tooLarge", 413);
  if (rateLimited(request)) return error("rateLimited", 429);

  let data: FormData;
  try { data = await readForm(request); }
  catch (cause) { return error(cause instanceof Error && cause.message === "tooLarge" ? "tooLarge" : "invalidFields"); }

  const text = (name: string) => typeof data.get(name) === "string" ? String(data.get(name)).trim() : "";
  if (text("website")) return error("invalidFields");
  if (text("consent") !== "accepted") return error("consentRequired");

  const firstName = text("firstName");
  const lastName = text("lastName");
  const email = text("email");
  const phone = text("phone");
  const school = text("school");
  const department = text("department");
  const internshipType = text("internshipType");
  const startDate = text("startDate");
  const duration = text("duration");
  // Browsers send textarea line breaks as CRLF; count them as one character, like the form's maxLength does.
  const message = text("message").replace(/\r\n?/g, "\n");
  if (!firstName || !lastName || firstName.length > 100 || lastName.length > 100 || /[\r\n\x00]/.test(firstName + lastName) ||
      !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || email.length > 254 ||
      !/^[+0-9\s().-]{6,30}$/.test(phone) || !school || school.length > 160 ||
      !APPLICATION_DEPARTMENTS.includes(department as typeof APPLICATION_DEPARTMENTS[number]) ||
      !INTERNSHIP_TYPES.includes(internshipType as typeof INTERNSHIP_TYPES[number]) ||
      (startDate && (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !Number.isFinite(Date.parse(startDate)) || new Date(startDate).toISOString().slice(0, 10) !== startDate)) ||
      duration.length > 80 || message.length > MAX_MESSAGE_LENGTH) return error("invalidFields");

  const attachments: { filename: string; content: Buffer; contentType: string }[] = [];
  for (const field of ["cv", "coverLetter"] as const) {
    const file = data.get(field);
    if (!file || typeof file === "string" || (field === "coverLetter" && !file.size && !file.name)) {
      if (field === "cv") return error("cvRequired");
      continue;
    }
    const problem = documentError(file);
    if (problem) return error(problem);
    const extension = file.name.split(".").pop()!.toLowerCase();
    const content = Buffer.from(await file.arrayBuffer());
    if (!hasDocumentSignature(extension, content)) return error("fileContent");
    const safeName = file.name.replace(/^.*[\\/]/, "").replace(/[\r\n\x00-\x1f\x7f]/g, "").slice(-160);
    attachments.push({ filename: `${field === "cv" ? "CV" : "Cover-letter"}-${safeName}`, content, contentType: DOCUMENT_TYPES[extension] });
  }

  const mode = deliveryMode();
  if (mode === "unavailable") return error("unavailable", 503);
  const reference = randomUUID();
  const labels = copy;
  const lines = [
    "H2A Group — Internship application / Candidature de stage",
    `Reference: ${reference}`,
    `Date: ${new Date().toISOString()}`,
    "",
    `${labels.lastName}: ${lastName}`,
    `${labels.firstName}: ${firstName}`,
    `${labels.email}: ${email}`,
    `${labels.phone}: ${phone}`,
    `${labels.school}: ${school}`,
    `${labels.internshipType}: ${labels.types[internshipType as keyof typeof labels.types]}`,
    `${labels.department}: ${labels.departments[department as keyof typeof labels.departments]}`,
    `${labels.startDate}: ${startDate || "—"}`,
    `${labels.duration}: ${duration || "—"}`,
    "",
    `${labels.messageTitle}:`,
    message || "—",
    "",
    "Applicant consent to share these details and documents with H2A for recruitment: accepted.",
  ];
  const mail = {
    from: process.env.SMTP_FROM || `H2A Careers <${APPLICATION_EMAIL}>`,
    to: APPLICATION_EMAIL,
    replyTo: { name: `${firstName} ${lastName}`, address: email },
    subject: `[H2A Stage] ${firstName} ${lastName} — ${labels.types[internshipType as keyof typeof labels.types]}`,
    text: lines.join("\n"),
    attachments,
    disableFileAccess: true,
    disableUrlAccess: true,
  };

  try {
    if (mode === "preview") {
      const transport = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "unix" });
      const result = await transport.sendMail(mail);
      const directory = path.join(process.cwd(), ".local", "applications");
      await mkdir(directory, { recursive: true });
      await writeFile(path.join(directory, `${reference}.eml`), result.message as Buffer, { flag: "wx" });
    } else {
      const port = Number(process.env.SMTP_PORT || 587);
      if (!Number.isInteger(port) || port < 1 || port > 65535) return error("unavailable", 503);
      const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
      const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        requireTLS: !secure,
        auth: { user: process.env.SMTP_USER!, pass: process.env.SMTP_PASSWORD! },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 20000,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      const result = await transport.sendMail(mail);
      if (!result.accepted?.length) return error("sendError", 502);
    }
    return NextResponse.json({ delivery: mode, reference }, { status: 201 });
  } catch (cause) {
    // Do not log applicant details, document contents, or SMTP credentials. Nodemailer's code (EAUTH, ETIMEDOUT, ESOCKET…) and SMTP status are safe.
    const { code, responseCode } = (cause ?? {}) as { code?: string; responseCode?: number };
    console.error("Application delivery failed", { reference, mode, code, responseCode });
    return error("sendError", 502);
  }
}
