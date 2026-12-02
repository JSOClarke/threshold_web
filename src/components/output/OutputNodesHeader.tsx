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
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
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

    {nativeName && (
      <div className="flex items-center gap-2.5 text-xs text-slate-500">
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
          {nativeName}
        </span>
        <span className="font-semibold text-slate-900 tabular-nums">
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
  </div>
);
