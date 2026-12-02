import { describe, it, expect } from "vitest";
import { getTokenHighlightClass, I1_TARGET_INK_DARK, I1_TARGET_INK_LIGHT } from "@/lib/epub/epubHighlightUtils";
import type { ParsedToken } from "@/types/epubReader.types";

const BASE_TOK: ParsedToken = {
  surface: "casa",
  start: 0,
  end: 4,
  canonical: { id: "cid-1", lemma: "casa", cefr: "B2", rank: 420 },
};

describe("epubHighlightUtils orthogonal channels", () => {
  it("composes learning amber fill + emerald ink for i+1 target in status mode", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "status", false, false, { isTarget: true, targetSurface: "casa" });
    expect(cls).toContain("bg-[rgba(245,158,11,0.24)]");
    expect(cls).toContain(I1_TARGET_INK_LIGHT);
  });

  it("uses light emerald ink on dark theme and keeps CEFR/JLPT background + amber underline", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "cefr", false, false, { isTarget: true, targetSurface: "casa" }, true, "dark");
    expect(cls).toContain("bg-[rgba(249,115,22,0.20)]");
    expect(cls).toContain("decoration-[#D97706]");
    expect(cls).toContain(I1_TARGET_INK_DARK);
  });

  it("highlights Rank Top 1k in teal and preserves learning underline", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "rank", false, false, null);
    expect(cls).toContain("bg-[rgba(20,184,166,0.15)]");
    expect(cls).toContain("decoration-[#D97706]");
  });
});
