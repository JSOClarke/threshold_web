import React from "react";
import { GrammarSheetView } from "@/components/grammar/GrammarSheetView";

interface GrammarPageProps {
  activeLanguage?: string;
}

export const GrammarPage: React.FC<GrammarPageProps> = ({ activeLanguage = "es" }) => (
  <GrammarSheetView language={activeLanguage} />
);
