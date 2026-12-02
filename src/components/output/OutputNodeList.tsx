import React from "react";
import { Check, Search, X } from "lucide-react";
import type { OutputDomain, OutputNode, OutputPracticeStatus } from "@/types/outputNodes.types";
import { OutputDomainPills } from "./OutputDomainPills";

interface OutputNodeListProps {
  domains: OutputDomain[];
  nodes: OutputNode[];
  selectedNodeId: number;
  selectedDomainId: number | null;
  searchQuery: string;
  progressMap: Record<number, OutputPracticeStatus>;
  onSelectNode: (id: number) => void;
  onSelectDomain: (id: number | null) => void;
  onSearchChange: (q: string) => void;
}

export const OutputNodeList: React.FC<OutputNodeListProps> = ({
  domains,
  nodes,
  selectedNodeId,
  selectedDomainId,
  searchQuery,
  progressMap,
  onSelectNode,
  onSelectDomain,
  onSearchChange,
}) => (
  <aside className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
    <div className="space-y-2.5 border-b border-slate-100 p-3.5">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search intents, frames, traps…"
          className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900 focus:bg-white"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <OutputDomainPills
        domains={domains}
        selectedDomainId={selectedDomainId}
        onSelect={onSelectDomain}
      />

      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <span>{nodes.length} {nodes.length === 1 ? "node" : "nodes"}</span>
        <span className="hidden lg:inline font-mono">↑ / ↓ to navigate</span>
      </div>
    </div>

    <div className="max-h-[68vh] divide-y divide-slate-100 overflow-y-auto">
      {nodes.length === 0 ? (
        <div className="px-4 py-10 text-center text-xs text-slate-400">
          No output nodes match your search.
        </div>
      ) : (
        nodes.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const status = progressMap[node.id];
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => onSelectNode(node.id)}
              className={`w-full px-3.5 py-3 text-left transition cursor-pointer ${
                isSelected ? "bg-slate-900 text-white" : "hover:bg-slate-50 text-slate-900"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`font-mono text-[10px] ${isSelected ? "text-slate-400" : "text-slate-400"}`}>
                      {String(node.id).padStart(2, "0")}
                    </span>
                    <span className="truncate text-xs font-semibold">
                      {node.englishGloss}
                    </span>
                  </div>
                  <p className={`mt-0.5 line-clamp-1 text-[11px] ${isSelected ? "text-slate-300" : "text-slate-500"}`}>
                    {node.job}
                  </p>
                </div>
                {status === "got_it" ? (
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${isSelected ? "bg-white text-slate-900" : "bg-slate-900 text-white"}`}>
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </span>
                ) : status === "practice" ? (
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isSelected ? "bg-slate-400" : "bg-slate-400"}`} />
                ) : null}
              </div>
            </button>
          );
        })
      )}
    </div>
  </aside>
);
