import { normalizeLevelBucket } from "@/lib/proficiencyScale";
import type { EpubHighlightMode, ParsedBlockResult, ParsedToken } from "@/types/epubReader.types";
import type { UserVocabStatus } from "@/types/vocabulary.types";

export interface FrequencyBandInfo {
  band: "top1k" | "top3k" | "top5k" | "top10k" | "rare";
  label: string;
}

export function getFrequencyBand(rank?: number | null): FrequencyBandInfo {
  if (!rank || rank <= 0) return { band: "rare", label: "10k+" };
  if (rank <= 1000) return { band: "top1k", label: "Top 1k" };
  if (rank <= 3000) return { band: "top3k", label: "Top 3k" };
  if (rank <= 5000) return { band: "top5k", label: "Top 5k" };
  if (rank <= 10000) return { band: "top10k", label: "Top 10k" };
  return { band: "rare", label: "10k+" };
}

export interface IPlusOneData {
  tokenMap: Map<number, { isTarget: boolean; targetSurface: string }>;
  sentenceRanges: Array<{ start: number; end: number }>;
}

export function computeIPlusOneMap(
  parsed: ParsedBlockResult,
  statusMap: Record<string, UserVocabStatus>
): IPlusOneData {
  const tokenMap = new Map<number, { isTarget: boolean; targetSurface: string }>();
  const sentenceRanges: Array<{ start: number; end: number }> = [];
  const tokens = parsed.tokens || [];
  if (!tokens.length) return { tokenMap, sentenceRanges };

  const groups: number[][] = [];
  let curr: number[] = [];
  for (let i = 0; i < tokens.length; i++) {
    curr.push(i);
    if (/[.!?…。！？]/.test(tokens[i].surface || "") || i === tokens.length - 1) {
      groups.push(curr);
      curr = [];
    }
  }

  for (const indices of groups) {
    const unknownByKey = new Map<string, number[]>();
    let wordCount = 0;
    for (const idx of indices) {
      const tok = tokens[idx];
      const can = tok.canonical;
      const cid = can?.canonical_id || can?.id;
      if (!cid || tok.is_word === false) continue;
      if (tok.pos === "PROPN" || can?.pos === "PROPN") continue;
      wordCount++;
      const status = statusMap[cid] || tok.user_status || null;
      if (status !== "known") {
        if (!unknownByKey.has(cid)) unknownByKey.set(cid, []);
        unknownByKey.get(cid)!.push(idx);
      }
    }
    if (wordCount >= 3 && unknownByKey.size === 1) {
      const [, targetIndices] = [...unknownByKey.entries()][0];
      const targetSurface = tokens[targetIndices[0]].surface;
      const targetSet = new Set(targetIndices);
      for (const idx of indices) {
        tokenMap.set(idx, { isTarget: targetSet.has(idx), targetSurface });
      }
      sentenceRanges.push({
        start: tokens[indices[0]].start,
        end: tokens[indices[indices.length - 1]].end,
      });
    }
  }
  return { tokenMap, sentenceRanges };
}

export const I1_SENTENCE_WASH_CLS = "bg-[rgba(16,185,129,0.07)]";
export const I1_TARGET_DOT_CLS = "relative after:content-[''] after:absolute after:left-1/2 after:-translate-x-1/2 after:bottom-[0.05em] after:z-10 after:h-[4px] after:w-[4px] after:rounded-full after:bg-[#EF4444] after:pointer-events-none";
const LEARNING_UNDERLINE_CLS = "underline decoration-solid decoration-[#D97706] decoration-2 underline-offset-[3px]";
const PHRASE_UNDERLINE_CLS = "underline decoration-dotted decoration-[rgba(100,116,139,0.85)] underline-offset-4";

const CEFR_BG: Record<string, string> = {
  A1: "bg-[rgba(20,184,166,0.16)]",
  A2: "bg-[rgba(59,130,246,0.16)]",
  B1: "bg-[rgba(234,179,8,0.20)]",
  B2: "bg-[rgba(249,115,22,0.20)]",
  C1: "bg-[rgba(244,63,94,0.20)]",
  C2: "bg-[rgba(139,92,246,0.22)]",
};

const RANK_BG: Record<FrequencyBandInfo["band"], string> = {
  top1k: "bg-[rgba(20,184,166,0.15)]",
  top3k: "bg-[rgba(59,130,246,0.16)]",
  top5k: "bg-[rgba(234,179,8,0.20)]",
  top10k: "bg-[rgba(249,115,22,0.20)]",
  rare: "bg-[rgba(244,63,94,0.22)]",
};

export function getTokenHighlightClass(
  tok: ParsedToken,
  status: UserVocabStatus | null,
  mode: EpubHighlightMode,
  isSelected: boolean,
  inPhrase: boolean,
  i1: { isTarget: boolean; targetSurface: string } | null,
  showI1Wash = true,
  theme: "light" | "sepia" | "dark" = "light"
): string {
  if (isSelected) {
    return theme === "dark"
      ? "bg-[rgba(248,250,252,0.22)] text-white rounded-[2px]"
      : "bg-[rgba(15,23,42,0.16)] rounded-[2px]";
  }
  const classes: string[] = [];
  if (mode === "off") return inPhrase ? PHRASE_UNDERLINE_CLS : "";

  if (showI1Wash && i1 && !i1.isTarget) classes.push(I1_SENTENCE_WASH_CLS);

  const can = tok.canonical;
  const cid = can?.canonical_id || can?.id;
  const isPropn = tok.is_proper_noun || tok.pos === "PROPN" || can?.pos === "PROPN";
  if (tok.is_punct || !cid || isPropn || status === "known") {
    if (inPhrase) classes.push(PHRASE_UNDERLINE_CLS);
    return classes.join(" ");
  }

  let hasLearningUnderline = false;
  if (mode === "status") {
    classes.push(status === "learning" ? "bg-[rgba(245,158,11,0.24)] rounded-[2px]" : "bg-[rgba(99,102,241,0.15)] rounded-[2px]");
  } else if (mode === "i1") {
    if (i1?.isTarget) {
      if (showI1Wash) classes.push("bg-[rgba(16,185,129,0.12)] rounded-[2px]");
      if (status === "learning") { classes.push(LEARNING_UNDERLINE_CLS); hasLearningUnderline = true; }
    }
  } else if (mode === "cefr") {
    const lvl = (can?.level_bucket || normalizeLevelBucket(can?.cefr)).toUpperCase();
    classes.push(`${CEFR_BG[lvl] || "bg-[rgba(99,102,241,0.15)]"} rounded-[2px]`);
    if (status === "learning") { classes.push(LEARNING_UNDERLINE_CLS); hasLearningUnderline = true; }
  } else if (mode === "rank") {
    const rank = can?.rank ?? can?.tubelex_rank ?? can?.elelex_rank ?? null;
    const { band } = getFrequencyBand(rank);
    classes.push(`${RANK_BG[band]} rounded-[2px]`);
    if (status === "learning") { classes.push(LEARNING_UNDERLINE_CLS); hasLearningUnderline = true; }
  }

  if (i1?.isTarget) classes.push(I1_TARGET_DOT_CLS);
  if (inPhrase && !hasLearningUnderline) classes.push(PHRASE_UNDERLINE_CLS);
  return classes.filter(Boolean).join(" ");
}
