import React, { useMemo, useRef } from "react";
import { computeComprehensionHints } from "@/lib/epub/comprehensionHints";
import { computeIPlusOneMap, getTokenHighlightClass, I1_SENTENCE_WASH_CLS } from "@/lib/epub/epubHighlightUtils";
import { buildFuriganaSegments } from "@/lib/epub/furiganaUtils";
import { useHintTierLayout } from "@/lib/epub/hintLayout";
import type { EpubHighlightMode, EpubTheme, ParsedBlockResult, ParsedToken, SelectedWordContext } from "@/types/epubReader.types";
import type { UserVocabStatus } from "@/types/vocabulary.types";

interface EpubParagraphBlockProps {
  rawText: string;
  parsed?: ParsedBlockResult;
  statusMap: Record<string, UserVocabStatus>;
  highlightMode: EpubHighlightMode;
  showIPlusOneWash?: boolean;
  comprehensionTarget?: number;
  theme?: EpubTheme;
  showFurigana?: boolean;
  selectedWordStart?: number | null;
  onSelectWord: (ctx: SelectedWordContext) => void;
  onOpenWheel?: (ctx: SelectedWordContext, point: { x: number; y: number }) => void;
}

const SENTENCE_END_RE = /[.!?…。！？｡\n]/;
const SENTENCE_OPEN_RE = /[¡¿]/;
const CLOSING_QUOTE_RE = /[」』”»"')）\]】]/;

function extractSentence(text: string, start: number, end: number): string {
  const s = Math.max(0, Math.min(start, text.length));
  const e = Math.max(s, Math.min(end, text.length));
  let left = s;
  while (left > 0 && !SENTENCE_END_RE.test(text[left - 1]) && !SENTENCE_OPEN_RE.test(text[left])) left--;
  while (left < s && CLOSING_QUOTE_RE.test(text[left])) left++;
  let right = e;
  while (right < text.length && !SENTENCE_END_RE.test(text[right])) right++;
  while (right < text.length && SENTENCE_END_RE.test(text[right]) && text[right] !== "\n") right++;
  while (right < text.length && CLOSING_QUOTE_RE.test(text[right])) right++;
  return text.slice(left, right).trim() || text;
}

export const EpubParagraphBlock: React.FC<EpubParagraphBlockProps> = ({
  rawText, parsed, statusMap, highlightMode, showIPlusOneWash = true, comprehensionTarget = 0, theme = "light", showFurigana = true, selectedWordStart, onSelectWord, onOpenWheel,
}) => {
  const pRef = useRef<HTMLParagraphElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef<{ x: number; y: number } | null>(null);
  const holdFiredRef = useRef(false);

  const i1Data = useMemo(
    () => (parsed ? computeIPlusOneMap(parsed, statusMap) : { tokenMap: new Map(), sentenceRanges: [] }),
    [parsed, statusMap]
  );
  const hintMap = useMemo(
    () => (parsed && comprehensionTarget > 0 ? computeComprehensionHints(parsed.tokens || [], statusMap, comprehensionTarget) : new Map<number, string>()),
    [parsed, statusMap, comprehensionTarget]
  );
  useHintTierLayout(pRef, hintMap.size);

  const lineCls = comprehensionTarget > 0 ? "leading-[1.85]" : "leading-relaxed";

  if (!parsed || !parsed.tokens?.length) {
    return <p className={`mb-4 ${lineCls}`}>{rawText}</p>;
  }

  const buildCtx = (el: HTMLElement, tok: ParsedToken, i1: { isTarget: boolean; targetSurface: string } | null): SelectedWordContext => {
    const r = el.getBoundingClientRect();
    const sentence = extractSentence(parsed.text, tok.start, tok.end);
    const phrases = (parsed.phrases || []).filter((p) => p.char_start <= tok.start && tok.end <= p.char_end);
    return { token: tok, sentence, phrases, iPlusOne: i1, anchorRect: { top: r.top, left: r.left, bottom: r.bottom, width: r.width } };
  };

  const clearHold = () => {
    if (holdTimerRef.current !== null) { window.clearTimeout(holdTimerRef.current); holdTimerRef.current = null; }
  };

  const inI1Range = (s: number, e: number) => showIPlusOneWash && highlightMode !== "off" && i1Data.sentenceRanges.some((r) => s >= r.start && e <= r.end);
  const parts: React.ReactNode[] = [];
  let cursor = 0;

  parsed.tokens.forEach((tok, idx) => {
    const start = Math.max(cursor, tok.start);
    const end = Math.max(start, tok.end);
    if (start > cursor) {
      parts.push(<span key={`g-${idx}`} className={inI1Range(cursor, start) ? I1_SENTENCE_WASH_CLS : undefined}>{parsed.text.slice(cursor, start)}</span>);
    }
    const surface = parsed.text.slice(start, end) || tok.surface;
    const cid = tok.canonical?.canonical_id || tok.canonical?.id;
    const status = (cid ? statusMap[cid] : undefined) || tok.user_status || null;
    const isInteractive = Boolean(tok.is_word !== false && !tok.is_punct && (tok.canonical || /\p{L}/u.test(surface)));
    const inPhrase = (parsed.phrases || []).some((p) => p.char_start <= start && end <= p.char_end);
    const i1 = i1Data.tokenMap.get(idx) || null;

    if (!isInteractive) {
      parts.push(<span key={`t-${idx}`} className={showIPlusOneWash && i1 && highlightMode !== "off" ? I1_SENTENCE_WASH_CLS : undefined}>{surface}</span>);
    } else {
      const cls = getTokenHighlightClass(tok, status, highlightMode, selectedWordStart === tok.start, inPhrase, i1, showIPlusOneWash, theme);
      parts.push(
        <span
          key={`t-${idx}`} role="button" tabIndex={0}
          style={{ WebkitTouchCallout: "none" }}
          onClick={(e) => {
            e.stopPropagation();
            if (holdFiredRef.current) { holdFiredRef.current = false; return; }
            onSelectWord(buildCtx(e.currentTarget, tok, i1));
          }}
          onContextMenu={(e) => {
            if (!onOpenWheel) return;
            e.preventDefault(); e.stopPropagation();
            onOpenWheel(buildCtx(e.currentTarget, tok, i1), { x: e.clientX, y: e.clientY });
          }}
          onTouchStart={(e) => {
            if (!onOpenWheel || e.touches.length !== 1) return;
            const t = e.touches[0];
            const el = e.currentTarget;
            holdFiredRef.current = false;
            holdStartRef.current = { x: t.clientX, y: t.clientY };
            clearHold();
            holdTimerRef.current = window.setTimeout(() => {
              holdFiredRef.current = true;
              navigator.vibrate?.(12);
              onOpenWheel(buildCtx(el, tok, i1), { x: t.clientX, y: t.clientY });
            }, 380);
          }}
          onTouchMove={(e) => {
            const t = e.touches[0];
            const s = holdStartRef.current;
            if (t && s && (Math.abs(t.clientX - s.x) > 10 || Math.abs(t.clientY - s.y) > 10)) clearHold();
          }}
          onTouchEnd={clearHold}
          onTouchCancel={clearHold}
          className={`relative cursor-pointer select-none transition-colors ${cls}`}
        >{(() => {
          const segs = showFurigana ? buildFuriganaSegments(surface, tok.reading || tok.canonical?.reading, tok.canonical?.lemma || tok.lemma) : null;
          const baseContent = segs
            ? segs.map((seg, si) => seg.ruby ? <ruby key={si}>{seg.base}<rt className="text-[0.55em] font-normal select-none opacity-75">{seg.ruby}</rt></ruby> : seg.base)
            : surface;
          const hint = hintMap.get(idx);
          if (!hint) return baseContent;
          const hasFurigana = Boolean(segs?.some((s) => s.ruby));
          return (
            <>{baseContent}<span data-hint-overlay="" aria-hidden="true" className={`pointer-events-none select-none absolute left-1/2 whitespace-nowrap text-[0.52em] font-sans font-normal leading-none opacity-75 ${hasFurigana ? "bottom-[calc(100%+0.65em)]" : "bottom-full mb-[1px]"}`}>{hint}</span></>
          );
        })()}</span>
      );
    }
    cursor = end;
  });

  if (cursor < parsed.text.length) parts.push(<span key="tail">{parsed.text.slice(cursor)}</span>);
  return <p ref={pRef} className={`mb-4 ${lineCls}`}>{parts}</p>;
};
