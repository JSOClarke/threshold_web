import coreOsRaw from "@/data/intentOs/core-os.json";
import esModuleRaw from "@/data/intentOs/es-ES.json";
import frModuleRaw from "@/data/intentOs/fr-FR.json";
import jaModuleRaw from "@/data/intentOs/ja-JP.json";
import type {
  OutputCoreOS,
  OutputLanguageModule,
  OutputNode,
  OutputNodeImplementation,
  OutputPracticeStatus,
} from "@/types/outputNodes.types";

export const OUTPUT_CORE_OS = coreOsRaw as OutputCoreOS;

const MODULE_BY_LANG: Record<string, OutputLanguageModule> = {
  es: esModuleRaw as OutputLanguageModule,
  fr: frModuleRaw as OutputLanguageModule,
  ja: jaModuleRaw as OutputLanguageModule,
};

export const SUPPORTED_OUTPUT_LANGUAGES = ["es", "fr", "ja"] as const;

export function getOutputModule(language: string): OutputLanguageModule | null {
  const key = (language || "es").split("-")[0].toLowerCase();
  return MODULE_BY_LANG[key] || null;
}

export function buildImplementationMap(
  mod: OutputLanguageModule | null
): Map<number, OutputNodeImplementation> {
  const map = new Map<number, OutputNodeImplementation>();
  if (!mod) return map;
  for (const impl of mod.implementations) {
    map.set(impl.nodeId, impl);
  }
  return map;
}

export function filterOutputNodes(
  nodes: OutputNode[],
  implMap: Map<number, OutputNodeImplementation>,
  domainId: number | null,
  query: string
): OutputNode[] {
  const q = query.trim().toLowerCase();
  return nodes.filter((node) => {
    if (domainId !== null && node.domainId !== domainId) return false;
    if (!q) return true;
    const impl = implMap.get(node.id);
    const haystack = [
      String(node.id),
      node.slug,
      node.job,
      node.englishGloss,
      node.scenarioPrompt,
      node.slots.join(" "),
      impl?.defaultFrame.pattern || "",
      impl?.defaultFrame.example || "",
      impl?.registerVariants.summary || "",
      impl?.registerVariants.casual || "",
      impl?.registerVariants.neutral || "",
      impl?.registerVariants.polite || "",
      ...(impl?.framingTraps || []),
      ...(impl?.slotConstraints || []),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export interface SlotSegment {
  text: string;
  slot: string | null;
}

export function tokenizeSlotText(text: string): SlotSegment[] {
  const parts = text.split(/(\[[A-Z0-9_]+\])/g);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      const m = part.match(/^\[([A-Z0-9_]+)\]$/);
      return m ? { text: part, slot: m[1] } : { text: part, slot: null };
    });
}

export function expandRelatedSlots(
  activeSlot: string | null,
  slotMapping?: Record<string, string[]>
): Set<string> {
  const set = new Set<string>();
  if (!activeSlot) return set;
  set.add(activeSlot);
  if (!slotMapping) return set;
  if (slotMapping[activeSlot]) {
    slotMapping[activeSlot].forEach((s) => set.add(s));
  }
  for (const [parent, children] of Object.entries(slotMapping)) {
    if (children.includes(activeSlot)) set.add(parent);
  }
  return set;
}

const PROGRESS_PREFIX = "threshold_output_progress_";

export function readOutputProgress(language: string): Record<number, OutputPracticeStatus> {
  const key = (language || "es").split("-")[0].toLowerCase();
  try {
    const raw = localStorage.getItem(`${PROGRESS_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as Record<number, OutputPracticeStatus>) : {};
  } catch {
    return {};
  }
}

export function writeOutputProgress(
  language: string,
  progress: Record<number, OutputPracticeStatus>
): void {
  const key = (language || "es").split("-")[0].toLowerCase();
  try {
    localStorage.setItem(`${PROGRESS_PREFIX}${key}`, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}
