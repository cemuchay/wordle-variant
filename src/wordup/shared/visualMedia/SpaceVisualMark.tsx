import React from "react";
import {
   getConstellationById,
   getMoonPhaseById,
   getSpaceBodyById,
   parseSpaceToken,
} from "../../../../supabase/functions/generate-match-questions/kids/spaceCosmosEngine.ts";

interface SpaceVisualMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

const STARFIELD: readonly [number, number, number][] = [
   [10, 12, 0.9], [26, 22, 0.7], [46, 10, 0.8], [76, 14, 1.0], [108, 12, 0.8],
   [16, 48, 0.7], [104, 42, 0.9], [14, 78, 0.9], [36, 82, 0.6], [88, 78, 0.8], [112, 72, 1.0],
];

function renderPlanetSvg(id: string, primary: string, secondary: string): React.ReactNode {
   const cx = 60;
   const cy = 45;

   if (id === "sun") {
      return (
         <g>
            <circle cx={cx} cy={cy} r="32" fill="#F59E0B" opacity="0.25" />
            <circle cx={cx} cy={cy} r="25" fill="#FBBF24" opacity="0.45" />
            <circle cx={cx} cy={cy} r="20" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
               const rad = (deg * Math.PI) / 180;
               return (
                  <line
                     key={deg}
                     x1={cx + Math.cos(rad) * 23}
                     y1={cy + Math.sin(rad) * 23}
                     x2={cx + Math.cos(rad) * 33}
                     y2={cy + Math.sin(rad) * 33}
                     stroke="#FDE047"
                     strokeWidth="2.4"
                     strokeLinecap="round"
                  />
               );
            })}
         </g>
      );
   }

   if (id === "saturn") {
      return (
         <g>
            <ellipse cx={cx} cy={cy} rx="46" ry="12" fill="none" stroke="#FDE68A" strokeWidth="5.5" transform="rotate(-16 60 45)" opacity="0.85" />
            <circle cx={cx} cy={cy} r="19" fill={primary} />
            <path d="M42 40 Q60 36 78 40" stroke={secondary} strokeWidth="3" fill="none" opacity="0.7" />
            <path d="M42 49 Q60 53 78 49" stroke="#B45309" strokeWidth="2.5" fill="none" opacity="0.6" />
            <path d="M16 56 A46 12 -16 0 0 104 34" fill="none" stroke="#FEF3C7" strokeWidth="4.2" opacity="0.95" />
         </g>
      );
   }

   if (id === "uranus") {
      return (
         <g>
            <ellipse cx={cx} cy={cy} rx="10" ry="36" fill="none" stroke="#BAE6FD" strokeWidth="2.4" transform="rotate(14 60 45)" opacity="0.75" />
            <circle cx={cx} cy={cy} r="20" fill={primary} />
            <circle cx={cx - 6} cy={cy - 6} r="7" fill={secondary} opacity="0.45" />
         </g>
      );
   }

   if (id === "jupiter") {
      return (
         <g>
            <circle cx={cx} cy={cy} r="25" fill="#FDE68A" />
            <path d="M36 35 Q60 31 84 35" stroke="#C2410C" strokeWidth="5" fill="none" />
            <path d="M35 45 Q60 49 85 45" stroke="#EA580C" strokeWidth="6" fill="none" />
            <path d="M38 56 Q60 53 82 56" stroke="#9A3412" strokeWidth="4" fill="none" />
            <ellipse cx="69" cy="51" rx="7" ry="4.5" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1" />
         </g>
      );
   }

   if (id === "earth") {
      return (
         <g>
            <circle cx={cx} cy={cy} r="23" fill="#2563EB" />
            <path d="M46 34 Q54 28 62 34 Q66 42 58 46 Q50 48 46 34 Z" fill="#22C55E" />
            <path d="M62 46 Q74 44 76 56 Q68 62 60 56 Z" fill="#16A34A" />
            <path d="M42 52 Q50 50 52 60 Q46 62 42 52 Z" fill="#22C55E" />
            <path d="M44 30 Q60 26 76 32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.75" />
            <path d="M48 61 Q64 64 74 58" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.6" />
         </g>
      );
   }

   if (id === "mars") {
      return (
         <g>
            <circle cx={cx} cy={cy} r="22" fill="#DC2626" />
            <ellipse cx="60" cy="25" rx="9" ry="3.5" fill="#F8FAFC" opacity="0.85" />
            <circle cx="52" cy="44" r="5" fill="#991B1B" opacity="0.65" />
            <circle cx="69" cy="52" r="4" fill="#7F1D1D" opacity="0.55" />
            <circle cx="66" cy="36" r="2.5" fill="#FCA5A5" opacity="0.5" />
         </g>
      );
   }

   if (id === "pluto") {
      return (
         <g>
            <circle cx={cx} cy={cy} r="19" fill="#A8A29E" />
            <path d="M60 52 C53 45 50 40 54 36 C57 33 60 37 60 39 C60 37 63 33 66 36 C70 40 67 45 60 52 Z" fill="#FAF5FF" opacity="0.92" />
         </g>
      );
   }

   // Mercury, Venus, Neptune, Moon
   return (
      <g>
         <circle cx={cx} cy={cy} r="22" fill={primary} />
         <circle cx="52" cy="38" r="5" fill={secondary} opacity="0.6" />
         <circle cx="68" cy="50" r="6" fill={secondary} opacity="0.5" />
         <circle cx="65" cy="34" r="3" fill={secondary} opacity="0.55" />
         {id === "neptune" && (
            <ellipse cx="56" cy="48" rx="6" ry="3.5" fill="#1E3A8A" opacity="0.85" />
         )}
         {id === "venus" && (
            <path d="M40 42 Q60 34 80 44 M42 52 Q60 58 78 50" stroke="#FEF3C7" strokeWidth="3" fill="none" opacity="0.65" />
         )}
      </g>
   );
}

