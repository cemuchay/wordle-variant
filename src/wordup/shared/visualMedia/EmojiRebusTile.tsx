import React from "react";
import {
   getEmojiPuzzleById,
   parseEmojiToken,
} from "../../../../supabase/functions/generate-match-questions/visual/emojiBlitzCatalog.ts";

interface EmojiRebusTileProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

/**
 * Splits a multi-emoji string into visual grapheme clusters safely (preserves ZWJ & variation selectors).
 */
function splitGraphemes(str: string): string[] {
   if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
      const seg = new Intl.Segmenter("en", { granularity: "grapheme" });
      return Array.from(seg.segment(str), (s) => s.segment).filter((g) => g.trim().length > 0);
   }
   return Array.from(str).filter((g) => g.trim().length > 0);
}

export const EmojiRebusTile: React.FC<EmojiRebusTileProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const id = parseEmojiToken(token);
   if (!id) return null;
   const entry = getEmojiPuzzleById(id);
   if (!entry) return null;

   const graphemes = splitGraphemes(entry.emojis);
   const sizeClass =
      variant === "grid"
         ? "text-2xl sm:text-3xl gap-1"
         : variant === "thumb"
           ? "text-lg gap-0.5"
           : "text-4xl sm:text-5xl gap-2";

   return (
      <div
         data-testid="emoji-rebus-tile"
         className={`relative w-full h-full flex items-center justify-center rounded-xl border border-white/15 overflow-hidden select-none px-2 ${className}`}
         style={{
            background: `radial-gradient(circle at 50% 35%, ${entry.accent}28 0%, rgba(15,23,42,0.96) 75%)`,
         }}
         role="img"
         aria-label="Emoji Clue"
      >
         <div className={`flex items-center justify-center leading-none ${sizeClass}`}>
            {graphemes.map((g, idx) => (
               <React.Fragment key={idx}>
                  {entry.joinPlus && idx > 0 && (
                     <span className="text-white/45 font-black text-base sm:text-xl mx-0.5">+</span>
                  )}
                  <span
                     className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]"
                     style={{ lineHeight: 1.1 }}
                  >
                     {g}
                  </span>
               </React.Fragment>
            ))}
         </div>
      </div>
   );
};

export default EmojiRebusTile;
