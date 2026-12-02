import React from "react";
import type { SentenceToken } from "@/types/sentence.types";
import type { UserVocabStatus } from "@/types/vocabulary.types";

interface SentenceTokenSpanProps {
  token: SentenceToken;
  status?: UserVocabStatus;
  isTarget: boolean;
  isSelected?: boolean;
  onSelect?: (token: SentenceToken) => void;
}

export const SentenceTokenSpan: React.FC<SentenceTokenSpanProps> = ({
  token,
  status,
  isTarget,
  isSelected = false,
  onSelect,
}) => {
  const clickable = Boolean(token.canonical_id && onSelect);
  let tone = "text-slate-600";

  if (isSelected) {
    tone = "rounded-[2px] bg-slate-900 text-white font-semibold";
  } else if (isTarget) {
    const baseBg =
      status === "learning"
        ? "bg-[rgba(245,158,11,0.24)]"
        : status === "known"
          ? "bg-[rgba(16,185,129,0.14)]"
          : "bg-[rgba(99,102,241,0.16)]";
    tone = `rounded-[2px] ${baseBg} text-[#0F172A] relative after:content-[''] after:absolute after:left-1/2 after:-translate-x-1/2 after:bottom-[0.04em] after:z-10 after:h-[3.5px] after:w-[3.5px] after:rounded-full after:bg-[#EF4444] after:pointer-events-none`;
  } else if (token.canonical_id && status === "learning") {
    tone = "rounded-[2px] bg-[rgba(245,158,11,0.22)] text-slate-900";
  } else if (token.canonical_id && (!status || status === "ignored")) {
    tone = "rounded-[2px] bg-[rgba(99,102,241,0.13)] text-slate-900";
  }

  const hoverTone = clickable
    ? isSelected
      ? "cursor-pointer"
      : isTarget
        ? "cursor-pointer hover:bg-slate-900/12 transition-colors"
        : "cursor-pointer hover:bg-slate-100 rounded-sm transition-colors"
    : "";

  return (
    <span
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      title={token.lemma ? `${token.lemma} · ${token.pos || ""}` : undefined}
      onClick={clickable ? () => onSelect?.(token) : undefined}
      onKeyDown={
        clickable
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") onSelect?.(token);
            }
          : undefined
      }
      className={`${tone} ${hoverTone}`}
    >
      {token.surface}
    </span>
  );
};
