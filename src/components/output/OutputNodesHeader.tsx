import React from "react";

interface OutputNodesHeaderProps {
  nativeName?: string;
  masteredCount: number;
  mode: "explore" | "drill";
  onChangeMode: (mode: "explore" | "drill") => void;
}

export const OutputNodesHeader: React.FC<OutputNodesHeaderProps> = ({
  nativeName,
  masteredCount,
  mode,
  onChangeMode,
}) => (
  <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200/80 pb-4">
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <h1 className="font-serif text-2xl sm:text-3xl font-medium tracking-tight text-slate-900">
          Output Nodes
        </h1>
        {nativeName && (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            {nativeName}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-500">
        40 universal communicative intents mapped to idiomatic target-language constructions.
      </p>
    </div>

    <div className="flex flex-wrap items-center gap-3">
      {nativeName && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            {masteredCount}/40
          </span>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-slate-900 transition-all duration-300"
              style={{ width: `${(masteredCount / 40) * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="inline-flex rounded-full border border-slate-200 bg-slate-100/80 p-0.5 text-xs">
        {(["explore", "drill"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => onChangeMode(tab)}
            className={`rounded-full px-3.5 py-1 font-medium transition cursor-pointer ${
              mode === tab ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab === "explore" ? "Explore" : "Practice Drill"}
          </button>
        ))}
      </div>
    </div>
  </header>
);
