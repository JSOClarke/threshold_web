import type { NewCardSort } from "@/lib/dailyReviewBudget";
import { defaultFsrsState, scheduleFsrs, type FsrsRating } from "@/lib/fsrs";
import { extractPronunciation } from "@/lib/pronunciation";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";
import type { CreateFlashcardPayload, FlashcardQueueSummary, UserFlashcard } from "@/types/flashcard.types";

function normalizeDynamicCard(row: any, userId: string): UserFlashcard {
  const defs = Array.isArray(row.definitions) && row.definitions.length > 0
    ? row.definitions.map(String).filter((d: string) => d.trim().length > 0)
    : row.english_definition ? [String(row.english_definition).trim()] : [];
  const primaryDef = defs[0] || String(row.english_definition || row.target_lemma || "");

  return {
    id: String(row.card_id || row.id || row.canonical_id), user_id: String(row.user_id || userId),
    canonical_id: String(row.canonical_id), sentence: String(row.sentence || ""),
    target_surface: String(row.target_surface || row.target_lemma || ""), target_lemma: String(row.target_lemma || ""),
    target_pos: row.target_pos ? String(row.target_pos) : null, cefr: row.cefr ? String(row.cefr) : null,
    global_rank: row.global_rank != null ? Number(row.global_rank) : null,
    ipa: row.ipa ? String(row.ipa) : null, reading: row.reading ? String(row.reading) : null,
    english_definition: primaryDef,
    definitions: defs, language: row.language ? String(row.language) : undefined,
    source_media_title: row.source_media_title ? String(row.source_media_title) : null,
    source_context: row.source_context ? String(row.source_context) : null,
    level: Number(row.level || row.srs_level || 1), interval_days: Number(row.interval_days ?? row.srs_interval_days ?? 0),
    stability: Number(row.stability ?? row.srs_stability ?? 0), difficulty: Number(row.difficulty ?? row.srs_difficulty ?? 5.0),
    lapses: Number(row.lapses ?? row.srs_lapses ?? 0), due_at: String(row.due_at || row.srs_due_at || new Date().toISOString()),
    review_count: Number(row.review_count ?? row.srs_review_count ?? 0),
    consecutive_correct: Number(row.consecutive_correct ?? row.srs_consecutive_correct ?? 0),
    last_reviewed_at: row.last_reviewed_at || row.srs_last_reviewed_at ? String(row.last_reviewed_at || row.srs_last_reviewed_at) : null,
    is_i_plus_one: Boolean(row.is_i_plus_one),
  };
}

const CLE_JOIN = "canonical_lexical_entity!inner (language, lemma, pos, definitions, lexical_ranking (source, rank, cefr), lexical_pronunciation (source, transcriptions))";
const FSRS_COLS = `id, canonical_id, srs_level, srs_interval_days, srs_stability, srs_difficulty, srs_lapses, srs_due_at, srs_review_count, srs_consecutive_correct, srs_last_reviewed_at, ${CLE_JOIN}`;
const BASE_COLS = `id, canonical_id, srs_level, srs_interval_days, srs_due_at, srs_review_count, srs_consecutive_correct, srs_last_reviewed_at, ${CLE_JOIN}`;

function extractRankAndLevel(rankings: any[]): { cefr: string | null; rank: number | null } {
  const list = Array.isArray(rankings) ? rankings : [];
  const cefrRow = list.find((r) => r?.cefr);
  const rankRow = list.find((r) => (r?.source === "jpdb" || r?.source === "tubelex_v2025" || r?.source === "tubelex_ja" || r?.source === "lexique383") && r?.rank > 0)
    || list.find((r) => r?.rank > 0);
  return { cefr: cefrRow?.cefr ? String(cefrRow.cefr) : null, rank: rankRow?.rank ? Number(rankRow.rank) : null };
}

export async function fetchDueFlashcards(
  userId: string, newLimit = 20, language = "es", newSort: NewCardSort = "frequency"
): Promise<UserFlashcard[]> {
  // Anki-style 20-minute learn-ahead cutoff so "Again" (+10m) cards stay at the back of the deck across refreshes
  const dueCutoffIso = new Date(Date.now() + 20 * 60_000).toISOString();
  const runSplit = async (cols: string) => {
    const revQ = supabase.from("user_vocabulary").select(cols)
      .eq("user_id", userId).eq("canonical_lexical_entity.language", language)
      .eq("status", "learning").gt("srs_review_count", 0).lte("srs_due_at", dueCutoffIso)
      .order("srs_due_at", { ascending: true }).range(0, 999);
    const newQ = newLimit > 0
      ? supabase.from("user_vocabulary").select(cols)
          .eq("user_id", userId).eq("canonical_lexical_entity.language", language)
          .eq("status", "learning").eq("srs_review_count", 0)
          .order("srs_due_at", { ascending: true })
          .range(0, newSort === "frequency" ? 999 : newLimit - 1)
      : Promise.resolve({ data: [], error: null });
    const [rRes, nRes] = await Promise.all([revQ, newQ]);
    return { reviews: rRes.data || [], newRows: nRes.data || [], error: rRes.error || nRes.error };
  };

  let res = await runSplit(FSRS_COLS);
  if (res.error && String(res.error.code || "") === "42703") res = await runSplit(BASE_COLS);
  if (res.error) return [];

  const mapRow = (r: any) => {
    const cle = r.canonical_lexical_entity || {};
    const lemma = String(cle.lemma || r.canonical_id);
    const rawDefs = Array.isArray(cle.definitions) ? cle.definitions.map(String).filter((d: string) => d.trim()) : [];
    const { cefr, rank } = extractRankAndLevel(cle.lexical_ranking);
    const { ipa, reading } = extractPronunciation(cle.lexical_pronunciation);
    return normalizeDynamicCard({
      card_id: r.id, canonical_id: r.canonical_id, sentence: "",
      target_surface: lemma, target_lemma: lemma, target_pos: cle.pos, cefr, global_rank: rank, ipa, reading,
      english_definition: rawDefs[0] || "", definitions: rawDefs, language: cle.language || language,
      level: Number(r.srs_level || 1), interval_days: Number(r.srs_interval_days ?? 0),
      stability: Number(r.srs_stability ?? 0), difficulty: Number(r.srs_difficulty ?? 5.0),
      lapses: Number(r.srs_lapses ?? 0), due_at: r.srs_due_at,
      review_count: Number(r.srs_review_count || 0), consecutive_correct: Number(r.srs_consecutive_correct || 0),
      last_reviewed_at: r.srs_last_reviewed_at || null, is_i_plus_one: false,
    }, userId);
  };

  const reviewCards = res.reviews.map(mapRow);
  let newCards = res.newRows.map(mapRow);
  if (newSort === "frequency" && newCards.length > 1) {
    newCards.sort((a, b) => (a.global_rank ?? 9_999_999) - (b.global_rank ?? 9_999_999));
  }
  if (newLimit > 0) newCards = newCards.slice(0, newLimit);
  return [...reviewCards, ...newCards];
}

