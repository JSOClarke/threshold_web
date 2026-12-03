import { defaultFsrsState, scheduleFsrs, type FsrsRating } from "@/lib/fsrs";
import { extractPronunciation } from "@/lib/pronunciation";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";
import type { UserFlashcard } from "@/types/flashcard.types";

const CLE_JOIN =
  "canonical_lexical_entity!inner (language, lemma, pos, definitions, lexical_ranking (source, rank, cefr), lexical_pronunciation (source, transcriptions))";
const RANK_SOURCES = new Set(["jpdb", "tubelex_v2025", "tubelex_ja", "lexique383"]);

function extractRankAndLevel(rankings: any[]): { cefr: string | null; rank: number | null } {
  const list = Array.isArray(rankings) ? rankings : [];
  const cefrRow = list.find((r) => r?.cefr);
  const rankRow = list.find((r) => RANK_SOURCES.has(r?.source) && r?.rank > 0) || list.find((r) => r?.rank > 0);
  return { cefr: cefrRow?.cefr ? String(cefrRow.cefr) : null, rank: rankRow?.rank ? Number(rankRow.rank) : null };
}

function mapCleRowToCard(r: any, userId: string, language: string, isReview: boolean): UserFlashcard {
  const cle = r.canonical_lexical_entity || {};
  const lemma = String(cle.lemma || r.canonical_id);
  const defs = Array.isArray(cle.definitions) ? cle.definitions.map(String).filter((d: string) => d.trim().length > 0) : [];
  const { cefr, rank } = extractRankAndLevel(cle.lexical_ranking);
  const { ipa, reading } = extractPronunciation(cle.lexical_pronunciation);

  return {
    id: String(r.id || r.canonical_id), user_id: userId, canonical_id: String(r.canonical_id),
    sentence: "", target_surface: lemma, target_lemma: lemma, target_pos: cle.pos ? String(cle.pos) : null,
    cefr, global_rank: rank, ipa, reading, english_definition: defs[0] || "", definitions: defs,
    language: String(cle.language || language), source_media_title: null, source_context: null,
    level: isReview ? Math.min(6, Math.max(1, Number(r.srs_reps || 1))) : 1,
    interval_days: isReview ? Number(r.srs_interval_days ?? 0) : 0,
    stability: isReview ? Number(r.srs_stability ?? 0) : 0,
    difficulty: isReview ? Number(r.srs_difficulty ?? 5.0) : 5.0,
    lapses: isReview ? Number(r.srs_lapses ?? 0) : 0,
    due_at: isReview ? String(r.srs_due_at || new Date().toISOString()) : new Date().toISOString(),
    review_count: isReview ? Number(r.srs_reps ?? 0) : 0,
    consecutive_correct: isReview ? Number(r.srs_consecutive_correct ?? 0) : 0,
    last_reviewed_at: isReview && r.last_reviewed_at ? String(r.last_reviewed_at) : null,
    is_i_plus_one: false,
  };
}

export async function fetchDueClozeCards(userId: string, newLimit = 15, language = "es"): Promise<UserFlashcard[]> {
  const lang = (language || "es").split("-")[0].toLowerCase();
  const dueCutoffIso = new Date(Date.now() + 20 * 60_000).toISOString();

  const [dueRes, seenRes] = await Promise.all([
    supabase
      .from("user_cloze_srs")
      .select(`id, canonical_id, srs_stability, srs_difficulty, srs_interval_days, srs_due_at, srs_reps, srs_lapses, srs_consecutive_correct, last_reviewed_at, ${CLE_JOIN}`)
      .eq("user_id", userId).eq("language", lang).lte("srs_due_at", dueCutoffIso)
      .order("srs_due_at", { ascending: true }).range(0, 499),
    supabase.from("user_cloze_srs").select("canonical_id").eq("user_id", userId).eq("language", lang).range(0, 4999),
  ]);

  const dueCards = !dueRes.error && dueRes.data ? dueRes.data.map((r: any) => mapCleRowToCard(r, userId, lang, true)) : [];
  if (newLimit <= 0) return dueCards;

  const seenIds = new Set<string>((seenRes.data || []).map((r: any) => String(r.canonical_id)));
  const vocabRes = await supabase
    .from("user_vocabulary").select(`id, canonical_id, status, ${CLE_JOIN}`)
    .eq("user_id", userId).eq("canonical_lexical_entity.language", lang)
    .in("status", ["known", "learning"]).range(0, 999);

  if (vocabRes.error || !vocabRes.data) return dueCards;

  const newCandidates = vocabRes.data
    .filter((r: any) => !seenIds.has(String(r.canonical_id)))
    .map((r: any) => mapCleRowToCard(r, userId, lang, false))
    .filter((c) => (c.definitions?.length ?? 0) > 0 || c.english_definition.length > 0)
    .sort((a, b) => (a.global_rank ?? 9_999_999) - (b.global_rank ?? 9_999_999))
    .slice(0, newLimit);

  return [...dueCards, ...newCandidates];
}

export async function submitClozeReview(card: UserFlashcard, language: string, rating: FsrsRating): Promise<UserFlashcard> {
  const lang = (card.language || language || "es").split("-")[0].toLowerCase();
  const isCorrect = rating >= 2;
  const next = scheduleFsrs({
    ...defaultFsrsState(card.interval_days, card.review_count),
    stability: card.stability && card.stability > 0 ? card.stability : card.interval_days,
    difficulty: card.difficulty ?? 5.0, lapses: card.lapses ?? 0, lastReviewedAt: card.last_reviewed_at,
  }, rating);

  const consecutive = isCorrect ? card.consecutive_correct + 1 : 0;
  const nowIso = next.lastReviewedAt || new Date().toISOString();

  const { error } = await supabase.from("user_cloze_srs").upsert(
    {
      user_id: card.user_id, canonical_id: card.canonical_id, language: lang,
      srs_stability: next.stability, srs_difficulty: next.difficulty,
      srs_interval_days: Math.max(0, next.intervalDays), srs_due_at: next.dueAt,
      srs_reps: next.reps, srs_lapses: next.lapses, srs_consecutive_correct: consecutive,
      last_reviewed_at: nowIso, updated_at: nowIso,
    },
    { onConflict: "user_id,canonical_id" }
  );

  if (error && String(error.code || "") !== "42P01") {
    showToast("Couldn't save cloze review", { tone: "error", detail: error.message });
  }

  return {
    ...card, level: isCorrect ? Math.min(card.level + 1, 6) : 1, interval_days: next.intervalDays,
    stability: next.stability, difficulty: next.difficulty, lapses: next.lapses,
    due_at: next.dueAt, review_count: next.reps, consecutive_correct: consecutive, last_reviewed_at: nowIso,
  };
}
