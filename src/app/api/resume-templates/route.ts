import { NextResponse } from "next/server";
import { listResumeTemplates, R2ConfigurationError } from "@/lib/resume-templates/r2-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const files = await listResumeTemplates();
    return NextResponse.json(
      { files },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof R2ConfigurationError) {
      return NextResponse.json({ error: "Resume template storage is not configured." }, { status: 503 });
    }
    console.error("[resume-templates:catalog] R2 listing failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to load resume templates right now." }, { status: 502 });
  }
}
