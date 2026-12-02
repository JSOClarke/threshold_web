// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  getDailyNewLimit,
  getRemainingNewToday,
  grantExtraNewCards,
  recordNewCardStudied,
  setDailyNewLimit,
} from "@/lib/dailyReviewBudget";

describe("dailyReviewBudget (Anki-style daily new cap)", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("defaults to 20 new/day, decrements as new cards are studied, and resets next day", () => {
    const day1 = new Date("2026-12-02T10:00:00");
    const day2 = new Date("2026-12-03T08:00:00");

    expect(getDailyNewLimit("es")).toBe(20);
    setDailyNewLimit("es", 10);
    expect(getRemainingNewToday("u1", "es", day1)).toBe(10);

    for (let i = 0; i < 10; i++) recordNewCardStudied("u1", "es", day1);
    expect(getRemainingNewToday("u1", "es", day1)).toBe(0);

    // Next day resets cleanly
    expect(getRemainingNewToday("u1", "es", day2)).toBe(10);
  });

  it("supports optional overtime via grantExtraNewCards", () => {
    const day = new Date("2026-12-02T10:00:00");
    setDailyNewLimit("ja", 2);
    recordNewCardStudied("u1", "ja", day);
    recordNewCardStudied("u1", "ja", day);
    expect(getRemainingNewToday("u1", "ja", day)).toBe(0);

    grantExtraNewCards("u1", "ja", 10, day);
    expect(getRemainingNewToday("u1", "ja", day)).toBe(10);
  });
});
