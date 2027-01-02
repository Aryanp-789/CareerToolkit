import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUserContext } from "@/lib/auth/authorization";
import {
  createR2DownloadUrl,
  findAvailableR2Note,
  isMissingR2ObjectError,
  r2ObjectExists,
} from "@/lib/ebooks/r2-storage";

const querySchema = z.object({
  key: z.string().min(1).max(512),
});

export async function GET(request: NextRequest) {
  const identity = await getUserContext();
  if (!identity.authenticated) {
    return NextResponse.json({ error: "Sign in to download this document." }, { status: 401 });
  }

  const parsed = querySchema.safeParse({
    key: request.nextUrl.searchParams.get("key"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a valid cloud document." }, { status: 400 });
  }

  try {
    const note = await findAvailableR2Note(parsed.data.key);
    if (!note) return NextResponse.json({ error: "This document is not available." }, { status: 404 });
    await r2ObjectExists(note.key);
    const url = await createR2DownloadUrl(note.key, note.filename, note.mimeType);
    return NextResponse.redirect(url, {
      status: 302,
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    if (isMissingR2ObjectError(error)) {
      return NextResponse.json({ error: "This document is no longer available." }, { status: 404 });
    }
    console.error("[ebooks:r2-download] Presigned URL creation failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to create a secure download link." }, { status: 502 });
  }
}
