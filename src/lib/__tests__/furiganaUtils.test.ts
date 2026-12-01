import { describe, expect, it } from "vitest";
import { buildFuriganaSegments } from "@/lib/epub/furiganaUtils";

describe("buildFuriganaSegments", () => {
  it("returns null for pure kana or punctuation", () => {
    expect(buildFuriganaSegments("ありがとう", "ありがとう")).toBeNull();
    expect(buildFuriganaSegments("。", "。")).toBeNull();
  });

  it("aligns pure kanji compounds", () => {
    expect(buildFuriganaSegments("一団", "Kana: いちだん")).toEqual([{ base: "一団", ruby: "いちだん" }]);
  });

  it("aligns okurigana for surface readings", () => {
    expect(buildFuriganaSegments("食べられなかった", "たべられなかった")).toEqual([
      { base: "食", ruby: "た" },
      { base: "べられなかった" },
    ]);
    expect(buildFuriganaSegments("飛び降りて", "とびおりて")).toEqual([
      { base: "飛", ruby: "と" },
      { base: "び" },
      { base: "降", ruby: "お" },
      { base: "りて" },
    ]);
  });

  it("aligns okurigana for conjugated verbs given dictionary reading + lemma", () => {
    expect(buildFuriganaSegments("迷った", "Kana: まよう", "迷う")).toEqual([
      { base: "迷", ruby: "まよ" },
      { base: "った" },
    ]);
    expect(buildFuriganaSegments("読みました", "Kana: よむ", "読む")).toEqual([
      { base: "読", ruby: "よ" },
      { base: "みました" },
    ]);
  });
});