export async function fetchFlashcardQueueSummary(userId: string): Promise<FlashcardQueueSummary> {
  const { data, error } = await supabase.rpc("get_flashcard_queue_summary", { p_user_id: userId });
  if (!error && Array.isArray(data) && data[0]) {
    return { dueReviews: Number(data[0].due_reviews || 0), newUnstarted: Number(data[0].new_unstarted || 0), totalLearning: Number(data[0].total_learning || 0) };
  }
  return { dueReviews: 0, newUnstarted: 0, totalLearning: 0 };
}

export async function fetchDueCardCount(userId: string): Promise<number> {
  const s = await fetchFlashcardQueueSummary(userId);
  if (s.totalLearning > 0) return s.dueReviews + Math.min(s.newUnstarted, Math.max(20 - s.dueReviews, 0));
  const { data } = await supabase.rpc("get_due_flashcard_count");
  return typeof data === "number" ? data : 0;
}

export async function submitFlashcardReview(card: UserFlashcard, ratingOrCorrect: FsrsRating | boolean): Promise<UserFlashcard> {
  const rating: FsrsRating = typeof ratingOrCorrect === "boolean" ? (ratingOrCorrect ? 3 : 1) : ratingOrCorrect;
  const isCorrect = rating >= 2;
  const next = scheduleFsrs({
    ...defaultFsrsState(card.interval_days, card.review_count),
    stability: card.stability && card.stability > 0 ? card.stability : card.interval_days,
    difficulty: card.difficulty ?? 5.0, lapses: card.lapses ?? 0, lastReviewedAt: card.last_reviewed_at,
  }, rating);
  const nextLevel = isCorrect ? Math.min(card.level + 1, 6) : 1;

  const baseUpdates = {
    srs_level: nextLevel, srs_interval_days: Math.max(1, next.intervalDays), srs_due_at: next.dueAt,
    srs_review_count: next.reps, srs_consecutive_correct: isCorrect ? card.consecutive_correct + 1 : 0,
    srs_last_reviewed_at: next.lastReviewedAt, updated_at: next.lastReviewedAt,
  };
  const fsrsUpdates = { ...baseUpdates, srs_stability: next.stability, srs_difficulty: next.difficulty, srs_lapses: next.lapses };

  let { error } = await supabase.from("user_vocabulary").update(fsrsUpdates).eq("user_id", card.user_id).eq("canonical_id", card.canonical_id);
  if (error && String(error.code || "") === "42703") {
    error = (await supabase.from("user_vocabulary").update(baseUpdates).eq("user_id", card.user_id).eq("canonical_id", card.canonical_id)).error;
  }
  if (error) showToast("Couldn't save review", { tone: "error", detail: error.message });

  return {
    ...card, level: nextLevel, interval_days: next.intervalDays, stability: next.stability,
    difficulty: next.difficulty, lapses: next.lapses, due_at: next.dueAt, review_count: next.reps,
    consecutive_correct: baseUpdates.srs_consecutive_correct, last_reviewed_at: next.lastReviewedAt || null,
  };
}

export async function markFlashcardWordKnown(userId: string, canonicalId: string): Promise<void> {
  const { error } = await supabase
    .from("user_vocabulary")
    .update({ status: "known", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("canonical_id", canonicalId);
  if (error) showToast("Couldn't mark word known", { tone: "error", detail: error.message });
}

export async function upsertWordFlashcard(userId: string, payload: CreateFlashcardPayload): Promise<void> {
  await supabase.from("user_vocabulary").upsert(
    { user_id: userId, canonical_id: payload.canonical_id, status: "learning", updated_at: new Date().toISOString() },
    { onConflict: "user_id, canonical_id" }
  );
}

export async function deleteWordFlashcard(userId: string, canonicalId: string): Promise<void> {
  await supabase.from("user_vocabulary").delete().eq("user_id", userId).eq("canonical_id", canonicalId);
}
