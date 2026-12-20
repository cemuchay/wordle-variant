import React from "react";
import {
   getCarBadgeById,
   getDashLightById,
   parseCarToken,
} from "../../../../supabase/functions/generate-match-questions/adults/carBrandsEngine.ts";

interface CarVisualMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

function renderCarBadgeSvg(id: string, mono: boolean): React.ReactNode {
   const silver = "#E2E8F0";
   const red = mono ? "#CBD5E1" : "#DC2626";
   const blue = mono ? "#94A3B8" : "#2563EB";
   const gold = mono ? "#E2E8F0" : "#F59E0B";

   switch (id) {
      case "mercedes":
         return (
            <g stroke={silver} fill="none">
               <circle cx="60" cy="45" r="30" strokeWidth="3.5" />
               <polygon points="60,17 64,43 60,46 56,43" fill={silver} stroke="none" />
               <polygon points="35,61 57,43 60,46 58,49" fill={silver} stroke="none" />
               <polygon points="85,61 62,49 60,46 63,43" fill={silver} stroke="none" />
            </g>
         );
      case "audi":
         return (
            <g stroke={silver} strokeWidth="3.4" fill="none">
               <circle cx="30" cy="45" r="14" />
               <circle cx="50" cy="45" r="14" />
               <circle cx="70" cy="45" r="14" />
               <circle cx="90" cy="45" r="14" />
            </g>
         );
      case "bmw":
         return (
            <g>
               <circle cx="60" cy="45" r="31" fill="#09090B" stroke={silver} strokeWidth="3" />
               <circle cx="60" cy="45" r="22" fill="#F8FAFC" stroke={silver} strokeWidth="1.8" />
               <path d="M60 23 A22 22 0 0 0 38 45 H60 Z" fill={blue} />
               <path d="M60 67 A22 22 0 0 0 82 45 H60 Z" fill={blue} />
            </g>
         );
      case "toyota":
         return (
            <g stroke={silver} strokeWidth="3.2" fill="none">
               <ellipse cx="60" cy="45" rx="35" ry="23" />
               <ellipse cx="60" cy="34" rx="22" ry="9" />
               <ellipse cx="60" cy="45" rx="9" ry="21" />
            </g>
         );
      case "volkswagen":
         return (
            <g stroke={silver} strokeWidth="3.5" fill="none" strokeLinejoin="round">
               <circle cx="60" cy="45" r="30" />
               <polyline points="42,24 60,51 78,24" />
               <polyline points="37,35 50,65 60,47 70,65 83,35" />
            </g>
         );
      case "mitsubishi":
         return (
            <g fill={red}>
               <polygon points="60,14 71,32 60,50 49,32" />
               <polygon points="60,50 78,50 89,68 71,68" />
               <polygon points="60,50 49,68 31,68 42,50" />
            </g>
         );
      case "chevrolet":
         return (
            <polygon
               points="20,40 46,40 49,31 71,31 74,40 100,40 94,52 74,52 71,60 49,60 46,52 26,52"
               fill={gold}
               stroke={silver}
               strokeWidth="3"
               strokeLinejoin="round"
            />
         );
      case "tesla":
         return (
            <g fill={red}>
               <path d="M28 24 Q60 15 92 24 L89 29 Q60 21 31 29 Z" />
               <path d="M34 31 Q50 28 56 36 L60 76 L64 36 Q70 28 86 31 L82 37 Q70 35 66 41 L60 76 L54 41 Q50 35 38 37 Z" />
            </g>
         );
      case "honda":
         return (
            <g stroke={silver} fill="none">
               <path d="M32 22 Q60 18 88 22 L83 68 Q60 72 37 68 Z" strokeWidth="3.2" strokeLinejoin="round" />
               <path d="M43 26 L47 64 M77 26 L73 64 M45 48 Q60 46 75 48" strokeWidth="5.2" strokeLinecap="round" />
            </g>
         );
      case "hyundai":
         return (
            <g stroke={silver} fill="none">
               <ellipse cx="60" cy="45" rx="36" ry="22" strokeWidth="3.2" />
               <path d="M43 60 L53 29 M67 61 L77 30 M47 48 Q60 41 73 43" strokeWidth="5" strokeLinecap="round" />
            </g>
         );
      case "renault":
         return (
            <g stroke={silver} strokeWidth="3.6" fill="none" strokeLinejoin="round">
               <polygon points="60,15 84,45 60,75 36,45" />
               <polygon points="60,26 74,45 60,64 46,45" />
            </g>
         );
      case "citroen":
         return (
            <g fill={silver}>
               <polygon points="32,48 60,22 88,48 88,37 60,12 32,37" />
               <polygon points="32,74 60,48 88,74 88,63 60,38 32,63" />
            </g>
         );
      case "subaru":
         return (
            <g>
               <ellipse cx="60" cy="45" rx="36" ry="22" fill={blue} stroke={silver} strokeWidth="3" />
               {/* Large guiding star + 5 companion stars */}
               <polygon points="44,32 47,42 57,45 47,48 44,58 41,48 31,45 41,42" fill="#FFFFFF" />
               {[
                  [67, 34], [78, 38], [64, 46], [76, 49], [70, 56],
               ].map(([x, y], i) => (
                  <polygon
                     key={i}
                     points={`${x},${y - 5} ${x + 1.5},${y - 1.5} ${x + 5},${y} ${x + 1.5},${y + 1.5} ${x},${y + 5} ${x - 1.5},${y + 1.5} ${x - 5},${y} ${x - 1.5},${y - 1.5}`}
                     fill="#FFFFFF"
                  />
               ))}
            </g>
         );
      case "mazda":
         return (
            <g stroke={silver} strokeWidth="3.4" fill="none" strokeLinejoin="round">
               <ellipse cx="60" cy="45" rx="34" ry="24" />
               <path d="M31 32 Q46 38 60 56 Q74 38 89 32" strokeWidth="4.2" />
            </g>
         );
      case "ferrari":
         return (
            <g>
               <path d="M36 16 H84 V52 Q84 72 60 78 Q36 72 36 52 Z" fill={gold} stroke="#0F172A" strokeWidth="2.5" />
               {/* Italian tricolor top bar */}
               <rect x="38" y="18" width="14.7" height="6" fill={mono ? "#94A3B8" : "#16A34A"} />
               <rect x="52.7" y="18" width="14.6" height="6" fill="#FFFFFF" />
               <rect x="67.3" y="18" width="14.7" height="6" fill={red} />
               {/* Stylized rearing horse silhouette */}
               <path
                  d="M54 66 L58 52 L48 48 L52 38 L58 30 L66 32 L63 39 L72 42 L68 50 L62 54 L66 66 L59 66 L59 58 Z"
                  fill="#09090B"
               />
            </g>
         );
      case "lexus":
      default:
         return (
            <g stroke={silver} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
               <ellipse cx="60" cy="45" rx="35" ry="23" />
               <path d="M58 26 L44 58 H79" strokeWidth="5.2" />
            </g>
         );
   }
}

