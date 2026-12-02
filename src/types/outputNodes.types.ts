export interface OutputDomain {
  id: number;
  slug: string;
  title: string;
  description: string;
}

export interface OutputNode {
  id: number;
  slug: string;
  domainId: number;
  job: string;
  englishGloss: string;
  slots: string[];
  scenarioPrompt: string;
}

export interface OutputCoreOS {
  schemaVersion: string;
  name: string;
  description?: string;
  domains: OutputDomain[];
  nodes: OutputNode[];
}

export interface OutputDefaultFrame {
  pattern: string;
  example: string;
}

export interface OutputRegisterVariants {
  summary: string;
  casual?: string;
  neutral?: string;
  polite?: string;
  alternatives?: string[];
}

export interface OutputNodeImplementation {
  nodeId: number;
  nodeSlug: string;
  defaultFrame: OutputDefaultFrame;
  registerVariants: OutputRegisterVariants;
  framingTraps: string[];
  slotConstraints: string[];
  slotMapping?: Record<string, string[]>;
}

export interface OutputLanguageModule {
  schemaVersion: string;
  languageCode: string;
  name: string;
  nativeName: string;
  notes?: string;
  registers: string[];
  implementations: OutputNodeImplementation[];
}

export type OutputPracticeStatus = "got_it" | "practice";
