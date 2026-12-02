import { describe, expect, it } from "vitest";
import {
  buildImplementationMap,
  expandRelatedSlots,
  filterOutputNodes,
  getOutputModule,
  OUTPUT_CORE_OS,
  tokenizeSlotText,
} from "@/lib/outputNodes";

describe("outputNodes data and helpers", () => {
  it("loads all 40 core nodes and 40/40 implementations for ES, FR, and JA", () => {
    expect(OUTPUT_CORE_OS.domains).toHaveLength(6);
    expect(OUTPUT_CORE_OS.nodes).toHaveLength(40);
    for (const lang of ["es", "fr", "ja"]) {
      const mod = getOutputModule(lang);
      expect(mod).not.toBeNull();
      expect(mod?.implementations).toHaveLength(40);
      const map = buildImplementationMap(mod);
      for (const node of OUTPUT_CORE_OS.nodes) {
        expect(map.get(node.id)?.nodeSlug).toBe(node.slug);
      }
    }
    expect(getOutputModule("zh")).toBeNull();
  });

  it("filters nodes by domain and search query across frames and traps", () => {
    const mod = getOutputModule("fr");
    const map = buildImplementationMap(mod);
    const byDomain = filterOutputNodes(OUTPUT_CORE_OS.nodes, map, 1, "");
    expect(byDomain.every((n) => n.domainId === 1)).toBe(true);
    expect(byDomain.length).toBe(8);

    const byTrap = filterOutputNodes(OUTPUT_CORE_OS.nodes, map, null, "subjunctive");
    expect(byTrap.length).toBeGreaterThan(0);
  });

  it("tokenizes [SLOT] placeholders and expands mapped sub-slots", () => {
    const segs = tokenizeSlotText("llevar + [DURATION] + [ACTION]");
    expect(segs.filter((s) => s.slot).map((s) => s.slot)).toEqual(["DURATION", "ACTION"]);

    const related = expandRelatedSlots("EVENT", { EVENT: ["VERB", "OBJECT"] });
    expect(related.has("EVENT")).toBe(true);
    expect(related.has("VERB")).toBe(true);
    expect(related.has("OBJECT")).toBe(true);
  });
});
