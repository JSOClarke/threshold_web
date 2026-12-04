import React, { useEffect, useRef, useState } from "react";
import { BookOpen, FileText, Flag, GraduationCap, Image as ImageIcon, Layers, Volume2, X } from "lucide-react";
import { useContainWheel, usePopoverPosition } from "@/hooks/usePopoverPosition";
import { useSwipeDismiss } from "@/hooks/useSwipeDismiss";
import { downloadApkgDeck } from "@/lib/ankiApkgExport";
import { getPosMeta, parseMorphChips } from "@/lib/epub/epubGrammarUtils";
import { formatReadingValue } from "@/lib/pronunciation";
import { getFrequencyBand } from "@/lib/epub/epubHighlightUtils";
import { loadPopoverSize, POPOVER_SIZE_PRESETS, type PopoverSize } from "@/lib/epub/epubPopoverSize";
import { fetchWordImages, speakSpanish, translateSentence, type WordImagePair } from "@/lib/epub/epubParseClient";
import { EpubPopoverTabs } from "./EpubPopoverTabs";
import { ParseBugReportForm } from "./ParseBugReportForm";
import type { EpubPopoverAdapter, EpubPopoverTab, SelectedWordContext } from "@/types/epubReader.types";
import type { UserVocabStatus } from "@/types/vocabulary.types";

interface EpubWordPopoverProps {
  ctx: SelectedWordContext | null; userId?: string | null; language: string; bookTitle: string;
  statusMap: Record<string, UserVocabStatus>; onSetWordStatus: (canonicalId: string, status: UserVocabStatus | null) => void;
  onClose: () => void; adapter?: EpubPopoverAdapter;
}

