import React, { useId } from "react";
import {
   getFootballKitById,
   parseKitToken,
   type FootballKitEntry,
} from "../../../../supabase/functions/generate-match-questions/visual/footballKitsCatalog.ts";

interface FootballKitMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

const TORSO_PATH =
   "M30 18 L40 13 Q50 21 60 13 L70 18 L92 31 L83 51 L71 45 L71 89 L29 89 L29 45 L17 51 L8 31 Z";
const BODY_ONLY_PATH = "M29 15 H71 V90 H29 Z";
const LEFT_SLEEVE_PATH = "M30 18 L8 31 L17 51 L29 45 Z";
const RIGHT_SLEEVE_PATH = "M70 18 L92 31 L83 51 L71 45 Z";

function renderPatternLayers(kit: FootballKitEntry): React.ReactNode {
   const { pattern, secondaryHex, tertiaryHex } = kit;
   switch (pattern) {
      case "vstripes":
         return (
            <g>
               <rect x="29" y="10" width="8.5" height="82" fill={secondaryHex} />
               <rect x="45.8" y="10" width="8.5" height="82" fill={secondaryHex} />
               <rect x="62.5" y="10" width="8.5" height="82" fill={secondaryHex} />
            </g>
         );
      case "hhoops":
         return (
            <g>
               <rect x="6" y="21" width="88" height="10" fill={secondaryHex} />
               <rect x="6" y="41" width="88" height="10" fill={secondaryHex} />
               <rect x="6" y="61" width="88" height="10" fill={secondaryHex} />
               <rect x="6" y="81" width="88" height="10" fill={secondaryHex} />
            </g>
         );
      case "sash":
         return (
            <polygon points="18,12 36,12 84,92 66,92" fill={secondaryHex} />
         );
      case "center_band":
         return (
            <g>
               {tertiaryHex && <rect x="38" y="10" width="24" height="82" fill={tertiaryHex} />}
               <rect x="41" y="10" width="18" height="82" fill={secondaryHex} />
            </g>
         );
      case "chest_band":
         return (
            <g>
               <rect x="24" y="38" width="52" height="18" fill={secondaryHex} />
               {tertiaryHex && <rect x="24" y="54" width="52" height="6" fill={tertiaryHex} />}
            </g>
         );
      case "checks": {
         const rects: React.ReactNode[] = [];
         for (let row = 0; row < 7; row++) {
            for (let col = 0; col < 7; col++) {
               if ((row + col) % 2 === 0) {
                  rects.push(
                     <rect
                        key={`${row}-${col}`}
                        x={8 + col * 12}
                        y={12 + row * 12}
                        width={12}
                        height={12}
                        fill={secondaryHex}
                     />,
                  );
               }
            }
         }
         return <g>{rects}</g>;
      }
      case "halves":
         return <rect x="50" y="10" width="44" height="82" fill={secondaryHex} />;
      case "zigzag":
         return (
            <g>
               <path
                  d="M25 28 L38 22 L50 30 L62 22 L75 28 L75 37 L62 31 L50 39 L38 31 L25 37 Z"
                  fill={secondaryHex}
               />
               <path
                  d="M25 46 L38 40 L50 48 L62 40 L75 46 L75 55 L62 49 L50 57 L38 49 L25 55 Z"
                  fill={tertiaryHex || "#FFFFFF"}
               />
               <path
                  d="M25 64 L38 58 L50 66 L62 58 L75 64 L75 73 L62 67 L50 75 L38 67 L25 73 Z"
                  fill={secondaryHex}
               />
            </g>
         );
      case "chevron":
         return (
            <g>
               <polygon points="24,33 50,49 76,33 76,43 50,59 24,43" fill={secondaryHex} />
               {tertiaryHex && (
                  <polygon points="24,44 50,60 76,44 76,51 50,67 24,51" fill={tertiaryHex} />
               )}
            </g>
         );
      case "pinstripes":
         return (
            <g stroke={secondaryHex} strokeWidth="1.6" strokeOpacity="0.65">
               <line x1="34" y1="14" x2="34" y2="90" />
               <line x1="42" y1="14" x2="42" y2="90" />
               <line x1="50" y1="14" x2="50" y2="90" />
               <line x1="58" y1="14" x2="58" y2="90" />
               <line x1="66" y1="14" x2="66" y2="90" />
            </g>
         );
      case "yoke":
         return (
            <g>
               <rect x="6" y="10" width="88" height="22" fill={secondaryHex} />
               {tertiaryHex && <rect x="6" y="30" width="88" height="4.5" fill={tertiaryHex} />}
            </g>
         );
      case "raglan":
      case "solid":
      default:
         return null;
   }
}

