import React from "react";
import { Volume2 } from "lucide-react";
import { FsrsRatingButtons } from "@/components/flashcards/FsrsRatingButtons";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import type { FsrsRating, FsrsState } from "@/lib/fsrs";
import type { OutputNodeImplementation } from "@/types/outputNodes.types";
import { SlotHighlightedText } from "./SlotHighlightedText";

interface OutputDrillRevealProps {
  impl: OutputNodeImplementation;
  language: string;
  fsrsState: FsrsState;
  highlightedSlots: Set<string>;
  onHoverSlot: (slot: string | null) => void;
  onRate: (rating: FsrsRating) => void;
}

export const OutputDrillReveal: React.FC<OutputDrillRevealProps> = ({
  impl,
  language,
  fsrsState,
  highlightedSlots,
  onHoverSlot,
  onRate,
}) => (
  <div className="space-y-4 border-t border-slate-100 pt-4">
    <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white">
      <div className="space-y-1">
        <div className="text-[11px] text-slate-400">Idiomatic example</div>
        <p className="text-base font-medium">{impl.defaultFrame.example}</p>
      </div>
      <button
        type="button"
        onClick={() => speakSpanish(impl.defaultFrame.example, language)}
        aria-label="Listen"
        className="shrink-0 rounded-lg bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
      >
        <Volume2 className="h-4 w-4" />
      </button>
    </div>

    <div className="text-xs text-slate-700">
      <span className="mr-1.5 font-semibold text-slate-400">Pattern:</span>
      <SlotHighlightedText text={impl.defaultFrame.pattern} highlightedSlots={highlightedSlots} onHoverSlot={onHoverSlot} />
    </div>

    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs text-slate-600 space-y-1">
      <div className="font-semibold text-slate-800">Watch out for:</div>
      {impl.framingTraps.map((t, i) => <div key={i}>× {t}</div>)}
    </div>

    <FsrsRatingButtons state={fsrsState} onRate={onRate} />
  </div>
);
