import { fetchCanonicalSentences, fetchIPlusOneSentences } from "@/api/sentence.api";
import type { FlashcardSentenceCandidate, UserFlashcard } from "@/types/flashcard.types";

function toCandidates(list: any[], canonicalId: string, fallbackLemma: string, isI1: boolean): FlashcardSentenceCandidate[] {
  const seen = new Set<string>();
  const out: FlashcardSentenceCandidate[] = [];
  for (const m of list) {
    const s = String(m?.sentence || "").trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    const surface = m.tokens?.find((t: any) => t.canonical_id === canonicalId)?.surface || fallbackLemma;
    out.push({ sentence: s, surface, source_context: m.source_context || null, is_i_plus_one: isI1 });
  }
  return out;
}

export async function enrichFlashcardSentence(
  card: UserFlashcard,
  userId: string
): Promise<UserFlashcard> {
  const isPlaceholder = !card.sentence ||
    card.sentence.startsWith("Esta palabra está") ||
    card.sentence.startsWith("Ce mot est");
  if ((card.sentence_candidates && card.sentence_candidates.length > 0) || (!isPlaceholder && card.sentence)) {
    return card;
  }

  try {
    const i1List = await fetchIPlusOneSentences(card.canonical_id, userId, undefined, 6);
    let candidates = toCandidates(i1List, card.canonical_id, card.target_lemma, true);

    if (candidates.length < 3) {
      const canonList = await fetchCanonicalSentences(card.canonical_id, undefined, 6);
      const extra = toCandidates(canonList, card.canonical_id, card.target_lemma, false);
      const seen = new Set(candidates.map((c) => c.sentence));
      for (const c of extra) {
        if (!seen.has(c.sentence)) {
          seen.add(c.sentence);
          candidates.push(c);
        }
      }
    }

    if (candidates.length > 0) {
      const first = candidates[0];
      return {
        ...card,
        sentence: first.sentence,
        target_surface: first.surface,
        source_context: first.source_context || card.source_context,
        is_i_plus_one: first.is_i_plus_one,
        sentence_candidates: candidates,
      };
    }
  } catch (err) {
    console.error("[enrichFlashcardSentence] Failed to enrich card:", err);
  }

  return card;
}
