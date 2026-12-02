import React, { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { ScrollFadeX } from "@/components/ui/ScrollFadeX";
import { filterGrammarCategories, getGrammarSheet } from "@/lib/grammarSheet";
import { GrammarSectionCard } from "./GrammarSectionCard";

interface GrammarSheetViewProps {
  language: string;
  compact?: boolean;
}

export const GrammarSheetView: React.FC<GrammarSheetViewProps> = ({
  language,
  compact = false,
}) => {
  const sheet = useMemo(() => getGrammarSheet(language), [language]);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setSelectedCat(null);
    setQuery("");
  }, [language]);

  const categories = useMemo(
    () => filterGrammarCategories(sheet, selectedCat, query),
    [sheet, selectedCat, query]
  );

  if (!sheet) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-14 text-center space-y-2">
        <p className="text-base font-medium text-slate-900">
          Reading grammar cheat sheet coming soon for this language
        </p>
        <p className="text-xs text-slate-500">
          Switch to Spanish, French, or Japanese to view the reading grammar reference.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={`flex flex-col ${compact ? "" : "sm:flex-row sm:items-center"} gap-3 border-b border-slate-200/80 pb-3`}>
        <div className={`relative ${compact ? "w-full" : "sm:w-64 shrink-0"}`}>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search grammar (e.g. passé simple, se lo, ちゃう)…"
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-slate-900 focus:bg-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <ScrollFadeX
          className="min-w-0 flex-1"
          fadeFromClassName="from-white"
          arrows
          arrowClassName="bg-white/95 !h-6 !w-6"
        >
          <div className="flex items-center gap-1.5 py-0.5 pr-2">
            <button
              type="button"
              onClick={() => setSelectedCat(null)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                selectedCat === null
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
              }`}
            >
              All ({sheet.categories.length})
            </button>
            {sheet.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(selectedCat === cat.id ? null : cat.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                  selectedCat === cat.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </ScrollFadeX>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-xs text-slate-400">
          No grammar notes match “{query}”.
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? "" : "lg:grid-cols-2"} gap-4 items-start`}>
          {categories.map((cat) => (
            <GrammarSectionCard key={cat.id} category={cat} language={language} />
          ))}
        </div>
      )}
    </div>
  );
};
