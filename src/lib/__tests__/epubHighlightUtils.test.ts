import { describe, it, expect } from "vitest";
import { getTokenHighlightClass, I1_TARGET_GLOW_CLS } from "@/lib/epub/epubHighlightUtils";
import type { ParsedToken } from "@/types/epubReader.types";

const BASE_TOK: ParsedToken = {
  surface: "casa",
  start: 0,
  end: 4,
  canonical: { id: "cid-1", lemma: "casa", cefr: "B2", rank: 420 },
};

describe("epubHighlightUtils orthogonal channels", () => {
  it("composes learning amber fill + emerald glow for i+1 target in status mode", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "status", false, false, { isTarget: true, targetSurface: "casa" });
    expect(cls).toContain("bg-[rgba(245,158,11,0.24)]");
    expect(cls).toContain(I1_TARGET_GLOW_CLS);
  });

  it("keeps CEFR/JLPT background + adds solid amber underline + emerald glow for learning i+1 target", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "cefr", false, false, { isTarget: true, targetSurface: "casa" });
    expect(cls).toContain("bg-[rgba(249,115,22,0.20)]");
    expect(cls).toContain("decoration-[#D97706]");
    expect(cls).toContain(I1_TARGET_GLOW_CLS);
  });

  it("highlights Rank Top 1k in teal and preserves learning underline", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "rank", false, false, null);
    expect(cls).toContain("bg-[rgba(20,184,166,0.15)]");
    expect(cls).toContain("decoration-[#D97706]");
  });
});
