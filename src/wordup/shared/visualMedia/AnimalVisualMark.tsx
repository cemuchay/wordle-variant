import React from "react";
import {
   getAnimalById,
   getAnimalPatternById,
   parseAnimalToken,
   type AnimalCoatPattern,
} from "../../../../supabase/functions/generate-match-questions/visual/animalsCatalog.ts";

interface AnimalVisualMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

function renderCoatPatternSvg(pattern: AnimalCoatPattern): React.ReactNode {
   switch (pattern) {
      case "zebra":
         return (
            <g>
               <rect width="120" height="90" fill="#F8FAFC" />
               <path d="M-5 8 Q25 22 50 6 Q85 -4 125 14 L125 25 Q85 8 50 18 Q25 34 -5 20 Z" fill="#0F172A" />
               <path d="M-5 34 Q30 48 62 32 Q92 20 125 38 L125 50 Q92 32 62 44 Q30 60 -5 46 Z" fill="#0F172A" />
               <path d="M-5 60 Q28 74 58 58 Q90 46 125 66 L125 78 Q90 58 58 70 Q28 86 -5 72 Z" fill="#0F172A" />
            </g>
         );
      case "giraffe":
         return (
            <g>
               <rect width="120" height="90" fill="#FEF3C7" />
               <polygon points="4,4 38,6 32,34 6,30" fill="#92400E" />
               <polygon points="44,4 82,8 74,36 40,32" fill="#B45309" />
               <polygon points="88,6 118,4 116,38 82,34" fill="#92400E" />
               <polygon points="6,38 40,42 34,76 4,70" fill="#B45309" />
               <polygon points="46,42 84,44 78,84 42,80" fill="#92400E" />
               <polygon points="90,44 118,46 116,86 84,84" fill="#B45309" />
            </g>
         );
      case "tiger":
         return (
            <g>
               <rect width="120" height="90" fill="#F97316" />
               <path d="M10 0 Q18 32 8 60 Q14 75 18 90 L26 90 Q20 68 24 44 Q28 22 20 0 Z" fill="#111827" />
               <path d="M44 0 Q54 28 40 52 Q52 72 46 90 L56 90 Q62 66 52 46 Q62 24 54 0 Z" fill="#111827" />
               <path d="M80 0 Q72 30 86 58 Q78 76 84 90 L94 90 Q88 70 96 48 Q86 24 90 0 Z" fill="#111827" />
               <path d="M108 0 Q116 26 106 54 L116 54 Q122 28 116 0 Z" fill="#111827" />
            </g>
         );
      case "leopard":
         return (
            <g>
               <rect width="120" height="90" fill="#EAB308" />
               {[
                  [22, 20], [58, 18], [96, 22], [38, 48], [76, 46], [18, 72], [56, 74], [94, 72],
               ].map(([cx, cy], i) => (
                  <g key={i}>
                     <circle cx={cx} cy={cy} r="10.5" fill="none" stroke="#1E1B18" strokeWidth="4" strokeDasharray="16 5 14 5" />
                     <circle cx={cx} cy={cy} r="5.5" fill="#B45309" />
                  </g>
               ))}
            </g>
         );
      case "snow_leopard":
         return (
            <g>
               <rect width="120" height="90" fill="#E2E8F0" />
               {[
                  [22, 22], [60, 18], [98, 24], [38, 50], [78, 48], [20, 74], [58, 76], [96, 72],
               ].map(([cx, cy], i) => (
                  <g key={i}>
                     <circle cx={cx} cy={cy} r="10" fill="none" stroke="#334155" strokeWidth="3.8" strokeDasharray="15 5 12 5" />
                     <circle cx={cx} cy={cy} r="5" fill="#94A3B8" />
                  </g>
               ))}
            </g>
         );
      case "cheetah":
         return (
            <g>
               <rect width="120" height="90" fill="#FBBF24" />
               {[
                  [16, 16, 4.5], [38, 12, 4], [62, 18, 5], [88, 14, 4], [108, 22, 4.5],
                  [24, 38, 5], [50, 36, 4.5], [76, 40, 4.5], [100, 44, 5],
                  [14, 62, 4], [36, 66, 5], [64, 62, 4.5], [86, 68, 5], [108, 72, 4],
                  [24, 82, 4], [52, 82, 4], [78, 82, 4],
               ].map(([cx, cy, r], i) => (
                  <circle key={i} cx={cx} cy={cy} r={r} fill="#111827" />
               ))}
            </g>
         );
      case "dalmatian":
         return (
            <g>
               <rect width="120" height="90" fill="#F8FAFC" />
               {[
                  [20, 18, 7], [54, 14, 5], [88, 20, 8], [108, 40, 5.5],
                  [34, 44, 8.5], [68, 46, 6], [16, 66, 6], [52, 72, 8], [86, 70, 7], [108, 78, 5],
               ].map(([cx, cy, r], i) => (
                  <circle key={i} cx={cx} cy={cy} r={r} fill="#0F172A" />
               ))}
            </g>
         );
      case "clownfish":
         return (
            <g>
               <rect width="120" height="90" fill="#F97316" />
               <path d="M24 0 Q30 45 24 90 H42 Q48 45 42 0 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4" />
               <path d="M78 0 Q84 45 78 90 H96 Q102 45 96 0 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4" />
            </g>
         );
      case "peacock":
         return (
            <g>
               <rect width="120" height="90" fill="#065F46" />
               <ellipse cx="60" cy="45" rx="34" ry="38" fill="#10B981" stroke="#FACC15" strokeWidth="3" />
               <ellipse cx="60" cy="48" rx="22" ry="26" fill="#06B6D4" />
               <ellipse cx="60" cy="52" rx="13" ry="15" fill="#1E3A8A" />
               <circle cx="55" cy="47" r="4" fill="#38BDF8" opacity="0.85" />
            </g>
         );
      case "honeybee":
         return (
            <g>
               <rect width="120" height="90" fill="#92400E" />
               {[
                  [22, 18], [60, 18], [98, 18],
                  [41, 45], [79, 45], [3, 45], [117, 45],
                  [22, 72], [60, 72], [98, 72],
               ].map(([cx, cy], i) => (
                  <polygon
                     key={i}
                     points={`${cx},${cy - 16} ${cx + 15},${cy - 8} ${cx + 15},${cy + 8} ${cx},${cy + 16} ${cx - 15},${cy + 8} ${cx - 15},${cy - 8}`}
                     fill="#F59E0B"
                     stroke="#FEF08A"
                     strokeWidth="2.5"
                  />
               ))}
            </g>
         );
      case "turtle":
         return (
            <g>
               <rect width="120" height="90" fill="#14532D" />
               {[
                  [28, 22], [68, 22], [108, 22],
                  [48, 52], [88, 52], [8, 52],
                  [28, 80], [68, 80], [108, 80],
               ].map(([cx, cy], i) => (
                  <polygon
                     key={i}
                     points={`${cx},${cy - 17} ${cx + 17},${cy - 8} ${cx + 17},${cy + 8} ${cx},${cy + 17} ${cx - 17},${cy + 8} ${cx - 17},${cy - 8}`}
                     fill="#16A34A"
                     stroke="#86EFAC"
                     strokeWidth="3"
                  />
               ))}
            </g>
         );
      case "coral_snake":
         return (
            <g>
               <rect x="0" y="0" width="22" height="90" fill="#DC2626" />
               <rect x="22" y="0" width="10" height="90" fill="#FACC15" />
               <rect x="32" y="0" width="22" height="90" fill="#0F172A" />
               <rect x="54" y="0" width="10" height="90" fill="#FACC15" />
               <rect x="64" y="0" width="24" height="90" fill="#DC2626" />
               <rect x="88" y="0" width="10" height="90" fill="#FACC15" />
               <rect x="98" y="0" width="22" height="90" fill="#0F172A" />
            </g>
         );
      case "monarch":
         return (
            <g>
               <rect width="120" height="90" fill="#111827" />
               <polygon points="8,10 56,14 48,46 12,42" fill="#F97316" />
               <polygon points="64,14 112,10 108,42 72,46" fill="#F97316" />
               <polygon points="12,54 52,52 46,82 14,78" fill="#FB923C" />
               <polygon points="68,52 108,54 106,78 74,82" fill="#FB923C" />
               <circle cx="16" cy="5" r="2.2" fill="#FFFFFF" />
               <circle cx="34" cy="5" r="2.2" fill="#FFFFFF" />
               <circle cx="86" cy="5" r="2.2" fill="#FFFFFF" />
               <circle cx="104" cy="5" r="2.2" fill="#FFFFFF" />
               <circle cx="60" cy="45" r="2.8" fill="#FFFFFF" />
            </g>
         );
      case "cow":
         return (
            <g>
               <rect width="120" height="90" fill="#F8FAFC" />
               <path d="M0 0 H46 C52 24 38 42 18 38 C8 36 0 42 0 42 Z" fill="#111827" />
               <path d="M74 12 C96 6 116 18 118 42 C110 54 88 54 74 42 C64 32 64 16 74 12 Z" fill="#111827" />
               <path d="M18 62 C36 52 62 60 66 78 C64 88 46 90 24 90 C10 86 8 70 18 62 Z" fill="#111827" />
            </g>
         );
      case "panda":
         return (
            <g>
               <rect width="120" height="90" fill="#F8FAFC" />
               <rect x="0" y="0" width="120" height="24" fill="#111827" />
               <ellipse cx="38" cy="52" rx="16" ry="20" fill="#111827" transform="rotate(-14 38 52)" />
               <ellipse cx="82" cy="52" rx="16" ry="20" fill="#111827" transform="rotate(14 82 52)" />
               <circle cx="40" cy="48" r="3.5" fill="#F8FAFC" />
               <circle cx="80" cy="48" r="3.5" fill="#F8FAFC" />
            </g>
         );
      case "ladybug":
      default:
         return (
            <g>
               <rect width="120" height="90" fill="#DC2626" />
               <line x1="60" y1="0" x2="60" y2="90" stroke="#111827" strokeWidth="5" />
               <circle cx="30" cy="24" r="10" fill="#111827" />
               <circle cx="90" cy="24" r="10" fill="#111827" />
               <circle cx="24" cy="60" r="11" fill="#111827" />
               <circle cx="96" cy="60" r="11" fill="#111827" />
               <circle cx="44" cy="76" r="7" fill="#111827" />
               <circle cx="76" cy="76" r="7" fill="#111827" />
            </g>
         );
   }
}