function renderMoonPhaseSvg(phaseId: string): React.ReactNode {
   const cx = 60;
   const cy = 45;
   const r = 24;
   const lit = "#F8FAFC";
   const dark = "#1E293B";

   return (
      <g>
         <circle cx={cx} cy={cy} r={r} fill={dark} stroke="#475569" strokeWidth="1.8" />
         {phaseId === "full" && <circle cx={cx} cy={cy} r={r} fill={lit} />}
         {phaseId === "first_quarter" && (
            <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} Z`} fill={lit} />
         )}
         {phaseId === "last_quarter" && (
            <path d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} Z`} fill={lit} />
         )}
         {phaseId === "waxing_crescent" && (
            <path
               d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A 13 ${r} 0 0 0 ${cx} ${cy - r} Z`}
               fill={lit}
            />
         )}
         {phaseId === "waning_crescent" && (
            <path
               d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A 13 ${r} 0 0 1 ${cx} ${cy - r} Z`}
               fill={lit}
            />
         )}
         {phaseId === "waxing_gibbous" && (
            <path
               d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A 12 ${r} 0 0 1 ${cx} ${cy - r} Z`}
               fill={lit}
            />
         )}
         {phaseId === "waning_gibbous" && (
            <path
               d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A 12 ${r} 0 0 0 ${cx} ${cy - r} Z`}
               fill={lit}
            />
         )}
         {/* Subtle craters on lit face */}
         {phaseId !== "new" && (
            <g opacity="0.22" fill="#64748B">
               <circle cx="52" cy="37" r="4" />
               <circle cx="67" cy="48" r="5" />
               <circle cx="57" cy="56" r="3" />
            </g>
         )}
      </g>
   );
}

export const SpaceVisualMark: React.FC<SpaceVisualMarkProps> = ({
   token,
   className = "",
}) => {
   const parsed = parseSpaceToken(token);
   if (!parsed) return null;

   let inner: React.ReactNode = null;
   let label = "Cosmic Illustration";

   if (parsed.kind === "planet") {
      const body = getSpaceBodyById(parsed.id);
      if (!body) return null;
      label = "Celestial Body";
      inner = renderPlanetSvg(body.id, body.primaryColor, body.secondaryColor);
   } else if (parsed.kind === "moon") {
      const phase = getMoonPhaseById(parsed.id);
      if (!phase) return null;
      label = "Moon Phase";
      inner = renderMoonPhaseSvg(phase.id);
   } else if (parsed.kind === "const") {
      const c = getConstellationById(parsed.id);
      if (!c) return null;
      label = "Star Constellation";
      inner = (
         <g>
            {c.edges.map(([a, b], idx) => (
               <line
                  key={idx}
                  x1={c.stars[a][0]}
                  y1={c.stars[a][1]}
                  x2={c.stars[b][0]}
                  y2={c.stars[b][1]}
                  stroke="#38BDF8"
                  strokeWidth="1.6"
                  strokeDasharray="3 2"
                  opacity="0.75"
               />
            ))}
            {c.stars.map(([x, y, r], idx) => (
               <g key={idx}>
                  <circle cx={x} cy={y} r={r * 2.1} fill="#38BDF8" opacity="0.22" />
                  <circle cx={x} cy={y} r={r} fill="#F8FAFC" />
               </g>
            ))}
         </g>
      );
   }

   return (
      <div
         data-testid="space-visual-mark"
         data-space-kind={parsed.kind}
         className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-950 ${className}`}
         role="img"
         aria-label={label}
      >
         <svg
            viewBox="0 0 120 90"
            className="w-full h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
         >
            <rect width="120" height="90" fill="#020617" />
            {STARFIELD.map(([sx, sy, sr], idx) => (
               <circle key={idx} cx={sx} cy={sy} r={sr} fill="#E2E8F0" opacity="0.45" />
            ))}
            {inner}
         </svg>
      </div>
   );
};

export default SpaceVisualMark;
