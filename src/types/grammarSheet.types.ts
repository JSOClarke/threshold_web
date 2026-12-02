export interface GrammarEntry {
  form: string;
  cue: string;
  example: string;
  gloss: string;
  note?: string;
}

export interface GrammarCategory {
  id: string;
  title: string;
  summary: string;
  entries: GrammarEntry[];
}

export interface GrammarSheet {
  language: string;
  name: string;
  nativeName: string;
  categories: GrammarCategory[];
}
