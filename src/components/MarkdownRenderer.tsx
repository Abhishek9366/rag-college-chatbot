"use client";

import React from "react";

interface MarkdownRendererProps {
  content: string;
}

/**
 * Robust markdown parser and renderer for RAG chat responses.
 * Parses headers, bold, code blocks, lists, and tables without external ESM dependency issues.
 */
export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  if (!content) return null;

  // Split into lines for parsing
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let inCodeBlock = false;
  let codeBlockContent: string[] = [];
  let inTable = false;
  let tableRows: string[][] = [];

  const parseInline = (text: string): React.ReactNode => {
    // Process bold: **text**
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} className="font-semibold text-slate-100">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return <em key={i} className="italic text-slate-200">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={i} className="bg-slate-800 text-indigo-300 px-1.5 py-0.5 rounded font-mono text-[11px] border border-slate-700">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  const flushTable = (key: number) => {
    if (tableRows.length === 0) return null;
    const header = tableRows[0];
    const body = tableRows.slice(1);

    return (
      <div key={`table-${key}`} className="overflow-x-auto my-3 rounded-lg border border-slate-800">
        <table className="w-full text-left text-xs border-collapse">
          {header && (
            <thead className="bg-indigo-950/40 text-indigo-200 border-b border-slate-800">
              <tr>
                {header.map((col, idx) => (
                  <th key={idx} className="p-2.5 font-semibold">
                    {parseInline(col.trim())}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody className="divide-y divide-slate-800/60 bg-slate-900/30">
            {body.map((row, rIdx) => (
              <tr key={rIdx} className="hover:bg-slate-800/30">
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="p-2.5 text-slate-300">
                    {parseInline(cell.trim())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code blocks ```
    if (line.startsWith("```")) {
      if (inCodeBlock) {
        elements.push(
          <pre key={`code-${i}`} className="p-3 my-2 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto text-xs text-indigo-300 font-mono">
            <code>{codeBlockContent.join("\n")}</code>
          </pre>
        );
        codeBlockContent = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockContent.push(line);
      continue;
    }

    // Tables | col 1 | col 2 |
    if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
      // Check if separator line |---|---|
      if (/^\|[\s-:]+\|/.test(line.trim())) {
        continue;
      }
      const cells = line.split("|").slice(1, -1);
      tableRows.push(cells);
      inTable = true;
      continue;
    } else if (inTable) {
      elements.push(flushTable(i));
      tableRows = [];
      inTable = false;
    }

    // Headings
    if (line.startsWith("### ")) {
      elements.push(<h3 key={i} className="text-base font-bold text-indigo-200 mt-3 mb-1.5">{parseInline(line.slice(4))}</h3>);
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(<h2 key={i} className="text-lg font-bold text-white mt-4 mb-2">{parseInline(line.slice(3))}</h2>);
      continue;
    }
    if (line.startsWith("# ")) {
      elements.push(<h1 key={i} className="text-xl font-bold text-white mt-4 mb-2">{parseInline(line.slice(2))}</h1>);
      continue;
    }

    // Bullet points
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      elements.push(
        <li key={i} className="ml-4 list-disc text-slate-200 my-1 text-xs sm:text-sm">
          {parseInline(line.trim().slice(2))}
        </li>
      );
      continue;
    }

    // Numbered lists
    const numMatch = line.trim().match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <li key={i} className="ml-4 list-decimal text-slate-200 my-1 text-xs sm:text-sm">
          {parseInline(numMatch[2])}
        </li>
      );
      continue;
    }

    // Empty lines / Paragraphs
    if (!line.trim()) {
      elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(
        <p key={i} className="my-1 text-xs sm:text-sm text-slate-200 leading-relaxed">
          {parseInline(line)}
        </p>
      );
    }
  }

  if (inTable && tableRows.length > 0) {
    elements.push(flushTable(lines.length));
  }

  return <div className="space-y-1">{elements}</div>;
}
