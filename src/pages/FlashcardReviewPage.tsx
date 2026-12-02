import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { markFlashcardWordKnown, submitFlashcardReview } from "@/api/flashcards.api";
import { fetchOutputNodeSrs, gradeOutputNodeSrs, isOutputNodeDue, type OutputNodeSrsRecord } from "@/api/outputNodes.api";
import { MonochromeWordReviewCard } from "@/components/flashcards/MonochromeWordReviewCard";
import { OutputNodesReviewDeck } from "@/components/flashcards/OutputNodesReviewDeck";
import { MetricInfoTooltip } from "@/components/inspector/MetricInfoTooltip";
import { useFlashcardSession } from "@/hooks/useFlashcardSession";
import type { FsrsRating } from "@/lib/fsrs";

interface FlashcardReviewPageProps {
  userId: string;
  activeLanguage?: string;
}

export const FlashcardReviewPage: React.FC<FlashcardReviewPageProps> = ({ userId, activeLanguage = "es" }) => {
  const { cards, setCards, loading, currentIndex, setCurrentIndex, stats, setStats, loadCards } = useFlashcardSession(userId, activeLanguage);
  const [deckTab, setDeckTab] = useState<"words" | "output">("words");
  const [outputSrs, setOutputSrs] = useState<Record<number, OutputNodeSrsRecord>>({});

  useEffect(() => { void fetchOutputNodeSrs(userId, activeLanguage).then(setOutputSrs); }, [userId, activeLanguage]);

  const dueOutputCount = useMemo(() => Object.values(outputSrs).filter((r) => isOutputNodeDue(r)).length, [outputSrs]);
  const remainingWords = Math.max(0, cards.length - currentIndex);
  const currentCard = cards[currentIndex];

  const handleRateWord = async (rating: FsrsRating) => {
    if (!currentCard) return;
    const isCorrect = rating >= 2;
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
    <div className="mx-auto max-w-3xl space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-900">
              SRS Reviews
            </h1>
            <MetricInfoTooltip
              label="SRS Reviews"
              text="Powered by FSRS. Pressing Again requeues the card at the end of this session until you pass it; Hard, Good, and Easy schedule your next review automatically."
            />
          </div>
          <p className="text-xs text-slate-500">
            Simple spaced repetition powered by FSRS — missed cards return before you finish.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setDeckTab("words")}
            className={`rounded-full px-3.5 py-1 font-medium transition cursor-pointer ${
              deckTab === "words" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Words ({remainingWords})
          </button>
          <button
            type="button"
            onClick={() => setDeckTab("output")}
            className={`rounded-full px-3.5 py-1 font-medium transition cursor-pointer ${
              deckTab === "output" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Output Nodes ({dueOutputCount})
          </button>
        </div>
      </header>

      {deckTab === "output" ? (
        <OutputNodesReviewDeck
          language={activeLanguage}
          srsMap={outputSrs}
          onRateNode={handleRateOutputNode}
        />
      ) : loading ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-12 text-center text-xs text-slate-400">
          Loading due reviews…
        </div>
      ) : !currentCard ? (
        <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center space-y-3 shadow-sm">
          <h2 className="font-serif text-2xl text-slate-900">
            {stats.completed > 0 ? "Session complete" : "All caught up"}
          </h2>
          <p className="text-xs text-slate-500">
            {stats.completed > 0
              ? `Reviewed ${stats.completed} cards (${Math.round((stats.correct / Math.max(stats.completed, 1)) * 100)}% recall).`
              : "No learning words are due right now. Mark words as Learning while reading to queue them here."}
          </p>
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => void loadCards()}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-900 cursor-pointer"
            >
              Check Again
            </button>
            <Link
              to="/epub"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Back to Reader
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Card {currentIndex + 1} of {cards.length}</span>
            <span className="font-mono">{stats.completed} done</span>
          </div>
          <MonochromeWordReviewCard
            card={currentCard}
            language={activeLanguage}
            onRate={handleRateWord}
            onMarkKnown={handleMarkKnown}
          />
        </div>
      )}
    </div>
  );
};
