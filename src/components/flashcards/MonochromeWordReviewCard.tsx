import React, { useEffect, useState } from "react";
import { Check, Eye, Volume2 } from "lucide-react";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import { defaultFsrsState, type FsrsRating } from "@/lib/fsrs";
import { formatProficiencyLevel } from "@/lib/proficiencyScale";
import type { UserFlashcard } from "@/types/flashcard.types";
import { FlashcardDefinitionsList } from "./FlashcardDefinitionsList";
import { FsrsRatingButtons } from "./FsrsRatingButtons";
import { WordSentenceBox } from "./WordSentenceBox";

interface MonochromeWordReviewCardProps {
  card: UserFlashcard;
  language: string;
  autoplay?: boolean;
  onRate: (rating: FsrsRating) => void;
  onMarkKnown: () => void;
}

function formatLastSeen(iso: string | null): string {
  if (!iso) return "New card";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "New card";
  const diffDays = Math.floor((Date.now() - dt.getTime()) / 86_400_000);
  if (diffDays <= 0) return "Last seen today";
  if (diffDays === 1) return "Last seen yesterday";
  if (diffDays < 14) return `Last seen ${diffDays}d ago`;
  return `Last seen ${dt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
}

export const MonochromeWordReviewCard: React.FC<MonochromeWordReviewCardProps> = ({
  card,
  language,
  autoplay = false,
  onRate,
  onMarkKnown,
}) => {
  const [revealed, setRevealed] = useState(false);
  const wordText = card.target_lemma || card.target_surface;

  useEffect(() => {
    setRevealed(false);
    if (autoplay && wordText) {
      speakSpanish(wordText, card.language || language, 0.9);
    }
  }, [card.canonical_id, autoplay, wordText, card.language, language]);

  useEffect(() => {
    if (revealed) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        setRevealed(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed]);

  const fsrsState = {
    ...defaultFsrsState(card.interval_days, card.review_count),
    stability: card.stability && card.stability > 0 ? card.stability : card.interval_days,
    difficulty: card.difficulty ?? 5.0,
    lapses: card.lapses ?? 0,
    lastReviewedAt: card.last_reviewed_at,
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
          {card.target_pos && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium capitalize text-slate-600">
              {card.target_pos.toLowerCase()}
            </span>
          )}
          {card.cefr && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              {formatProficiencyLevel(card.cefr, card.language || language)}
            </span>
          )}
          {card.global_rank != null && card.global_rank > 0 && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">
              #{card.global_rank.toLocaleString()}
            </span>
          )}
          <span className="ml-0.5">{formatLastSeen(card.last_reviewed_at)}</span>
          {card.source_media_title && (
            <span className="truncate max-w-[200px]">· {card.source_media_title}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onMarkKnown}
          className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-slate-900 hover:text-slate-900 cursor-pointer"
        >
          <Check className="h-3 w-3" /> Mark known
        </button>
      </div>

      <div className="py-4 text-center space-y-3">
        <div className="inline-flex items-center gap-2.5">
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900">
            {wordText}
          </h2>
          <button
            type="button"
            onClick={() => speakSpanish(wordText, card.language || language, 0.9)}
            aria-label="Pronounce word"
            className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-slate-900 hover:text-slate-900 cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        <WordSentenceBox card={card} language={language} />
      </div>

      {!revealed ? (
        <div className="flex flex-col items-center gap-2 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Show meaning</span>
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-medium text-white/80">Space</kbd>
          </button>
        </div>
      ) : (
        <div className="space-y-5 border-t border-slate-100 pt-5">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5">
            {(card.reading || card.ipa) && (
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200/70 pb-2 text-xs text-slate-500">
                {card.reading && (
                  <span className="font-medium text-slate-800">{card.reading}</span>
                )}
                {card.ipa && (
                  <span className="text-slate-500">{card.ipa}</span>
                )}
              </div>
            )}
            <FlashcardDefinitionsList
              definitions={card.definitions}
              fallback={card.english_definition}
              variant="full"
            />
          </div>
          <FsrsRatingButtons state={fsrsState} onRate={onRate} />
        </div>
      )}
    </section>
  );
};
