import { describe, expect, it } from "vitest";
import { formatWikiSummary, formatWikiTitle } from "@/lib/ebooks/wiki-presentation";

describe("Wiki learning card presentation", () => {
  it("removes Markdown decoration from imported titles", () => {
    expect(formatWikiTitle(" **Cloud & DevOps Guide** ")).toBe("Cloud & DevOps Guide");
    expect(formatWikiTitle("## Kubernetes Basics")).toBe("Kubernetes Basics");
  });

  it("omits empty and markup-only summaries but preserves readable text", () => {
    expect(formatWikiSummary(null)).toBeNull();
    expect(formatWikiSummary("  ")).toBeNull();
    expect(formatWikiSummary("<html>")).toBeNull();
    expect(formatWikiSummary("Public learning content.")).toBe("Public learning content.");
  });
});
