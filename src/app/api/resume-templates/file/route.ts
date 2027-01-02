import { NextResponse, type NextRequest } from "next/server";
import {
  createResumeTemplateUrl,
  isMissingR2ObjectError,
  R2ConfigurationError,
} from "@/lib/resume-templates/r2-storage";
import { parseResumeTemplateObject } from "@/lib/resume-templates/catalog";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const objectKey = request.nextUrl.searchParams.get("key") ?? "";
  const mode = request.nextUrl.searchParams.get("mode");
  const file = parseResumeTemplateObject(objectKey);
  if (!file) return NextResponse.json({ error: "Choose a valid resume template." }, { status: 404 });
  if (mode !== "download" && mode !== "preview") {
    return NextResponse.json({ error: "Choose a valid file action." }, { status: 400 });
  }
  if (mode === "preview" && file.format !== "pdf") {
    return NextResponse.json({ error: "Preview is available for PDF templates only." }, { status: 415 });
  }

  try {
    const url = await createResumeTemplateUrl(objectKey, mode === "preview" ? "inline" : "attachment");
    return NextResponse.redirect(url, {
      status: 302,
      headers: {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    if (error instanceof R2ConfigurationError) {
      return NextResponse.json({ error: "Resume template storage is not configured." }, { status: 503 });
    }
    if (isMissingR2ObjectError(error)) {
      return NextResponse.json({ error: "This resume template is no longer available." }, { status: 404 });
    }
    console.error("[resume-templates:file] Secure URL creation failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Unable to access this resume template right now." }, { status: 502 });
  }
}
