import React from "react";
import {
   COMPASS_META,
   getPlayShapeById,
   parsePlayToken,
} from "../../../../supabase/functions/generate-match-questions/kids/shapesTimeEngine.ts";

interface PlayVisualMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

function regularPolygonPoints(cx: number, cy: number, r: number, sides: number, rotOffset = -Math.PI / 2): string {
   const pts: string[] = [];
   for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i * 2 * Math.PI) / sides;
      pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
   }
   return pts.join(" ");
}

function renderShapeSvg(id: string, color: string): React.ReactNode {
   const stroke = "#F8FAFC";
   switch (id) {
      case "circle":
         return <circle cx="60" cy="45" r="28" fill={color} stroke={stroke} strokeWidth="2.5" />;
      case "triangle":
         return <polygon points="60,14 92,74 28,74" fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "square":
         return <rect x="34" y="19" width="52" height="52" rx="3" fill={color} stroke={stroke} strokeWidth="2.5" />;
      case "rectangle":
         return <rect x="20" y="25" width="80" height="40" rx="3" fill={color} stroke={stroke} strokeWidth="2.5" />;
      case "pentagon":
         return <polygon points={regularPolygonPoints(60, 47, 29, 5)} fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "hexagon":
         return <polygon points={regularPolygonPoints(60, 45, 29, 6, 0)} fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "heptagon":
         return <polygon points={regularPolygonPoints(60, 46, 29, 7)} fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "octagon":
         return <polygon points={regularPolygonPoints(60, 45, 29, 8, Math.PI / 8)} fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "rhombus":
         return <polygon points="60,15 92,45 60,75 28,45" fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "trapezoid":
         return <polygon points="38,22 82,22 96,68 24,68" fill={color} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
      case "star":
         return (
            <polygon
               points="60,13 69,34 92,36 74,50 80,73 60,60 40,73 46,50 28,36 51,34"
               fill={color}
               stroke={stroke}
               strokeWidth="2.4"
               strokeLinejoin="round"
            />
         );
      case "crescent":
         return (
            <path
               d="M72 18 A28 28 0 1 0 72 72 A21 21 0 1 1 72 18 Z"
               fill={color}
               stroke={stroke}
               strokeWidth="2.2"
               strokeLinejoin="round"
            />
         );
      case "cube":
         return (
            <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
               <polygon points="60,14 90,28 60,42 30,28" fill={color} opacity="0.95" />
               <polygon points="30,28 60,42 60,76 30,62" fill={color} opacity="0.72" />
               <polygon points="90,28 60,42 60,76 90,62" fill={color} opacity="0.52" />
            </g>
         );
      case "cylinder":
         return (
            <g stroke={stroke} strokeWidth="2.2">
               <path d="M36 26 V64 A24 10 0 0 0 84 64 V26 Z" fill={color} opacity="0.78" />
               <ellipse cx="60" cy="26" rx="24" ry="10" fill={color} />
            </g>
         );
      case "cone":
         return (
            <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
               <path d="M60 14 L88 66 A28 9 0 0 1 32 66 Z" fill={color} opacity="0.88" />
               <ellipse cx="60" cy="66" rx="28" ry="9" fill={color} opacity="0.6" />
            </g>
         );
      case "pyramid":
      default:
         return (
            <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
               <polygon points="60,14 30,66 64,76" fill={color} opacity="0.92" />
               <polygon points="60,14 64,76 92,62" fill={color} opacity="0.62" />
            </g>
         );
   }
}

