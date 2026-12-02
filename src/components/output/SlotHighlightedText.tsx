import React from "react";
import { tokenizeSlotText } from "@/lib/outputNodes";

interface SlotHighlightedTextProps {
  text: string;
  highlightedSlots: Set<string>;
  onHoverSlot: (slot: string | null) => void;
  className?: string;
}

/** Renders frame patterns or slot rules with interactive monochrome [SLOT] chips. */
export const SlotHighlightedText: React.FC<SlotHighlightedTextProps> = ({
  text,
  highlightedSlots,
  onHoverSlot,
  className = "",
}) => {
  const segments = tokenizeSlotText(text);
  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (!seg.slot) return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
        const active = highlightedSlots.has(seg.slot);
        return (
          <span
            key={idx}
            onMouseEnter={() => onHoverSlot(seg.slot)}
            onMouseLeave={() => onHoverSlot(null)}
            className={`mx-0.5 inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium transition-colors cursor-default ${
              active
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-300 bg-slate-100 text-slate-800 hover:border-slate-500"
            }`}
          >
            {seg.slot.toLowerCase().replace(/_/g, " ")}
          </span>
        );
      })}
    </span>
  );
};
