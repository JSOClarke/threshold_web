import React, { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { dismissToast, subscribeToasts, type ToastItem, type ToastTone } from "@/lib/toast";

const TONE_STYLES: Record<ToastTone, string> = {
  error: "border-rose-200 bg-rose-50/95 text-rose-900",
  warning: "border-amber-200 bg-amber-50/95 text-amber-900",
  success: "border-emerald-200 bg-emerald-50/95 text-emerald-900",
  info: "border-slate-200 bg-white/95 text-slate-900",
};

const TONE_ICON: Record<ToastTone, React.ReactNode> = {
  error: <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />,
  warning: <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />,
  success: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />,
  info: <Info className="h-4 w-4 shrink-0 text-slate-500" />,
};

export const AppToastHost: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => subscribeToasts(setItems), []);
  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[100] flex max-w-sm flex-col gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="alert"
          className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-lg backdrop-blur-sm ${TONE_STYLES[item.tone]}`}
        >
          <span className="mt-0.5">{TONE_ICON[item.tone]}</span>
          <div className="min-w-0 flex-1 text-xs leading-snug">
            <div className="font-semibold">{item.message}</div>
            {item.detail && <div className="mt-0.5 opacity-80 break-words">{item.detail}</div>}
          </div>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(item.id)}
            className="rounded-md p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
