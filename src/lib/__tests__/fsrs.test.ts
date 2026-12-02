import { describe, expect, it } from "vitest";
import { defaultFsrsState, formatIntervalLabel, previewFsrsButtons, scheduleFsrs } from "@/lib/fsrs";

describe("simple FSRS scheduler", () => {
  const now = new Date("2026-12-02T12:00:00Z");

  it("schedules monotonically increasing intervals for Again < Hard < Good < Easy on first review", () => {
    const initial = defaultFsrsState();
    const r1 = scheduleFsrs(initial, 1, now);
    const r2 = scheduleFsrs(initial, 2, now);
    const r3 = scheduleFsrs(initial, 3, now);
    const r4 = scheduleFsrs(initial, 4, now);

    expect(r1.intervalDays).toBe(0);
    expect(r1.intervalLabel).toBe("10m");
    expect(r1.lapses).toBe(1);
    expect(r2.intervalDays).toBeGreaterThanOrEqual(1);
    expect(r3.intervalDays).toBeGreaterThan(r2.intervalDays);
    expect(r4.intervalDays).toBeGreaterThan(r3.intervalDays);
  });

  it("grows stability across consecutive Good reviews and resets interval on Again", () => {
    let st = defaultFsrsState();
    const d1 = scheduleFsrs(st, 3, now);
    const d2 = scheduleFsrs(d1, 3, new Date(d1.dueAt));
    expect(d2.intervalDays).toBeGreaterThan(d1.intervalDays);
    expect(d2.stability).toBeGreaterThan(d1.stability);

    const lapsed = scheduleFsrs(d2, 1, new Date(d2.dueAt));
    expect(lapsed.intervalDays).toBe(0);
    expect(lapsed.lapses).toBe(1);
  });

  it("formats preview labels cleanly", () => {
    expect(formatIntervalLabel(0)).toBe("10m");
    expect(formatIntervalLabel(3)).toBe("3d");
    expect(formatIntervalLabel(21)).toBe("3w");
    expect(formatIntervalLabel(90)).toBe("3mo");

    const btns = previewFsrsButtons(defaultFsrsState(), now);
    expect(btns.map((b) => b.label)).toEqual(["Again", "Hard", "Good", "Easy"]);
    expect(btns.map((b) => b.keyHint)).toEqual(["1", "2", "3", "4"]);
  });
});
