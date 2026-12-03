import React, { useState } from "react";
import { loadPopoverSize, savePopoverSize, type PopoverSize } from "@/lib/epub/epubPopoverSize";
import type { EpubPopoverTab, EpubSettings } from "@/types/epubReader.types";

interface EpubPopoverSettingsSectionProps {
  settings: EpubSettings;
  onChange: (next: EpubSettings) => void;
}

const POPUP_SIZES: { id: PopoverSize; label: string }[] = [
  { id: "sm", label: "Small" },
  { id: "md", label: "Medium" },
  { id: "lg", label: "Large" },
];

const POPOVER_TABS: { id: EpubPopoverTab; label: string }[] = [
  { id: "defs", label: "Definitions" },
  { id: "ctx", label: "Sentence" },
  { id: "img", label: "Visual" },
];

export const EpubPopoverSettingsSection: React.FC<EpubPopoverSettingsSectionProps> = ({
  settings,
  onChange,
}) => {
  const [popupSize, setPopupSize] = useState<PopoverSize>(() => loadPopoverSize());
  const activeTab: EpubPopoverTab = settings.defaultPopoverTab || "defs";

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500">Popup Size</div>
        <div className="grid grid-cols-3 gap-2">
          {POPUP_SIZES.map((sz) => (
            <button
              key={sz.id}
              type="button"
              onClick={() => { setPopupSize(sz.id); savePopoverSize(sz.id); }}
              className={`rounded-xl border py-2 text-xs font-medium cursor-pointer transition ${
                popupSize === sz.id
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {sz.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-500">Default Popover Tab</div>
        <div className="grid grid-cols-3 gap-2">
          {POPOVER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange({ ...settings, defaultPopoverTab: t.id })}
              className={`rounded-xl border py-2 text-xs font-medium cursor-pointer transition ${
                activeTab === t.id
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <label className="flex items-center justify-between rounded-xl border border-slate-200 p-3 cursor-pointer">
        <div>
          <div className="text-xs font-semibold text-slate-900">Auto-play Word Audio</div>
          <div className="text-[11px] text-slate-500">Pronounce words automatically when selected</div>
        </div>
        <input
          type="checkbox"
          checked={Boolean(settings.autoPlayWordAudio)}
          onChange={(e) => onChange({ ...settings, autoPlayWordAudio: e.target.checked })}
          className="h-4 w-4 accent-slate-900 cursor-pointer"
        />
      </label>
    </div>
  );
};
