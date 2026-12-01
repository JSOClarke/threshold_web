export interface PosMeta {
  label: string;
  esLabel: string;
  desc: string;
}

const POS_META: Record<string, PosMeta> = {
  NOUN: { label: "Noun", esLabel: "Sustantivo", desc: "Names a person, place, thing, or concept. Inflects for masculine/feminine gender and singular/plural number." },
  VERB: { label: "Verb", esLabel: "Verbo", desc: "Expresses an action, occurrence, or state. Conjugates across mood, tense, person, and number." },
  AUX: { label: "Auxiliary", esLabel: "Verbo Auxiliar", desc: "Helper verb (such as haber, ser, estar) forming compound tenses, passives, or progressive constructions." },
  ADJ: { label: "Adjective", esLabel: "Adjetivo", desc: "Modifies a noun to describe a quality or state, agreeing in gender and number." },
  ADV: { label: "Adverb", esLabel: "Adverbio", desc: "Modifies a verb, adjective, or clause (manner, time, place, or degree). Invariable in form." },
  PRON: { label: "Pronoun", esLabel: "Pronombre", desc: "Substitutes for a noun phrase (subject, object, reflexive, relative, or interrogative)." },
  DET: { label: "Determiner", esLabel: "Determinante", desc: "Introduces a noun (articles el/la/un, demonstratives, or possessives)." },
  ADP: { label: "Preposition", esLabel: "Preposición", desc: "Links a noun or pronoun to another element in the clause (e.g., de, en, con, por, para)." },
  CCONJ: { label: "Conjunction", esLabel: "Conjunción", desc: "Connects words, phrases, or independent clauses (e.g., y, o, pero)." },
  SCONJ: { label: "Subordinator", esLabel: "Conjunción Subordinante", desc: "Introduces a dependent clause (e.g., que, porque, aunque, si)." },
  PROPN: { label: "Proper Noun", esLabel: "Nombre Propio", desc: "Specific name of a person, place, or organization." },
};

const BASE_MORPH = {
  vform: { Inf: "Infinitive", Ger: "Gerund", Part: "Participle" } as Record<string, string>,
  mood: { Ind: "Indicative", Sub: "Subjunctive", Imp: "Imperative", Cnd: "Conditional" } as Record<string, string>,
  tense: { Pres: "Present", Past: "Past", Imp: "Imperfect", Fut: "Future", Cond: "Conditional" } as Record<string, string>,
  person: { "1": "1st Person", "2": "2nd Person", "3": "3rd Person" } as Record<string, string>,
  number: { Sing: "Singular", Plur: "Plural" } as Record<string, string>,
  gender: { Masc: "Masculine", Fem: "Feminine", Neut: "Neuter" } as Record<string, string>,
};

