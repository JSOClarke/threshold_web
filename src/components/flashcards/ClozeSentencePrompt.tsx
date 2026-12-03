import React from "react";
import { RefreshCw, Volume2 } from "lucide-react";
import { buildClozeHint, type ClozeSplit } from "@/lib/clozeUtils";
import { speakSpanish } from "@/lib/epub/epubParseClient";

interface ClozeSentencePromptProps {
  split: ClozeSplit | null;
  sentence: string;
  lang: string;
  revealed: boolean;
  hintLevel: number;
  isI1: boolean;
  candidateCount: number;
  sentIdx: number;
  onNextSentence: () => void;
  promptDefs: string[];
}

export const ClozeSentencePrompt: React.FC<ClozeSentencePromptProps> = ({
  split, sentence, lang, revealed, hintLevel, isI1, candidateCount, sentIdx, onNextSentence, promptDefs,
}) => (
  <div className="space-y-4 py-2">
    <div className="mx-auto max-w-xl rounded-xl border border-slate-200/80 bg-slate-50/70 px-5 py-4 space-y-2.5">
      {split ? (
        <p className="text-base sm:text-lg leading-relaxed text-slate-800 text-center">
          {split.before}
          {revealed ? (
            <mark className="rounded bg-slate-900 px-1.5 py-0.5 font-semibold text-white">{split.match}</mark>
          ) : (
            <span className="inline-block rounded-md border-b-2 border-slate-900 bg-white px-2.5 py-0.5 font-semibold tracking-wide text-slate-900">
              {buildClozeHint(split.match, hintLevel)}
            </span>
          )}
          {split.after}
        </p>
      ) : (
        <p className="text-sm text-slate-500 text-center">Recall the target word for the meaning below.</p>
      )}
      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
        <div className="flex items-center gap-2">
          {isI1 && <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-medium text-slate-600">i+1</span>}
          {revealed && sentence && (
            <button type="button" onClick={() => speakSpanish(sentence, lang, 0.95)} className="inline-flex items-center gap-1 hover:text-slate-700 transition cursor-pointer">
              <Volume2 className="h-3 w-3" /> Listen to sentence
            </button>
          )}
        </div>
        {candidateCount > 1 && (
          <button type="button" onClick={onNextSentence} className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-slate-600 transition hover:border-slate-900 hover:text-slate-900 cursor-pointer">
            <RefreshCw className="h-2.5 w-2.5" />
            <span>Next sentence ({(sentIdx % candidateCount) + 1}/{candidateCount})</span>
            <kbd className="rounded bg-slate-100 px-1 text-[10px] font-medium text-slate-500">Alt+N</kbd>
          </button>
        )}
      </div>
    </div>

    {promptDefs.length > 0 && (
      <div className="text-center space-y-1">
        <p className="text-xs text-slate-400">Meaning</p>
        <p className="text-sm sm:text-base font-medium text-slate-900">{promptDefs.join(" · ")}</p>
      </div>
    )}
  </div>
);