export const PlayVisualMark: React.FC<PlayVisualMarkProps> = ({
   token,
   className = "",
}) => {
   const parsed = parsePlayToken(token);
   if (!parsed) return null;

   if (parsed.kind === "clock") {
      const cx = 60;
      const cy = 45;
      const r = 36;
      const minAngle = ((parsed.minute / 60) * 360 - 90) * (Math.PI / 180);
      const hrAngle = ((((parsed.hour % 12) + parsed.minute / 60) / 12) * 360 - 90) * (Math.PI / 180);
      const hrX = cx + Math.cos(hrAngle) * 18;
      const hrY = cy + Math.sin(hrAngle) * 18;
      const minX = cx + Math.cos(minAngle) * 26;
      const minY = cy + Math.sin(minAngle) * 26;

      return (
         <div
            data-testid="play-visual-mark"
            data-play-kind="clock"
            className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-900 ${className}`}
            role="img"
            aria-label="Analog Clock"
         >
            <svg viewBox="0 0 120 90" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
               <rect width="120" height="90" fill="#0F172A" />
               <circle cx={cx} cy={cy} r={r} fill="#F8FAFC" stroke="#38BDF8" strokeWidth="3.5" />
               {Array.from({ length: 12 }, (_, idx) => {
                  const n = idx === 0 ? 12 : idx;
                  const a = ((idx * 30) - 90) * (Math.PI / 180);
                  const tx = cx + Math.cos(a) * 28.5;
                  const ty = cy + Math.sin(a) * 28.5;
                  const isMajor = idx % 3 === 0;
                  return (
                     <g key={n}>
                        <line
                           x1={cx + Math.cos(a) * 32.5}
                           y1={cy + Math.sin(a) * 32.5}
                           x2={cx + Math.cos(a) * 35.5}
                           y2={cy + Math.sin(a) * 35.5}
                           stroke="#0F172A"
                           strokeWidth={isMajor ? 2 : 1.1}
                        />
                        {isMajor && (
                           <text
                              x={tx}
                              y={ty + 3.2}
                              textAnchor="middle"
                              fontSize="9"
                              fontWeight="900"
                              fill="#0F172A"
                           >
                              {n}
                           </text>
                        )}
                     </g>
                  );
               })}
               {/* Hour hand */}
               <line x1={cx} y1={cy} x2={hrX} y2={hrY} stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
               {/* Minute hand */}
               <line x1={cx} y1={cy} x2={minX} y2={minY} stroke="#EF4444" strokeWidth="2.8" strokeLinecap="round" />
               <circle cx={cx} cy={cy} r="3.2" fill="#0F172A" />
            </svg>
         </div>
      );
   }

   if (parsed.kind === "compass") {
      const deg = COMPASS_META[parsed.dir].deg;
      return (
         <div
            data-testid="play-visual-mark"
            data-play-kind="compass"
            className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-900 ${className}`}
            role="img"
            aria-label="Compass Direction"
         >
            <svg viewBox="0 0 120 90" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
               <rect width="120" height="90" fill="#0F172A" />
               <circle cx="60" cy="45" r="34" fill="#1E293B" stroke="#F59E0B" strokeWidth="2.5" />
               <text x="60" y="21" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FDE047">N</text>
               <text x="87" y="48.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#94A3B8">E</text>
               <text x="60" y="75" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#94A3B8">S</text>
               <text x="33" y="48.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#94A3B8">W</text>
               <g transform={`rotate(${deg} 60 45)`}>
                  <polygon points="60,21 66,45 60,41 54,45" fill="#EF4444" />
                  <polygon points="60,67 65,45 60,49 55,45" fill="#CBD5E1" opacity="0.65" />
                  <circle cx="60" cy="45" r="3.5" fill="#F8FAFC" />
               </g>
            </svg>
         </div>
      );
   }

   const shape = getPlayShapeById(parsed.id);
   if (!shape) return null;

   return (
      <div
         data-testid="play-visual-mark"
         data-play-kind="shape"
         className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-900 ${className}`}
         role="img"
         aria-label="Geometric Shape"
      >
         <svg viewBox="0 0 120 90" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            <rect width="120" height="90" fill="#0F172A" />
            {renderShapeSvg(shape.id, shape.color)}
         </svg>
      </div>
   );
};

export default PlayVisualMark;
