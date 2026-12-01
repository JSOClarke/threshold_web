export interface FuriganaSegment {
  base: string;
  ruby?: string;
}

const KANJI_RE = /[\u4E00-\u9FFF\u3400-\u4DBF\u3005]/;
const KANA_RE = /^[\u3041-\u3096\u30A1-\u30F6ー]+$/;
const TRAILING_KANA_RE = /([\u3041-\u3096\u30A1-\u30F6ー]+)$/;

export function toHiragana(s: string): string {
  return s.replace(/[\u30A1-\u30F6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

export function cleanKanaReading(raw?: string | null): string {
  if (!raw) return "";
  return toHiragana(raw.trim().replace(/^(?:Pinyin|Hiragana|Katakana|Kana|Romaji|IPA):\s*/i, "").trim());
}

function alignRuns(surface: string, hiraReading: string): FuriganaSegment[] | null {
  // Split surface into alternating kanji and non-kanji runs
  const runs: Array<{ text: string; isKanji: boolean }> = [];
  for (const ch of surface) {
    const isK = KANJI_RE.test(ch);
    const last = runs[runs.length - 1];
    if (last && last.isKanji === isK) last.text += ch;
    else runs.push({ text: ch, isKanji: isK });
  }
  if (!runs.some((r) => r.isKanji)) return null;

  // Build regex where each kanji run captures (.+?) and each kana run matches literally
  let pattern = "^";
  for (const r of runs) {
    if (r.isKanji) pattern += "(.+?)";
    else pattern += toHiragana(r.text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  pattern += "$";
  const m = new RegExp(pattern).exec(hiraReading);
  if (!m) return null;

  const segs: FuriganaSegment[] = [];
  let g = 1;
  for (const r of runs) {
    if (r.isKanji) segs.push({ base: r.text, ruby: m[g++] });
    else segs.push({ base: r.text });
  }
  return segs;
}

/**
 * Splits a Japanese surface token into okurigana-aligned `<ruby>` segments.
 * Handles both surface readings (`たべられなかった`) and dictionary/lemma readings (`たべる`).
 */
export function buildFuriganaSegments(
  surface: string,
  rawReading?: string | null,
  lemma?: string | null
): FuriganaSegment[] | null {
  if (!surface || !KANJI_RE.test(surface)) return null;
  const hira = cleanKanaReading(rawReading);
  if (!hira || !KANA_RE.test(hira)) return null;

  const direct = alignRuns(surface, hira);
  if (direct) return direct;

  // Conjugated form with dictionary reading: e.g. surface="迷った", lemma="迷う", reading="まよう"
  if (lemma && KANJI_RE.test(lemma)) {
    const surfTail = TRAILING_KANA_RE.exec(surface)?.[1] || "";
    const lemTail = TRAILING_KANA_RE.exec(lemma)?.[1] || "";
    const surfStem = surfTail ? surface.slice(0, -surfTail.length) : surface;
    const lemStem = lemTail ? lemma.slice(0, -lemTail.length) : lemma;
    const hiraLemTail = toHiragana(lemTail);
    if (surfStem && surfStem === lemStem && hiraLemTail && hira.endsWith(hiraLemTail)) {
      const stemReading = hira.slice(0, -hiraLemTail.length);
      if (stemReading) {
        const stemSegs = alignRuns(surfStem, stemReading) || [{ base: surfStem, ruby: stemReading }];
        return surfTail ? [...stemSegs, { base: surfTail }] : stemSegs;
      }
    }
  }

  return [{ base: surface, ruby: hira }];
}
