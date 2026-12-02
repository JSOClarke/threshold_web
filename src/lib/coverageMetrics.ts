export const READING_FLOW_TOOLTIP =
  "Percentage of all running words in this title that you already know. Reflects how smoothly you can read it right now.";

export const VOCAB_MASTERY_TOOLTIP =
  "Percentage of unique dictionary words (lemmas) in this title that you know. Measures how much of its total vocabulary you've mastered.";

/** Color tier for Reading Flow (running token coverage). */
export function getReadingFlowBarColor(pct: number): string {
  if (pct < 30) return "bg-rose-500";
  if (pct < 60) return "bg-orange-500";
  if (pct < 80) return "bg-amber-400";
  if (pct < 90) return "bg-lime-500";
  return "bg-emerald-500";
}

/** Color tier for Vocab Mastery (unique lemmas — calibrated for Zipfian distributions). */
export function getVocabMasteryBarColor(pct: number): string {
  if (pct < 20) return "bg-rose-500";
  if (pct < 40) return "bg-orange-500";
  if (pct < 60) return "bg-amber-400";
  if (pct < 75) return "bg-lime-500";
  return "bg-emerald-500";
}
