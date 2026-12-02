import React from "react";
import { Volume2 } from "lucide-react";
import { speakSpanish } from "@/lib/epub/epubParseClient";
import type { GrammarCategory } from "@/types/grammarSheet.types";

interface GrammarSectionCardProps {
  category: GrammarCategory;
  language: string;
}

export const GrammarSectionCard: React.FC<GrammarSectionCardProps> = ({
  category,
  language,
}) => (
  <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
    <div className="border-b border-slate-100 bg-slate-50/60 px-4 py-3">
      <h2 className="text-sm font-semibold text-slate-900">{category.title}</h2>
      <p className="mt-0.5 text-xs text-slate-500">{category.summary}</p>
    </div>

    <div className="divide-y divide-slate-100">
      {category.entries.map((entry, idx) => (
        <div key={idx} className="px-4 py-3 space-y-1.5 hover:bg-slate-50/40 transition-colors">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-900">
              {entry.form}
            </span>
            <span className="text-xs text-slate-600 flex-1 min-w-[160px]">
              {entry.cue}
            </span>
          </div>
          <div className="flex items-start justify-between gap-2 rounded-lg bg-slate-50/80 px-3 py-2 text-xs">
            <div className="min-w-0 space-y-0.5">
              <div className="font-medium text-slate-900">{entry.example}</div>
              <div className="text-slate-500">{entry.gloss}</div>
            </div>
            <button
              type="button"
              onClick={() => speakSpanish(entry.example, language, 0.95)}
              aria-label="Listen to example"
              title="Listen"
              className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-900 transition cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  </section>
);
