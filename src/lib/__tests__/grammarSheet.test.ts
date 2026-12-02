import { describe, expect, it } from "vitest";
import { filterGrammarCategories, getGrammarSheet } from "@/lib/grammarSheet";

describe("reading grammar cheat sheets", () => {
  it("loads ES, FR, and JA sheets with non-empty categories and entries", () => {
    for (const lang of ["es", "fr", "ja"]) {
      const sheet = getGrammarSheet(lang);
      expect(sheet).not.toBeNull();
      expect(sheet!.categories.length).toBeGreaterThanOrEqual(6);
      for (const cat of sheet!.categories) {
        expect(cat.entries.length).toBeGreaterThan(0);
      }
    }
    expect(getGrammarSheet("zh")).toBeNull();
  });

  it("filters by category and search query", () => {
    const fr = getGrammarSheet("fr");
    const ps = filterGrammarCategories(fr, null, "passé simple");
    expect(ps.length).toBe(1);
    expect(ps[0].id).toBe("literary-tenses");

    const ja = getGrammarSheet("ja");
    const contractions = filterGrammarCategories(ja, null, "ちゃう");
    expect(contractions.length).toBe(1);
    expect(contractions[0].entries[0].form).toContain("ちゃう");
  });
});
