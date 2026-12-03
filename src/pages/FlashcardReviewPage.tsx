import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { markFlashcardWordKnown, submitFlashcardReview } from "@/api/flashcards.api";
import { fetchOutputNodeSrs, gradeOutputNodeSrs, isOutputNodeDue, type OutputNodeSrsRecord } from "@/api/outputNodes.api";
import { ClozeReviewDeck } from "@/components/flashcards/ClozeReviewDeck";
import { MonochromeWordReviewCard } from "@/components/flashcards/MonochromeWordReviewCard";
import { OutputNodesReviewDeck } from "@/components/flashcards/OutputNodesReviewDeck";
import { ReviewDeckToolbar, type ReviewDeckTab } from "@/components/flashcards/ReviewDeckToolbar";
import { useClozeSession } from "@/hooks/useClozeSession";
import { useFlashcardSession } from "@/hooks/useFlashcardSession";
import { getClozeInputMode, setClozeInputMode, type ClozeInputMode } from "@/lib/clozeUtils";
import { getAutoplayAudio, recordNewCardStudied, setAutoplayAudio } from "@/lib/dailyReviewBudget";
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
  const cloze = useClozeSession(userId, activeLanguage);
  const [deckTab, setDeckTab] = useState<ReviewDeckTab>("words");
  const [autoplay, setAutoplay] = useState(() => getAutoplayAudio());
  const [clozeInputMode, setClozeInputModeState] = useState<ClozeInputMode>(() => getClozeInputMode());
  const [outputSrs, setOutputSrs] = useState<Record<number, OutputNodeSrsRecord>>({});

  const toggleAutoplay = () => setAutoplay((prev) => { setAutoplayAudio(!prev); return !prev; });
  const handleChangeClozeInputMode = (mode: ClozeInputMode) => {
    setClozeInputMode(mode);
    setClozeInputModeState(mode);
  };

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
      <ReviewDeckToolbar
        deckTab={deckTab}
        onChangeTab={setDeckTab}
        wordsCount={remainingReviews + remainingNew}
        clozeCount={cloze.remainingReviews + cloze.remainingNew}
        dueOutputCount={dueOutputCount}
        autoplay={autoplay}
        onToggleAutoplay={toggleAutoplay}
        newSort={newSort}
        onChangeNewSort={updateNewSort}
        dailyNewLimit={dailyNewLimit}
        onChangeDailyNewLimit={updateDailyNewLimit}
        clozeNewLimit={cloze.dailyNewLimit}
        onChangeClozeNewLimit={cloze.updateDailyNewLimit}
      />

      {deckTab === "output" ? (
        <OutputNodesReviewDeck language={activeLanguage} srsMap={outputSrs} onRateNode={handleRateOutputNode} />
      ) : deckTab === "cloze" ? (
        <ClozeReviewDeck
          loading={cloze.loading}
          currentCard={cloze.currentCard}
          currentIndex={cloze.currentIndex}
          remainingReviews={cloze.remainingReviews}
          remainingNew={cloze.remainingNew}
          stats={cloze.stats}
          language={activeLanguage}
          autoplay={autoplay}
          inputMode={clozeInputMode}
          onChangeInputMode={handleChangeClozeInputMode}
          onRate={cloze.handleRateCloze}
          onStudyExtraNew={cloze.studyExtraNew}
        />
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
