import { defaultFsrsState, scheduleFsrs, type FsrsRating, type FsrsState } from "@/lib/fsrs";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";

export interface OutputNodeSrsRecord extends FsrsState {
  nodeId: number;
  nodeSlug: string;
  status: "new" | "learning" | "mastered";
  dueAt: string;
}

const LOCAL_PREFIX = "threshold_output_srs_";

function readLocal(language: string): Record<number, OutputNodeSrsRecord> {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${lang}`);
    return raw ? (JSON.parse(raw) as Record<number, OutputNodeSrsRecord>) : {};
  } catch {
    return {};
  }
}

function writeLocal(language: string, map: Record<number, OutputNodeSrsRecord>): void {
  const lang = (language || "es").split("-")[0].toLowerCase();
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${lang}`, JSON.stringify(map));
  } catch {
    // ignore quota errors
  }
}

export async function fetchOutputNodeSrs(
  userId: string | null | undefined,
  language: string
): Promise<Record<number, OutputNodeSrsRecord>> {
  const local = readLocal(language);
  if (!userId) return local;
  const lang = (language || "es").split("-")[0].toLowerCase();

  const { data, error } = await supabase
    .from("user_output_node_progress")
    .select("node_id, node_slug, status, srs_stability, srs_difficulty, srs_interval_days, srs_due_at, srs_reps, srs_lapses, last_reviewed_at")
    .eq("user_id", userId)
    .eq("language", lang);

  if (error || !data) return local;
  const merged: Record<number, OutputNodeSrsRecord> = { ...local };
  for (const r of data as any[]) {
    merged[Number(r.node_id)] = {
      nodeId: Number(r.node_id),
      nodeSlug: String(r.node_slug || ""),
      status: (r.status || "learning") as OutputNodeSrsRecord["status"],
      stability: Number(r.srs_stability || 0),
      difficulty: Number(r.srs_difficulty || 5.0),
      intervalDays: Number(r.srs_interval_days || 0),
      dueAt: String(r.srs_due_at || new Date().toISOString()),
      reps: Number(r.srs_reps || 0),
      lapses: Number(r.srs_lapses || 0),
      lastReviewedAt: r.last_reviewed_at ? String(r.last_reviewed_at) : null,
    };
  }
  writeLocal(lang, merged);
  return merged;
}

export async function gradeOutputNodeSrs(
  userId: string | null | undefined,
  language: string,
  nodeId: number,
  nodeSlug: string,
  prev: OutputNodeSrsRecord | undefined,
  rating: FsrsRating
): Promise<OutputNodeSrsRecord> {
  const lang = (language || "es").split("-")[0].toLowerCase();
  const baseState = prev || defaultFsrsState();
  const next = scheduleFsrs(baseState, rating);
  const status: OutputNodeSrsRecord["status"] =
    rating === 1 ? "learning" : next.intervalDays >= 14 ? "mastered" : "learning";

  const record: OutputNodeSrsRecord = {
    nodeId,
    nodeSlug,
    status,
    stability: next.stability,
    difficulty: next.difficulty,
    intervalDays: next.intervalDays,
    dueAt: next.dueAt,
    reps: next.reps,
    lapses: next.lapses,
    lastReviewedAt: next.lastReviewedAt || null,
  };

  const local = readLocal(lang);
  local[nodeId] = record;
  writeLocal(lang, local);

  if (userId) {
    const { error } = await supabase.from("user_output_node_progress").upsert(
      {
        user_id: userId,
        language: lang,
        node_id: nodeId,
        node_slug: nodeSlug,
        status,
        srs_stability: record.stability,
        srs_difficulty: record.difficulty,
        srs_interval_days: record.intervalDays,
        srs_due_at: record.dueAt,
        srs_reps: record.reps,
        srs_lapses: record.lapses,
        last_reviewed_at: record.lastReviewedAt,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,language,node_id" }
    );
    if (error && String(error.code || "") !== "42P01") {
      showToast("Couldn't sync output node review", { tone: "error", detail: error.message });
    }
  }
  return record;
}

export function isOutputNodeDue(rec?: OutputNodeSrsRecord): boolean {
  if (!rec) return false;
  return new Date(rec.dueAt).getTime() <= Date.now() + 20 * 60_000;
}
