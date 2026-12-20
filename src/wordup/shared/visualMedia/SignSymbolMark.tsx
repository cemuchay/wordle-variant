import React from "react";
import {
   getSignById,
   parseSignToken,
   type SignFrame,
   type SignSvgShape,
} from "../../../../supabase/functions/generate-match-questions/visual/signsCatalog.ts";

interface SignSymbolMarkProps {
   token: string;
   variant?: "clue" | "grid" | "thumb";
   className?: string;
}

function renderShape(
   shape: SignSvgShape,
   idx: number,
   defaultColor: string,
   forceMono: boolean,
): React.ReactNode {
   const resolveColor = (c?: string) => {
      if (!c) return undefined;
      if (c === "none") return "none";
      if (forceMono) {
         return c === "#0F172A" || c === "#FACC15" || c === "#FFFFFF"
            ? "#0F172A"
            : "#F8FAFC";
      }
      return c === "currentColor" ? defaultColor : c;
   };

   const fill = resolveColor(shape.fill);
   const stroke = resolveColor(shape.stroke);

   switch (shape.kind) {
      case "path":
         return (
            <path
               key={idx}
               d={shape.d}
               fill={fill ?? "none"}
               stroke={stroke}
               strokeWidth={shape.strokeWidth}
               strokeLinecap="round"
               strokeLinejoin="round"
            />
         );
      case "circle":
         return (
            <circle
               key={idx}
               cx={shape.cx}
               cy={shape.cy}
               r={shape.r}
               fill={fill ?? "none"}
               stroke={stroke}
               strokeWidth={shape.strokeWidth}
            />
         );
      case "rect":
         return (
            <rect
               key={idx}
               x={shape.x}
               y={shape.y}
               width={shape.w}
               height={shape.h}
               rx={shape.rx ?? 0}
               fill={fill ?? "none"}
               stroke={stroke}
               strokeWidth={shape.strokeWidth}
            />
         );
      case "line":
         return (
            <line
               key={idx}
               x1={shape.x1}
               y1={shape.y1}
               x2={shape.x2}
               y2={shape.y2}
               stroke={stroke ?? defaultColor}
               strokeWidth={shape.strokeWidth ?? 5}
               strokeLinecap="round"
            />
         );
      case "polygon":
         return (
            <polygon
               key={idx}
               points={shape.points}
               fill={fill ?? defaultColor}
               stroke={stroke}
               strokeWidth={shape.strokeWidth}
               strokeLinejoin="round"
            />
         );
      default:
         return null;
   }
}

