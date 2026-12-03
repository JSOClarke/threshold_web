import React from "react";
import { Link } from "react-router-dom";
import type { ClozeInputMode } from "@/lib/clozeUtils";
import type { FsrsRating } from "@/lib/fsrs";
import type { FlashcardSessionStats, UserFlashcard } from "@/types/flashcard.types";
import { ClozeReviewCard } from "./ClozeReviewCard";

interface ClozeReviewDeckProps {
  loading: boolean;
  currentCard?: UserFlashcard;
  currentIndex: number;
  remainingReviews: number;
  remainingNew: number;
  stats: FlashcardSessionStats;
  language: string;
  autoplay: boolean;
  inputMode: ClozeInputMode;
  onChangeInputMode: (mode: ClozeInputMode) => void;
  onRate: (rating: FsrsRating) => void;
  onStudyExtraNew: (count?: number) => void;
}

export const ClozeReviewDeck: React.FC<ClozeReviewDeckProps> = ({
  loading,
  currentCard,
  currentIndex,
  remainingReviews,
  remainingNew,
  stats,
  language,
  autoplay,
  inputMode,
  onChangeInputMode,
  onRate,
  onStudyExtraNew,
}) => {
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-12 text-center text-xs text-slate-400">
        Loading today's cloze deck…
      </div>
    );
  }

  if (!currentCard) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center space-y-3 shadow-sm">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Cloze complete for today</h2>
        <p className="text-xs text-slate-500">
          {stats.completed > 0
            ? `Finished ${stats.completed} active cloze reviews (${Math.round((stats.correct / Math.max(stats.completed, 1)) * 100)}% recall).`
            : "All due cloze reviews and today's new active-recall cards are done."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => onStudyExtraNew(10)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-900 cursor-pointer"
          >
            Study 10 extra cloze
          </button>
          <Link to="/epub" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
            Back to Reader
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
        <span><strong className="text-slate-900">{remainingReviews}</strong> reviews</span>
        <span className="text-slate-300">·</span>
        <span><strong className="text-slate-900">{remainingNew}</strong> new cloze left today</span>
      </div>
      <ClozeReviewCard
        key={`${currentCard.canonical_id}-${currentIndex}`}
        card={currentCard}
        language={language}
        autoplay={autoplay}
        inputMode={inputMode}
        onChangeInputMode={onChangeInputMode}
        onRate={onRate}
      />
    </div>
  );
};