export const AnimalVisualMark: React.FC<AnimalVisualMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const parsed = parseAnimalToken(token);
   if (!parsed) return null;

   if (parsed.kind === "pattern") {
      const pat = getAnimalPatternById(parsed.id);
      if (!pat) return null;
      return (
         <div
            data-testid="animal-visual-mark"
            data-animal-mode="pattern"
            className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-900 ${className}`}
            role="img"
            aria-label="Animal Coat Pattern"
         >
            <svg
               viewBox="0 0 120 90"
               className="w-full h-full select-none pointer-events-none"
               preserveAspectRatio="xMidYMid slice"
               aria-hidden="true"
            >
               {renderCoatPatternSvg(pat.pattern)}
            </svg>
         </div>
      );
   }

   const animal = getAnimalById(parsed.id);
   if (!animal) return null;

   const isSil = parsed.silhouette;
   const sizeClass =
      variant === "grid"
         ? "text-4xl sm:text-5xl"
         : variant === "thumb"
           ? "text-2xl"
           : "text-5xl sm:text-6xl";

   return (
      <div
         data-testid="animal-visual-mark"
         data-animal-mode={isSil ? "silhouette" : "portrait"}
         className={`relative w-full h-full flex items-center justify-center rounded-xl border border-white/15 overflow-hidden select-none ${className}`}
         style={
            isSil
               ? { background: "radial-gradient(circle at 50% 45%, #1E293B 0%, #020617 85%)" }
               : { background: `linear-gradient(155deg, ${animal.bgTop} 0%, ${animal.bgBottom} 100%)` }
         }
         role="img"
         aria-label="Wildlife Creature"
      >
         <span
            className={`leading-none ${sizeClass}`}
            style={
               isSil
                  ? {
                       filter: "brightness(0) invert(1) drop-shadow(0 0 6px rgba(248,250,252,0.28))",
                    }
                  : {
                       filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.45))",
                    }
            }
         >
            {animal.emoji}
         </span>
      </div>
   );
};

export default AnimalVisualMark;
