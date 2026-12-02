import { describe, it, expect } from "vitest";
import { getTokenHighlightClass } from "@/lib/epub/epubHighlightUtils";
import type { ParsedToken } from "@/types/epubReader.types";

const BASE_TOK: ParsedToken = {
  surface: "casa",
  start: 0,
  end: 4,
  canonical: { id: "cid-1", lemma: "casa", cefr: "B2", rank: 420 },
};

describe("epubHighlightUtils orthogonal channels", () => {
  it("keeps learning amber fill cleanly without extra decoration on i+1 target", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "status", false, false, { isTarget: true, targetSurface: "casa" });
    expect(cls).toContain("bg-[rgba(245,158,11,0.24)]");
    expect(cls).not.toContain("after:");
  });

  it("uses status fill on i+1 target in i1 mode", () => {
    const unknownCls = getTokenHighlightClass(BASE_TOK, null, "i1", false, false, { isTarget: true, targetSurface: "casa" });
    const learningCls = getTokenHighlightClass(BASE_TOK, "learning", "i1", false, false, { isTarget: true, targetSurface: "casa" });
    expect(unknownCls).toContain("bg-[rgba(99,102,241,0.15)]");
    expect(learningCls).toContain("bg-[rgba(245,158,11,0.24)]");
  });

  it("keeps CEFR/JLPT background + solid amber underline for learning word", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "cefr", false, false, { isTarget: true, targetSurface: "casa" }, true, "dark");
    expect(cls).toContain("bg-[rgba(249,115,22,0.20)]");
    expect(cls).toContain("decoration-[#D97706]");
  });

  it("highlights Rank Top 1k in teal and preserves learning underline", () => {
    const cls = getTokenHighlightClass(BASE_TOK, "learning", "rank", false, false, null);
    expect(cls).toContain("bg-[rgba(20,184,166,0.15)]");
    expect(cls).toContain("decoration-[#D97706]");
  });
});
