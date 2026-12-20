import React from "react";
import { parseSwatchToken } from "../../../../supabase/functions/generate-match-questions/visual/colorEyeCatalog.ts";

interface VisualSwatchTileProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

export const VisualSwatchTile: React.FC<VisualSwatchTileProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const parsed = parseSwatchToken(token);
   if (!parsed) return null;

   if (parsed.kind === "solid") {
      return (
         <div
            data-testid="visual-swatch-tile"
            data-swatch-kind="solid"
            className={`relative w-full h-full rounded-xl overflow-hidden border border-white/20 shadow-inner ${className}`}
            style={{ backgroundColor: parsed.hex }}
            role="img"
            aria-label="Color Swatch"
         >
            {/* Subtle glossy top sheen */}
            <div
               className="absolute inset-x-0 top-0 h-1/2 pointer-events-none"
               style={{
                  background:
                     "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 100%)",
               }}
            />
         </div>
      );
   }

   if (parsed.kind === "mix") {
      const isLight = parsed.mode === "light";
      return (
         <div
            data-testid="visual-swatch-tile"
            data-swatch-kind="mix"
            className={`relative w-full h-full flex items-center justify-center rounded-xl border border-white/15 overflow-hidden px-3 ${
               isLight ? "bg-slate-950" : "bg-slate-900"
            } ${className}`}
            role="img"
            aria-label="Color Mix Diagram"
         >
            <svg
               viewBox="0 0 180 96"
               className="w-full h-full max-w-full max-h-full select-none pointer-events-none"
               preserveAspectRatio="xMidYMid meet"
               aria-hidden="true"
            >
               <circle
                  cx="64"
                  cy="48"
                  r="33"
                  fill={parsed.hexA}
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="2"
               />
               <circle
                  cx="116"
                  cy="48"
                  r="33"
                  fill={parsed.hexB}
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="2"
               />
               <circle cx="90" cy="48" r="16" fill="#0F172A" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
               <text
                  x="90"
                  y="50"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#FFFFFF"
                  fontSize="18"
                  fontWeight="900"
               >
                  ?
               </text>
            </svg>
            <span className="absolute bottom-1.5 right-2 text-[8px] font-black uppercase tracking-widest text-white/55 bg-black/40 px-1.5 py-0.5 rounded">
               {isLight ? "RGB Light" : "Paint"}
            </span>
         </div>
      );
   }

   if (parsed.kind === "stroop") {
      return (
         <div
            data-testid="visual-swatch-tile"
            data-swatch-kind="stroop"
            className={`w-full h-full flex flex-col items-center justify-center rounded-xl bg-slate-950 border border-white/15 px-3 select-none ${className}`}
            role="img"
            aria-label="Stroop Color Challenge"
         >
            <span
               className={`font-black tracking-widest uppercase leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] ${
                  variant === "grid" ? "text-xl" : "text-3xl sm:text-4xl"
               }`}
               style={{ color: parsed.inkHex }}
            >
               {parsed.word}
            </span>
         </div>
      );
   }

   // Complementary color wheel visual
   return (
      <div
         data-testid="visual-swatch-tile"
         data-swatch-kind="comp"
         className={`w-full h-full flex items-center justify-center rounded-xl bg-slate-950 border border-white/15 p-2 ${className}`}
         role="img"
         aria-label="Color Wheel Complement"
      >
         <svg
            viewBox="0 0 180 96"
            className="w-full h-full max-w-full max-h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
         >
            <circle cx="52" cy="48" r="28" fill={parsed.hex} stroke="#FFFFFF" strokeWidth="2.5" />
            <line
               x1="84"
               y1="48"
               x2="106"
               y2="48"
               stroke="rgba(255,255,255,0.65)"
               strokeWidth="3"
               strokeDasharray="4 3"
            />
            <polygon points="104,41 116,48 104,55" fill="rgba(255,255,255,0.8)" />
            <circle
               cx="138"
               cy="48"
               r="24"
               fill="rgba(255,255,255,0.08)"
               stroke="rgba(255,255,255,0.5)"
               strokeWidth="2.5"
               strokeDasharray="5 3"
            />
            <text
               x="138"
               y="50"
               textAnchor="middle"
               dominantBaseline="central"
               fill="#FFFFFF"
               fontSize="22"
               fontWeight="900"
            >
               ?
            </text>
         </svg>
      </div>
   );
};

export default VisualSwatchTile;
