import { getLocalDateKey } from "@/lib/dailyReviewBudget";

export type ClozeInputMode = "speak" | "type";
export type ClozeCheckResult = "exact" | "close" | "wrong";

export interface ClozeSplit {
  before: string;
  match: string;
  after: string;
}

const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/;

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitSentenceForCloze(
  sentence: string,
  surface: string,
  lemma?: string
): ClozeSplit | null {
  const candidates = [surface, lemma]
    .map((s) => (s || "").trim())
    .filter((s, i, arr) => s.length > 0 && arr.indexOf(s) === i);

  for (const target of candidates) {
    const escaped = escapeRegex(target);
    const isCjk = CJK_RE.test(target);
    const patterns = isCjk
      ? [new RegExp(escaped, "i")]
      : [
          new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu"),
          new RegExp(escaped, "iu"),
        ];
    for (const re of patterns) {
      const m = re.exec(sentence);
      if (m && m.index !== undefined) {
        return {
          before: sentence.slice(0, m.index),
          match: m[0],
          after: sentence.slice(m.index + m[0].length),
        };
      }
    }
  }
  return null;
}

export function buildClozeHint(target: string, hintLevel: number): string {
  const chars = Array.from(target.trim());
  if (chars.length === 0) return "_____";
  if (hintLevel <= 0) return "_".repeat(Math.min(Math.max(chars.length, 4), 10));
  const revealCount = Math.min(hintLevel, Math.max(1, chars.length - 1));
  const shown = chars.slice(0, revealCount).join("");
  const hiddenLen = Math.min(Math.max(chars.length - revealCount, 2), 8);
  return `${shown}${"_".repeat(hiddenLen)}`;
}

export function normalizeClozeText(input: string, stripDiacritics = false): string {
  let s = input.trim().toLowerCase();
  if (stripDiacritics) {
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  return s.replace(/[.,!?;:¿¡"'«»「」『』()[\]]/g, "").replace(/\s+/g, " ").trim();
}

export function checkClozeAnswer(input: string, accepted: (string | null | undefined)[]): ClozeCheckResult {
  const raw = normalizeClozeText(input, false);
  if (!raw) return "wrong";
  const cleanAccepted = accepted.map((a) => (a || "").trim()).filter(Boolean);
  if (cleanAccepted.some((a) => normalizeClozeText(a, false) === raw)) return "exact";
  const loose = normalizeClozeText(input, true);
  if (cleanAccepted.some((a) => normalizeClozeText(a, true) === loose)) return "close";
  return "wrong";
}

const INPUT_MODE_KEY = "threshold_cloze_input_mode";
const CLOZE_LIMIT_PREFIX = "threshold_cloze_new_limit_";
const CLOZE_TODAY_PREFIX = "threshold_cloze_today_";
export const CLOZE_NEW_PRESETS = [0, 10, 15, 25] as const;

export function getClozeInputMode(): ClozeInputMode {
  try {
    return localStorage.getItem(INPUT_MODE_KEY) === "type" ? "type" : "speak";
  } catch {
    return "speak";
  }
}

export function setClozeInputMode(mode: ClozeInputMode): void {
  try {
    localStorage.setItem(INPUT_MODE_KEY, mode);
  } catch { /* ignore */ }
}

export function getClozeDailyNewLimit(language = "es"): number {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    const raw = Number(localStorage.getItem(`${CLOZE_LIMIT_PREFIX}${lang}`));
    if (localStorage.getItem(`${CLOZE_LIMIT_PREFIX}${lang}`) !== null && Number.isFinite(raw) && raw >= 0 && raw <= 100) {
      return raw;
    }
  } catch { /* ignore */ }
  return 15;
}

export function setClozeDailyNewLimit(language: string, limit: number): void {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    localStorage.setItem(`${CLOZE_LIMIT_PREFIX}${lang}`, String(limit));
  } catch { /* ignore */ }
}

interface ClozeDailyState { date: string; studiedNew: number; extraNew: number; }

function readClozeDaily(userId: string, language: string): ClozeDailyState {
  const lang = (language || "es").split("-")[0].toLowerCase();
  const today = getLocalDateKey();
  try {
    const raw = localStorage.getItem(`${CLOZE_TODAY_PREFIX}${userId}_${lang}`);
    if (raw) {
      const p = JSON.parse(raw) as ClozeDailyState;
      if (p.date === today) return { date: today, studiedNew: Number(p.studiedNew || 0), extraNew: Number(p.extraNew || 0) };
    }
  } catch { /* ignore */ }
  return { date: today, studiedNew: 0, extraNew: 0 };
}

function writeClozeDaily(userId: string, language: string, st: ClozeDailyState): void {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    localStorage.setItem(`${CLOZE_TODAY_PREFIX}${userId}_${lang}`, JSON.stringify(st));
  } catch { /* ignore */ }
}

export function getRemainingClozeNewToday(userId: string, language: string): number {
  const st = readClozeDaily(userId, language);
  return Math.max(0, getClozeDailyNewLimit(language) + st.extraNew - st.studiedNew);
}

export function recordClozeNewStudied(userId: string, language: string): void {
  const st = readClozeDaily(userId, language);
  writeClozeDaily(userId, language, { ...st, studiedNew: st.studiedNew + 1 });
}

export function grantExtraClozeNew(userId: string, language: string, count = 10): void {
  const st = readClozeDaily(userId, language);
  writeClozeDaily(userId, language, { ...st, extraNew: st.extraNew + count });
}
