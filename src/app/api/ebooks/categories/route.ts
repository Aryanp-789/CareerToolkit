import { NextResponse } from "next/server";
import { listAvailableR2Notes } from "@/lib/ebooks/r2-storage";

export async function GET() {
  try {
    const notes = await listAvailableR2Notes();
    const categories = new Map<string, { name: string; folder: string; technologies: Set<string> }>();
    for (const note of notes) {
      const category = categories.get(note.categoryFolder) ?? {
        name: note.categoryName,
        folder: note.categoryFolder,
        technologies: new Set<string>(),
      };
      category.technologies.add(note.technologyName);
      categories.set(note.categoryFolder, category);
    }

    return NextResponse.json(
      {
        categories: [...categories.values()].map((category) => ({
          ...category,
          technologies: [...category.technologies],
        })),
      },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=60" } },
    );
  } catch (error) {
    console.error("[ebooks:r2-categories] R2 catalog listing failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json({ error: "Cloud notes are temporarily unavailable." }, { status: 502 });
  }
}
