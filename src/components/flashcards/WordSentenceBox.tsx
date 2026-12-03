import React, { useEffect, useState } from "react";
import { RefreshCw, Volume2 } from "lucide-react";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import type { UserFlashcard } from "@/types/flashcard.types";

interface WordSentenceBoxProps {
  card: UserFlashcard;
  language: string;
}

function renderHighlighted(sentence: string, target: string): React.ReactNode {
  const clean = target.trim();
  if (!clean) return sentence;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = sentence.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === clean.toLowerCase() ? (
      <mark key={i} className="rounded bg-slate-200/80 px-1 py-0.5 font-semibold text-slate-950">
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

export const WordSentenceBox: React.FC<WordSentenceBoxProps> = ({ card, language }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [card.canonical_id]);

  const candidates = card.sentence_candidates || [];
  useEffect(() => {
    if (candidates.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setIdx((n) => (n + 1) % candidates.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [candidates.length]);
  const active = candidates.length > 0 ? candidates[idx % candidates.length] : null;
  const sentence = active?.sentence || card.sentence;
  const surface = active?.surface || card.target_surface || card.target_lemma;
  const isI1 = active ? active.is_i_plus_one : Boolean(card.is_i_plus_one);

  if (!sentence) return null;

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-left space-y-2">
      <p className="text-sm sm:text-base leading-relaxed text-slate-700 text-center">
        {renderHighlighted(sentence, surface)}
      </p>
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          {isI1 && (
            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-medium text-slate-600">
              i+1
            </span>
          )}
          <button
            type="button"
            onClick={() => speakSpanish(sentence, card.language || language, 0.95)}
            className="inline-flex items-center gap-1 hover:text-slate-700 transition cursor-pointer"
            title="Listen to sentence"
          >
            <Volume2 className="h-3 w-3" /> Listen
          </button>
        </div>
        {candidates.length > 1 && (
          <button
            type="button"
            onClick={() => setIdx((n) => (n + 1) % candidates.length)}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-600 transition hover:border-slate-900 hover:text-slate-900 cursor-pointer"
          >
            <RefreshCw className="h-2.5 w-2.5" />
            <span>Next sentence ({(idx % candidates.length) + 1}/{candidates.length})</span>
            <kbd className="rounded bg-slate-100 px-1 text-[10px] font-medium text-slate-500">N</kbd>
          </button>
        )}
      </div>
    </div>
  );
};
