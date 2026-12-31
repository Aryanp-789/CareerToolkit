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
    return NextResponse.json({ error: "Sign in to view these notes." }, { status: 401 });
  }

  const parsed = querySchema.safeParse({
    key: request.nextUrl.searchParams.get("key"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Choose a valid Cloud Notes document." }, { status: 400 });
  }

  try {
    const note = await findAvailableR2Note(parsed.data.key);
    if (!note) return NextResponse.json({ error: "These notes are not available." }, { status: 404 });

    const document = await getR2Document(note.key);
    return new NextResponse(document, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (isMissingR2ObjectError(error)) {
      return NextResponse.json({ error: "These notes are no longer available." }, { status: 404 });
    }
    console.error("[ebooks:r2-document] R2 document request failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to retrieve these notes right now." }, { status: 502 });
  }
}
