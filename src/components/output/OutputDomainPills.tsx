import React from "react";
import { ScrollFadeX } from "@/components/ui/ScrollFadeX";
import type { OutputDomain } from "@/types/outputNodes.types";

interface OutputDomainPillsProps {
  domains: OutputDomain[];
  selectedDomainId: number | null;
  onSelect: (domainId: number | null) => void;
  className?: string;
}

export const OutputDomainPills: React.FC<OutputDomainPillsProps> = ({
  domains,
  selectedDomainId,
  onSelect,
  className = "",
}) => (
  <ScrollFadeX
    className={`min-w-0 ${className}`}
    fadeFromClassName="from-white"
    arrows
    arrowClassName="bg-white/95 !h-6 !w-6"
  >
    <div className="flex items-center gap-1.5 py-0.5 pr-2">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
          selectedDomainId === null
            ? "bg-slate-900 text-white"
            : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
        }`}
      >
        All (40)
      </button>
      {domains.map((d) => (
        <button
          key={d.id}
          type="button"
          onClick={() => onSelect(selectedDomainId === d.id ? null : d.id)}
          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
            selectedDomainId === d.id
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
          }`}
        >
          {d.id}. {d.title.split("&")[0].trim()}
        </button>
      ))}
    </div>
  </ScrollFadeX>
);