export const EpubWordPopover: React.FC<EpubWordPopoverProps> = ({
  ctx, userId, language, bookTitle, statusMap, onSetWordStatus, onClose, adapter,
}) => {
  const defaultTab: EpubPopoverTab = adapter?.initialTab || "defs";
  const [tab, setTab] = useState<EpubPopoverTab>(defaultTab), [defLang, setDefLang] = useState<"en" | "es" | "both">(adapter?.initialDefLang || "en");
  const [translation, setTranslation] = useState<string | null>(null), [translating, setTranslating] = useState(false);
  const [images, setImages] = useState<WordImagePair | null>(null), [posOpen, setPosOpen] = useState(false), [bugOpen, setBugOpen] = useState(false), [settled, setSettled] = useState(false), [speaking, setSpeaking] = useState(false);
  const [size, setSize] = useState<PopoverSize>(() => adapter?.initialSize || loadPopoverSize());
  useEffect(() => { setSize(adapter?.initialSize || loadPopoverSize()); }, [ctx, adapter?.initialSize]);
  const sheetRef = useRef<HTMLDivElement>(null), bodyRef = useRef<HTMLDivElement>(null), speakGenRef = useRef(0);
  const preset = POPOVER_SIZE_PRESETS[size];
  const { top: topPos, left: leftPos } = usePopoverPosition(ctx?.anchorRect, sheetRef, preset.widthNum, preset.maxHNum);
  const swipe = useSwipeDismiss(Boolean(ctx), onClose, sheetRef, bodyRef);

  const c = ctx?.token.canonical, lemma = c?.lemma || ctx?.token.surface || "", canonicalId = c?.canonical_id || c?.id || "";
  const enDefs = c?.definitions || [], esDefs = c?.definitions_es || c?.es_definitions || [];

  const playWord = (rate = 1.0) => {
    if (!lemma) return;
    const gen = ++speakGenRef.current; setSpeaking(true);
    (adapter?.speak || speakSpanish)(lemma, language, rate, () => { if (speakGenRef.current === gen) setSpeaking(false); });
  };

  useEffect(() => {
    setTab(defaultTab); setTranslation(null); setImages(null); setPosOpen(false); setBugOpen(false); setSettled(false); setSpeaking(false); speakGenRef.current++;
    if (!ctx) return;
    if (adapter?.autoPlayAudio && lemma) playWord(1.0);
    let r2 = 0; const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setSettled(true)); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [ctx]);
  useEffect(() => {
    if (ctx && tab === "img" && !images) (adapter?.fetchImages || fetchWordImages)(lemma, enDefs[0] || "", language).then(setImages);
  }, [ctx, tab, images, lemma, enDefs, language, adapter]);

  useContainWheel(sheetRef, Boolean(ctx));

  if (!ctx) return null;

  const status = (canonicalId ? statusMap[canonicalId] : undefined) || ctx.token.user_status || null;
  const morphChips = parseMorphChips(ctx.token.morph, language), pos = c?.pos || ctx.token.pos || "", posMeta = getPosMeta(pos, language);
  const displayRank = c?.rank ?? c?.tubelex_rank ?? null, bandInfo = getFrequencyBand(displayRank);
  const rankSource = c?.rank_source || (c?.tubelex_rank ? "TubeLex" : "Rank"), displayLevel = c?.level || c?.cefr || null;
  const displayReading = c ? formatReadingValue(c) : "", showSurface = ctx.token.surface && ctx.token.surface.toLowerCase() !== lemma.toLowerCase();

  const handleTranslate = async () => {
    setTranslating(true);
    try { setTranslation(await (adapter?.translate || translateSentence)(ctx.sentence, language)); }
    catch { setTranslation("Could not translate sentence."); } finally { setTranslating(false); }
  };

  const handleExportAnki = () => void downloadApkgDeck([{
    canonical_id: canonicalId || lemma, lemma, pos: pos || "", cefr: c?.level || c?.cefr || "",
    ipa: c?.ipa || null, reading: c?.reading || null, frequency: 1, first_occurrence_index: 0, first_timestamp_ms: null,
    first_context_snippet: ctx.sentence, global_rank: displayRank,
    definitions: enDefs.length ? enDefs : esDefs,
    rankings: c?.rankings?.length ? c.rankings.map((r) => ({ source: r.source, rank: r.rank, count: r.count ?? null, cefr: r.level ?? null })) : [],
  }], statusMap, bookTitle, undefined, undefined, adapter?.locateWasm);

  return (
    <div className="fixed inset-0 z-50 overscroll-none bg-[#0F172A]/15 md:bg-transparent" onClick={onClose}>
        <div ref={sheetRef} data-epub-popover data-popover-size={size} onClick={(e) => e.stopPropagation()}
          style={{ "--desk-top": `${topPos}px`, "--desk-left": `${leftPos}px`, "--desk-w": `${preset.widthNum}px`, transform: swipe.dragY > 0 ? `translateY(${swipe.dragY}px)` : undefined } as React.CSSProperties}
          className={`fixed bottom-0 left-0 right-0 overscroll-none md:bottom-auto md:right-auto md:top-[var(--desk-top)] md:left-[var(--desk-left)] md:w-[var(--desk-w)] ${preset.containerClass} rounded-t-2xl md:rounded-2xl bg-white text-[#0F172A] shadow-[0_20px_45px_rgba(15,23,42,0.16),0_4px_12px_rgba(15,23,42,0.08)] overflow-hidden flex flex-col ${swipe.dragY === 0 ? (settled ? "transition-[transform,top] duration-200 ease-out" : "transition-transform duration-200 ease-out") : ""}`}>
        <div className="h-[3px] w-full shrink-0 bg-[#0F172A]" />
        <div className="md:hidden flex justify-center pt-2 pb-0.5 shrink-0"><div className="h-1 w-9 rounded-full bg-slate-300" /></div>
        <div ref={bodyRef} className={`${preset.bodyClass} overflow-y-auto overscroll-contain flex-1`}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-end gap-2">
                <span data-popover-lemma className={`font-serif font-medium leading-[1.02] tracking-[-0.02em] text-[#0F172A] ${preset.lemmaClass}`}>{lemma}</span>
                {displayReading && displayReading !== lemma && <span data-popover-reading className={`pb-0.5 font-mono font-medium text-[#64748B] ${preset.ipaClass}`}>{displayReading}</span>}
                <button type="button" onClick={(e) => playWord(e.shiftKey ? 0.72 : 1.0)} onContextMenu={(e) => { e.preventDefault(); playWord(0.72); }} aria-pressed={speaking} data-speaking={speaking ? "true" : "false"} title={speaking ? "Playing pronunciation…" : "Play pronunciation · Right-click for 0.7x slow"} className={`rounded-lg border p-1.5 cursor-pointer transition ${speaking ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] hover:border-[#CBD5E1] hover:bg-[#F1F5F9] hover:text-[#0F172A]"}`}>
                  <Volume2 className={`${preset.tabIconClass} ${speaking ? "animate-pulse" : ""}`} />
                </button>
              </div>
              {showSurface && <div className={`mt-1 text-[#64748B] ${preset.surfaceClass}`}>In text: “{ctx.token.surface}”</div>}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button type="button" onClick={() => setBugOpen((v) => !v)} title="Report parsing bug" aria-pressed={bugOpen} className={`rounded-lg p-1.5 cursor-pointer transition ${bugOpen ? "bg-[#0F172A] text-white" : "text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"}`}><Flag className={preset.tabIconClass} /></button>
              <button type="button" onClick={onClose} title="Close (Esc)" className="rounded-lg p-1.5 text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer"><X className={preset.tabIconClass} /></button>
            </div>
          </div>

          <div className={`flex flex-wrap items-center gap-1.5 font-medium ${preset.badgeRowClass}`}>
            {displayLevel && <span data-popover-badge className="inline-flex items-center gap-1 rounded-full border border-[#0F172A] bg-[#0F172A] px-2.5 py-0.5 text-white"><GraduationCap className={preset.badgeIconClass} />{displayLevel}</span>}
            {displayRank && <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-0.5 text-[#0F172A]"><Layers className={preset.badgeIconClass} />{rankSource} #{displayRank} ({bandInfo.label})</span>}
            {c?.subtlex_rank && (!c?.rank_source || c.rank_source !== "SUBTLEX-CH") && <span className="inline-flex items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[#475569]">SUBTLEX #{c.subtlex_rank}</span>}
            {(posMeta || pos) && <button type="button" onClick={() => posMeta && setPosOpen((v) => !v)} className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[#475569] hover:border-[#CBD5E1] hover:text-[#0F172A] cursor-pointer">{posMeta ? posMeta.label : pos}</button>}
            {morphChips.map((chip) => <span key={chip} className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-0.5 text-[#475569]">{chip}</span>)}
          </div>
          {posOpen && posMeta && (
            <div className={`rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 leading-[1.45] ${preset.calloutClass}`}>
              <div className="font-semibold text-[#0F172A]">{posMeta.label} · {posMeta.esLabel}</div>
              <div className="mt-0.5 text-[#64748B]">{posMeta.desc}</div>
            </div>
          )}

          {bugOpen && <ParseBugReportForm payload={{ userId, language, surface: ctx.token.surface || lemma, parsedLemma: lemma, parsedPos: pos, parsedReading: displayReading || null, canonicalId: canonicalId || null, sentence: ctx.sentence, source: adapter ? "extension" : "web_epub", bookTitle }} onSubmitCustom={adapter?.reportParseBug} onClose={() => setBugOpen(false)} />}
          <EpubPopoverTabs tab={tab} defLang={defLang} onChangeDefLang={setDefLang} enDefs={enDefs} esDefs={esDefs}
            phrases={ctx.phrases} iPlusOne={ctx.iPlusOne} sentence={ctx.sentence} language={language}
            canonicalId={canonicalId} userId={userId} statusMap={statusMap} translation={translation}
            translating={translating} images={images} onTranslate={handleTranslate} onExportAnki={handleExportAnki}
            adapter={adapter} sizePreset={preset} />
        </div>

        {canonicalId && (
          <div className="flex shrink-0 items-center gap-2 border-t border-[#E2E8F0] bg-white px-[18px] py-2">
            <button type="button" onClick={() => onSetWordStatus(canonicalId, status === "learning" ? null : "learning")} className={`flex-1 rounded-lg cursor-pointer transition ${preset.statusBtnClass} ${status === "learning" ? "bg-[#0F172A] font-semibold text-white hover:bg-[#1E293B]" : "bg-[#F1F5F9] font-medium text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]"}`}>Learn</button>
            <button type="button" onClick={() => onSetWordStatus(canonicalId, status === "known" ? null : "known")} className={`flex-1 rounded-lg cursor-pointer transition ${preset.statusBtnClass} ${status === "known" ? "bg-[#0F172A] font-semibold text-white hover:bg-[#1E293B]" : "bg-[#F1F5F9] font-medium text-[#475569] hover:bg-[#E2E8F0] hover:text-[#0F172A]"}`}>Known</button>
          </div>
        )}

        <div className="flex shrink-0 gap-1 border-t border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
          {([{ id: "defs", label: "Definitions", Icon: BookOpen }, { id: "ctx", label: "Sentence", Icon: FileText }, { id: "img", label: "Visual", Icon: ImageIcon }] as const).map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => setTab(id)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 rounded-lg cursor-pointer transition ${preset.tabBtnClass} ${tab === id ? "bg-[#0F172A] font-semibold text-white shadow-xs" : "font-medium text-[#64748B] hover:bg-white hover:text-[#0F172A]"}`}>
              <Icon className={preset.tabIconClass} /><span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
