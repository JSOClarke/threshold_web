import React from "react";
import { AlertTriangle, SlidersHorizontal } from "lucide-react";
import type { OutputNodeImplementation } from "@/types/outputNodes.types";
import { SlotHighlightedText } from "./SlotHighlightedText";

interface OutputDetailPanelsProps {
  impl: OutputNodeImplementation;
  highlightedSlots: Set<string>;
  onHoverSlot: (slot: string | null) => void;
}

export const OutputDetailPanels: React.FC<OutputDetailPanelsProps> = ({
  impl,
  highlightedSlots,
  onHoverSlot,
}) => {
  const registerRows = [
    { label: "Casual", value: impl.registerVariants.casual },
    { label: "Neutral", value: impl.registerVariants.neutral },
    { label: "Polite", value: impl.registerVariants.polite },
  ].filter((r) => Boolean(r.value));

  return (
    <>
      <section className="space-y-2.5">
        <div className="text-xs font-medium text-slate-400">
          Register variants
        </div>
        <p className="text-xs leading-relaxed text-slate-600">{impl.registerVariants.summary}</p>
        {registerRows.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {registerRows.map((row) => (
              <div key={row.label} className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3">
                <div className="text-[11px] font-medium text-slate-400">
                  {row.label}
                </div>
                <p className="mt-1 text-xs font-medium leading-relaxed text-slate-800">{row.value}</p>
              </div>
            ))}
          </div>
        )}
        {impl.registerVariants.alternatives && impl.registerVariants.alternatives.length > 0 && (
          <div className="space-y-1 pt-1">
            {impl.registerVariants.alternatives.map((alt, i) => (
              <div key={i} className="text-xs text-slate-600">
                <span className="font-medium text-slate-400 mr-1.5">Alternative:</span>
                <SlotHighlightedText text={alt} highlightedSlots={highlightedSlots} onHoverSlot={onHoverSlot} />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
        <section className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" /> Slot rules
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
            {impl.slotConstraints.map((rule, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-slate-400">·</span>
                <SlotHighlightedText text={rule} highlightedSlots={highlightedSlots} onHoverSlot={onHoverSlot} />
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <AlertTriangle className="h-3.5 w-3.5 text-slate-500" /> Framing traps
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-slate-700">
            {impl.framingTraps.map((trap, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-slate-400">×</span>
                <span>{trap}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
};
