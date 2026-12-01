export interface AdminWorkMatch {
  id: string;
  title_en?: string | null;
  original_title: string;
  creator: string;
  original_language?: string | null;
  series_id?: string | null;
  series_name?: string | null;
  series_order?: number | null;
  series_label?: string | null;
  media_item?: { id: string; title: string; language: string; format: string }[];
}

export interface AdminSeriesItem {
  id: string;
  name: string;
  kind?: string;
  creator?: string | null;
}

export interface AdminImportJob {
  id: string;
  filename: string;
  status: "staged" | "ready" | "queued" | "processing" | "completed" | "failed";
  metadata: {
    title?: string;
    author?: string;
    language?: string;
    type?: string;
    synopsis?: string | null;
    cover_image_url?: string | null;
    release_year?: number | null;
    file_checksum?: string | null;
    external_ids?: Record<string, unknown>;
  };
  work_candidate?: {
    original_title?: string;
    title_en?: string | null;
    synopsis?: string | null;
    synopsis_en?: string | null;
    creator?: string;
    original_language?: string;
    type?: string;
    series_id?: string | null;
    series_name?: string | null;
    series_order?: number | null;
    series_label?: string | null;
    external_ids?: Record<string, unknown>;
  };
  edition_candidate?: {
    title?: string;
    creator?: string;
    language?: string;
    synopsis?: string | null;
    release_year?: number | null;
    external_ids?: Record<string, unknown>;
  };
  work_matches?: AdminWorkMatch[];
  existing_item?: { id: string; title: string } | null;
  chapter_count?: number;
  word_count?: number;
  warnings?: string[];
  error?: string | null;
  work_id?: string | null;
  progress?: { stage: string; current: number; total: number; pct: number; detail?: string } | null;
  result?: {
    media_item_id?: string;
    title?: string;
    tokens?: number;
    unique_words?: number;
    reader_status?: string;
  } | null;
}

export interface AdminWorkDraft {
  original_title: string;
  title_en: string;
  creator: string;
  original_language: string;
  type?: string;
  synopsis_en: string;
  series_id?: string;
  series_name: string;
  series_kind?: string;
  series_order: string;
  series_label: string;
}

export interface AdminEditionDraft {
  title: string;
  author: string;
  language: string;
  synopsis: string;
  release_year: string;
}

export interface AdminCommitPayload {
  work_id?: string;
  work?: Record<string, unknown>;
  edition?: Record<string, unknown>;
  skip_reader?: boolean;
}


export interface AdminBatchImportResponse {
  jobs: AdminImportJob[];
  count: number;
  errors: string[];
}

export interface AdminBatchCommitPayload {
  job_ids: string[];
  options?: {
    skip_reader?: boolean;
  };
}

export interface AdminMediaDetailsResponse {
  item: {
    id: string;
    work_id?: string | null;
    title: string;
    creator: string;
    language: string;
    synopsis?: string | null;
    release_year?: number | null;
    cover_image_url?: string | null;
    format?: string | null;
    type?: string | null;
    metadata?: { source_filename?: string; [key: string]: unknown } | null;
  };
  work?: {
    id: string;
    original_title: string;
    title_en?: string | null;
    creator: string;
    original_language?: string | null;
    type?: string | null;
    synopsis?: string | null;
    synopsis_en?: string | null;
    series_id?: string | null;
    series_name?: string | null;
    series_order?: number | null;
    series_label?: string | null;
    default_cover_image_url?: string | null;
  } | null;
}
