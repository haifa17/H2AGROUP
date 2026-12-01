export const APPLICATION_EMAIL = "contact@h2a-group.com";
export const MAX_DOCUMENT_SIZE = 2 * 1024 * 1024;
export const MAX_MESSAGE_LENGTH = 800;
export const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.odt,.rtf,.jpg,.jpeg,.png";
export const APPLICATION_DEPARTMENTS = ["webMobile", "ai", "robotics", "embedded", "iot", "other"] as const;
export const INTERNSHIP_TYPES = ["pfe", "summer", "introductory", "other"] as const;

export const DOCUMENT_TYPES: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  odt: "application/vnd.oasis.opendocument.text",
  rtf: "application/rtf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

export function documentError(file: Pick<File, "name" | "size">): "fileType" | "fileSize" | "fileEmpty" | null {
  if (!DOCUMENT_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""]) return "fileType";
  if (file.size === 0) return "fileEmpty";
  if (file.size > MAX_DOCUMENT_SIZE) return "fileSize";
  return null;
}
