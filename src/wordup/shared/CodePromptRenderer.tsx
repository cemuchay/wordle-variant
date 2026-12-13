import React from "react";
import FormulaRenderer from "./FormulaRenderer";

interface CodePromptRendererProps {
   prompt: string;
   compact?: boolean;
   className?: string;
}

const CS_KEYWORDS = new Set([
   "const",
   "let",
   "var",
   "function",
   "return",
   "if",
   "else",
   "elif",
   "for",
   "while",
   "in",
   "of",
   "def",
   "class",
   "true",
   "false",
   "True",
   "False",
   "None",
   "null",
   "undefined",
   "NaN",
   "typeof",
   "new",
   "async",
   "await",
   "and",
   "or",
   "not",
   "print",
   "SELECT",
   "FROM",
   "WHERE",
   "GROUP",
   "BY",
   "HAVING",
   "JOIN",
   "LEFT",
   "INNER",
   "RIGHT",
   "ORDER",
   "LIMIT",
   "DISTINCT",
   "COUNT",
   "SUM",
   "AVG",
   "AS",
   "ON",
   "AND",
   "OR",
   "NOT",
   "NULL",
   "IS",
   "git",
   "chmod",
]);

function renderHighlightedCodeLine(line: string, keyPrefix: string): React.ReactNode {
   const tokenRe =
      /(\/\/.*$|#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b0x[0-9a-fA-F]+\b|\b0b[01]+\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
   const out: React.ReactNode[] = [];
   let lastIdx = 0;
   let m: RegExpExecArray | null;
   let tIdx = 0;

   while ((m = tokenRe.exec(line)) !== null) {
      if (m.index > lastIdx) {
         out.push(
            <React.Fragment key={`${keyPrefix}-p-${tIdx++}`}>
               {line.slice(lastIdx, m.index)}
            </React.Fragment>,
         );
      }
      const tok = m[0];
      let tone = "text-slate-100";
      if (tok.startsWith("//") || tok.startsWith("#")) {
         tone = "text-slate-400 italic";
      } else if (tok.startsWith('"') || tok.startsWith("'")) {
         tone = "text-emerald-300";
      } else if (/^(0x|0b|\d)/.test(tok)) {
         tone = "text-amber-300";
      } else if (CS_KEYWORDS.has(tok)) {
         tone = "text-sky-300 font-bold";
      }
      out.push(
         <span key={`${keyPrefix}-t-${tIdx++}`} className={tone}>
            {tok}
         </span>,
      );
      lastIdx = m.index + tok.length;
   }

   if (lastIdx < line.length) {
      out.push(
         <React.Fragment key={`${keyPrefix}-end`}>
            {line.slice(lastIdx)}
         </React.Fragment>,
      );
   }
   return out.length > 0 ? out : line;
}

function renderProseWithInlineCode(
   text: string,
   keyPrefix: string,
   compact?: boolean,
   tone: "dark" | "light" = "dark",
): React.ReactNode {
   const parts = text.split(/(`[^`\n]+`)/g);
   const chipToneClass =
      tone === "light"
         ? "text-slate-900 bg-slate-200/80 border-slate-300"
         : "text-sky-200 bg-sky-500/15 border-sky-400/30";

   return parts.map((part, idx) => {
      if (!part) return null;
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
         const prevPart = idx > 0 ? parts[idx - 1] : "";
         const nextPart = idx + 1 < parts.length ? parts[idx + 1] : "";
         const snugLeft = prevPart === "" || /[([{"'\s]$/.test(prevPart);
         const snugRight = nextPart === "" || /^[?.,:;!)}\]"']/.test(nextPart);
         const marginClass = `${snugLeft ? "ml-0" : "ml-0.5"} ${snugRight ? "mr-0" : "mr-0.5"}`;
         return (
            <code
               key={`${keyPrefix}-ic-${idx}`}
               data-testid="inline-code-chip"
               className={`font-mono font-bold ${chipToneClass} border rounded-md px-1.5 py-0.5 ${marginClass} ${
                  compact ? "text-[0.88em]" : "text-[0.82em]"
               }`}
            >
               {part.slice(1, -1)}
            </code>
         );
      }
      if (part.includes("$")) {
         return (
            <FormulaRenderer
               key={`${keyPrefix}-fm-${idx}`}
               text={part}
            />
         );
      }
      return <React.Fragment key={`${keyPrefix}-tx-${idx}`}>{part}</React.Fragment>;
   });
}

export interface InlineCodeTextProps {
   text: string;
   tone?: "dark" | "light";
   compact?: boolean;
   className?: string;
}

/**
 * Renders inline `` `code` `` chips and inline `$math$` formulas inside CS choices,
 * explanations, and review rows.
 */
export const InlineCodeText: React.FC<InlineCodeTextProps> = ({
   text,
   tone = "dark",
   compact = false,
   className = "",
}) => {
   if (!text) return null;
   return (
      <span className={`inline ${className}`}>
         {renderProseWithInlineCode(text, "cs-inline", compact, tone)}
      </span>
   );
};

/**
 * Pure-React micro-code prompt renderer for Computer Science questions.
 * Renders prose + inline `code` chips + compact fenced 1-4 line code cards with zero external libraries.
 */
const CodePromptRenderer: React.FC<CodePromptRendererProps> = ({
   prompt,
   compact = false,
   className = "",
}) => {
   if (!prompt) return null;

   const segments = prompt.split(/(```[a-zA-Z0-9_-]*\n[\s\S]*?```)/g);
   const hasBlock = segments.some((s) => s.startsWith("```") && s.endsWith("```"));

   if (!hasBlock) {
      return (
         <span className={`inline ${className}`}>
            {renderProseWithInlineCode(prompt, "cs-prose", compact)}
         </span>
      );
   }

   return (
      <span className={`flex flex-col items-center gap-2 ${className}`}>
         {segments.map((seg, idx) => {
            const trimmed = seg.trim();
            if (!trimmed) return null;

            if (trimmed.startsWith("```") && trimmed.endsWith("```")) {
               const firstNewline = trimmed.indexOf("\n");
               const lang = firstNewline > 3 ? trimmed.slice(3, firstNewline).trim() : "";
               const body =
                  firstNewline >= 0
                     ? trimmed.slice(firstNewline + 1, -3).replace(/\n$/, "")
                     : trimmed.slice(3, -3).trim();
               const lines = body.split("\n");

               return (
                  <span
                     key={`cs-blk-${idx}`}
                     data-testid="code-snippet-block"
                     className={`block w-full ${
                        compact ? "max-w-full text-[11px]" : "max-w-md text-xs sm:text-sm"
                     } text-left rounded-xl border border-sky-400/25 bg-[#0b1220]/95 shadow-inner overflow-x-auto`}
                  >
                     {lang && (
                        <span className="flex items-center justify-between px-3 py-1 border-b border-white/10 bg-white/[0.03] text-[9px] font-black uppercase tracking-widest text-sky-300/80">
                           <span>{lang}</span>
                           <span className="flex gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-400/70" />
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400/70" />
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/70" />
                           </span>
                        </span>
                     )}
                     <span className="block font-mono leading-relaxed px-3 py-2 whitespace-pre">
                        {lines.map((line, lIdx) => (
                           <span key={`cs-l-${idx}-${lIdx}`} className="block">
                              {renderHighlightedCodeLine(line, `cs-l-${idx}-${lIdx}`)}
                           </span>
                        ))}
                     </span>
                  </span>
               );
            }

            return (
               <span key={`cs-p-${idx}`} className="block">
                  {renderProseWithInlineCode(trimmed, `cs-p-${idx}`, compact)}
               </span>
            );
         })}
      </span>
   );
};

export default CodePromptRenderer;
