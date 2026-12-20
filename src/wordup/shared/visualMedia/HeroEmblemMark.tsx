import React from "react";
import {
   getHeroById,
   parseHeroToken,
   type HeroEntry,
} from "../../../../supabase/functions/generate-match-questions/kids/superheroesEngine.ts";

interface HeroEmblemMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

function renderMotif(hero: HeroEntry): React.ReactNode {
   const { accent, secondary } = hero;
   switch (hero.motif) {
      case "web":
         return (
            <g stroke={accent} strokeWidth="2.4" fill="none">
               <circle cx="60" cy="45" r="28" stroke={secondary} opacity="0.25" />
               {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return <line key={deg} x1="60" y1="45" x2={60 + Math.cos(rad) * 32} y2={45 + Math.sin(rad) * 32} />;
               })}
               <polygon points="60,26 73,32 79,45 73,58 60,64 47,58 41,45 47,32" />
               <polygon points="60,34 68,38 71,45 68,52 60,56 52,52 49,45 52,38" />
               <ellipse cx="60" cy="45" rx="6" ry="8" fill={accent} />
            </g>
         );
      case "bat":
         return (
            <g>
               <ellipse cx="60" cy="45" rx="40" ry="26" fill={accent} />
               <path
                  d="M25 45 Q35 28 48 39 L53 31 L56 38 L64 38 L67 31 L72 39 Q85 28 95 45 Q84 44 79 53 Q72 47 66 56 L60 63 L54 56 Q48 47 41 53 Q36 44 25 45 Z"
                  fill="#09090B"
               />
            </g>
         );
      case "shield_star":
         return (
            <g>
               <circle cx="60" cy="45" r="32" fill={accent} />
               <circle cx="60" cy="45" r="25" fill={secondary} />
               <circle cx="60" cy="45" r="18" fill={accent} />
               <circle cx="60" cy="45" r="12" fill="#1E3A8A" />
               <polygon points="60,34 63,42 71,42 64.5,47 67,55 60,50 53,55 55.5,47 49,42 57,42" fill={secondary} />
            </g>
         );
      case "bolt":
         return (
            <g>
               <circle cx="60" cy="45" r="28" fill={secondary} stroke={accent} strokeWidth="3.5" />
               <polygon points="68,14 44,48 58,48 50,76 78,40 63,40" fill={accent} stroke="#991B1B" strokeWidth="1.8" strokeLinejoin="round" />
            </g>
         );
      case "arc":
         return (
            <g>
               <circle cx="60" cy="45" r="30" fill="#0F172A" stroke={secondary} strokeWidth="3" />
               <circle cx="60" cy="45" r="22" fill="none" stroke={accent} strokeWidth="5" strokeDasharray="10 4" />
               <circle cx="60" cy="45" r="13" fill="#E0F2FE" stroke={accent} strokeWidth="2.5" />
               <polygon points="60,36 68,51 52,51" fill={accent} />
            </g>
         );
      case "hammer":
         return (
            <g>
               <rect x="56" y="42" width="8" height="34" rx="2" fill="#92400E" stroke="#FDE68A" strokeWidth="1.5" />
               <rect x="34" y="18" width="52" height="26" rx="4" fill={secondary} stroke={accent} strokeWidth="2.5" />
               <path d="M52 24 L60 31 L54 31 L64 40" stroke={accent} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            </g>
         );
      case "diamond_s":
         return (
            <g>
               <polygon points="36,22 84,22 94,38 60,74 26,38" fill={secondary} stroke={accent} strokeWidth="4.5" strokeLinejoin="round" />
               <path d="M46 34 C46 28 74 28 74 34 C74 42 46 42 46 50 C46 56 74 56 74 50" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" />
            </g>
         );
      case "trident":
         return (
            <g stroke={accent} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none">
               <line x1="60" y1="16" x2="60" y2="76" />
               <path d="M38 22 V40 Q38 52 60 52 Q82 52 82 40 V22" />
               <polygon points="60,12 65,22 55,22" fill={accent} stroke="none" />
               <polygon points="38,16 43,25 33,25" fill={accent} stroke="none" />
               <polygon points="82,16 87,25 77,25" fill={accent} stroke="none" />
            </g>
         );
      case "panther":
         return (
            <g>
               <polygon points="36,22 44,36 76,36 84,22 88,52 60,74 32,52" fill="#09090B" stroke={accent} strokeWidth="2.8" strokeLinejoin="round" />
               <polygon points="43,45 55,49 46,52" fill={secondary} />
               <polygon points="77,45 65,49 74,52" fill={secondary} />
               <path d="M42 64 L54 70 M60 66 V74 M78 64 L66 70" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
            </g>
         );
      case "ring":
         return (
            <g>
               <circle cx="60" cy="45" r="29" fill="#022C22" stroke={accent} strokeWidth="3.5" />
               <line x1="40" y1="27" x2="80" y2="27" stroke={accent} strokeWidth="5" strokeLinecap="round" />
               <line x1="40" y1="63" x2="80" y2="63" stroke={accent} strokeWidth="5" strokeLinecap="round" />
               <circle cx="60" cy="45" r="13" fill="none" stroke={accent} strokeWidth="5.5" />
            </g>
         );
      case "claws":
         return (
            <g>
               <path d="M36 74 L48 16 L54 18 L44 74 Z" fill={secondary} stroke={accent} strokeWidth="2" />
               <path d="M55 74 L60 14 L66 15 L63 74 Z" fill={secondary} stroke={accent} strokeWidth="2" />
               <path d="M74 74 L74 18 L80 18 L82 74 Z" fill={secondary} stroke={accent} strokeWidth="2" />
            </g>
         );
      case "tiara":
         return (
            <g>
               <path d="M22 36 L44 58 L60 40 L76 58 L98 36 L88 30 L74 44 L60 28 L46 44 L32 30 Z" fill={accent} stroke="#78350F" strokeWidth="1.8" strokeLinejoin="round" />
               <path d="M26 52 L46 70 L60 54 L74 70 L94 52 L86 48 L74 58 L60 44 L46 58 L34 48 Z" fill={accent} stroke="#78350F" strokeWidth="1.8" strokeLinejoin="round" />
            </g>
         );
      case "eye_portal":
         return (
            <g stroke={accent} fill="none" strokeWidth="2.6">
               <circle cx="60" cy="45" r="30" strokeDasharray="6 3" />
               <polygon points="60,18 83,58 37,58" />
               <polygon points="60,72 83,32 37,32" />
               <circle cx="60" cy="45" r="8" fill="#4ADE80" stroke={accent} />
            </g>
         );
      case "fist":
      default:
         return (
            <g>
               <circle cx="60" cy="45" r="30" fill={secondary} opacity="0.35" />
               <rect x="40" y="34" width="40" height="32" rx="8" fill={accent} stroke="#052E16" strokeWidth="2.5" />
               <rect x="41" y="24" width="9" height="16" rx="4" fill={accent} stroke="#052E16" strokeWidth="2" />
               <rect x="51" y="22" width="9" height="18" rx="4" fill={accent} stroke="#052E16" strokeWidth="2" />
               <rect x="61" y="22" width="9" height="18" rx="4" fill={accent} stroke="#052E16" strokeWidth="2" />
               <rect x="71" y="25" width="9" height="15" rx="4" fill={accent} stroke="#052E16" strokeWidth="2" />
            </g>
         );
   }
}

export const HeroEmblemMark: React.FC<HeroEmblemMarkProps> = ({
   token,
   className = "",
}) => {
   const parsed = parseHeroToken(token);
   if (!parsed) return null;
   const hero = getHeroById(parsed.id);
   if (!hero) return null;

   return (
      <div
         data-testid="hero-emblem-mark"
         className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 select-none ${className}`}
         style={{ background: `radial-gradient(circle at 50% 45%, ${hero.bg} 0%, #09090B 95%)` }}
         role="img"
         aria-label="Superhero Emblem"
      >
         <svg viewBox="0 0 120 90" className="w-full h-full select-none pointer-events-none" aria-hidden="true">
            {renderMotif(hero)}
         </svg>
      </div>
   );
};

export default HeroEmblemMark;
