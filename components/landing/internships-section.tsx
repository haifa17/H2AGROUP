"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, ChevronDown, FileText, Loader2, Mail, Paperclip, Download, X } from "lucide-react";
import copy from "@/lib/internship-copy.json";
import "./internships-section.css";
import { APPLICATION_DEPARTMENTS, APPLICATION_EMAIL, DOCUMENT_ACCEPT, INTERNSHIP_TYPES, MAX_MESSAGE_LENGTH, documentError } from "@/lib/applications";

type Delivery = "email" | "preview" | "unavailable";
type DocumentField = "cv" | "coverLetter";
type Feedback = { type: "success" | "error"; key: string; reference?: string } | null;

export function InternshipApplicationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [documents, setDocuments] = useState<Record<DocumentField, File | null>>({ cv: null, coverLetter: null });
  const [fileErrors, setFileErrors] = useState<Partial<Record<DocumentField, string>>>({});
  const [dragging, setDragging] = useState<DocumentField | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/applications", { signal: controller.signal, cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((data) => setDelivery(data.delivery))
      .catch(() => { if (!controller.signal.aborted) setDelivery("unavailable"); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (feedback) feedbackRef.current?.focus();
  }, [feedback]);

  function selectDocument(field: DocumentField, file?: File) {
    if (!file) return;
    const error = documentError(file);
    setFileErrors((current) => ({ ...current, [field]: error ?? undefined }));
    setDocuments((current) => ({ ...current, [field]: error ? null : file }));
    setFeedback(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFeedback(null);
    if (!documents.cv || fileErrors.cv || fileErrors.coverLetter) {
      if (!documents.cv) setFileErrors((current) => ({ ...current, cv: current.cv ?? "cvRequired" }));
      document.getElementById(!documents.cv || fileErrors.cv ? "cv" : "coverLetter")?.focus();
      return;
    }
    const data = new FormData(event.currentTarget);
    data.set("cv", documents.cv);
    if (documents.coverLetter) data.set("coverLetter", documents.coverLetter);
    else data.delete("coverLetter");
    data.set("locale", "en");
    setSubmitting(true);
    try {
      const response = await fetch("/api/applications", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) {
        const knownErrors = ["invalidFields", "fileType", "fileSize", "fileEmpty", "fileContent", "cvRequired", "consentRequired", "rateLimited", "unavailable", "tooLarge"];
        setFeedback({ type: "error", key: knownErrors.includes(result.error) ? result.error : "sendError" });
        return;
      }
      formRef.current?.reset();
      setDocuments({ cv: null, coverLetter: null });
      setFileErrors({});
      setMessage("");
      setFeedback({ type: "success", key: result.delivery === "preview" ? "previewSuccess" : "success", reference: result.reference });
    } catch {
      setFeedback({ type: "error", key: "sendError" });
    } finally {
      setSubmitting(false);
    }
  }

  function documentUpload(field: DocumentField) {
    const file = documents[field];
    const error = fileErrors[field];
    return (
      <div className="application-upload-group">
        <div className="application-label-row">
          <label htmlFor={field}>{copy[field]} {field === "cv" ? <span className="application-required">*</span> : <span className="application-optional">{copy.optional}</span>}</label>
          {(file || (error && error !== "cvRequired")) && <button type="button" className="application-remove" aria-label={copy.removeFile.replace("{name}", file?.name ?? copy[field])} onClick={() => {
            setDocuments((current) => ({ ...current, [field]: null }));
            setFileErrors((current) => ({ ...current, [field]: undefined }));
            const input = document.getElementById(field) as HTMLInputElement;
            input.value = "";
          }}><X size={16} /></button>}
        </div>
        <div className={`application-upload ${dragging === field ? "is-dragging" : ""} ${file ? "has-file" : ""} ${error ? "has-error" : ""}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(field); }}
          onDragLeave={() => setDragging(null)}
          onDrop={(event) => { event.preventDefault(); setDragging(null); selectDocument(field, event.dataTransfer.files[0]); }}>
          <input id={field} name={field} type="file" accept={DOCUMENT_ACCEPT} aria-required={field === "cv"} aria-invalid={!!error} aria-describedby={`${field}-help${error ? ` ${field}-error` : ""}`} onChange={(event: ChangeEvent<HTMLInputElement>) => selectDocument(field, event.target.files?.[0])} />
          <span className="application-upload-icon">{file ? <FileText size={25} /> : <Download size={25} />}</span>
          <span className="application-upload-copy">{file ? <><strong className="application-filename">{file.name}</strong><span>{(file.size / 1024).toFixed(0)} KB · {copy.replaceFile}</span></> : <><strong>{field === "cv" ? "Upload your CV" : "Upload cover letter"}</strong><span className="application-browse">{copy.browse}</span></>}</span>
          {file && <CheckCircle2 size={20} className="application-file-check" />}
        </div>
        <p className="application-file-help" id={`${field}-help`}>{copy.fileHelp}</p>
        {error && <p role="alert" className="application-field-error" id={`${field}-error`}>{copy.errors[error as keyof typeof copy.errors]}</p>}
      </div>
    );
  }

  return (
    <section className="h2a-internships" aria-label="Internship application">
      <div className="application-body">
        <form ref={formRef} id="application-form" className="application-form" onSubmit={submit} aria-busy={submitting}>
          <div className="application-form-heading"><p className="application-form-eyebrow">{copy.careersLabel}</p><h2>{copy.formTitle}</h2><p><span className="application-required">*</span> {copy.requiredFields}</p></div>
          {delivery === "preview" && <div className="application-notice"><FileText size={18} /><p>{copy.previewNotice}</p></div>}
          {delivery === "unavailable" && <div className="application-notice application-notice-error"><Mail size={18} /><p>{copy.unavailableNotice} <a href={`mailto:${APPLICATION_EMAIL}`}>{APPLICATION_EMAIL}</a></p></div>}
          <fieldset disabled={submitting}>
            <legend><span className="application-step">01</span>{copy.personalTitle}</legend>
            <div className="application-grid">
              <div className="application-field"><label htmlFor="lastName">{copy.lastName} <span className="application-required">*</span></label><input id="lastName" name="lastName" autoComplete="family-name" placeholder={copy.lastNamePlaceholder} maxLength={100} required /></div>
              <div className="application-field"><label htmlFor="firstName">{copy.firstName} <span className="application-required">*</span></label><input id="firstName" name="firstName" autoComplete="given-name" placeholder={copy.firstNamePlaceholder} maxLength={100} required /></div>
              <div className="application-field"><label htmlFor="email">{copy.email} <span className="application-required">*</span></label><input id="email" name="email" type="email" autoComplete="email" placeholder={copy.emailPlaceholder} maxLength={254} required /></div>
              <div className="application-field"><label htmlFor="phone">{copy.phone} <span className="application-required">*</span></label><input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+216 …" minLength={6} maxLength={30} required /></div>
              <div className="application-field"><label htmlFor="school">{copy.school} <span className="application-required">*</span></label><input id="school" name="school" autoComplete="organization" placeholder={copy.schoolPlaceholder} maxLength={160} required /></div>
              <div className="application-field"><label htmlFor="internshipType">{copy.internshipType} <span className="application-required">*</span></label><div className="application-select"><select id="internshipType" name="internshipType" defaultValue="" required><option value="" disabled>{copy.selectType}</option>{INTERNSHIP_TYPES.map((key) => <option value={key} key={key}>{copy.types[key]}</option>)}</select><ChevronDown size={16} /></div></div>
              <div className="application-field application-full"><label htmlFor="department">{copy.department} <span className="application-required">*</span></label><div className="application-select"><select id="department" name="department" defaultValue="" required><option value="" disabled>{copy.selectDepartment}</option>{APPLICATION_DEPARTMENTS.map((key) => <option value={key} key={key}>{copy.departments[key]}</option>)}</select><ChevronDown size={16} /></div></div>
              <div className="application-field"><label htmlFor="startDate">{copy.startDate} <span className="application-optional">{copy.optional}</span></label><input id="startDate" name="startDate" type="date" /></div>
              <div className="application-field"><label htmlFor="duration">{copy.duration} <span className="application-optional">{copy.optional}</span></label><input id="duration" name="duration" placeholder={copy.durationPlaceholder} maxLength={80} /></div>
            </div>
          </fieldset>

          <fieldset disabled={submitting}><legend><span className="application-step">02</span>{copy.documentsTitle}</legend><div className="application-document-layout"><div className="application-documents">{documentUpload("cv")}{documentUpload("coverLetter")}</div><p className="application-section-intro">You can upload your CV and an optional cover letter to tell us more about yourself.</p></div></fieldset>

          <fieldset disabled={submitting}><legend><span className="application-step">03</span>{copy.messageTitle}</legend><div className="application-field"><label htmlFor="application-message">{copy.messageLabel} <span className="application-optional">{copy.optional}</span></label><textarea id="application-message" name="message" rows={5} maxLength={MAX_MESSAGE_LENGTH} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={copy.messagePlaceholder} aria-describedby="message-count" /><p id="message-count" className="application-character-count">{message.length} / {MAX_MESSAGE_LENGTH}</p></div>
          <div className="application-consent"><input id="consent" name="consent" type="checkbox" value="accepted" required disabled={submitting} /><label htmlFor="consent">{copy.consent} <span className="application-required">*</span></label></div>
          <details className="application-privacy"><summary>{copy.privacyTitle}</summary><p>{copy.privacyText} <a href={`mailto:${APPLICATION_EMAIL}`}>{APPLICATION_EMAIL}</a>.</p></details>
          </fieldset>

          <div className="application-honeypot" aria-hidden="true"><label htmlFor="website">Website</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>

          {feedback && <div ref={feedbackRef} tabIndex={-1} role={feedback.type === "error" ? "alert" : "status"} className={`application-feedback ${feedback.type}`}><span>{feedback.type === "success" ? <CheckCircle2 size={22} /> : <Mail size={22} />}</span><div><p>{feedback.type === "error" ? copy.errors[feedback.key as keyof typeof copy.errors] : copy[feedback.key as "success" | "previewSuccess"]}</p>{feedback.reference && <small>{copy.reference}: {feedback.reference}</small>}</div></div>}
          <div className="application-submit-row"><p><Paperclip size={15} />{copy.submitNote}</p><button type="submit" className="application-submit" disabled={submitting || delivery === null || delivery === "unavailable"}>{submitting ? <><Loader2 size={18} className="animate-spin" />{copy.sending}</> : <>{copy.send}<ArrowRight size={18} /></>}</button></div>
        </form>
      </div>
    </section>
  );
}
