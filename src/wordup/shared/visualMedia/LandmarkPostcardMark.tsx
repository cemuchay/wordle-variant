import React, { useId } from "react";
import {
   getLandmarkById,
   parseLandmarkToken,
} from "../../../../supabase/functions/generate-match-questions/visual/landmarksCatalog.ts";

interface LandmarkPostcardMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

export const LandmarkPostcardMark: React.FC<LandmarkPostcardMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const uid = useId().replace(/:/g, "");
   const parsed = parseLandmarkToken(token);
   if (!parsed) return null;
   const entry = getLandmarkById(parsed.id);
   if (!entry) return null;

   const isNight = parsed.mode === "night";
   const isMono = parsed.mode === "mono";
   const gradId = `lm-sky-${uid}`;

   const skyTop = isNight ? "#020617" : isMono ? "#0F172A" : entry.skyTop;
   const skyBottom = isNight ? "#1E1B4B" : isMono ? "#1E293B" : entry.skyBottom;
   const groundHex = isNight ? "#020617" : isMono ? "#0F172A" : entry.groundHex;

   return (
      <div
         data-testid="landmark-postcard-mark"
         data-landmark-mode={parsed.mode}
         className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-950 ${
            variant === "thumb" ? "p-0.5" : ""
         } ${className}`}
         role="img"
         aria-label="World Landmark"
      >
         <svg
            viewBox="0 0 180 110"
            className="w-full h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
         >
            <defs>
               <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={skyTop} />
                  <stop offset="100%" stopColor={skyBottom} />
               </linearGradient>
            </defs>

            {/* Atmospheric postcard sky */}
            <rect x="0" y="0" width="180" height="110" fill={`url(#${gradId})`} />

            {/* Starfield + crescent moon for Night Silhouette hard mode */}
            {isNight && (
               <g fill="#E2E8F0">
                  <circle cx="24" cy="18" r="1.2" opacity="0.85" />
                  <circle cx="52" cy="12" r="0.9" opacity="0.65" />
                  <circle cx="118" cy="15" r="1.1" opacity="0.75" />
                  <circle cx="154" cy="24" r="1.3" opacity="0.9" />
                  <circle cx="136" cy="34" r="0.8" opacity="0.6" />
                  <circle cx="38" cy="32" r="0.9" opacity="0.6" />
                  <circle cx="150" cy="20" r="8" fill="#FEF08A" opacity="0.9" />
                  <circle cx="153" cy="18" r="7" fill="#020617" />
               </g>
            )}

            {/* Day/sunset sun or moon disc */}
            {!isNight && !isMono && entry.sunPos && (
               <circle
                  cx={entry.sunPos[0]}
                  cy={entry.sunPos[1]}
                  r={entry.sunPos[2]}
                  fill={entry.sunHex || "#FEF08A"}
                  opacity="0.9"
               />
            )}

            {/* Horizon ground/water band */}
            <rect x="0" y="92" width="180" height="18" fill={groundHex} />

            {/* Multi-layer architectural silhouette */}
            <g>
               {entry.layers.map((layer, idx) => {
                  const isStrokeOnly = layer.fill === "none";
                  const fill = isStrokeOnly
                     ? "none"
                     : isNight
                       ? "#090D1F"
                       : isMono
                         ? "#F8FAFC"
                         : layer.fill;
                  const stroke = isNight
                     ? isStrokeOnly
                        ? "#6366F1"
                        : "#818CF8"
                     : isMono
                       ? layer.stroke
                          ? "#CBD5E1"
                          : undefined
                       : layer.stroke;
                  const strokeWidth = isNight
                     ? isStrokeOnly
                        ? layer.strokeWidth || 1.6
                        : 0.7
                     : layer.strokeWidth;
                  return (
                     <path
                        key={idx}
                        d={layer.d}
                        fill={fill}
                        fillOpacity={isNight || isMono ? 1 : layer.opacity ?? 1}
                        stroke={stroke}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                     />
                  );
               })}
            </g>
         </svg>
      </div>
   );
};

export default LandmarkPostcardMark;
