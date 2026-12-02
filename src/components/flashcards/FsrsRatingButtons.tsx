import React, { useEffect } from "react";
import { previewFsrsButtons, type FsrsRating, type FsrsState } from "@/lib/fsrs";

interface FsrsRatingButtonsProps {
  state: FsrsState;
  onRate: (rating: FsrsRating) => void;
  enableKeyboard?: boolean;
}

/** Shared 4-button monochrome FSRS rating bar (1 Again · 2 Hard · 3 Good · 4 Easy). */
export const FsrsRatingButtons: React.FC<FsrsRatingButtonsProps> = ({
  state,
  onRate,
  enableKeyboard = true,
}) => {
  const buttons = previewFsrsButtons(state);

  useEffect(() => {
    if (!enableKeyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "1") { e.preventDefault(); onRate(1); }
      else if (e.key === "2") { e.preventDefault(); onRate(2); }
      else if (e.key === "3" || e.code === "Space" || e.key === "Enter") { e.preventDefault(); onRate(3); }
      else if (e.key === "4") { e.preventDefault(); onRate(4); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enableKeyboard, onRate]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {buttons.map((b) => {
        const cls =
          b.rating === 3
            ? "border-slate-900 bg-slate-900 text-white hover:bg-slate-800"
            : b.rating === 1
            ? "border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:bg-rose-50/70 hover:text-rose-700"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-900 hover:text-slate-900";
        return (
          <button
            key={b.rating}
            type="button"
            onClick={() => onRate(b.rating)}
            className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 transition cursor-pointer ${cls}`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              <span>{b.label}</span>
              <kbd className={`rounded px-1 text-[10px] font-medium ${b.rating === 3 ? "bg-white/15 text-white/80" : "bg-slate-100 text-slate-400"}`}>
                {b.keyHint}
              </kbd>
            </div>
            <span className={`mt-0.5 text-[11px] tabular-nums ${b.rating === 3 ? "text-slate-300" : "text-slate-400"}`}>
              {b.intervalLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
};
