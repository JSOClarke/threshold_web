import React, { useEffect, useRef, useState } from "react";
import { Eye, HelpCircle, Keyboard, Mic, Volume2 } from "lucide-react";
import { checkClozeAnswer, splitSentenceForCloze, type ClozeCheckResult, type ClozeInputMode } from "@/lib/clozeUtils";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import { defaultFsrsState, type FsrsRating } from "@/lib/fsrs";
import { formatProficiencyLevel } from "@/lib/proficiencyScale";
import type { UserFlashcard } from "@/types/flashcard.types";
import { ClozeSentencePrompt } from "./ClozeSentencePrompt";
import { FlashcardDefinitionsList } from "./FlashcardDefinitionsList";
import { FsrsRatingButtons } from "./FsrsRatingButtons";

interface ClozeReviewCardProps {
  card: UserFlashcard; language: string; autoplay?: boolean; inputMode: ClozeInputMode;
  onChangeInputMode: (mode: ClozeInputMode) => void; onRate: (rating: FsrsRating) => void;
}

export const ClozeReviewCard: React.FC<ClozeReviewCardProps> = ({
  card, language, autoplay = false, inputMode, onChangeInputMode, onRate,
}) => {
  const [revealed, setRevealed] = useState(false);
  const [sentIdx, setSentIdx] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [typed, setTyped] = useState("");
  const [checkResult, setCheckResult] = useState<ClozeCheckResult | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const candidates = card.sentence_candidates || [];
  const active = candidates.length > 0 ? candidates[sentIdx % candidates.length] : null;
  const sentence = active?.sentence || card.sentence;
  const surface = active?.surface || card.target_surface || card.target_lemma;
  const lemma = card.target_lemma || surface;
  const isI1 = active ? active.is_i_plus_one : Boolean(card.is_i_plus_one);
  const split = sentence ? splitSentenceForCloze(sentence, surface, lemma) : null;
  const targetAnswer = split?.match || surface || lemma;
  const lang = card.language || language;

  useEffect(() => {
    setRevealed(false); setSentIdx(0); setHintLevel(0); setTyped(""); setCheckResult(null);
  }, [card.canonical_id]);
  useEffect(() => {
    if (!revealed && inputMode === "type") inputRef.current?.focus();
  }, [revealed, inputMode, card.canonical_id]);
  useEffect(() => {
    if (revealed && autoplay && targetAnswer) speakSpanish(targetAnswer, lang, 0.9);
  }, [revealed, autoplay, targetAnswer, lang]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyN" && candidates.length > 1) {
        e.preventDefault(); setSentIdx((n) => (n + 1) % candidates.length); setHintLevel(0); return;
      }
      if (!revealed && e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyH") {
        e.preventDefault(); setHintLevel((n) => Math.min(n + 1, 2)); return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!revealed && (e.code === "Space" || e.key === "Enter")) { e.preventDefault(); setRevealed(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, candidates.length]);

  const handleSubmitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (typed.trim()) setCheckResult(checkClozeAnswer(typed, [targetAnswer, surface, lemma, card.reading]));
    setRevealed(true);
  };

  const fsrsState = {
    ...defaultFsrsState(card.interval_days, card.review_count),
    stability: card.stability && card.stability > 0 ? card.stability : card.interval_days,
    difficulty: card.difficulty ?? 5.0, lapses: card.lapses ?? 0, lastReviewedAt: card.last_reviewed_at,
  };
  const promptDefs = card.definitions?.length ? card.definitions.slice(0, 2) : card.english_definition ? [card.english_definition] : [];

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          {card.target_pos && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600">{card.target_pos.toLowerCase()}</span>}
          {card.cefr && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">{formatProficiencyLevel(card.cefr, lang)}</span>}
          {card.global_rank != null && card.global_rank > 0 && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">#{card.global_rank.toLocaleString()}</span>}
          <span className="ml-0.5">{card.review_count === 0 ? "New cloze" : `Rep #${card.review_count + 1}`}</span>
        </div>
        <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-0.5 text-[11px]">
          <button type="button" onClick={() => onChangeInputMode("speak")} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition cursor-pointer ${inputMode === "speak" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>
            <Mic className="h-3 w-3" /> Speak
          </button>
          <button type="button" onClick={() => onChangeInputMode("type")} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium transition cursor-pointer ${inputMode === "type" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>
            <Keyboard className="h-3 w-3" /> Type
          </button>
        </div>
      </div>

      <ClozeSentencePrompt
        split={split} sentence={sentence} lang={lang} revealed={revealed} hintLevel={hintLevel}
        isI1={isI1} candidateCount={candidates.length} sentIdx={sentIdx} promptDefs={promptDefs}
        onNextSentence={() => { setSentIdx((n) => (n + 1) % candidates.length); setHintLevel(0); }}
      />

      {!revealed ? (
        <div className="flex flex-col items-center gap-3 border-t border-slate-100 pt-5">
          {inputMode === "type" ? (
            <form onSubmit={handleSubmitTyped} className="flex w-full max-w-md items-center gap-2">
              <input ref={inputRef} type="text" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type the missing word…" autoComplete="off" spellCheck={false} className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none" />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer">Check</button>
            </form>
          ) : (
            <p className="text-xs text-slate-400">Say the missing word out loud, then reveal</p>
          )}
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setHintLevel((n) => Math.min(n + 1, 2))} disabled={hintLevel >= 2} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-40 cursor-pointer">
              <HelpCircle className="h-3.5 w-3.5" /> Hint {hintLevel > 0 ? `(${hintLevel}/2)` : ""}
              <kbd className="rounded bg-slate-100 px-1 text-[10px] font-medium text-slate-500">Alt+H</kbd>
            </button>
            {inputMode === "speak" && (
              <button type="button" onClick={() => setRevealed(true)} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer">
                <Eye className="h-3.5 w-3.5" /> Show answer
                <kbd className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium text-white/80">Space</kbd>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5 border-t border-slate-100 pt-5">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-2xl font-semibold tracking-tight text-slate-900">{targetAnswer}</span>
                {lemma !== targetAnswer && <span className="text-xs text-slate-500">({lemma})</span>}
                {card.reading && <span className="text-xs font-medium text-slate-600">{card.reading}</span>}
                {card.ipa && <span className="text-xs text-slate-500">{card.ipa}</span>}
              </div>
              <button type="button" onClick={() => speakSpanish(targetAnswer, lang, 0.9)} aria-label="Pronounce answer" className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-slate-900 hover:text-slate-900 cursor-pointer">
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            {checkResult && (
              <div className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${checkResult === "exact" ? "bg-emerald-50 text-emerald-700" : checkResult === "close" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-700"}`}>
                {checkResult === "exact" ? `Exact match: "${typed.trim()}"` : checkResult === "close" ? `Close (check accents): "${typed.trim()}"` : `You typed "${typed.trim()}"`}
              </div>
            )}
            <FlashcardDefinitionsList definitions={card.definitions} fallback={card.english_definition} variant="full" />
          </div>
          <FsrsRatingButtons state={fsrsState} onRate={onRate} />
        </div>
      )}
    </section>
  );
};
