import React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { KnownWordsView } from "@/components/views/KnownWordsView";
import { SignInNotice } from "@/components/views/SignInNotice";
import { CataloguePage } from "@/pages/CataloguePage";
import { DictionaryPage } from "@/pages/DictionaryPage";
import { InspectorPage } from "@/pages/InspectorPage";
import { LandingPage } from "@/pages/LandingPage";
import { EpubReaderPage } from "@/pages/EpubReaderPage";
import { GrammarPage } from "@/pages/GrammarPage";
import { OutputNodesPage } from "@/pages/OutputNodesPage";
import { AdminImportPage } from "@/pages/AdminImportPage";
import { FlashcardReviewPage } from "@/pages/FlashcardReviewPage";
import { WorkPage } from "@/pages/WorkPage";
import type { MediaCatalogItem } from "@/types/media.types";
import type { UserProfile, UserVocabStatus } from "@/types/vocabulary.types";

interface AppRoutesProps {
  user: UserProfile | null;
  activeLanguage?: string;
  items: MediaCatalogItem[];
  catalogueLoading: boolean;
  statusMap: Record<string, UserVocabStatus>;
  knownCount: number;
  sharedCataloguePageProps: any;
  onRequireAuth: () => void;
  onSetWordStatus: (canonicalId: string, status: UserVocabStatus | null) => void;
  onBubbleBookWordToggle: (mediaId: string, freq: number, newStatus: UserVocabStatus | null, oldStatus?: UserVocabStatus) => void;
  onRecordHistory: (mediaId: string) => void;
  onReloadAfterPacks: () => Promise<void>;
}

export const AppRoutes: React.FC<AppRoutesProps> = ({
  user,
  activeLanguage = "es",
  items,
  catalogueLoading,
  statusMap,
  knownCount,
  sharedCataloguePageProps,
  onRequireAuth,
  onSetWordStatus,
  onBubbleBookWordToggle,
  onRecordHistory,
  onReloadAfterPacks,
}) => {
  return (
    <Routes>
      <Route path="/" element={<LandingPage isAuthenticated={Boolean(user)} onRequireAuth={onRequireAuth} />} />
      <Route path="/catalogue" element={<CataloguePage mode="catalogue" {...sharedCataloguePageProps} />} />
      <Route path="/epub" element={<EpubReaderPage user={user} userId={user?.id} activeLanguage={activeLanguage} statusMap={statusMap} onSetWordStatus={onSetWordStatus} onRequireAuth={onRequireAuth} />} />
      <Route path="/epub/:bookId" element={<EpubReaderPage user={user} userId={user?.id} activeLanguage={activeLanguage} statusMap={statusMap} onSetWordStatus={onSetWordStatus} onRequireAuth={onRequireAuth} />} />
      <Route path="/output" element={<OutputNodesPage userId={user?.id} activeLanguage={activeLanguage} />} />
      <Route path="/grammar" element={<GrammarPage activeLanguage={activeLanguage} />} />
      <Route path="/guide" element={<Navigate to="/" replace />} />
      <Route path="/saved" element={<CataloguePage mode="saved" {...sharedCataloguePageProps} />} />
      <Route
        path="/dictionary"
        element={
          <DictionaryPage
            activeLanguage={activeLanguage}
            userId={user?.id}
            statusMap={statusMap}
            onRequireAuth={onRequireAuth}
            onSetWordStatus={onSetWordStatus}
          />
        }
      />
      <Route path="/history" element={<Navigate to="/" replace />} />
      <Route
        path="/known-words"
        element={
          user ? (
            <KnownWordsView
              userId={user.id}
              activeLanguage={activeLanguage}
              statusMap={statusMap}
              knownCount={knownCount}
              onSetWordStatus={onSetWordStatus}
              onReloadVocabulary={onReloadAfterPacks}
            />
          ) : (
            <SignInNotice
              title="Vocabulary Ledger"
              message="Sign in to see the words you've marked as known or learning."
              onSignIn={onRequireAuth}
            />
          )
        }
      />
      <Route
        path="/reviews"
        element={
          user ? (
            <FlashcardReviewPage userId={user.id} activeLanguage={activeLanguage} />
          ) : (
            <SignInNotice
              title="Cloze Flashcards"
              message="Sign in to practice your due flashcards and spaced repetition queue."
              onSignIn={onRequireAuth}
            />
          )
        }
      />
      <Route
        path="/media/:mediaId"
        element={
          <InspectorPage
            items={items}
            catalogueLoading={catalogueLoading}
            userId={user?.id}
            statusMap={statusMap}
            onRecordHistory={onRecordHistory}
            onRequireAuth={onRequireAuth}
            onSetWordStatus={onSetWordStatus}
            onBubbleBookWordToggle={onBubbleBookWordToggle}
          />
        }
      />
      <Route
        path="/work/:workId"
        element={
          <WorkPage
            items={items}
            loading={catalogueLoading}
            isAuthenticated={Boolean(user)}
            onRequireAuth={onRequireAuth}
          />
        }
      />
      <Route
        path="/admin/imports"
        element={
          user ? (
            <AdminImportPage />
          ) : (
            <SignInNotice
              title="Import Workbench"
              message="Sign in to stage and audit book imports."
              onSignIn={onRequireAuth}
            />
          )
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
