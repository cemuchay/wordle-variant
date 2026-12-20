import React from "react";
import {
   CONTINENT_BACKDROP_PATHS,
   getCountryShapeById,
   parseMapToken,
} from "../../../../supabase/functions/generate-match-questions/visual/countryShapesCatalog.ts";

interface CountryShapeMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

const CONTINENT_ACCENTS: Record<string, { fill: string; stroke: string; glow: string }> = {
   Africa: { fill: "#34D399", stroke: "#A7F3D0", glow: "rgba(52,211,153,0.38)" },
   Europe: { fill: "#38BDF8", stroke: "#BAE6FD", glow: "rgba(56,189,248,0.38)" },
   Asia: { fill: "#FBBF24", stroke: "#FDE68A", glow: "rgba(251,191,36,0.35)" },
   "North America": { fill: "#F472B6", stroke: "#FBCFE8", glow: "rgba(244,114,182,0.35)" },
   "South America": { fill: "#4ADE80", stroke: "#BBF7D0", glow: "rgba(74,222,128,0.35)" },
   Oceania: { fill: "#22D3EE", stroke: "#A5F3FC", glow: "rgba(34,211,238,0.38)" },
};

/**
 * Pure-React 0ms vector map renderer for `map:<id>[:region|:mono]` tokens.
 * Uses Natural Earth simplified outlines; never puts country names in DOM attributes.
 */
export const CountryShapeMark: React.FC<CountryShapeMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const parsed = parseMapToken(token);
   if (!parsed) return null;

   const entry = getCountryShapeById(parsed.id);
   if (!entry) return null;

   const padClass =
      variant === "grid"
         ? "p-2"
         : variant === "thumb"
           ? "p-1"
           : "p-2.5";

   if (parsed.mode === "region" && entry.regionD) {
      const backdropPath = CONTINENT_BACKDROP_PATHS[entry.continent];
      return (
         <div
            data-testid="country-shape-mark"
            data-map-mode="region"
            className={`relative w-full h-full flex items-center justify-center rounded-lg bg-linear-to-br from-slate-900 via-slate-950 to-indigo-950/90 border border-white/10 overflow-hidden ${padClass} ${className}`}
            role="img"
            aria-label="Highlighted Country Map"
         >
            <svg
               viewBox="0 0 160 110"
               className="w-full h-full max-w-full max-h-full select-none pointer-events-none"
               preserveAspectRatio="xMidYMid meet"
               aria-hidden="true"
            >
               {/* Subtle cartographic lat/lon grid */}
               <g stroke="rgba(148,163,184,0.09)" strokeWidth="0.5">
                  <line x1="0" y1="28" x2="160" y2="28" />
                  <line x1="0" y1="55" x2="160" y2="55" />
                  <line x1="0" y1="82" x2="160" y2="82" />
                  <line x1="40" y1="0" x2="40" y2="110" />
                  <line x1="80" y1="0" x2="80" y2="110" />
                  <line x1="120" y1="0" x2="120" y2="110" />
               </g>
               {/* Continent silhouette */}
               {backdropPath && (
                  <path
                     d={backdropPath}
                     fill="rgba(148,163,184,0.22)"
                     stroke="rgba(148,163,184,0.35)"
                     strokeWidth="0.6"
                     strokeLinejoin="round"
                  />
               )}
               {/* Glowing target country */}
               <path
                  d={entry.regionD}
                  fill="#E85151"
                  stroke="#FFF1F2"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
               />
               {/* Subtle beacon ring so small countries pop instantly */}
               {typeof entry.rx === "number" && typeof entry.ry === "number" && (
                  <circle
                     cx={entry.rx}
                     cy={entry.ry}
                     r="4.2"
                     fill="none"
                     stroke="#FDA4AF"
                     strokeWidth="0.9"
                     strokeOpacity="0.85"
                  />
               )}
            </svg>
         </div>
      );
   }

   const isMono = parsed.mode === "mono";
   const accent = CONTINENT_ACCENTS[entry.continent] || CONTINENT_ACCENTS.Europe;
   const fill = isMono ? "#F8FAFC" : accent.fill;
   const stroke = isMono ? "#CBD5E1" : accent.stroke;

   return (
      <div
         data-testid="country-shape-mark"
         data-map-mode={parsed.mode}
         className={`relative w-full h-full flex items-center justify-center rounded-lg bg-linear-to-br from-slate-900 via-slate-950 to-slate-900 border border-white/10 overflow-hidden ${padClass} ${className}`}
         role="img"
         aria-label="Country Outline"
      >
         <svg
            viewBox="0 0 120 100"
            className="w-full h-full max-w-full max-h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            style={
               isMono
                  ? undefined
                  : { filter: `drop-shadow(0 0 6px ${accent.glow})` }
            }
         >
            <g stroke="rgba(148,163,184,0.08)" strokeWidth="0.5">
               <line x1="0" y1="25" x2="120" y2="25" />
               <line x1="0" y1="50" x2="120" y2="50" />
               <line x1="0" y1="75" x2="120" y2="75" />
               <line x1="30" y1="0" x2="30" y2="100" />
               <line x1="60" y1="0" x2="60" y2="100" />
               <line x1="90" y1="0" x2="90" y2="100" />
            </g>
            <path
               d={entry.d}
               fill={fill}
               stroke={stroke}
               strokeWidth="1.3"
               strokeLinejoin="round"
            />
         </svg>
      </div>
   );
};

export default CountryShapeMark;
