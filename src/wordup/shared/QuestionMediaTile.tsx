import React from "react";
import { isLogoMediaToken } from "../../../supabase/functions/generate-match-questions/logos/brandTypes.ts";
import { getCachedFlagUrl } from "../../utils/wordupQuestionPostProcessor";
import { LogoMark } from "./LogoMark";
import { PreloadedImage } from "./PreloadedImage";

interface QuestionMediaTileProps {
   media: string;
   variant?: "clue" | "grid" | "thumb";
   alt?: string;
   onError?: () => void;
}

/**
 * Generalized visual renderer for WordUp questions:
 *  - `logo:<id>[:mono|:tint:#HEX]` -> zero-latency inline multi-layer `<LogoMark>`
 *  - 2-letter flag code -> cached FlagCDN / fallback SVG via `<PreloadedImage>`
 *  - Full URL -> `<PreloadedImage>`
 */
export const QuestionMediaTile: React.FC<QuestionMediaTileProps> = ({
   media,
   variant = "clue",
   alt = "Question Clue",
   onError,
}) => {
   if (!media) return null;

   if (isLogoMediaToken(media)) {
      return <LogoMark token={media} variant={variant} />;
   }

   const isFlagCode = media.length === 2;
   const src = isFlagCode || variant === "grid" ? getCachedFlagUrl(media) : media;

   if (variant === "grid") {
      return (
         <PreloadedImage
            src={src}
            alt={alt}
            className="w-full h-full object-cover rounded-lg select-none"
            draggable={false}
            onError={onError}
         />
      );
   }

   if (variant === "thumb") {
      return (
         <img
            src={src}
            alt={alt}
            className="max-h-full max-w-full object-contain rounded select-none"
            draggable={false}
            onError={onError}
         />
      );
   }

   return (
      <PreloadedImage
         src={src}
         alt={alt}
         className="max-h-full max-w-full object-contain rounded-lg select-none"
         draggable={false}
         onError={onError}
      />
   );
};

export default QuestionMediaTile;
