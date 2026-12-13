import React from "react";
import { getBrandLogoById } from "../../../supabase/functions/generate-match-questions/logos/brandCatalog.ts";
import { parseLogoToken } from "../../../supabase/functions/generate-match-questions/logos/brandTypes.ts";

interface LogoMarkProps {
   token: string;
   /** Display variant controls padding & sizing */
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

/**
 * Pure-React crisp SVG logo renderer for `logo:<id>[:mono|:tint:#HEX]` tokens.
 * Never embeds brand names in DOM attributes or URLs (anti-cheat safe) and works 100% offline.
 */
export const LogoMark: React.FC<LogoMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const parsed = parseLogoToken(token);
   if (!parsed) return null;

   const entry = getBrandLogoById(parsed.id);
   if (!entry) return null;

   const isMono = parsed.mode === "mono";
   const tintHex = parsed.mode === "tint" ? parsed.tintHex : undefined;

   // Contrast-aware card backdrop:
   // - Monochrome silhouette mode: stark white mark on deep obsidian slate
   // - Color-tint trap mode: clean light card so every hue pops accurately
   // - Normal mode: light card for dark marks, rich dark card for bright/white marks
   const useDarkBackdrop = isMono || (!tintHex && entry.bgHint === "dark");
   const backdropClass = useDarkBackdrop
      ? "bg-slate-900/95 border-white/15"
      : "bg-white border-slate-200/90";

   const sizeClass =
      variant === "grid"
         ? "w-full h-full p-2.5 sm:p-3"
         : variant === "thumb"
           ? "w-full h-full p-1.5"
           : "w-full h-full p-3 sm:p-3.5";

   const viewBox = entry.viewBox || "0 0 24 24";

   return (
      <div
         data-testid="logo-mark"
         data-logo-mode={parsed.mode}
         className={`flex items-center justify-center rounded-lg ${backdropClass} ${sizeClass} ${className}`}
         aria-label="Brand Emblem"
         role="img"
      >
         <svg
            viewBox={viewBox}
            className="w-full h-full max-w-full max-h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
         >
            {entry.layers.map((layer, idx) => {
               const fill = isMono
                  ? "#F8FAFC"
                  : tintHex
                    ? tintHex
                    : layer.fill || entry.primaryHex;
               return (
                  <path
                     key={idx}
                     d={layer.d}
                     fill={fill}
                     fillRule={layer.fillRule}
                  />
               );
            })}
         </svg>
      </div>
   );
};

export default LogoMark;
