import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";

export type ParseBugIssueType =
  | "wrong_lemma"
  | "wrong_pos"
  | "bad_split"
  | "wrong_definition"
  | "other";

export interface ParseBugReportPayload {
  userId?: string | null;
  language: string;
  surface: string;
  parsedLemma?: string | null;
  parsedPos?: string | null;
  parsedReading?: string | null;
  canonicalId?: string | null;
  sentence: string;
  issueType: ParseBugIssueType;
  note?: string;
  source?: string;
  bookTitle?: string | null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function submitParseBugReport(payload: ParseBugReportPayload): Promise<boolean> {
  const lang = (payload.language || "es").split("-")[0].toLowerCase();
  const canonicalId = payload.canonicalId && UUID_RE.test(payload.canonicalId) ? payload.canonicalId : null;
  const { error } = await supabase.from("parse_bug_reports").insert({
    user_id: payload.userId || null,
    language: lang,
    surface: payload.surface.trim(),
    parsed_lemma: payload.parsedLemma?.trim() || null,
    parsed_pos: payload.parsedPos?.trim() || null,
    parsed_reading: payload.parsedReading?.trim() || null,
    canonical_id: canonicalId,
    sentence: payload.sentence.trim(),
    issue_type: payload.issueType,
    note: payload.note?.trim() || null,
    source: payload.source || "web_epub",
    book_title: payload.bookTitle?.trim() || null,
  });

  if (error) {
    showToast("Couldn't log parse bug", { tone: "error", detail: error.message });
    return false;
  }
  return true;
}
