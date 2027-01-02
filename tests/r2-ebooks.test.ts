import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  parseR2EbookObjectKey,
  searchR2EbookNotes,
} from "@/lib/ebooks/r2-catalog";
import {
  createR2DownloadUrl,
  findAvailableR2Note,
  getR2Document,
  r2ObjectExists,
} from "@/lib/ebooks/r2-storage";
import { GET as getDocument } from "@/app/api/ebooks/document/route";
import { GET as getDownload } from "@/app/api/ebooks/download/route";

vi.mock("@/lib/auth/authorization", () => ({
  getUserContext: vi.fn(async () => ({
    authenticated: true,
    context: { user: { id: "test-user" }, supabase: {} },
  })),
}));

vi.mock("@/lib/ebooks/r2-storage", () => ({
  createR2DownloadUrl: vi.fn(),
  findAvailableR2Note: vi.fn(),
  getR2Document: vi.fn(),
  r2ObjectExists: vi.fn(),
  isMissingR2ObjectError: (error: unknown) =>
    Boolean(
      error
      && typeof error === "object"
      && (
        (error as { name?: string }).name === "NoSuchKey"
        || (error as { name?: string }).name === "NotFound"
        || (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404
      ),
    ),
}));

describe("Cloudflare R2 object catalog", () => {
  it.each([
    ["ebooks/Web_Development/React/React_notes.txt", "React Notes", "Web Development", "React"],
    ["ebooks/Programming_Languages/Python/Python_notes.txt", "Python Notes", "Programming Languages", "Python"],
    [
      "ebooks/Software_Testing_and_QA/Manual_Testing/Manual_Testing_notes.txt",
      "Manual Testing Notes",
      "Software Testing and QA",
      "Manual Testing",
    ],
    ["ebooks/Database_Technologies/SQL/SQL_notes.txt", "SQL Notes", "Database Technologies", "SQL"],
    [
      "ebooks/Artificial_Intelligence_and_Data_Science/Generative_AI/Generative_AI_notes.txt",
      "Generative AI Notes",
      "Artificial Intelligence and Data Science",
      "Generative AI",
    ],
    ["ebooks/Web_Development/Vue.js/Vue.js_notes.txt", "Vue.js Notes", "Web Development", "Vue.js"],
    ["ebooks/Web_Development/Next.js/Next.js_notes.txt", "Next.js Notes", "Web Development", "Next.js"],
    ["ebooks/Web_Development/Node.js/Node.js_notes.txt", "Node.js Notes", "Web Development", "Node.js"],
  ])("parses a discovered object key and produces a readable title: %s", (key, title, category, technology) => {
    const note = parseR2EbookObjectKey(key);
    expect(note).toMatchObject({ key, title, categoryName: category, technologyName: technology });
  });

  it("recognizes additional TXT files from the bucket without adding a fixed catalog entry", () => {
    const note = parseR2EbookObjectKey("ebooks/Web_Development/React/React_quick_reference.txt");
    expect(note).toMatchObject({ title: "React Quick Reference", technologyName: "React" });
  });

  it.each([
    [
      "ebooks/Web_Development/React/React_Advanced.pdf",
      "React Advanced",
      "Web Development",
      "React",
      "pdf",
      "application/pdf",
    ],
    [
      "ebooks/Programming_Languages/Python/Python_Complete_Guide.docx",
      "Python Complete Guide",
      "Programming Languages",
      "Python",
      "docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    [
      "ebooks/Software_Testing_and_QA/Manual_Testing/Manual_Testing_Guide.pdf",
      "Manual Testing Guide",
      "Software Testing and QA",
      "Manual Testing",
      "pdf",
      "application/pdf",
    ],
    [
      "ebooks/Web_Development/React/React_Guide.doc",
      "React Guide",
      "Web Development",
      "React",
      "doc",
      "application/msword",
    ],
  ] as const)(
    "extracts metadata for supported formats: %s",
    (key, title, category, technology, fileExtension, mimeType) => {
      const note = parseR2EbookObjectKey(key, new Date("2026-12-30T12:00:00.000Z"), 2048);
      expect(note).toMatchObject({
        id: `r2:${key}`,
        title,
        category,
        technology,
        filename: key.split("/").at(-1),
        objectKey: key,
        fileExtension,
        mimeType,
        fileSize: 2048,
        lastModified: "2026-12-30T12:00:00.000Z",
        source: "r2",
      });
    },
  );

  it("rejects keys outside the exact three-folder ebook layout and unsupported types", () => {
    expect(parseR2EbookObjectKey("ebooks/../private/secret.txt")).toBeNull();
    expect(parseR2EbookObjectKey("ebooks/Web_Development/React")).toBeNull();
    expect(parseR2EbookObjectKey("ebooks/Web_Development/React/cover.png")).toBeNull();
    expect(parseR2EbookObjectKey("ebooks/Web_Development/React/React_archive.zip")).toBeNull();
  });

  it("searches discovered notes by title, technology, and category", () => {
    const notes = [
      parseR2EbookObjectKey("ebooks/Web_Development/React/React_notes.txt"),
      parseR2EbookObjectKey("ebooks/Programming_Languages/Python/Python_notes.txt"),
      parseR2EbookObjectKey("ebooks/Web_Development/React/React_Advanced.pdf"),
      parseR2EbookObjectKey("ebooks/Web_Development/React/React_Guide.docx"),
    ].filter((note) => note !== null);
    expect(searchR2EbookNotes(notes, "React").map((note) => note.title)).toEqual([
      "React Notes",
      "React Advanced",
      "React Guide",
    ]);
    expect(searchR2EbookNotes(notes, "docx").map((note) => note.fileExtension)).toEqual(["docx"]);
    expect(searchR2EbookNotes(notes, "Programming Languages").map((note) => note.title))
      .toEqual(["Python Notes"]);
  });
});

describe("R2 notes document API", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns authenticated TXT documents with the text MIME type", async () => {
    const note = parseR2EbookObjectKey("ebooks/Web_Development/React/React_notes.txt");
    if (!note) throw new Error("React key should be a valid R2 note.");
    vi.mocked(findAvailableR2Note).mockResolvedValue(note);
    vi.mocked(getR2Document).mockResolvedValue(new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("React notes"));
        controller.close();
      },
    }));

    const response = await getDocument(new NextRequest(
      `https://careertoolkit.example/api/ebooks/document?key=${encodeURIComponent(note.key)}`,
    ));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    await expect(response.text()).resolves.toBe("React notes");
  });

  it("streams authenticated PDFs inline with the PDF MIME type", async () => {
    const note = parseR2EbookObjectKey("ebooks/Web_Development/React/React_Advanced.pdf");
    if (!note) throw new Error("React PDF key should be a valid R2 document.");
    vi.mocked(findAvailableR2Note).mockResolvedValue(note);
    vi.mocked(getR2Document).mockResolvedValue(new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array([37, 80, 68, 70]));
        controller.close();
      },
    }));

    const response = await getDocument(new NextRequest(
      `https://careertoolkit.example/api/ebooks/document?key=${encodeURIComponent(note.key)}`,
    ));

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toContain("inline");
    expect(Array.from(new Uint8Array(await response.arrayBuffer()))).toEqual([37, 80, 68, 70]);
  });

  it("does not preview Word documents and directs the caller to download", async () => {
    const note = parseR2EbookObjectKey("ebooks/Web_Development/React/React_Guide.docx");
    if (!note) throw new Error("React DOCX key should be a valid R2 document.");
    vi.mocked(findAvailableR2Note).mockResolvedValue(note);

    const response = await getDocument(new NextRequest(
      `https://careertoolkit.example/api/ebooks/document?key=${encodeURIComponent(note.key)}`,
    ));

    expect(response.status).toBe(415);
    await expect(response.json()).resolves.toEqual({
      error: "Preview is unavailable for Word documents. Download the file instead.",
    });
    expect(getR2Document).not.toHaveBeenCalled();
  });

  it("returns a useful 404 when an object disappears after catalog discovery", async () => {
    const note = parseR2EbookObjectKey("ebooks/Web_Development/React/React_notes.txt");
    if (!note) throw new Error("React key should be a valid R2 note.");
    vi.mocked(findAvailableR2Note).mockResolvedValue(note);
    vi.mocked(getR2Document).mockRejectedValue({ name: "NotFound", $metadata: { httpStatusCode: 404 } });
    const request = new NextRequest(
      `https://careertoolkit.example/api/ebooks/document?key=${encodeURIComponent(note.key)}`,
    );

    const response = await getDocument(request);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "This document is no longer available." });
  });

  it.each([
    ["ebooks/Web_Development/React/React_Advanced.pdf", "application/pdf"],
    ["ebooks/Web_Development/React/React_Guide.doc", "application/msword"],
    [
      "ebooks/Web_Development/React/React_Guide.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
  ])("creates a secure download redirect with the correct MIME type for %s", async (key, mimeType) => {
    const note = parseR2EbookObjectKey(key);
    if (!note) throw new Error("Test key should be a supported R2 document.");
    vi.mocked(findAvailableR2Note).mockResolvedValue(note);
    vi.mocked(r2ObjectExists).mockResolvedValue();
    vi.mocked(createR2DownloadUrl).mockResolvedValue("https://r2.example/signed-download");
    const request = new NextRequest(
      `https://careertoolkit.example/api/ebooks/download?key=${encodeURIComponent(note.key)}`,
    );

    const response = await getDownload(request);

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://r2.example/signed-download");
    expect(r2ObjectExists).toHaveBeenCalledWith(note.key);
    expect(createR2DownloadUrl).toHaveBeenCalledWith(note.key, note.filename, mimeType);
  });
});