function renderDashLightSvg(id: string, color: string): React.ReactNode {
   switch (id) {
      case "check_engine":
         return (
            <g stroke={color} strokeWidth="3" fill="none" strokeLinejoin="round" strokeLinecap="round">
               <path d="M34 38 H44 L48 32 H72 L76 38 H84 V60 H74 L68 66 H42 L36 60 H34 Z" />
               <line x1="50" y1="25" x2="70" y2="25" />
               <line x1="60" y1="25" x2="60" y2="32" />
               <line x1="25" y1="42" x2="25" y2="56" />
               <line x1="25" y1="49" x2="34" y2="49" />
               <line x1="84" y1="44" x2="93" y2="40" />
               <line x1="93" y1="40" x2="93" y2="58" />
               <line x1="84" y1="54" x2="93" y2="58" />
            </g>
         );
      case "oil_pressure":
         return (
            <g stroke={color} strokeWidth="3" fill="none" strokeLinejoin="round" strokeLinecap="round">
               <path d="M28 48 H44 L52 40 H70 L84 36 L90 42 L72 58 H36 Z" />
               <path d="M28 48 L22 42 L28 38" />
               <line x1="52" y1="33" x2="66" y2="33" />
               <line x1="59" y1="33" x2="59" y2="40" />
               <path d="M92 48 Q97 56 92 60 Q87 56 92 48 Z" fill={color} />
            </g>
         );
      case "battery":
         return (
            <g stroke={color} strokeWidth="3" fill="none" strokeLinejoin="round">
               <rect x="30" y="32" width="60" height="36" rx="3" />
               <rect x="38" y="25" width="10" height="7" />
               <rect x="72" y="25" width="10" height="7" />
               <line x1="38" y1="50" x2="50" y2="50" />
               <line x1="70" y1="50" x2="82" y2="50" />
               <line x1="76" y1="44" x2="76" y2="56" />
            </g>
         );
      case "coolant_temp":
         return (
            <g stroke={color} strokeWidth="3" fill="none" strokeLinecap="round">
               <line x1="60" y1="20" x2="60" y2="52" />
               <circle cx="60" cy="56" r="5" fill={color} />
               <line x1="60" y1="28" x2="70" y2="28" />
               <line x1="60" y1="36" x2="70" y2="36" />
               <line x1="60" y1="44" x2="70" y2="44" />
               <path d="M30 62 Q40 57 50 62 T70 62 T90 62" />
               <path d="M34 70 Q44 65 54 70 T74 70 T86 70" />
            </g>
         );
      case "fuel_low":
         return (
            <g stroke={color} strokeWidth="3" fill="none" strokeLinejoin="round" strokeLinecap="round">
               <rect x="40" y="22" width="28" height="46" rx="3" />
               <rect x="46" y="28" width="16" height="14" />
               <line x1="34" y1="68" x2="74" y2="68" />
               <path d="M68 32 H76 V56 Q76 62 82 62 V38 L75 28" />
            </g>
         );
      case "tire_pressure":
         return (
            <g stroke={color} strokeWidth="3.2" fill="none" strokeLinecap="round">
               <path d="M40 24 C28 36 28 54 38 66 H82 C92 54 92 36 80 24" />
               <line x1="42" y1="66" x2="42" y2="71" />
               <line x1="54" y1="66" x2="54" y2="71" />
               <line x1="66" y1="66" x2="66" y2="71" />
               <line x1="78" y1="66" x2="78" y2="71" />
               <line x1="60" y1="30" x2="60" y2="49" strokeWidth="4" />
               <circle cx="60" cy="57" r="2.5" fill={color} stroke="none" />
            </g>
         );
      case "abs":
         return (
            <g stroke={color} strokeWidth="3" fill="none">
               <circle cx="60" cy="45" r="22" />
               <path d="M32 28 A30 30 0 0 0 32 62" strokeLinecap="round" />
               <path d="M88 28 A30 30 0 0 1 88 62" strokeLinecap="round" />
               <text x="60" y="50" textAnchor="middle" fontSize="14" fontWeight="900" fill={color} stroke="none">ABS</text>
            </g>
         );
      case "high_beam":
         return (
            <g stroke={color} strokeWidth="3.2" fill="none" strokeLinecap="round">
               <path d="M62 24 C84 24 88 45 88 45 C88 45 84 66 62 66 Z" />
               <line x1="30" y1="30" x2="52" y2="30" />
               <line x1="26" y1="40" x2="52" y2="40" />
               <line x1="26" y1="50" x2="52" y2="50" />
               <line x1="30" y1="60" x2="52" y2="60" />
            </g>
         );
      case "seatbelt":
         return (
            <g stroke={color} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
               <circle cx="60" cy="24" r="7" fill={color} stroke="none" />
               <path d="M46 38 H74 L78 68 H42 Z" />
               <line x1="42" y1="34" x2="78" y2="64" stroke="#09090B" strokeWidth="6" />
               <line x1="42" y1="34" x2="78" y2="64" stroke={color} strokeWidth="3" />
            </g>
         );
      case "brake_warn":
      default:
         return (
            <g stroke={color} strokeWidth="3.2" fill="none" strokeLinecap="round">
               <circle cx="60" cy="45" r="22" />
               <path d="M32 28 A30 30 0 0 0 32 62" />
               <path d="M88 28 A30 30 0 0 1 88 62" />
               <line x1="60" y1="33" x2="60" y2="49" strokeWidth="4" />
               <circle cx="60" cy="57" r="2.6" fill={color} stroke="none" />
            </g>
         );
   }
}

