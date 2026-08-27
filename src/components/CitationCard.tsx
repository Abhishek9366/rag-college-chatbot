"use client";

import { useState } from "react";
import { Citation } from "@/types";
import { BookOpen, ChevronDown, ChevronUp, FileText, CheckCircle2 } from "lucide-react";

interface CitationCardProps {
  citations: Citation[];
}

export default function CitationCard({ citations }: CitationCardProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  if (!citations || citations.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-800/80">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400 mb-2">
        <BookOpen className="w-3.5 h-3.5" />
        <span>Verified College Knowledge Sources ({citations.length}):</span>
      </div>

      <div className="flex flex-col gap-2">
        {citations.map((cite, index) => {
          const isExpanded = expandedIndex === index;
          return (
            <div
              key={index}
              className="rounded-lg border border-slate-800 bg-slate-900/60 hover:border-indigo-500/40 transition-all text-xs overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedIndex(isExpanded ? null : index)}
                className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                  <span className="font-medium text-slate-200 truncate">
                    {cite.documentTitle || cite.filename}
                  </span>
                  {cite.pageNumber && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700">
                      Page {cite.pageNumber}
                    </span>
                  )}
                  {cite.similarityScore !== undefined && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-emerald-400">
                      <CheckCircle2 className="w-3 h-3" />
                      {Math.round(cite.similarityScore * 100)}% match
                    </span>
                  )}
                </div>

                <div className="text-slate-400 flex-shrink-0">
                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </div>
              </button>

              {isExpanded && (
                <div className="px-3 py-2.5 bg-slate-950/70 border-t border-slate-800 text-slate-300 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                  {cite.chunkSnippet}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
