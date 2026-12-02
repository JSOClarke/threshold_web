import React, { useMemo, useState } from "react";
import { Check, RotateCcw, Volume2 } from "lucide-react";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import { expandRelatedSlots } from "@/lib/outputNodes";
import type {
  OutputDomain,
  OutputNode,
  OutputNodeImplementation,
  OutputPracticeStatus,
} from "@/types/outputNodes.types";
import { OutputDetailPanels } from "./OutputDetailPanels";
import { SlotHighlightedText } from "./SlotHighlightedText";

interface OutputNodeDetailProps {
  node: OutputNode;
  domain?: OutputDomain;
  impl: OutputNodeImplementation;
  language: string;
  status?: OutputPracticeStatus;
  onSetStatus: (nodeId: number, next: OutputPracticeStatus | null) => void;
}

export const OutputNodeDetail: React.FC<OutputNodeDetailProps> = ({
  node,
  domain,
  impl,
  language,
  status,
  onSetStatus,
}) => {
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);
  const highlightedSlots = useMemo(
    () => expandRelatedSlots(hoveredSlot, impl.slotMapping),
    [hoveredSlot, impl.slotMapping]
  );

  return (
    <article className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-700">
              #{String(node.id).padStart(2, "0")}
            </span>
            {domain && <span>{domain.title}</span>}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 leading-snug">
            {node.job}
          </h2>
          <p className="text-xs font-medium text-slate-500">“{node.englishGloss}”</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onSetStatus(node.id, status === "practice" ? null : "practice")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              status === "practice"
                ? "border-slate-900 bg-slate-100 text-slate-900"
                : "border-slate-200 text-slate-500 hover:border-slate-400 hover:text-slate-900"
            }`}
          >
            <RotateCcw className="h-3 w-3" /> Practice
          </button>
          <button
            type="button"
            onClick={() => onSetStatus(node.id, status === "got_it" ? null : "got_it")}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              status === "got_it"
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 text-slate-700 hover:border-slate-900"
            }`}
          >
            <Check className="h-3.5 w-3.5" /> {status === "got_it" ? "Mastered" : "Mark Mastered"}
          </button>
        </div>
      </div>

      {node.slots.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-400">
            Slots
          </span>
          {node.slots.map((slot) => {
            const active = highlightedSlots.has(slot);
            return (
              <span
                key={slot}
                onMouseEnter={() => setHoveredSlot(slot)}
                onMouseLeave={() => setHoveredSlot(null)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition cursor-default ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400"
                }`}
              >
                {slot.toLowerCase().replace(/_/g, " ")}
              </span>
            );
          })}
        </div>
      )}

      <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
        <div className="text-xs font-medium text-slate-400">
          Real-world scenario
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-700">{node.scenarioPrompt}</p>
      </div>

      <section className="rounded-xl border border-slate-900/15 bg-white p-4 space-y-3">
        <div className="text-xs font-medium text-slate-400">
          Default construction frame
        </div>
        <div className="text-base font-medium leading-relaxed text-slate-900">
          <SlotHighlightedText
            text={impl.defaultFrame.pattern}
            highlightedSlots={highlightedSlots}
            onHoverSlot={setHoveredSlot}
          />
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-900 px-4 py-3 text-white">
          <p className="text-sm sm:text-base font-medium leading-snug">{impl.defaultFrame.example}</p>
          <button
            type="button"
            onClick={() => speakSpanish(impl.defaultFrame.example, language)}
            title="Listen"
            aria-label="Listen to example"
            className="shrink-0 rounded-lg bg-white/10 p-2 text-white/90 transition hover:bg-white/20 cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
      </section>

      <OutputDetailPanels
        impl={impl}
        highlightedSlots={highlightedSlots}
        onHoverSlot={setHoveredSlot}
      />
    </article>
  );
};