export const CarVisualMark: React.FC<CarVisualMarkProps> = ({
   token,
   className = "",
}) => {
   const parsed = parseCarToken(token);
   if (!parsed) return null;

   if (parsed.kind === "dash") {
      const dash = getDashLightById(parsed.id);
      if (!dash) return null;
      return (
         <div
            data-testid="car-visual-mark"
            data-car-kind="dash"
            className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-black select-none ${className}`}
            role="img"
            aria-label="Car Dashboard Warning Light"
         >
            <svg viewBox="0 0 120 90" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
               <rect width="120" height="90" fill="#050507" />
               <g style={{ filter: `drop-shadow(0 0 6px ${dash.color})` }}>
                  {renderDashLightSvg(dash.id, dash.color)}
               </g>
            </svg>
         </div>
      );
   }

   const badge = getCarBadgeById(parsed.id);
   if (!badge) return null;

   return (
      <div
         data-testid="car-visual-mark"
         data-car-kind="badge"
         className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 select-none ${className}`}
         style={
            parsed.mono
               ? { background: "radial-gradient(circle at 50% 45%, #1E293B 0%, #020617 95%)" }
               : { background: `linear-gradient(155deg, ${badge.bgTop} 0%, ${badge.bgBot} 100%)` }
         }
         role="img"
         aria-label="Car Brand Emblem"
      >
         <svg viewBox="0 0 120 90" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            {renderCarBadgeSvg(badge.id, parsed.mono)}
         </svg>
      </div>
   );
};

export default CarVisualMark;
