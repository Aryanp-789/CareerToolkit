import { NextResponse, type NextRequest } from "next/server";
import { searchR2EbookNotes } from "@/lib/ebooks/r2-catalog";
import { listAvailableR2Notes } from "@/lib/ebooks/r2-storage";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  if (query.length > 120) {
    return NextResponse.json({ error: "Search text must be 120 characters or fewer." }, { status: 400 });
  }

  try {
    const notes = searchR2EbookNotes(await listAvailableR2Notes(), query);
    return NextResponse.json(
      { count: notes.length, notes },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=60" } },
    );
  } catch (error) {
    console.error("[ebooks:r2-search] R2 catalog listing failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Cloud notes are temporarily unavailable." }, { status: 502 });
  }
}
