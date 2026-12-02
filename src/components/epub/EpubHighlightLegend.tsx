import React from "react";
import { formatProficiencyLevel } from "@/lib/proficiencyScale";
import type { EpubHighlightMode } from "@/types/epubReader.types";

interface EpubHighlightLegendProps {
  mode: EpubHighlightMode;
  language?: string;
}

const LEVEL_KEYS = [
  { key: "A1", cls: "bg-[rgba(20,184,166,0.22)]" },
  { key: "A2", cls: "bg-[rgba(59,130,246,0.22)]" },
  { key: "B1", cls: "bg-[rgba(234,179,8,0.28)]" },
  { key: "B2", cls: "bg-[rgba(249,115,22,0.26)]" },
  { key: "C1", cls: "bg-[rgba(244,63,94,0.26)]" },
  { key: "C2", cls: "bg-[rgba(139,92,246,0.28)]" },
];

const RANK_KEYS = [
  { label: "Top 1k", cls: "bg-[rgba(20,184,166,0.22)]" },
  { label: "Top 3k", cls: "bg-[rgba(59,130,246,0.22)]" },
  { label: "Top 5k", cls: "bg-[rgba(234,179,8,0.28)]" },
  { label: "Top 10k", cls: "bg-[rgba(249,115,22,0.26)]" },
  { label: "10k+", cls: "bg-[rgba(244,63,94,0.28)]" },
];

export const EpubHighlightLegend: React.FC<EpubHighlightLegendProps> = ({ mode, language }) => {
  if (mode === "off") return null;

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-2.5 py-2 space-y-1.5 text-[10.5px] text-slate-600">
      <div className="flex flex-wrap gap-1.5">
        {mode === "status" && (
          <>
            <span className="rounded px-1.5 py-0.5 bg-[rgba(99,102,241,0.18)] text-slate-800">Unknown</span>
            <span className="rounded px-1.5 py-0.5 bg-[rgba(245,158,11,0.26)] text-slate-800">Learning</span>
          </>
        )}
        {mode === "cefr" &&
          LEVEL_KEYS.map((l) => (
            <span key={l.key} className={`rounded px-1.5 py-0.5 ${l.cls} text-slate-800`}>
              {formatProficiencyLevel(l.key, language)}
            </span>
          ))}
        {mode === "rank" &&
          RANK_KEYS.map((r) => (
            <span key={r.label} className={`rounded px-1.5 py-0.5 ${r.cls} text-slate-800`}>
              {r.label}
            </span>
          ))}
        {mode === "i1" && (
          <>
            <span className="rounded px-1.5 py-0.5 bg-[rgba(99,102,241,0.18)] text-slate-800">Unknown</span>
            <span className="rounded px-1.5 py-0.5 bg-[rgba(245,158,11,0.26)] text-slate-800">Learning</span>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-200/70 pt-1.5 text-[10px] text-slate-500">
        <span className="rounded px-1.5 py-0.5 bg-[rgba(16,185,129,0.12)] text-slate-700">i+1 Sentence</span>
        {(mode === "cefr" || mode === "rank") && (
          <span className="underline decoration-solid decoration-[#D97706] decoration-2 underline-offset-2 text-slate-700">
            Learning
          </span>
        )}
        <span className="underline decoration-dotted decoration-slate-500 underline-offset-2">Phrase</span>
      </div>
    </div>
  );
};
