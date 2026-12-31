import type { SupabaseClient } from "@supabase/supabase-js";

const MAX_PDF_SIZE = 25 * 1024 * 1024;
const MAX_COVER_SIZE = 5 * 1024 * 1024;

function startsWithBytes(bytes: Uint8Array, expected: number[]) {
  return expected.every((byte, index) => bytes[index] === byte);
}

export async function validateStagedUpload(
  supabase: SupabaseClient,
  userId: string,
  bucket: "ebook-files" | "ebook-covers",
  path: string,
) {
  const expectedPrefix = `staging/${userId}/`;
  if (!path.startsWith(expectedPrefix) || path.includes("..")) {
    throw new Error("Invalid staged upload path.");
  }

  const { data, error } = await supabase.storage.from(bucket).download(path);
  if (error || !data) throw new Error("Unable to validate the uploaded file.");

  const bytes = new Uint8Array(await data.arrayBuffer());
  if (bucket === "ebook-files") {
    if (bytes.byteLength > MAX_PDF_SIZE || !startsWithBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
      throw new Error("The ebook must be a PDF no larger than 25 MiB.");
    }
    return;
  }

  if (bytes.byteLength > MAX_COVER_SIZE) throw new Error("The cover image must be no larger than 5 MiB.");
  const isJpeg = startsWithBytes(bytes, [0xff, 0xd8, 0xff]);
  const isPng = startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const isWebp =
    startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (!isJpeg && !isPng && !isWebp) {
    throw new Error("Cover images must be valid JPEG, PNG, or WebP files.");
  }
}
