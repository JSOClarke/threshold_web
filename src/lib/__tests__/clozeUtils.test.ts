import { describe, expect, it } from "vitest";
import { buildClozeHint, checkClozeAnswer, splitSentenceForCloze } from "@/lib/clozeUtils";

describe("splitSentenceForCloze", () => {
  it("blanks out a Spanish surface word with word boundaries", () => {
    const res = splitSentenceForCloze("El perro corrió rápidamente por el parque.", "corrió", "correr");
    expect(res).toEqual({
      before: "El perro ",
      match: "corrió",
      after: " rápidamente por el parque.",
    });
  });

  it("falls back to lemma when surface is missing", () => {
    const res = splitSentenceForCloze("Quiero hablar contigo mañana.", "hablaba", "hablar");
    expect(res?.match).toBe("hablar");
  });

  it("matches Japanese CJK target without spaces", () => {
    const res = splitSentenceForCloze("今日は新しい本を読みました。", "新しい", "新しい");
    expect(res).toEqual({
      before: "今日は",
      match: "新しい",
      after: "本を読みました。",
    });
  });
});

describe("buildClozeHint", () => {
  it("shows blank at level 0 and progressively reveals letters", () => {
    expect(buildClozeHint("corrió", 0)).toBe("______");
    expect(buildClozeHint("corrió", 1)).toBe("c_____");
    expect(buildClozeHint("corrió", 2)).toBe("co____");
  });
});

describe("checkClozeAnswer", () => {
  it("recognizes exact, accent-close, and wrong answers", () => {
    expect(checkClozeAnswer("corrió", ["corrió", "correr"])).toBe("exact");
    expect(checkClozeAnswer("CORRIÓ", ["corrió", "correr"])).toBe("exact");
    expect(checkClozeAnswer("corrio", ["corrió", "correr"])).toBe("close");
    expect(checkClozeAnswer("caminar", ["corrió", "correr"])).toBe("wrong");
  });

  it("accepts Japanese kana reading", () => {
    expect(checkClozeAnswer("あたらしい", ["新しい", "あたらしい"])).toBe("exact");
  });
});
