import React, { useState } from "react";
import { Check } from "lucide-react";
import {
  submitParseBugReport,
  type ParseBugIssueType,
  type ParseBugReportPayload,
} from "@/api/parseBugReports.api";

const ISSUE_OPTIONS: Array<{ id: ParseBugIssueType; label: string }> = [
  { id: "wrong_lemma", label: "Wrong lemma" },
  { id: "wrong_pos", label: "Wrong POS" },
  { id: "bad_split", label: "Bad split" },
  { id: "wrong_definition", label: "Wrong def" },
  { id: "other", label: "Other" },
];

interface ParseBugReportFormProps {
  payload: Omit<ParseBugReportPayload, "issueType" | "note">;
  onSubmitCustom?: (payload: ParseBugReportPayload) => Promise<boolean>;
  onClose: () => void;
}

export const ParseBugReportForm: React.FC<ParseBugReportFormProps> = ({
  payload,
  onSubmitCustom,
  onClose,
}) => {
  const [issueType, setIssueType] = useState<ParseBugIssueType>("wrong_lemma");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fullPayload: ParseBugReportPayload = { ...payload, issueType, note: note.trim() || undefined };
      const ok = onSubmitCustom
        ? await onSubmitCustom(fullPayload)
        : await submitParseBugReport(fullPayload);
      if (ok) {
        setSaved(true);
        window.setTimeout(onClose, 900);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (saved) {
    return (
      <div className="mt-2.5 flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs font-medium text-emerald-700">
        <Check className="h-3.5 w-3.5" />
        <span>Parse bug logged — thank you!</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-slate-50/90 p-2.5 text-xs"
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-800">Report parsing bug</span>
        <button
          type="button"
          onClick={onClose}
          className="text-[11px] text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          Cancel
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {ISSUE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setIssueType(opt.id)}
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ${
              issueType === opt.id
                ? "bg-slate-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:border-slate-400"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What should it be? (optional)"
          className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
        >
          {submitting ? "…" : "Log"}
        </button>
      </div>
    </form>
  );
};
