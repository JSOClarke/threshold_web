import { useLayoutEffect, type RefObject } from "react";

const MAX_TIER = 2;
const H_GAP_PX = 4;
const LINE_TOLERANCE_PX = 14;

/**
 * Measure absolutely-positioned comprehension hints inside a paragraph and assign
 * vertical tiers (0..2) to eliminate horizontal overlap without shifting words.
 */
export function layoutHintTiers(container: HTMLElement): number {
  const hints = Array.from(container.querySelectorAll<HTMLElement>("[data-hint-overlay]"));
  if (hints.length === 0) {
    container.removeAttribute("data-hint-max-tier");
    return 0;
  }

  for (const el of hints) {
    el.style.removeProperty("--hint-tier");
    el.style.removeProperty("--hint-dx");
    el.removeAttribute("data-hint-tier");
  }

  const cRect = container.getBoundingClientRect();
  const measured = hints.map((el) => {
    const r = el.getBoundingClientRect();
    const baseTop = (el.parentElement || el).getBoundingClientRect().top;
    let dx = 0;
    if (r.left < cRect.left) dx = cRect.left - r.left;
    else if (r.right > cRect.right) dx = cRect.right - r.right;
    return { el, baseTop, left: r.left + dx, right: r.right + dx, dx };
  });

  // Group hints that sit on the same visual line
  const lines: Array<typeof measured> = [];
  for (const item of measured) {
    const line = lines.find((l) => Math.abs(l[0].baseTop - item.baseTop) <= LINE_TOLERANCE_PX);
    if (line) line.push(item);
    else lines.push([item]);
  }

  let maxTier = 0;
  for (const line of lines) {
    line.sort((a, b) => a.left - b.left);
    const laneRight = [-Infinity, -Infinity, -Infinity];
    for (const item of line) {
      let tier = MAX_TIER;
      for (let t = 0; t <= MAX_TIER; t++) {
        if (item.left >= laneRight[t] + H_GAP_PX) {
          tier = t;
          break;
        }
      }
      laneRight[tier] = Math.max(laneRight[tier], item.right);
      if (tier > maxTier) maxTier = tier;
      if (tier > 0) {
        item.el.style.setProperty("--hint-tier", String(tier));
        item.el.setAttribute("data-hint-tier", String(tier));
      }
      if (Math.abs(item.dx) >= 0.5) {
        item.el.style.setProperty("--hint-dx", `${item.dx.toFixed(1)}px`);
      }
    }
  }

  const nextAttr = maxTier > 0 ? String(maxTier) : null;
  const prevAttr = container.getAttribute("data-hint-max-tier");
  if (nextAttr !== prevAttr) {
    if (nextAttr) container.setAttribute("data-hint-max-tier", nextAttr);
    else container.removeAttribute("data-hint-max-tier");
  }
  return maxTier;
}

/** React hook that lays out hint tiers after render and on container width change only. */
export function useHintTierLayout(ref: RefObject<HTMLElement | null>, hintCount: number): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (hintCount === 0) {
      el.removeAttribute("data-hint-max-tier");
      return;
    }
    let lastWidth = Math.round(el.getBoundingClientRect().width);
    layoutHintTiers(el);
    if (typeof ResizeObserver === "undefined") return;
    let rafId: number | null = null;
    const ro = new ResizeObserver((entries) => {
      const nextWidth = Math.round(entries[0]?.contentRect.width ?? el.getBoundingClientRect().width);
      // Ignore height-only changes (e.g. from data-hint-max-tier adjusting line-height) to prevent layout oscillation.
      if (Math.abs(nextWidth - lastWidth) < 1) return;
      lastWidth = nextWidth;
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        layoutHintTiers(el);
      });
    });
    ro.observe(el);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [ref, hintCount]);
}
