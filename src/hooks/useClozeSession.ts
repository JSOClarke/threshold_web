import { useCallback, useEffect, useRef, useState } from "react";
import { fetchDueClozeCards, submitClozeReview } from "@/api/clozeReviews.api";
import { enrichFlashcardSentence } from "@/api/flashcardEnricher";
import {
  getClozeDailyNewLimit,
  getRemainingClozeNewToday,
  grantExtraClozeNew,
  recordClozeNewStudied,
  setClozeDailyNewLimit,
} from "@/lib/clozeUtils";
import type { FsrsRating } from "@/lib/fsrs";
import type { FlashcardSessionStats, UserFlashcard } from "@/types/flashcard.types";

export function useClozeSession(userId: string, language = "es") {
  const [cards, setCards] = useState<UserFlashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dailyNewLimit, setDailyNewLimitState] = useState(() => getClozeDailyNewLimit(language));
  const [stats, setStats] = useState<FlashcardSessionStats>({
    total: 0,
    completed: 0,
    correct: 0,
    streak: 0,
    graduated: 0,
  });

  const enrichingRef = useRef<Set<string>>(new Set());

  const loadCards = useCallback(async () => {
    setLoading(true);
    enrichingRef.current.clear();
    setDailyNewLimitState(getClozeDailyNewLimit(language));
    try {
      const remainingNew = getRemainingClozeNewToday(userId, language);
      const dueCards = await fetchDueClozeCards(userId, remainingNew, language);
      setCards(dueCards);
      setCurrentIndex(0);
      setStats({ total: dueCards.length, completed: 0, correct: 0, streak: 0, graduated: 0 });

      if (dueCards[0]) {
        enrichingRef.current.add(dueCards[0].canonical_id);
        void enrichFlashcardSentence(dueCards[0], userId).then((enriched) => {
          setCards((prev) => prev.map((c, i) => (i === 0 ? enriched : c)));
        });
      }
    } finally {
      setLoading(false);
    }
  }, [userId, language]);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  useEffect(() => {
    if (!cards.length) return;
    const lookahead = 2;
    for (let i = currentIndex; i <= Math.min(currentIndex + lookahead, cards.length - 1); i++) {
      const card = cards[i];
      if (card && !card.sentence && !enrichingRef.current.has(card.canonical_id)) {
        enrichingRef.current.add(card.canonical_id);
        const cardIdx = i;
        void enrichFlashcardSentence(card, userId).then((enriched) => {
          setCards((prev) => prev.map((c, idx) => (idx === cardIdx ? enriched : c)));
        });
      }
    }
  }, [cards, currentIndex, userId]);

  const handleRateCloze = useCallback(
    async (rating: FsrsRating) => {
      const current = cards[currentIndex];
      if (!current) return;
      const isCorrect = rating >= 2;
      if (current.review_count === 0) recordClozeNewStudied(userId, language);
      const updated = await submitClozeReview(current, language, rating);
      if (rating === 1) {
        setCards((prev) => [...prev, updated]);
      }
      setStats((p) => ({
        ...p,
        completed: p.completed + 1,
        correct: p.correct + (isCorrect ? 1 : 0),
        streak: isCorrect ? p.streak + 1 : 0,
      }));
      setCurrentIndex((i) => i + 1);
    },
    [cards, currentIndex, userId, language]
  );

  const updateDailyNewLimit = useCallback(
    (nextLimit: number) => {
      setClozeDailyNewLimit(language, nextLimit);
      setDailyNewLimitState(nextLimit);
      void loadCards();
    },
    [language, loadCards]
  );

  const studyExtraNew = useCallback(
    (count = 10) => {
      grantExtraClozeNew(userId, language, count);
      void loadCards();
    },
    [userId, language, loadCards]
  );

  const remainingSlice = cards.slice(currentIndex);
  const remainingReviews = remainingSlice.filter((c) => c.review_count > 0).length;
  const remainingNew = remainingSlice.filter((c) => c.review_count === 0).length;

  return {
    cards,
    loading,
    currentIndex,
    currentCard: cards[currentIndex],
    remainingReviews,
    remainingNew,
    stats,
    dailyNewLimit,
    updateDailyNewLimit,
    studyExtraNew,
    handleRateCloze,
  };
}
