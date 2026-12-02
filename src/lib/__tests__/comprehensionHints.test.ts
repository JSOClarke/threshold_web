import { describe, it, expect } from "vitest";
import { computeComprehensionHints, extractShortGloss } from "@/lib/epub/comprehensionHints";
import type { ParsedToken } from "@/types/epubReader.types";

const mkTok = (id: string, surface: string, rank: number | null, def: string): ParsedToken => ({
  surface,
  start: 0,
  end: surface.length,
  canonical: { id, lemma: surface, rank, definitions: [def] },
});

describe("extractShortGloss", () => {
  it("strips parentheticals, splits on punctuation, and trims cleanly", () => {
    expect(extractShortGloss(["(figurative) to conquer; to win over"])).toBe("to conquer");
    expect(extractShortGloss(["(literary) a very long meandering definition here"])).toBe("a very long mea…");
    expect(extractShortGloss([])).toBeNull();
  });
});

describe("computeComprehensionHints", () => {
  it("hints rarest unknown words before common or learning words until target comprehension is met", () => {
    const tokens: ParsedToken[] = [
      mkTok("k1", "El", 1, "the"),
      mkTok("k2", "hombre", 50, "man"),
      mkTok("k3", "vio", 80, "saw"),
      mkTok("k4", "un", 2, "a"),
      mkTok("k5", "gran", 90, "great"),
      mkTok("k6", "mar", 300, "sea"),
      mkTok("u_common", "casa", 200, "house"),
      mkTok("u_rare", "almena", 18000, "battlement"),
      mkTok("l_rare", "bruma", 25000, "mist"),
      mkTok("u_unranked", "celaje", null, "cloudscape"),
    ];
    const statusMap = {
      k1: "known" as const,
      k2: "known" as const,
      k3: "known" as const,
      k4: "known" as const,
      k5: "known" as const,
      k6: "known" as const,
      l_rare: "learning" as const,
    };
    // 10 words, 6 known. Target 85% -> ceil(8.5) = 9 -> needs 3 hints.
    // Order: u_unranked (unknown, Inf), u_rare (unknown, 18000), u_common (unknown, 200) -> leaves l_rare unspoiled!
    const hints = computeComprehensionHints(tokens, statusMap, 85);
    expect(hints.size).toBe(3);
    expect(hints.get(9)).toBe("cloudscape");
    expect(hints.get(7)).toBe("battlement");
    expect(hints.get(6)).toBe("house");
    expect(hints.has(8)).toBe(false);
  });

  it("never hints an i+1 sentence even when comprehension is below target", () => {
    const tokens: ParsedToken[] = [
      mkTok("k1", "Yo", 1, "I"),
      mkTok("k2", "leo", 100, "read"),
      mkTok("k3", "un", 2, "a"),
      mkTok("k4", "buen", 40, "good"),
      mkTok("u1", "libro", 120, "book"),
    ];
    // 4/5 = 80%, target 98% -> still 0 hints because it's already an i+1 sentence!
    expect(computeComprehensionHints(tokens, { k1: "known", k2: "known", k3: "known", k4: "known" }, 98).size).toBe(0);
  });

  it("always leaves at least 1 unknown word unhinted at 98% target to preserve i+1 acquisition", () => {
    const tokens: ParsedToken[] = [
      mkTok("k1", "El", 1, "the"),
      mkTok("k2", "niño", 120, "boy"),
      mkTok("u_common", "mira", 180, "looks"),
      mkTok("u_rare", "almena", 18000, "battlement"),
    ];
    // 2/4 known, 2 unknown, target 98% -> hints only the rarest word and leaves u_common unhinted
    const hints = computeComprehensionHints(tokens, { k1: "known", k2: "known" }, 98);
    expect(hints.size).toBe(1);
    expect(hints.get(3)).toBe("battlement");
    expect(hints.has(2)).toBe(false);
  });
});
