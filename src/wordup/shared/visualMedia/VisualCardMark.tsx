import React from "react";

interface VisualCardMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

/**
 * Renders opaque gradient visual clue cards of the form:
 *   `card:<hexTop>:<hexBot>:<emojiSequence>`
 * Used by Cartoons, World Foods, Movies, and Music Instruments for 0ms instant visuals.
 */
export const VisualCardMark: React.FC<VisualCardMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   if (!token || !token.startsWith("card:")) return null;
   const parts = token.split(":");
   if (parts.length < 4) return null;
   const bgTop = /^[0-9a-fA-F]{6}$/.test(parts[1]) ? `#${parts[1]}` : "#1E293B";
   const bgBot = /^[0-9a-fA-F]{6}$/.test(parts[2]) ? `#${parts[2]}` : "#020617";
   const glyph = parts.slice(3).join(":");
   if (!glyph) return null;

   const isSingle = Array.from(glyph).length <= 2;
   const sizeClass =
      variant === "grid"
         ? isSingle
            ? "text-4xl sm:text-5xl"
            : "text-2xl sm:text-3xl tracking-wider"
         : variant === "thumb"
           ? "text-xl"
           : isSingle
             ? "text-5xl sm:text-6xl"
             : "text-4xl sm:text-5xl tracking-[0.16em]";

   return (
      <div
         data-testid="visual-card-mark"
         className={`w-full h-full flex items-center justify-center rounded-xl border border-white/15 overflow-hidden select-none px-3 ${className}`}
         style={{ background: `linear-gradient(155deg, ${bgTop} 0%, ${bgBot} 100%)` }}
         role="img"
         aria-label="Visual Clue Card"
      >
         <span
            className={`leading-none ${sizeClass}`}
            style={{ filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.45))" }}
         >
            {glyph}
         </span>
      </div>
   );
};

export default VisualCardMark;
