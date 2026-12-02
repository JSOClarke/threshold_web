import React, { useEffect, useState } from "react";
import { BookOpen, X } from "lucide-react";
import { GrammarSheetView } from "./GrammarSheetView";

interface GrammarSheetDrawerProps {
  open: boolean;
  language: string;
  allowLanguageSwitch?: boolean;
  onClose: () => void;
}

const LANG_OPTIONS = [
  { code: "es", label: "ES" },
  { code: "fr", label: "FR" },
  { code: "ja", label: "JA" },
];

export const GrammarSheetDrawer: React.FC<GrammarSheetDrawerProps> = ({
  open,
  language,
  allowLanguageSwitch = false,
  onClose,
}) => {
  const [activeLang, setActiveLang] = useState(language);

  useEffect(() => {
    setActiveLang(language);
  }, [language]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const normLang = (activeLang || "es").split("-")[0].toLowerCase();

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-xl flex-col bg-white text-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-slate-700" />
            <span className="text-sm font-semibold text-slate-900">Reading Grammar</span>
            {allowLanguageSwitch && (
              <div className="ml-1 inline-flex rounded-full bg-slate-100 p-0.5 text-[11px]">
                {LANG_OPTIONS.map((opt) => (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setActiveLang(opt.code)}
                    className={`rounded-full px-2 py-0.5 font-medium transition cursor-pointer ${
                      normLang === opt.code ? "bg-slate-900 text-white" : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close grammar sheet"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <GrammarSheetView language={normLang} compact />
        </div>
      </div>
    </div>
  );
};
