export type ToastTone = "error" | "warning" | "success" | "info";

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
  detail?: string;
}

type Listener = (toasts: ToastItem[]) => void;

let nextId = 1;
let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit(): void {
  const snapshot = [...toasts];
  listeners.forEach((fn) => fn(snapshot));
}

export function dismissToast(id: number): void {
  const next = toasts.filter((t) => t.id !== id);
  if (next.length !== toasts.length) {
    toasts = next;
    emit();
  }
}

export function showToast(
  message: string,
  options: { tone?: ToastTone; detail?: string; durationMs?: number } = {}
): number {
  const tone = options.tone ?? "error";
  const durationMs = options.durationMs ?? 5500;
  const dup = toasts.find((t) => t.message === message && t.tone === tone);
  if (dup) return dup.id;

  const id = nextId++;
  toasts = [...toasts.slice(-3), { id, tone, message, detail: options.detail }];
  emit();

  if (durationMs > 0 && typeof window !== "undefined") {
    window.setTimeout(() => dismissToast(id), durationMs);
  }
  return id;
}

export function subscribeToasts(fn: Listener): () => void {
  listeners.add(fn);
  fn([...toasts]);
  return () => listeners.delete(fn);
}
