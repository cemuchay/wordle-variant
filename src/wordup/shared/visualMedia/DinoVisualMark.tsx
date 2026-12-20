import React from "react";
import {
   getDinoById,
   parseDinoToken,
} from "../../../../supabase/functions/generate-match-questions/kids/dinosaursEngine.ts";

interface DinoVisualMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

export const DinoVisualMark: React.FC<DinoVisualMarkProps> = ({
   token,
   className = "",
}) => {
   const parsed = parseDinoToken(token);
   if (!parsed) return null;
   const dino = getDinoById(parsed.id);
   if (!dino) return null;

   const isSil = parsed.silhouette;

   return (
      <div
         data-testid="dino-visual-mark"
         data-dino-mode={isSil ? "silhouette" : "poster"}
         className={`w-full h-full flex items-center justify-center rounded-xl overflow-hidden border border-white/15 select-none ${className}`}
         style={
            isSil
               ? { background: "radial-gradient(circle at 50% 45%, #1E293B 0%, #020617 90%)" }
               : { background: `linear-gradient(155deg, ${dino.bgTop} 0%, ${dino.bgBot} 100%)` }
         }
         role="img"
         aria-label="Prehistoric Creature Silhouette"
      >
         <svg
            viewBox="0 0 160 100"
            className="w-full h-full p-2 select-none pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
         >
            {/* Subtle prehistoric horizon line */}
            <line x1="8" y1="92" x2="152" y2="92" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.18" />
            <path
               d={dino.path}
               fill={isSil ? "#F8FAFC" : dino.fill}
               stroke={isSil ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.35)"}
               strokeWidth="1.5"
               strokeLinejoin="round"
            />
         </svg>
      </div>
   );
};

export default DinoVisualMark;
