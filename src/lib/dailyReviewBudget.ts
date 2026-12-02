const LIMIT_PREFIX = "threshold_srs_new_limit_";
const TODAY_PREFIX = "threshold_srs_today_";

export const DAILY_NEW_PRESETS = [0, 10, 20, 30] as const;

export function getLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDailyNewLimit(language = "es"): number {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    const rawStr = localStorage.getItem(`${LIMIT_PREFIX}${lang}`);
    if (rawStr !== null) {
      const raw = Number(rawStr);
      if (Number.isFinite(raw) && raw >= 0 && raw <= 200) return raw;
    }
  } catch {
    // ignore
  }
  return 20;
}

export function setDailyNewLimit(language: string, limit: number): void {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    localStorage.setItem(`${LIMIT_PREFIX}${lang}`, String(limit));
  } catch {
    // ignore
  }
}

interface DailyState {
  date: string;
  studiedNew: number;
  extraNew: number;
}

function stateKey(userId: string, language: string): string {
  const lang = (language || "es").split("-")[0].toLowerCase();
  return `${TODAY_PREFIX}${userId}_${lang}`;
}

function readDailyState(userId: string, language: string, now = new Date()): DailyState {
  const today = getLocalDateKey(now);
  try {
    const raw = localStorage.getItem(stateKey(userId, language));
    if (raw) {
      const parsed = JSON.parse(raw) as DailyState;
      if (parsed.date === today) {
        return { date: today, studiedNew: Number(parsed.studiedNew || 0), extraNew: Number(parsed.extraNew || 0) };
      }
    }
  } catch {
    // ignore
  }
  return { date: today, studiedNew: 0, extraNew: 0 };
}

function writeDailyState(userId: string, language: string, st: DailyState): void {
  try {
    localStorage.setItem(stateKey(userId, language), JSON.stringify(st));
  } catch {
    // ignore
  }
}

export function getRemainingNewToday(userId: string, language: string, now = new Date()): number {
  const limit = getDailyNewLimit(language);
  const st = readDailyState(userId, language, now);
  return Math.max(0, limit + st.extraNew - st.studiedNew);
}

export function recordNewCardStudied(userId: string, language: string, now = new Date()): void {
  const st = readDailyState(userId, language, now);
  writeDailyState(userId, language, { ...st, studiedNew: st.studiedNew + 1 });
}

export function grantExtraNewCards(userId: string, language: string, count = 10, now = new Date()): void {
  const st = readDailyState(userId, language, now);
  writeDailyState(userId, language, { ...st, extraNew: st.extraNew + count });
}

const AUTOPLAY_KEY = "threshold_srs_autoplay";

export function getAutoplayAudio(): boolean {
  try {
    return localStorage.getItem(AUTOPLAY_KEY) === "1";
  } catch {
    return false;
  }
}

export type NewCardSort = "frequency" | "added";
const NEW_SORT_KEY = "threshold_srs_new_sort";

export function getNewCardSort(): NewCardSort {
  try {
    return localStorage.getItem(NEW_SORT_KEY) === "added" ? "added" : "frequency";
  } catch {
    return "frequency";
  }
}

export function setNewCardSort(sort: NewCardSort): void {
  try {
    localStorage.setItem(NEW_SORT_KEY, sort);
  } catch {
    // ignore
  }
}

export function setAutoplayAudio(enabled: boolean): void {
  try {
    localStorage.setItem(AUTOPLAY_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}
