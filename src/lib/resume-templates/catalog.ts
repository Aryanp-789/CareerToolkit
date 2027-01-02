export type ResumeTemplateFileFormat = "pdf" | "doc" | "docx";

export type ResumeTemplateFile = {
  objectKey: string;
  name: string;
  category: string;
  format: ResumeTemplateFileFormat;
  mimeType: string;
  fileSize: number | null;
  uploadedAt: string | null;
};

const supportedFormats: Record<ResumeTemplateFileFormat, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

function isResumeTemplateFileFormat(value: string | undefined): value is ResumeTemplateFileFormat {
  return value === "pdf" || value === "doc" || value === "docx";
}

function readableFolder(folder: string) {
  return folder.replace(/[_-]+/g, " ").trim().replace(/\b[a-z]/gi, (character) => character.toUpperCase());
}

export function parseResumeTemplateObject(
  objectKey: string,
  fileSize: number | null = null,
  lastModified: Date | null = null,
): ResumeTemplateFile | null {
  const segments = objectKey.split("/");
  const filename = segments[segments.length - 1] ?? "";
  const format = filename.match(/\.([^.]+)$/)?.[1]?.toLowerCase();
  if (
    !objectKey.startsWith("resume_template/")
    || segments.length < 2
    || segments.some((segment) => !segment || segment === "." || segment === ".." || /[\\\u0000-\u001f\u007f]/.test(segment))
    || !isResumeTemplateFileFormat(format)
  ) {
    return null;
  }

  const name = filename.slice(0, -(format.length + 1)).replace(/[_-]+/g, " ").trim();
  if (!name) return null;

  return {
    objectKey,
    name,
    category: segments.length > 2 ? readableFolder(segments[1]) || "General" : "General",
    format,
    mimeType: supportedFormats[format],
    fileSize: fileSize !== null && Number.isFinite(fileSize) && fileSize >= 0 ? fileSize : null,
    uploadedAt: lastModified?.toISOString() ?? null,
  };
}