function renderFrameBackground(frame: SignFrame, isMono: boolean): React.ReactNode {
   if (isMono) {
      switch (frame) {
         case "warning_tri":
         case "hazard_yellow":
            return (
               <path
                  d="M50 8 L92 84 Q94 88 89 88 H11 Q6 88 8 84 Z"
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="6"
                  strokeLinejoin="round"
               />
            );
         case "yield_tri":
            return (
               <path
                  d="M10 14 H90 Q94 14 91 19 L53 87 Q50 91 47 87 L9 19 Q6 14 10 14 Z"
                  fill="none"
                  stroke="#F8FAFC"
                  strokeWidth="8"
                  strokeLinejoin="round"
               />
            );
         case "stop_oct":
            return (
               <polygon
                  points="31,8 69,8 92,31 92,69 69,92 31,92 8,69 8,31"
                  fill="none"
                  stroke="#F8FAFC"
                  strokeWidth="7"
                  strokeLinejoin="round"
               />
            );
         case "prohibit_circle":
         case "prohibit_slash":
         case "mandatory_blue":
         case "currency_coin":
            return (
               <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="6"
               />
            );
         default:
            return (
               <rect
                  x="10"
                  y="10"
                  width="80"
                  height="80"
                  rx="14"
                  fill="none"
                  stroke="#64748B"
                  strokeWidth="4"
               />
            );
      }
   }

   switch (frame) {
      case "warning_tri":
         return (
            <path
               d="M50 8 L92 84 Q94 88 89 88 H11 Q6 88 8 84 Z"
               fill="#FFFFFF"
               stroke="#DC2626"
               strokeWidth="8"
               strokeLinejoin="round"
            />
         );
      case "yield_tri":
         return (
            <path
               d="M11 14 H89 Q93 14 90 19 L53 87 Q50 91 47 87 L10 19 Q7 14 11 14 Z"
               fill="#FFFFFF"
               stroke="#DC2626"
               strokeWidth="9"
               strokeLinejoin="round"
            />
         );
      case "stop_oct":
         return (
            <>
               <polygon
                  points="31,7 69,7 93,31 93,69 69,93 31,93 7,69 7,31"
                  fill="#DC2626"
                  stroke="#FFFFFF"
                  strokeWidth="4.5"
                  strokeLinejoin="round"
               />
            </>
         );
      case "prohibit_circle":
      case "prohibit_slash":
         return (
            <circle
               cx="50"
               cy="50"
               r="42"
               fill="#FFFFFF"
               stroke="#DC2626"
               strokeWidth="9"
            />
         );
      case "mandatory_blue":
         return (
            <circle
               cx="50"
               cy="50"
               r="43"
               fill="#1D4ED8"
               stroke="#FFFFFF"
               strokeWidth="3.5"
            />
         );
      case "info_blue":
         return (
            <rect
               x="10"
               y="10"
               width="80"
               height="80"
               rx="12"
               fill="#1E40AF"
               stroke="#FFFFFF"
               strokeWidth="3.5"
            />
         );
      case "hazard_yellow":
         return (
            <path
               d="M50 8 L92 84 Q94 88 89 88 H11 Q6 88 8 84 Z"
               fill="#FACC15"
               stroke="#111827"
               strokeWidth="7.5"
               strokeLinejoin="round"
            />
         );
      case "safety_green":
         return (
            <rect
               x="10"
               y="10"
               width="80"
               height="80"
               rx="12"
               fill="#16A34A"
               stroke="#FFFFFF"
               strokeWidth="3.5"
            />
         );
      case "badge_light":
         return (
            <rect
               x="8"
               y="8"
               width="84"
               height="84"
               rx="16"
               fill="#F8FAFC"
               stroke="#CBD5E1"
               strokeWidth="2.5"
            />
         );
      case "currency_coin":
         return (
            <>
               <circle
                  cx="50"
                  cy="50"
                  r="43"
                  fill="#0F172A"
                  stroke="#F59E0B"
                  strokeWidth="4"
               />
               <circle
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke="rgba(245,158,11,0.35)"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
               />
            </>
         );
      case "badge_dark":
      default:
         return (
            <rect
               x="8"
               y="8"
               width="84"
               height="84"
               rx="18"
               fill="#0F172A"
               stroke="rgba(255,255,255,0.14)"
               strokeWidth="2.5"
            />
         );
   }
}

export const SignSymbolMark: React.FC<SignSymbolMarkProps> = ({
   token,
   variant = "clue",
   className = "",
}) => {
   const parsed = parseSignToken(token);
   if (!parsed) return null;
   const entry = getSignById(parsed.id);
   if (!entry) return null;

   const isMono = parsed.mode === "mono";
   const padClass =
      variant === "grid"
         ? "p-2"
         : variant === "thumb"
           ? "p-1"
           : "p-2.5";

   const defaultInk = isMono
      ? "#F8FAFC"
      : entry.frame === "warning_tri" ||
          entry.frame === "prohibit_circle" ||
          entry.frame === "prohibit_slash" ||
          entry.frame === "hazard_yellow" ||
          entry.frame === "badge_light"
        ? entry.accentHex || "#111827"
        : entry.accentHex || "#FFFFFF";

   return (
      <div
         data-testid="sign-symbol-mark"
         data-sign-mode={parsed.mode}
         className={`w-full h-full flex items-center justify-center rounded-lg bg-slate-900/95 border border-white/10 ${padClass} ${className}`}
         role="img"
         aria-label="Visual Sign or Symbol"
      >
         <svg
            viewBox="0 0 100 100"
            className="w-full h-full max-w-full max-h-full select-none pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
         >
            {renderFrameBackground(entry.frame, isMono)}

            {entry.shapes?.map((s, idx) =>
               renderShape(s, idx, defaultInk, isMono),
            )}

            {entry.glyph && (
               <text
                  x="50"
                  y="54"
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={defaultInk}
                  fontSize={entry.glyphSize ?? 56}
                  fontWeight="900"
                  fontFamily="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
               >
                  {entry.glyph}
               </text>
            )}

            {/* Diagonal prohibition slash drawn over the pictogram */}
            {entry.frame === "prohibit_slash" && (
               <line
                  x1="21"
                  y1="21"
                  x2="79"
                  y2="79"
                  stroke={isMono ? "#94A3B8" : "#DC2626"}
                  strokeWidth="8"
                  strokeLinecap="round"
               />
            )}
         </svg>
      </div>
   );
};

export default SignSymbolMark;