const JA_POS_META: Record<string, PosMeta> = {
  NOUN: { label: "Noun", esLabel: "名詞", desc: "Names a person, place, thing, or concept. Does not inflect for gender or number in Japanese." },
  VERB: { label: "Verb", esLabel: "動詞", desc: "Expresses an action, occurrence, or state. Conjugates for tense, polarity, politeness, passive, and causative." },
  AUX: { label: "Auxiliary", esLabel: "助動詞", desc: "Auxiliary verb or copula (だ, です, ます, たい, etc.) attaching to stems to express tense, politeness, or modality." },
  ADJ: { label: "Adjective", esLabel: "形容詞", desc: "Modifies a noun or acts as a predicate (i-adjectives inflect directly; na-adjectives take な/だ)." },
  ADV: { label: "Adverb", esLabel: "副詞", desc: "Modifies a verb, adjective, or clause (degree, manner, time, or mimetic/onomatopoeic adverb)." },
  PRON: { label: "Pronoun", esLabel: "代名詞", desc: "Personal or demonstrative pronoun (私, 彼, これ, それ, 何, etc.)." },
  ADP: { label: "Particle", esLabel: "助詞", desc: "Grammatical particle marking case, topic, emphasis, or clause relation (は, が, を, に, で, も, って, etc.)." },
  CCONJ: { label: "Conjunction", esLabel: "接続詞", desc: "Connects clauses or sentences (そして, でも, けれど, etc.)." },
  SCONJ: { label: "Conjunction", esLabel: "接続助詞", desc: "Links a subordinate clause to a main clause." },
  INTJ: { label: "Interjection", esLabel: "感動詞", desc: "Exclamation, greeting, or conversational filler." },
  PROPN: { label: "Proper Noun", esLabel: "固有名詞", desc: "Specific name of a person, place, or organization." },
  V1: { label: "Ichidan Verb", esLabel: "一段動詞", desc: "Ru-verb (ichidan) that conjugates by dropping the final る (e.g. 食べる → 食べない / 食べた)." },
  V5: { label: "Godan Verb", esLabel: "五段動詞", desc: "U-verb (godan) that shifts its final kana across the five vowel rows (a-i-u-e-o)." },
  VS: { label: "Suru Verb", esLabel: "サ変動詞", desc: "Noun or verbal noun that forms a verb with する." },
  VK: { label: "Kuru Verb", esLabel: "カ変動詞", desc: "Irregular verb 来る (くる)." },
  "ADJ-I": { label: "i-Adjective", esLabel: "形容詞", desc: "True adjective ending in い; conjugates directly for past (-かった), negative (-くない), and adverbial (-く)." },
  "ADJ-NA": { label: "na-Adjective", esLabel: "形容動詞", desc: "Adjectival noun taking な before nouns and だ/です as a predicate." },
  PRT: { label: "Particle", esLabel: "助詞", desc: "Grammatical particle marking topic, case, quotation, or sentence-final nuance." },
  EXP: { label: "Expression", esLabel: "表現", desc: "Set phrase, idiom, or multi-word grammatical expression." },
};

export function getPosMeta(pos?: string | null, language = "es"): PosMeta | null {
  if (!pos) return null;
  const upper = pos.toUpperCase();
  const isJa = (language || "").toLowerCase().startsWith("ja");
  if (isJa) {
    if (JA_POS_META[upper]) return JA_POS_META[upper];
    if (upper.startsWith("V5")) return JA_POS_META.V5;
    if (upper.startsWith("VS")) return JA_POS_META.VS;
    if (upper.startsWith("V1")) return JA_POS_META.V1;
    if (upper === "N" || upper.startsWith("N-")) return JA_POS_META.NOUN;
    if (upper === "PN") return JA_POS_META.PRON;
    if (upper === "INT") return JA_POS_META.INTJ;
    if (upper === "CONJ") return JA_POS_META.CCONJ;
  }
  return POS_META[upper] || null;
}

export function parseMorphChips(morph?: string | Record<string, string> | null, language = "es"): string[] {
  if (!morph) return [];
  const lang = (language || "es").toLowerCase().slice(0, 2);
  if (lang === "ja" && typeof morph === "string" && !morph.includes("=")) {
    return morph.split(/\s*[·|]\s*/).map((s) => s.trim()).filter(Boolean);
  }
  const map: Record<string, string> = {};
  if (typeof morph === "string") {
    for (const part of morph.split("|")) {
      const [k, v] = part.split("=");
      if (k && v) map[k] = v;
    }
  } else {
    Object.assign(map, morph);
  }
  const tenseMap = lang === "es" ? { ...BASE_MORPH.tense, Past: "Preterite" } : lang === "fr" ? { ...BASE_MORPH.tense, Past: "Passé Simple" } : BASE_MORPH.tense;

  const chips: string[] = [];
  if (map.VerbForm && BASE_MORPH.vform[map.VerbForm]) chips.push(BASE_MORPH.vform[map.VerbForm]);
  if (map.Tense && tenseMap[map.Tense]) chips.push(tenseMap[map.Tense]);
  if (map.Mood && BASE_MORPH.mood[map.Mood]) chips.push(BASE_MORPH.mood[map.Mood]);
  if (map.Person && BASE_MORPH.person[map.Person]) chips.push(BASE_MORPH.person[map.Person]);
  if (map.Gender && BASE_MORPH.gender[map.Gender]) chips.push(BASE_MORPH.gender[map.Gender]);
  if (map.Number && BASE_MORPH.number[map.Number]) chips.push(BASE_MORPH.number[map.Number]);
  return chips;
}
