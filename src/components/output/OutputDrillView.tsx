import React, { useMemo, useState } from "react";
import { Eye, Lightbulb, Shuffle } from "lucide-react";
import type { OutputNodeSrsRecord } from "@/api/outputNodes.api";
import { defaultFsrsState, type FsrsRating } from "@/lib/fsrs";
import type { OutputDomain, OutputNode, OutputNodeImplementation } from "@/types/outputNodes.types";
import { OutputDomainPills } from "./OutputDomainPills";
import { OutputDrillReveal } from "./OutputDrillReveal";
import { SlotHighlightedText } from "./SlotHighlightedText";

interface OutputDrillViewProps {
  domains: OutputDomain[];
  nodes: OutputNode[];
  implMap: Map<number, OutputNodeImplementation>;
  srsMap: Record<number, OutputNodeSrsRecord>;
  language: string;
  onRateNode: (nodeId: number, nodeSlug: string, rating: FsrsRating) => void;
}

export const OutputDrillView: React.FC<OutputDrillViewProps> = ({
  domains, nodes, implMap, srsMap, language, onRateNode,
}) => {
  const [domainFilter, setDomainFilter] = useState<number | null>(null);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [hoveredSlot, setHoveredSlot] = useState<string | null>(null);

  const deck = useMemo(() => {
    const filtered = domainFilter === null ? [...nodes] : nodes.filter((n) => n.domainId === domainFilter);
    if (shuffleSeed === 0) return filtered;
    const copy = [...filtered];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = (i * 2654435761 + shuffleSeed * 31) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [nodes, domainFilter, shuffleSeed]);

  const current = deck[index % Math.max(deck.length, 1)];
  const impl = current ? implMap.get(current.id) : undefined;
  const domain = domains.find((d) => d.id === current?.domainId);

  const advance = (nextIndex: number) => {
    setIndex(nextIndex % Math.max(deck.length, 1)); setDraft(""); setShowHint(false); setRevealed(false);
  };

  if (!current || !impl) return null;

  const highlighted = new Set(hoveredSlot ? [hoveredSlot] : []);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <OutputDomainPills
          className="flex-1"
          domains={domains}
          selectedDomainId={domainFilter}
          onSelect={(id) => { setDomainFilter(id); advance(0); }}
        />

        <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
          <span className="font-mono tabular-nums">
            {(index % deck.length) + 1} / {deck.length}
          </span>
          <button
            type="button"
            onClick={() => { setShuffleSeed((s) => s + 1); advance(0); }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-slate-900 cursor-pointer"
          >
            <Shuffle className="h-3 w-3" /> Shuffle
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-medium text-slate-400">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
              #{String(current.id).padStart(2, "0")}
            </span>
            {domain && <span>{domain.title}</span>}
          </div>
          <p className="font-serif text-xl sm:text-2xl font-medium leading-snug text-slate-900">
            {current.scenarioPrompt}
          </p>
          <p className="text-xs text-slate-500">
            Intent: <span className="font-medium text-slate-700">{current.job}</span>
          </p>
        </div>

        {current.slots.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {current.slots.map((s) => (
              <span key={s} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                {s.toLowerCase().replace(/_/g, " ")}
              </span>
            ))}
          </div>
        )}

        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Say it out loud or type your target-language sentence here…"
          className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900 focus:bg-white"
        />

        {showHint && !revealed && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
            <span className="mr-2 text-xs font-medium text-slate-400">Frame:</span>
            <SlotHighlightedText text={impl.defaultFrame.pattern} highlightedSlots={highlighted} onHoverSlot={setHoveredSlot} />
          </div>
        )}

        {!revealed ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowHint(true)}
              disabled={showHint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:border-slate-900 disabled:opacity-40 cursor-pointer"
            >
              <Lightbulb className="h-3.5 w-3.5" /> Show Frame Hint
            </button>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" /> Reveal Answer
            </button>
          </div>
        ) : (
          <OutputDrillReveal
            impl={impl}
            language={language}
            fsrsState={srsMap[current.id] || defaultFsrsState()}
            highlightedSlots={highlighted}
            onHoverSlot={setHoveredSlot}
            onRate={(rating) => { onRateNode(current.id, current.slug, rating); advance(index + 1); }}
          />
        )}
      </section>
    </div>
  );
};
