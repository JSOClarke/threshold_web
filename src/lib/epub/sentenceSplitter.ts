export interface SentenceSpan {
  start: number;
  end: number;
  text: string;
}

const ABBREV_RE = /(?:^|[\s([«"“—–-])(?:sr|sra|srta|dr|dra|prof|ud|uds|vd|vds|dña|sto|sta|st|etc|ej|pág|págs|cap|vol|art|núm|tel|av|avda|mr|mrs|ms|mme|mlle|mm|cf|vs|fig|no|nr|pp|ed|inc|ltd|co|jr|mt|ft|dept|est|approx|al|г|гг|т\.д|т\.п|др|пр|см|стр|ул|д|кв|им|р|руб|тыс|млн|млрд)\.$/i;
const INITIAL_RE = /(?:^|[\s([«"“—–-])\p{Lu}\.$/u;
const ELLIPSIS_END_RE = /(?:\.{2,}|…)[”"»'’)\]}」』]*\s*$/;
const LEADING_CLOSE_RE = /^[\s]*[»”"'’)\]}」』]+/;
const LOWER_START_RE = /^[\s"“«'‘([—–-]*\p{Ll}/u;
const JA_QUOTE_CONT_RE = /^[\s]*(?:と|って|など|という|と思|と言|と考|と聞|と答|と叫|と呟|と尋)/;
const DIALOGUE_TAG_RE = /^[\s]*[—–-]\s*\p{Ll}/u;
const UNCLOSED_OPEN_RE = /[¿¡]/g;
const UNCLOSED_CLOSE_RE = /[?!]/g;
const SENT_FALLBACK_RE = /[^.!?…。！？｡\n]+(?:[.!?…。！？｡]+|$)|\n+/g;

function normalizeLang(language?: string): string {
  return (language || "es").split(/[-_]/)[0].toLowerCase() || "es";
}

function hasUnclosedInverted(text: string): boolean {
  const openQ = (text.match(/¿/g) || []).length, closeQ = (text.match(/\?/g) || []).length;
  const openE = (text.match(/¡/g) || []).length, closeE = (text.match(/!/g) || []).length;
  return openQ > closeQ || openE > closeE;
}

function hasUnclosedQuote(text: string): boolean {
  const guil = (text.match(/«/g) || []).length - (text.match(/»/g) || []).length;
  const cjk1 = (text.match(/「/g) || []).length - (text.match(/」/g) || []).length;
  const cjk2 = (text.match(/『/g) || []).length - (text.match(/』/g) || []).length;
  return guil > 0 || cjk1 > 0 || cjk2 > 0;
}

function rawSegment(text: string, lang: string): Array<{ start: number; end: number }> {
  if (typeof Intl !== "undefined" && typeof (Intl as any).Segmenter === "function") {
    const seg = new (Intl as any).Segmenter(lang, { granularity: "sentence" });
    const out: Array<{ start: number; end: number }> = [];
    for (const part of seg.segment(text)) {
      out.push({ start: part.index, end: part.index + part.segment.length });
    }
    return out;
  }
  const out: Array<{ start: number; end: number }> = [];
  for (const m of text.matchAll(SENT_FALLBACK_RE)) {
    if (m.index !== undefined && m[0].length > 0) out.push({ start: m.index, end: m.index + m[0].length });
  }
  return out;
}

function shouldMerge(prevRaw: string, nextRaw: string, lang: string): boolean {
  const prev = prevRaw.trimEnd();
  const next = nextRaw.trimStart();
  if (!prev || !next) return false;
  if (/\n\s*\n/.test(prevRaw.slice(prev.length)) || /\n/.test(prevRaw.slice(prev.length))) return false;
  if (LEADING_CLOSE_RE.test(next) && !/^[»”"'’)\]}」』]*\s*$/.test(prev)) {
    const afterClose = next.replace(LEADING_CLOSE_RE, "").trimStart();
    if (!afterClose) return true;
  }
  if (ABBREV_RE.test(prev) || INITIAL_RE.test(prev)) return true;
  if (hasUnclosedInverted(prev)) return true;
  if (ELLIPSIS_END_RE.test(prev) && (LOWER_START_RE.test(next) || /^[,;:]/.test(next) || hasUnclosedQuote(prev))) return true;
  if (DIALOGUE_TAG_RE.test(next)) return true;
  if (lang === "ja" && /[」』]$/.test(prev) && JA_QUOTE_CONT_RE.test(next)) return true;
  if (/[.!?]$/.test(prev) && LOWER_START_RE.test(next) && hasUnclosedQuote(prev)) return true;
  return false;
}

function splitOnEllipsisUpper(span: { start: number; end: number }, fullText: string): Array<{ start: number; end: number }> {
  const chunk = fullText.slice(span.start, span.end);
  const re = /(…|\.{3})\s+(?=[¿¡«"“—–-]?\p{Lu})/gu;
  const parts: Array<{ start: number; end: number }> = [];
  let last = 0;
  for (const m of chunk.matchAll(re)) {
    const cut = (m.index ?? 0) + m[1].length;
    const prefix = chunk.slice(last, cut);
    if (hasUnclosedInverted(prefix) || hasUnclosedQuote(prefix)) continue;
    parts.push({ start: span.start + last, end: span.start + cut });
    last = cut;
  }
  if (parts.length === 0) return [span];
  parts.push({ start: span.start + last, end: span.end });
  return parts;
}

export function splitSentenceSpans(text: string, language?: string): SentenceSpan[] {
  if (!text) return [];
  const lang = normalizeLang(language);
  const base = rawSegment(text, lang).flatMap((s) => splitOnEllipsisUpper(s, text));
  const merged: Array<{ start: number; end: number }> = [];

  for (const seg of base) {
    if (!merged.length) { merged.push({ ...seg }); continue; }
    const prev = merged[merged.length - 1];
    const prevRaw = text.slice(prev.start, prev.end);
    const nextRaw = text.slice(seg.start, seg.end);
    const leadClose = nextRaw.match(LEADING_CLOSE_RE);
    if (leadClose && leadClose[0].length < nextRaw.length && !/\n/.test(prevRaw.slice(prevRaw.trimEnd().length))) {
      const shift = leadClose[0].length;
      prev.end = seg.start + shift;
      const remStart = seg.start + shift;
      if (remStart < seg.end) merged.push({ start: remStart, end: seg.end });
      continue;
    }
    if (shouldMerge(prevRaw, nextRaw, lang)) prev.end = seg.end;
    else merged.push({ ...seg });
  }

  return merged
    .map(({ start, end }) => {
      const slice = text.slice(start, end);
      const trimStart = start + (slice.length - slice.trimStart().length);
      const trimEnd = end - (slice.length - slice.trimEnd().length);
      return { start: trimStart, end: trimEnd, text: text.slice(trimStart, trimEnd) };
    })
    .filter((s) => s.text.length > 0 && (UNCLOSED_OPEN_RE.test(s.text) || UNCLOSED_CLOSE_RE.test(s.text) || s.text.length > 0));
}

export function extractSentenceAround(text: string, start: number, end: number, language?: string): string {
  if (!text) return "";
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  const spans = splitSentenceSpans(text, language);
  const hit = spans.find((sp) => s >= sp.start && s < sp.end) || spans.find((sp) => e > sp.start && e <= sp.end);
  return hit ? hit.text : text.trim();
}

export function groupTokensBySentence<T extends { start: number; end: number }>(
  text: string,
  tokens: T[],
  language?: string
): number[][] {
  if (!tokens.length) return [];
  const spans = splitSentenceSpans(text, language);
  if (!spans.length) return [tokens.map((_, i) => i)];
  const buckets: number[][] = spans.map(() => []);
  let spIdx = 0;
  for (let i = 0; i < tokens.length; i++) {
    const mid = Math.floor((tokens[i].start + Math.max(tokens[i].start, tokens[i].end - 1)) / 2);
    while (spIdx + 1 < spans.length && mid >= spans[spIdx + 1].start) spIdx++;
    buckets[spIdx].push(i);
  }
  return buckets.filter((b) => b.length > 0);
}
