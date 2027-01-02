import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getUserContext } from "@/lib/auth/authorization";
import { findAvailableR2Note, getR2Document, isMissingR2ObjectError } from "@/lib/ebooks/r2-storage";

const querySchema = z.object({
  key: z.string().min(1).max(512),
});

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const identity = await getUserContext();
  if (!identity.authenticated) {
    return NextResponse.json({ error: "Sign in to view this document." }, { status: 401 });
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
    if (note.fileExtension === "doc" || note.fileExtension === "docx") {
      return NextResponse.json(
        { error: "Preview is unavailable for Word documents. Download the file instead." },
        { status: 415 },
      );
    }
    const document = await getR2Document(note.key);
    const body = note.fileExtension === "txt" ? await new Response(document).text() : document;
    const safeFilename = note.filename.replace(/["\\\r\n]/g, "_");
    return new NextResponse(body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="${safeFilename}"`,
        "Content-Type": note.fileExtension === "txt" ? `${note.mimeType}; charset=utf-8` : note.mimeType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (isMissingR2ObjectError(error)) {
      return NextResponse.json({ error: "This document is no longer available." }, { status: 404 });
    }
    console.error("[ebooks:r2-document] R2 document request failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to retrieve this document right now." }, { status: 502 });
  }
}
