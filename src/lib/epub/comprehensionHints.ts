import { groupTokensBySentence } from "@/lib/epub/sentenceSplitter";
import type { ParsedToken } from "@/types/epubReader.types";
import type { UserVocabStatus } from "@/types/vocabulary.types";

export type ComprehensionTarget = 0 | 85 | 90 | 95 | 98;

export const COMPREHENSION_PRESETS: Array<{ value: ComprehensionTarget; label: string }> = [
  { value: 0, label: "Off" },
  { value: 85, label: "85%" },
  { value: 90, label: "90%" },
  { value: 95, label: "95%" },
  { value: 98, label: "98%" },
];

const SENTENCE_END_RE = /^[.!?。！？｡\n]+$/;

/** Extracts a crisp 1-2 word gloss suitable for inline ruby hints above words. */
export function extractShortGloss(definitions?: string[] | null): string | null {
  if (!definitions?.length) return null;
  for (const raw of definitions) {
    if (!raw || typeof raw !== "string") continue;
    let s = raw
      .replace(/\([^)]*\)/g, " ")
      .replace(/\[[^\]]*\]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!s) continue;
    const chunk = s.split(/[;,—/]/)[0]?.trim() || "";
    if (!chunk) continue;
    s = chunk.replace(/^[•·\-–:\s]+|[.\s]+$/g, "");
    if (!s) continue;
    if (s.length > 14 && /^to\s+/i.test(s)) s = s.replace(/^to\s+/i, "").trim();
    if (s.length > 16) s = `${s.slice(0, 15).trimEnd()}…`;
    if (s) return s;
  }
  return null;
}

/**
 * Computes per-sentence inline gloss hints to bridge comprehension up to targetPct.
 * Prioritizes Unknown words before Learning words, and rarest (highest rank) first.
 */
export function computeComprehensionHints(
  tokens: ParsedToken[],
  statusMap: Record<string, UserVocabStatus>,
  targetPct: number,
  blockText?: string
): Map<number, string> {
  const hints = new Map<number, string>();
  if (!targetPct || targetPct <= 0 || !tokens?.length) return hints;

  const groups: number[][] = blockText
    ? groupTokensBySentence(blockText, tokens)
    : (() => {
        const out: number[][] = [];
        let curr: number[] = [];
        for (let i = 0; i < tokens.length; i++) {
          curr.push(i);
          if (SENTENCE_END_RE.test((tokens[i].surface || "").trim()) || i === tokens.length - 1) {
            out.push(curr);
            curr = [];
          }
        }
        return out;
      })();

  for (const indices of groups) {
    let totalWords = 0;
    let knownCount = 0;
    const uniqueNonKnown = new Set<string>();
    const candidates = new Map<string, { firstIdx: number; count: number; isLearning: boolean; rank: number; gloss: string }>();

    for (const idx of indices) {
      const tok = tokens[idx];
      const can = tok.canonical;
      const cid = can?.canonical_id || can?.id;
      if (!cid || tok.is_punct || tok.is_word === false) continue;
      if (tok.is_proper_noun || tok.pos === "PROPN" || can?.pos === "PROPN") continue;

      totalWords++;
      const status = statusMap[cid] || tok.user_status || null;
      if (status === "known") {
        knownCount++;
        continue;
      }

      uniqueNonKnown.add(cid);
      const existing = candidates.get(cid);
      if (existing) {
        existing.count++;
        continue;
      }

      const gloss = extractShortGloss(can?.definitions);
      if (!gloss) continue;
      const rawRank = can?.rank ?? can?.tubelex_rank ?? can?.elelex_rank ?? null;
      const rank = rawRank && rawRank > 0 ? rawRank : Number.POSITIVE_INFINITY;
      candidates.set(cid, { firstIdx: idx, count: 1, isLearning: status === "learning", rank, gloss });
    }

    // Never hint an i+1 sentence (only 1 unique non-known word) so the learner acquires it in context.
    if (totalWords === 0 || uniqueNonKnown.size <= 1) continue;
    const targetKnown = Math.ceil((totalWords * targetPct) / 100);
    let needed = targetKnown - knownCount;
    if (needed <= 0) continue;

    const sorted = [...candidates.values()].sort((a, b) => {
      if (a.isLearning !== b.isLearning) return a.isLearning ? 1 : -1;
      return b.rank - a.rank;
    });

    let remainingNonKnown = uniqueNonKnown.size;
    for (const cand of sorted) {
      if (needed <= 0 || remainingNonKnown <= 1) break;
      hints.set(cand.firstIdx, cand.gloss);
      needed -= cand.count;
      remainingNonKnown--;
    }
  }

  return hints;
}
