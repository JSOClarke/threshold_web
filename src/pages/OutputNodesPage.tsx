import React, { useEffect, useMemo, useState } from "react";
import { fetchOutputNodeSrs, gradeOutputNodeSrs, type OutputNodeSrsRecord } from "@/api/outputNodes.api";
import { OutputDrillView } from "@/components/output/OutputDrillView";
import { OutputNodeDetail } from "@/components/output/OutputNodeDetail";
import { OutputNodeList } from "@/components/output/OutputNodeList";
import { OutputNodesHeader } from "@/components/output/OutputNodesHeader";
import type { FsrsRating } from "@/lib/fsrs";
import {
  buildImplementationMap, filterOutputNodes, getOutputModule,
  OUTPUT_CORE_OS, readOutputProgress, writeOutputProgress,
} from "@/lib/outputNodes";
import type { OutputPracticeStatus } from "@/types/outputNodes.types";

interface OutputNodesPageProps {
  userId?: string | null;
  activeLanguage?: string;
}

export const OutputNodesPage: React.FC<OutputNodesPageProps> = ({ userId, activeLanguage = "es" }) => {
  const mod = useMemo(() => getOutputModule(activeLanguage), [activeLanguage]);
  const implMap = useMemo(() => buildImplementationMap(mod), [mod]);

  const [mode, setMode] = useState<"explore" | "drill">("explore");
  const [selectedDomainId, setSelectedDomainId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNodeId, setSelectedNodeId] = useState<number>(1);
  const [srsMap, setSrsMap] = useState<Record<number, OutputNodeSrsRecord>>({});
  const [progressMap, setProgressMap] = useState<Record<number, OutputPracticeStatus>>(() =>
    readOutputProgress(activeLanguage)
  );

  useEffect(() => {
    setProgressMap(readOutputProgress(activeLanguage));
    void fetchOutputNodeSrs(userId, activeLanguage).then((loaded) => {
      setSrsMap(loaded);
      setProgressMap((prev) => {
        const merged = { ...prev };
        for (const rec of Object.values(loaded)) {
          merged[rec.nodeId] = rec.status === "mastered" ? "got_it" : "practice";
        }
        return merged;
      });
    });
  }, [userId, activeLanguage]);

  const filteredNodes = useMemo(() => filterOutputNodes(OUTPUT_CORE_OS.nodes, implMap, selectedDomainId, searchQuery), [implMap, selectedDomainId, searchQuery]);

  useEffect(() => {
    if (filteredNodes.length > 0 && !filteredNodes.some((n) => n.id === selectedNodeId)) setSelectedNodeId(filteredNodes[0].id);
  }, [filteredNodes, selectedNodeId]);

  useEffect(() => {
    if (mode !== "explore" || filteredNodes.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
      e.preventDefault();
      const idx = filteredNodes.findIndex((n) => n.id === selectedNodeId);
      setSelectedNodeId(filteredNodes[e.key === "ArrowDown" ? Math.min(filteredNodes.length - 1, idx + 1) : Math.max(0, idx - 1)].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, filteredNodes, selectedNodeId]);

  const handleSetStatus = (nodeId: number, status: OutputPracticeStatus | null) => {
    setProgressMap((prev) => {
      const next = { ...prev };
      if (status === null) delete next[nodeId];
      else next[nodeId] = status;
      writeOutputProgress(activeLanguage, next);
      return next;
    });
  };

  const handleRateNode = (nodeId: number, nodeSlug: string, rating: FsrsRating) => {
    void gradeOutputNodeSrs(userId, activeLanguage, nodeId, nodeSlug, srsMap[nodeId], rating).then((updated) => {
      setSrsMap((prev) => ({ ...prev, [nodeId]: updated }));
      handleSetStatus(nodeId, updated.status === "mastered" ? "got_it" : "practice");
    });
  };

  const masteredCount = useMemo(
    () => Object.values(progressMap).filter((s) => s === "got_it").length,
    [progressMap]
  );
  const selectedNode = OUTPUT_CORE_OS.nodes.find((n) => n.id === selectedNodeId) || OUTPUT_CORE_OS.nodes[0];
  const selectedImpl = implMap.get(selectedNode.id);
  const selectedDomain = OUTPUT_CORE_OS.domains.find((d) => d.id === selectedNode.domainId);

  return (
    <div className="space-y-5">
      <OutputNodesHeader
        nativeName={mod?.nativeName}
        masteredCount={masteredCount}
        mode={mode}
        onChangeMode={setMode}
      />

      {!mod ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-16 text-center space-y-2">
          <p className="font-serif text-lg text-slate-900">
            Output Nodes module coming soon for this language
          </p>
          <p className="text-xs text-slate-500">
            Switch to Spanish, French, or Japanese in the top bar to explore and drill all 40 communicative intents.
          </p>
        </div>
      ) : mode === "explore" && selectedImpl ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4">
            <OutputNodeList
              domains={OUTPUT_CORE_OS.domains}
              nodes={filteredNodes}
              selectedNodeId={selectedNode.id}
              selectedDomainId={selectedDomainId}
              searchQuery={searchQuery}
              progressMap={progressMap}
              onSelectNode={setSelectedNodeId}
              onSelectDomain={setSelectedDomainId}
              onSearchChange={setSearchQuery}
            />
          </div>
          <div className="lg:col-span-8">
            <OutputNodeDetail
              node={selectedNode}
              domain={selectedDomain}
              impl={selectedImpl}
              language={activeLanguage}
              status={progressMap[selectedNode.id]}
              onSetStatus={handleSetStatus}
            />
          </div>
        </div>
      ) : (
        <OutputDrillView
          domains={OUTPUT_CORE_OS.domains}
          nodes={OUTPUT_CORE_OS.nodes}
          implMap={implMap}
          srsMap={srsMap}
          language={activeLanguage}
          onRateNode={handleRateNode}
        />
      )}
    </div>
  );
};
