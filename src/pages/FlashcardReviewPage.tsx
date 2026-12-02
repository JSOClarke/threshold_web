import React, { useEffect, useMemo, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Link } from "react-router-dom";
import { markFlashcardWordKnown, submitFlashcardReview } from "@/api/flashcards.api";
import { fetchOutputNodeSrs, gradeOutputNodeSrs, isOutputNodeDue, type OutputNodeSrsRecord } from "@/api/outputNodes.api";
import { MonochromeWordReviewCard } from "@/components/flashcards/MonochromeWordReviewCard";
import { OutputNodesReviewDeck } from "@/components/flashcards/OutputNodesReviewDeck";
import { MetricInfoTooltip } from "@/components/inspector/MetricInfoTooltip";
import { useFlashcardSession } from "@/hooks/useFlashcardSession";
import { DAILY_NEW_PRESETS, getAutoplayAudio, recordNewCardStudied, setAutoplayAudio } from "@/lib/dailyReviewBudget";
import type { FsrsRating } from "@/lib/fsrs";

interface FlashcardReviewPageProps {
  userId: string;
  activeLanguage?: string;
}

export const FlashcardReviewPage: React.FC<FlashcardReviewPageProps> = ({ userId, activeLanguage = "es" }) => {
  const {
    cards, setCards, loading, currentIndex, setCurrentIndex, stats, setStats,
    dailyNewLimit, updateDailyNewLimit, newSort, updateNewSort, studyExtraNew,
  } = useFlashcardSession(userId, activeLanguage);
  const [deckTab, setDeckTab] = useState<"words" | "output">("words");
  const [autoplay, setAutoplay] = useState(() => getAutoplayAudio());
  const [outputSrs, setOutputSrs] = useState<Record<number, OutputNodeSrsRecord>>({});

  const toggleAutoplay = () => setAutoplay((prev) => { setAutoplayAudio(!prev); return !prev; });

  useEffect(() => { void fetchOutputNodeSrs(userId, activeLanguage).then(setOutputSrs); }, [userId, activeLanguage]);

  const dueOutputCount = useMemo(() => Object.values(outputSrs).filter((r) => isOutputNodeDue(r)).length, [outputSrs]);
  const remainingSlice = cards.slice(currentIndex);
  const remainingReviews = remainingSlice.filter((c) => c.review_count > 0).length;
  const remainingNew = remainingSlice.filter((c) => c.review_count === 0).length;
  const currentCard = cards[currentIndex];

  const handleRateWord = async (rating: FsrsRating) => {
    if (!currentCard) return;
    const isCorrect = rating >= 2;
    if (currentCard.review_count === 0) recordNewCardStudied(userId, activeLanguage);
    const updated = await submitFlashcardReview(currentCard, rating);
    if (rating === 1) {
      setCards((prev) => [...prev, updated]);
    } else {
      window.dispatchEvent(new CustomEvent("flashcard-reviewed"));
    }
    setStats((p) => ({ ...p, completed: p.completed + 1, correct: p.correct + (isCorrect ? 1 : 0), streak: isCorrect ? p.streak + 1 : 0 }));
    setCurrentIndex((i) => i + 1);
  };

  const handleMarkKnown = async () => {
    if (!currentCard) return;
    if (currentCard.review_count === 0) recordNewCardStudied(userId, activeLanguage);
    await markFlashcardWordKnown(userId, currentCard.canonical_id);
    window.dispatchEvent(new CustomEvent("flashcard-reviewed"));
    setStats((p) => ({ ...p, completed: p.completed + 1, graduated: p.graduated + 1 }));
    setCurrentIndex((i) => i + 1);
  };

  const handleRateOutputNode = async (nodeId: number, nodeSlug: string, rating: FsrsRating) => {
    const updated = await gradeOutputNodeSrs(userId, activeLanguage, nodeId, nodeSlug, outputSrs[nodeId], rating);
    setOutputSrs((prev) => ({ ...prev, [nodeId]: updated }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div className="inline-flex items-center gap-2">
          <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-0.5 text-xs">
            {(["words", "output"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setDeckTab(tab)}
                className={`rounded-full px-3.5 py-1 font-medium transition cursor-pointer ${
                  deckTab === tab ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab === "words" ? `Words (${remainingReviews + remainingNew})` : `Output Nodes (${dueOutputCount})`}
              </button>
            ))}
          </div>
          <MetricInfoTooltip
            label="SRS Reviews"
            text="Powered by FSRS. Pressing Again requeues the card at the back of this session until you pass it; Hard, Good, and Easy schedule your next review automatically."
          />
        </div>

        {deckTab === "words" && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={toggleAutoplay}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                autoplay ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"
              }`}
              title="Automatically pronounce the word when a card appears"
            >
              {autoplay ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
              <span>Autoplay</span>
            </button>
            <div className="flex items-center gap-1">
              <span className="text-slate-400 mr-0.5">Order:</span>
              {(["frequency", "added"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => updateNewSort(mode)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                    newSort === mode ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {mode === "frequency" ? "Rank" : "Added"}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <span className="text-slate-400 mr-0.5">New/day:</span>
              {DAILY_NEW_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateDailyNewLimit(n)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                    dailyNewLimit === n ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {deckTab === "output" ? (
        <OutputNodesReviewDeck language={activeLanguage} srsMap={outputSrs} onRateNode={handleRateOutputNode} />
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-12 text-center text-xs text-slate-400">
          Loading today's deck…
        </div>
      ) : !currentCard ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center space-y-3 shadow-sm">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Done for today</h2>
          <p className="text-xs text-slate-500">
            {stats.completed > 0
              ? `Finished ${stats.completed} reviews (${Math.round((stats.correct / Math.max(stats.completed, 1)) * 100)}% recall). Come back tomorrow for your next daily deck.`
              : "All due reviews and today's new cards are finished. Come back tomorrow!"}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => studyExtraNew(10)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-900 cursor-pointer"
            >
              Study 10 extra new
            </button>
            <Link to="/epub" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
              Back to Reader
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span><strong className="text-slate-900">{remainingReviews}</strong> reviews</span>
            <span className="text-slate-300">·</span>
            <span><strong className="text-slate-900">{remainingNew}</strong> new left today</span>
          </div>
          <MonochromeWordReviewCard key={`${currentCard.canonical_id}-${currentIndex}`} card={currentCard} language={activeLanguage} autoplay={autoplay} onRate={handleRateWord} onMarkKnown={handleMarkKnown} />
        </div>
      )}
    </div>
  );
};
