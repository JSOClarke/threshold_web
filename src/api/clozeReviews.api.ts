import { defaultFsrsState, scheduleFsrs, type FsrsRating } from "@/lib/fsrs";
import { extractPronunciation } from "@/lib/pronunciation";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";
import type { UserFlashcard } from "@/types/flashcard.types";

const CLE_JOIN =
  "canonical_lexical_entity!inner (language, lemma, pos, definitions, lexical_ranking (source, rank, cefr), lexical_pronunciation (source, transcriptions))";
const CLE_RANKED_JOIN =
  "canonical_lexical_entity!inner (language, lemma, pos, definitions, lexical_pronunciation (source, transcriptions))";
const RANK_SOURCES = new Set(["jpdb", "tubelex_v2025", "tubelex_ja", "lexique383", "opensubtitles_ru", "subtlex_ch"]);
const PRIMARY_RANK_SOURCE: Record<string, string> = {
  es: "tubelex_v2025",
  fr: "lexique383",
  ja: "jpdb",
  ru: "opensubtitles_ru",
  zh: "subtlex_ch",
};
const SKIP_POS = new Set(["PUNCT", "SYM", "X", "SPACE"]);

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
  const extracted = extractRankAndLevel(cle.lexical_ranking);
  const rank = r.rank != null && Number(r.rank) > 0 ? Number(r.rank) : extracted.rank;
  const cefr = r.cefr ? String(r.cefr) : extracted.cefr;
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

async function fetchRankedNewClozeCards(
  userId: string, lang: string, newLimit: number, seenIds: Set<string>
): Promise<UserFlashcard[]> {
  const source = PRIMARY_RANK_SOURCE[lang] || "tubelex_v2025";
  const collected: UserFlashcard[] = [];
  const addedIds = new Set<string>();
  const pageSize = 200;

  for (let offset = 0; collected.length < newLimit && offset < 20_000; offset += pageSize) {
    const { data, error } = await supabase
      .from("lexical_ranking")
      .select(`canonical_id, rank, cefr, ${CLE_RANKED_JOIN}`)
      .eq("source", source)
      .eq("canonical_lexical_entity.language", lang)
      .gt("rank", 0)
      .order("rank", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error || !data || data.length === 0) break;
    for (const r of data as any[]) {
      const cid = String(r.canonical_id);
      if (seenIds.has(cid) || addedIds.has(cid)) continue;
      const pos = String(r.canonical_lexical_entity?.pos || "").toUpperCase();
      if (SKIP_POS.has(pos)) continue;
      const card = mapCleRowToCard(r, userId, lang, false);
      if ((card.definitions?.length ?? 0) === 0 && !card.english_definition) continue;
      addedIds.add(cid);
      collected.push(card);
      if (collected.length >= newLimit) break;
    }
    if (data.length < pageSize) break;
  }
  return collected;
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
    supabase.from("user_cloze_srs").select("canonical_id").eq("user_id", userId).eq("language", lang).range(0, 9999),
  ]);

  const dueCards = !dueRes.error && dueRes.data ? dueRes.data.map((r: any) => mapCleRowToCard(r, userId, lang, true)) : [];
  if (newLimit <= 0) return dueCards;

  const seenIds = new Set<string>((seenRes.data || []).map((r: any) => String(r.canonical_id)));
  const newCards = await fetchRankedNewClozeCards(userId, lang, newLimit, seenIds);
  return [...dueCards, ...newCards];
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
