import React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { MetricInfoTooltip } from "@/components/inspector/MetricInfoTooltip";
import { CLOZE_NEW_PRESETS } from "@/lib/clozeUtils";
import { DAILY_NEW_PRESETS, type NewCardSort } from "@/lib/dailyReviewBudget";

export type ReviewDeckTab = "words" | "cloze" | "output";

interface ReviewDeckToolbarProps {
  deckTab: ReviewDeckTab;
  onChangeTab: (tab: ReviewDeckTab) => void;
  wordsCount: number;
  clozeCount: number;
  dueOutputCount: number;
  autoplay: boolean;
  onToggleAutoplay: () => void;
  newSort: NewCardSort;
  onChangeNewSort: (mode: NewCardSort) => void;
  dailyNewLimit: number;
  onChangeDailyNewLimit: (n: number) => void;
  clozeNewLimit: number;
  onChangeClozeNewLimit: (n: number) => void;
}

export const ReviewDeckToolbar: React.FC<ReviewDeckToolbarProps> = ({
  deckTab, onChangeTab, wordsCount, clozeCount, dueOutputCount,
  autoplay, onToggleAutoplay, newSort, onChangeNewSort,
  dailyNewLimit, onChangeDailyNewLimit, clozeNewLimit, onChangeClozeNewLimit,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
    <div className="inline-flex items-center gap-2">
      <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-0.5 text-xs">
        {([
          ["words", `Words (${wordsCount})`],
          ["cloze", `Cloze (${clozeCount})`],
          ["output", `Output (${dueOutputCount})`],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => onChangeTab(tab)}
            className={`rounded-full px-3.5 py-1 font-medium transition cursor-pointer ${
              deckTab === tab ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <MetricInfoTooltip
        label="SRS Reviews"
        text="Powered by FSRS. Words builds passive recognition; Cloze trains active production from your highest-frequency words in real i+1 sentences."
      />
    </div>

    {(deckTab === "words" || deckTab === "cloze") && (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          onClick={onToggleAutoplay}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
            autoplay ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"
          }`}
          title="Automatically pronounce the word"
        >
          {autoplay ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
          <span>Autoplay</span>
        </button>

        {deckTab === "words" && (
          <div className="flex items-center gap-1">
            <span className="text-slate-400 mr-0.5">Order:</span>
            {(["frequency", "added"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeNewSort(mode)}
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  newSort === mode ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"
                }`}
              >
                {mode === "frequency" ? "Rank" : "Added"}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1">
          <span className="text-slate-400 mr-0.5">New/day:</span>
          {(deckTab === "words" ? DAILY_NEW_PRESETS : CLOZE_NEW_PRESETS).map((n) => {
            const active = deckTab === "words" ? dailyNewLimit === n : clozeNewLimit === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => (deckTab === "words" ? onChangeDailyNewLimit(n) : onChangeClozeNewLimit(n))}
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500 hover:text-slate-900"
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    )}
  </div>
);