export const FootballKitMark: React.FC<FootballKitMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const uid = useId().replace(/:/g, "");
   const parsed = parseKitToken(token);
   if (!parsed) return null;
   const kit = getFootballKitById(parsed.id);
   if (!kit) return null;

   const clipId = `kit-clip-${uid}`;
   const bodyClipId = `kit-body-${uid}`;

   // Pattern Zoom Hard Mode — renders a crisp fabric macro square of the jersey pattern!
   if (parsed.mode === "zoom") {
      return (
         <div
            data-testid="football-kit-mark"
            data-kit-mode="zoom"
            className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 bg-slate-900 ${className}`}
            role="img"
            aria-label="Jersey Pattern Close-Up"
         >
            <svg
               viewBox="26 24 48 48"
               className="w-full h-full select-none pointer-events-none"
               preserveAspectRatio="xMidYMid slice"
               aria-hidden="true"
            >
               <rect x="0" y="0" width="100" height="100" fill={kit.baseHex} />
               {renderPatternLayers(kit)}
               <rect x="0" y="0" width="100" height="100" fill="#000000" fillOpacity="0.08" />
            </svg>
         </div>
      );
   }

   const padClass = variant === "grid" ? "p-1.5" : variant === "thumb" ? "p-1" : "p-2";

   return (
      <div
         data-testid="football-kit-mark"
         data-kit-mode="normal"
         className={`w-full h-full flex items-center justify-center rounded-xl bg-linear-to-b from-slate-800/95 via-slate-900 to-slate-950 border border-white/10 ${padClass} ${className}`}
         role="img"
         aria-label="Football Jersey"
      >
         <svg
            viewBox="0 0 100 100"
            className="w-full h-full max-w-full max-h-full select-none pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
         >
            <defs>
               <clipPath id={clipId}>
                  <path d={TORSO_PATH} />
               </clipPath>
               <clipPath id={bodyClipId}>
                  <path d={BODY_ONLY_PATH} />
               </clipPath>
               <linearGradient id={`shade-${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
                  <stop offset="25%" stopColor="#FFFFFF" stopOpacity="0.06" />
                  <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.12" />
                  <stop offset="75%" stopColor="#000000" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
               </linearGradient>
            </defs>

            {/* Clipped jersey base + pattern */}
            <g clipPath={`url(#${clipId})`}>
               <rect x="0" y="0" width="100" height="100" fill={kit.baseHex} />

               {/* Pattern inside body (or full shirt for hoops/checks/yoke/sash) */}
               {kit.pattern === "vstripes" || kit.pattern === "center_band" || kit.pattern === "zigzag" ? (
                  <g clipPath={`url(#${bodyClipId})`}>{renderPatternLayers(kit)}</g>
               ) : (
                  renderPatternLayers(kit)
               )}

               {/* Dedicated sleeve fill when specified (e.g. Arsenal white sleeves, West Ham sky-blue sleeves) */}
               {kit.sleeveHex && (
                  <>
                     <path d={LEFT_SLEEVE_PATH} fill={kit.sleeveHex} />
                     <path d={RIGHT_SLEEVE_PATH} fill={kit.sleeveHex} />
                  </>
               )}

               {/* Sleeve cuff trim */}
               {kit.cuffHex && (
                  <>
                     <path d="M8 31 L17 51 L21 49 L12 29 Z" fill={kit.cuffHex} />
                     <path d="M92 31 L83 51 L79 49 L88 29 Z" fill={kit.cuffHex} />
                  </>
               )}

               {/* Subtle athletic drape highlight & shadow */}
               <rect x="0" y="0" width="100" height="100" fill={`url(#shade-${uid})`} />
            </g>

            {/* Crisp collar V / crew ring */}
            <path
               d="M38 14 Q50 26 62 14"
               fill="none"
               stroke={kit.collarHex}
               strokeWidth="4.5"
               strokeLinecap="round"
            />
            <path
               d="M40 13 Q50 22 60 13"
               fill="#0F172A"
               fillOpacity="0.7"
            />

            {/* Tailored silhouette outline */}
            <path
               d={TORSO_PATH}
               fill="none"
               stroke="rgba(255,255,255,0.28)"
               strokeWidth="1.5"
               strokeLinejoin="round"
            />
         </svg>
      </div>
   );
};

export default FootballKitMark;
