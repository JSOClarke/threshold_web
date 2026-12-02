import React, { useMemo, useState } from "react";
import { Eye, Lightbulb, Volume2 } from "lucide-react";
import { isOutputNodeDue, type OutputNodeSrsRecord } from "@/api/outputNodes.api";
import { SlotHighlightedText } from "@/components/output/SlotHighlightedText";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import { defaultFsrsState, type FsrsRating } from "@/lib/fsrs";
import { buildImplementationMap, getOutputModule, OUTPUT_CORE_OS } from "@/lib/outputNodes";
import { FsrsRatingButtons } from "./FsrsRatingButtons";

interface OutputNodesReviewDeckProps {
  language: string;
  srsMap: Record<number, OutputNodeSrsRecord>;
  onRateNode: (nodeId: number, nodeSlug: string, rating: FsrsRating) => Promise<void>;
}

export const OutputNodesReviewDeck: React.FC<OutputNodesReviewDeckProps> = ({
  language,
  srsMap,
  onRateNode,
}) => {
  const mod = useMemo(() => getOutputModule(language), [language]);
  const implMap = useMemo(() => buildImplementationMap(mod), [mod]);
  const [studyNew, setStudyNew] = useState(false);
  const [requeueIds, setRequeueIds] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);

  const dueNodes = useMemo(() => OUTPUT_CORE_OS.nodes.filter((n) => isOutputNodeDue(srsMap[n.id])), [srsMap]);
  const requeuedNodes = useMemo(() => requeueIds.map((id) => OUTPUT_CORE_OS.nodes.find((n) => n.id === id)).filter((n): n is NonNullable<typeof n> => Boolean(n)), [requeueIds]);
  const newNodes = useMemo(() => OUTPUT_CORE_OS.nodes.filter((n) => !srsMap[n.id]), [srsMap]);
  const queue = dueNodes.length > 0 ? dueNodes : requeuedNodes.length > 0 ? requeuedNodes : studyNew ? newNodes : [];
  const current = queue[0];
  const impl = current ? implMap.get(current.id) : undefined;
  const domain = OUTPUT_CORE_OS.domains.find((d) => d.id === current?.domainId);

  if (!mod) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-12 text-center text-xs text-slate-500">
        Output Nodes SRS is available for Spanish, French, and Japanese.
      </div>
    );
  }

  if (!current || !impl) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center space-y-3 shadow-sm">
        <h3 className="font-serif text-xl text-slate-900">All due Output Nodes reviewed</h3>
        <p className="text-xs text-slate-500">
          {newNodes.length > 0 ? `You have ${newNodes.length} unstarted output nodes ready to learn.` : "Every output node is scheduled for future review."}
        </p>
        {newNodes.length > 0 && (
          <button type="button" onClick={() => setStudyNew(true)} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer">
            Start Next New Node →
          </button>
        )}
      </div>
    );
  }

  const state = srsMap[current.id] || defaultFsrsState();
  const highlighted = new Set(hoveredSlot ? [hoveredSlot] : []);

  const handleRate = async (rating: FsrsRating) => {
    setShowHint(false);
    setRevealed(false);
    if (rating === 1) {
      setRequeueIds((prev) => [...prev.filter((id) => id !== current.id), current.id]);
    } else {
      setRequeueIds((prev) => prev.filter((id) => id !== current.id));
    }
    await onRateNode(current.id, current.slug, rating);
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-700">
            #{String(current.id).padStart(2, "0")}
          </span>
          {domain && <span>{domain.title}</span>}
          <span>
            · {state.lastReviewedAt
              ? `Last seen ${new Date(state.lastReviewedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
              : "New node"}
          </span>
        </div>
        <span className="tabular-nums">{queue.length} remaining</span>
      </div>

      <div className="space-y-1.5">
        <p className="font-serif text-xl sm:text-2xl font-medium leading-snug text-slate-900">
          {current.scenarioPrompt}
        </p>
        <p className="text-xs text-slate-500">
          Intent: <span className="font-medium text-slate-700">{current.job}</span>
        </p>
      </div>

      {showHint && !revealed && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
          <SlotHighlightedText text={impl.defaultFrame.pattern} highlightedSlots={highlighted} onHoverSlot={setHoveredSlot} />
        </div>
      )}

      {!revealed ? (
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setShowHint(true)}
            disabled={showHint}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-900 disabled:opacity-40 cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5" /> Frame Hint
          </button>
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" /> Reveal Answer
          </button>
        </div>
      ) : (
        <div className="space-y-4 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-white">
            <p className="text-base font-medium">{impl.defaultFrame.example}</p>
            <button
              type="button"
              onClick={() => speakSpanish(impl.defaultFrame.example, language)}
              aria-label="Listen"
              className="shrink-0 rounded-lg bg-white/10 p-2 text-white hover:bg-white/20 cursor-pointer"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>
          <div className="text-xs text-slate-600">
            <span className="mr-1.5 font-semibold text-slate-400">Pattern:</span>
            <SlotHighlightedText text={impl.defaultFrame.pattern} highlightedSlots={highlighted} onHoverSlot={setHoveredSlot} />
          </div>
          <FsrsRatingButtons state={state} onRate={handleRate} />
        </div>
      )}
    </section>
  );
};
