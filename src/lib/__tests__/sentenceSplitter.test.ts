import { describe, expect, it } from "vitest";
import { extractSentenceAround, groupTokensBySentence, splitSentenceSpans } from "../epub/sentenceSplitter";

describe("sentenceSplitter", () => {
  it("keeps Spanish ellipsis hesitations inside questions intact", () => {
    const s1 = "¿Recoger mujeres inocentes que… que se hospedan en su hotel?";
    expect(splitSentenceSpans(s1, "es").map((s) => s.text)).toEqual([s1]);

    const s2 = "¿Recoger mujeres inocentes que... que se hospedan en su hotel?";
    expect(splitSentenceSpans(s2, "es").map((s) => s.text)).toEqual([s2]);

    const idx = s1.indexOf("hospedan");
    expect(extractSentenceAround(s1, idx, idx + 8, "es")).toBe(s1);
  });

  it("splits Spanish ellipsis when followed by a new uppercase sentence outside ¿...?", () => {
    const text = "No sabía qué decir… Mañana hablaré con él.";
    expect(splitSentenceSpans(text, "es").map((s) => s.text)).toEqual([
      "No sabía qué decir…",
      "Mañana hablaré con él.",
    ]);
  });

  it("does not split on Spanish, French, or English abbreviations and decimals", () => {
    const es = "El Sr. García y la Dra. López llegaron a las 3.5 horas. ¡Qué sorpresa!";
    expect(splitSentenceSpans(es, "es").map((s) => s.text)).toEqual([
      "El Sr. García y la Dra. López llegaron a las 3.5 horas.",
      "¡Qué sorpresa!",
    ]);

    const fr = "M. Dupont et Mme. Bovary ont parlé de etc. avant de partir. Ensuite ils sont sortis.";
    expect(splitSentenceSpans(fr, "fr").map((s) => s.text)).toEqual([
      "M. Dupont et Mme. Bovary ont parlé de etc. avant de partir.",
      "Ensuite ils sont sortis.",
    ]);
  });

  it("handles Spanish em-dash dialogue tags and French guillemets", () => {
    const es = "—¡No puedo! —dijo ella. Luego se fue.";
    expect(splitSentenceSpans(es, "es").map((s) => s.text)).toEqual([
      "—¡No puedo! —dijo ella.",
      "Luego se fue.",
    ]);

    const fr = "M. Dupont a dit : « C'est… vraiment incroyable ! » Puis il est parti.";
    expect(splitSentenceSpans(fr, "fr").map((s) => s.text)).toEqual([
      "M. Dupont a dit : « C'est… vraiment incroyable ! »",
      "Puis il est parti.",
    ]);
  });

  it("handles Japanese ellipses and quote attributions", () => {
    const ja = "「あの…すみません。」と彼は言った。次の日、雨が降った。";
    expect(splitSentenceSpans(ja, "ja").map((s) => s.text)).toEqual([
      "「あの…すみません。」と彼は言った。",
      "次の日、雨が降った。",
    ]);
  });

  it("groups tokens by sentence accurately without splitting on ellipsis", () => {
    const text = "¿Recoger mujeres inocentes que… que se hospedan en su hotel? Sí, claro.";
    const words = ["¿", "Recoger", "mujeres", "inocentes", "que", "…", "que", "se", "hospedan", "en", "su", "hotel", "?", "Sí", ",", "claro", "."];
    const tokens: Array<{ start: number; end: number; surface: string }> = [];
    let cursor = 0;
    for (const w of words) {
      const start = text.indexOf(w, cursor);
      tokens.push({ start, end: start + w.length, surface: w });
      cursor = start + w.length;
    }
    const groups = groupTokensBySentence(text, tokens, "es");
    expect(groups).toHaveLength(2);
    expect(groups[0].map((i) => tokens[i].surface).join(" ")).toContain("Recoger mujeres inocentes que … que se hospedan");
    expect(groups[1].map((i) => tokens[i].surface)).toEqual(["Sí", ",", "claro", "."]);
  });
});
