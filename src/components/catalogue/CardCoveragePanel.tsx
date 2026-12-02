import React from "react";
import { MetricInfoTooltip } from "@/components/inspector/MetricInfoTooltip";
import {
  getReadingFlowBarColor,
  getVocabMasteryBarColor,
  READING_FLOW_TOOLTIP,
  VOCAB_MASTERY_TOOLTIP,
} from "@/lib/coverageMetrics";
import { formatLearningDelta } from "@/lib/formatters";
import type { MediaCatalogItem } from "@/types/media.types";
import { CoverageGate } from "@/components/ui/CoverageGate";

interface CardCoveragePanelProps {
  item: MediaCatalogItem;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
}

interface CoverageBarProps {
  label: string;
  tooltip: string;
  pct: number;
  learnPct: number;
  barColorClass: string;
}

const CoverageBar: React.FC<CoverageBarProps> = ({ label, tooltip, pct, learnPct, barColorClass }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="inline-flex items-center gap-1 font-medium text-slate-600">
        {label}
        <MetricInfoTooltip label={label} text={tooltip} />
      </span>
      <span className="font-semibold tabular-nums text-slate-900">
        {Math.round(pct)}% known
        {learnPct > 0 ? <span className="text-sky-700"> ({formatLearningDelta(learnPct)})</span> : ""}
      </span>
    </div>
    <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={`h-full ${barColorClass} transition-all duration-300 ${learnPct > 0 ? "" : "rounded-r-full"}`}
        style={{ width: `${Math.min(100, pct)}%` }}
      />
      {learnPct > 0 && (
        <div
          className="h-full rounded-r-full bg-sky-400 transition-all duration-300"
          style={{ width: `${Math.min(100 - pct, Math.max(learnPct, 2))}%` }}
        />
      )}
    </div>
  </div>
);

/** Side-by-side Reading Flow and Vocab Mastery bars on catalogue cards; gated when signed out. */
export const CardCoveragePanel: React.FC<CardCoveragePanelProps> = ({
  item,
  isAuthenticated,
  onRequireAuth,
}) => {
  const flowPct =
    item.comprehension?.text_coverage_percentage ??
    item.comprehension?.comprehension_percentage ??
    0;
  const learnFlowPct = item.comprehension?.learning_text_coverage_percentage ?? 0;
  const vocabPct = item.comprehension?.comprehension_percentage ?? 0;
  const learnVocabPct = item.comprehension?.learning_percentage ?? 0;

  if (!isAuthenticated) {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-600">Reading Flow &amp; Vocab Mastery</span>
          <span className="text-slate-400">Sign in to view</span>
        </div>
        <CoverageGate onSignIn={onRequireAuth} label="Sign in to see reading flow" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
      <CoverageBar
        label="Reading Flow"
        tooltip={READING_FLOW_TOOLTIP}
        pct={flowPct}
        learnPct={learnFlowPct}
        barColorClass={getReadingFlowBarColor(flowPct)}
      />
      <CoverageBar
        label="Vocab Mastery"
        tooltip={VOCAB_MASTERY_TOOLTIP}
        pct={vocabPct}
        learnPct={learnVocabPct}
        barColorClass={getVocabMasteryBarColor(vocabPct)}
      />
    </div>
  );
};
