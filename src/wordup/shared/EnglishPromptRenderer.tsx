import React from "react";

interface EnglishPromptRendererProps {
   prompt: string;
   /** When provided (e.g., during answer reveal or GameOverView), fills `___` inline. */
   revealAnswer?: string | null;
   /** Compact mode for GameOverView round breakdown cards. */
   compact?: boolean;
}

const TOKEN_SPLIT_RX = /(\*\*[^*]+\*\*|_{3,})/g;

function renderRichLine(
   line: string,
   revealAnswer: string | null | undefined,
   compact: boolean,
): React.ReactNode {
   const parts = line.split(TOKEN_SPLIT_RX);
   return parts.map((segment, idx) => {
      if (!segment) return null;

      // Inline **spotlight** token (used by Word Class & emphasis cues)
      if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) {
         const inner = segment.slice(2, -2);
         return (
            <span
               key={idx}
               className={`inline-block rounded-md bg-sky-500/20 border border-sky-400/45 text-sky-200 font-black ${
                  compact ? "px-1 py-0" : "px-1.5 py-0.5 mx-0.5"
               }`}
            >
               {inner}
            </span>
         );
      }

      // Cloze blank slot (`___` or `_____`)
      if (/^_{3,}$/.test(segment)) {
         if (revealAnswer) {
            return (
               <span
                  key={idx}
                  data-testid="english-blank-filled"
                  className={`inline-block rounded-md bg-correct/20 border border-correct/60 text-correct font-extrabold ${
                     compact ? "px-1.5 py-0 mx-0.5" : "px-2 py-0.5 mx-1 shadow-[0_0_12px_rgba(46,204,113,0.25)]"
                  }`}
               >
                  {revealAnswer}
               </span>
            );
         }
         return (
            <span
               key={idx}
               data-testid="english-blank-slot"
               aria-label="blank"
               className={`inline-block align-baseline rounded-md border-b-2 border-amber-400/80 bg-amber-400/12 text-amber-300 font-black tracking-widest ${
                  compact ? "px-2 py-0 mx-0.5 text-[10px]" : "px-3 py-0.5 mx-1 text-sm"
               }`}
            >
               ___
            </span>
         );
      }

      return <React.Fragment key={idx}>{segment}</React.Fragment>;
   });
}

/**
 * Purpose-built typography renderer for English Language prompts:
 * - Separates multi-line instruction kickers from quoted sentence contexts
 * - Highlights `___` cloze slots and animates/fills them with `revealAnswer` on reveal
 * - Spotlights `**target**` words cleanly without using `dangerouslySetInnerHTML`
 */
export const EnglishPromptRenderer: React.FC<EnglishPromptRendererProps> = ({
   prompt,
   revealAnswer,
   compact = false,
}) => {
   if (!prompt) return null;

   const lines = prompt
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);

   if (lines.length >= 2) {
      const [kicker, ...rest] = lines;
      const body = rest.join("\n");
      return (
         <span className={`flex flex-col ${compact ? "gap-1 text-left" : "gap-1.5 items-center text-center"}`}>
            <span
               className={
                  compact
                     ? "text-[10px] font-bold uppercase tracking-wider text-white/55"
                     : "text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-white/60"
               }
            >
               {renderRichLine(kicker, undefined, compact)}
            </span>
            <span
               className={
                  compact
                     ? "text-xs font-bold text-white leading-relaxed"
                     : "block font-bold text-white leading-snug"
               }
            >
               {renderRichLine(body, revealAnswer, compact)}
            </span>
         </span>
      );
   }

   return (
      <span className="whitespace-pre-line">
         {renderRichLine(lines[0] ?? prompt, revealAnswer, compact)}
      </span>
   );
};

export default EnglishPromptRenderer;
