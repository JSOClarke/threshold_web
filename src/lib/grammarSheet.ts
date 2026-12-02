import esSheet from "@/data/grammar/es.json";
import frSheet from "@/data/grammar/fr.json";
import jaSheet from "@/data/grammar/ja.json";
import type { GrammarCategory, GrammarSheet } from "@/types/grammarSheet.types";

const SHEETS: Record<string, GrammarSheet> = {
  es: esSheet as GrammarSheet,
  fr: frSheet as GrammarSheet,
  ja: jaSheet as GrammarSheet,
};

export function getGrammarSheet(language: string): GrammarSheet | null {
  const key = (language || "es").split("-")[0].toLowerCase();
  return SHEETS[key] || null;
}

export function filterGrammarCategories(
  sheet: GrammarSheet | null,
  categoryId: string | null,
  query: string
): GrammarCategory[] {
  if (!sheet) return [];
  const q = query.trim().toLowerCase();
  return sheet.categories
    .filter((cat) => !categoryId || cat.id === categoryId)
    .map((cat) => {
      if (!q) return cat;
      const catMatch = cat.title.toLowerCase().includes(q) || cat.summary.toLowerCase().includes(q);
      if (catMatch) return cat;
      const entries = cat.entries.filter((e) =>
        `${e.form} ${e.cue} ${e.example} ${e.gloss} ${e.note || ""}`.toLowerCase().includes(q)
      );
      return { ...cat, entries };
    })
    .filter((cat) => cat.entries.length > 0);
}
