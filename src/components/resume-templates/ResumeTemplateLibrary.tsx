"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Eye, RefreshCw } from "lucide-react";
import type { ResumeTemplateFile } from "@/lib/resume-templates/catalog";

function formatFileSize(fileSize: number | null) {
  if (fileSize === null) return "Size unavailable";
  if (fileSize < 1024) return `${fileSize} B`;
  if (fileSize < 1024 * 1024) return `${(fileSize / 1024).toFixed(1)} KB`;
  return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`;
}

function fileActionUrl(file: ResumeTemplateFile, mode: "download" | "preview") {
  const query = new URLSearchParams({ key: file.objectKey, mode });
  return `/api/resume-templates/file?${query.toString()}`;
}

export function ResumeTemplateLibrary() {
  const [files, setFiles] = useState<ResumeTemplateFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [format, setFormat] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    fetch("/api/resume-templates", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as { files?: ResumeTemplateFile[]; error?: string };
        if (!response.ok) throw new Error(result.error || "Unable to load resume templates.");
        if (!Array.isArray(result.files)) throw new Error("The resume template response was invalid.");
        setFiles(result.files);
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof Error && requestError.name === "AbortError") return;
        setError(requestError instanceof Error ? requestError.message : "Unable to load resume templates.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [refreshVersion]);

  const categories = useMemo(
    () => [...new Set(files.map((file) => file.category))].sort((left, right) => left.localeCompare(right)),
    [files],
  );
  const filteredFiles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return files.filter((file) =>
      (!query || `${file.name} ${file.category} ${file.format}`.toLocaleLowerCase().includes(query))
      && (!category || file.category === category)
      && (!format || file.format === format),
    );
  }, [category, files, format, search]);

  return (
    <div className="resume-template-library">
      <div className="resume-template-toolbar">
        <label>
          Search templates
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name or category"
          />
        </label>
        <label>
          Category
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>
          File format
          <select value={format} onChange={(event) => setFormat(event.target.value)}>
            <option value="">All formats</option>
            <option value="pdf">PDF</option>
            <option value="doc">DOC</option>
            <option value="docx">DOCX</option>
          </select>
        </label>
      </div>

      {loading ? (
        <div className="ebook-empty-state" role="status">
          <h2>Loading resume templates</h2>
          <p className="muted">Checking the live template folder in secure storage.</p>
        </div>
      ) : error ? (
        <div className="ebook-empty-state" role="alert">
          <h2>Templates could not be loaded</h2>
          <p className="muted">{error}</p>
          <button className="btn secondary" type="button" onClick={() => setRefreshVersion((value) => value + 1)}>
            <RefreshCw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : filteredFiles.length ? (
        <>
          <p className="ebook-result-count" role="status">
            Showing {filteredFiles.length} of {files.length} {files.length === 1 ? "template" : "templates"}
          </p>
          <div className="resume-template-grid">
            {filteredFiles.map((file) => (
              <article className="card resume-template-card" key={file.objectKey}>
                <div className="ebook-card-meta">
                  <span className="tag">{file.category}</span>
                  <span className="tag tag-content-type">{file.format.toUpperCase()}</span>
                </div>
                <h2>{file.name}</h2>
                <p className="muted">File size: {formatFileSize(file.fileSize)}</p>
                <p className="muted">
                  {file.uploadedAt
                    ? `Uploaded ${new Date(file.uploadedAt).toLocaleDateString()}`
                    : "Upload date unavailable"}
                </p>
                <div className="ebook-card-actions">
                  {file.format === "pdf" ? (
                    <a className="btn secondary" href={fileActionUrl(file, "preview")} target="_blank" rel="noopener noreferrer">
                      <Eye size={16} aria-hidden="true" /> Preview PDF
                    </a>
                  ) : null}
                  <a className="btn" href={fileActionUrl(file, "download")}>
                    <Download size={16} aria-hidden="true" /> Download {file.format.toUpperCase()}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <div className="ebook-empty-state">
          <h2>{files.length ? "No matching templates" : "No resume templates yet"}</h2>
          <p className="muted">
            {files.length
              ? "Try another search or clear the selected filters."
              : "PDF, DOC, and DOCX files added under resume_template/ will appear here after refresh."}
          </p>
        </div>
      )}
    </div>
  );
}
