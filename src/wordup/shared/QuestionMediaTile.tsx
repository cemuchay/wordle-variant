import React from "react";
import { isLogoMediaToken } from "../../../supabase/functions/generate-match-questions/logos/brandTypes.ts";
import {
   isAnimalMediaToken,
   isCarMediaToken,
   isCardMediaToken,
   isDinoMediaToken,
   isEmojiMediaToken,
   isHeroMediaToken,
   isKitMediaToken,
   isLandmarkMediaToken,
   isMapMediaToken,
   isPlayMediaToken,
   isSignMediaToken,
   isSpaceMediaToken,
   isSwatchMediaToken,
} from "../../../supabase/functions/generate-match-questions/shared/visualTokens.ts";
import { getCachedFlagUrl } from "../../utils/wordupQuestionPostProcessor";
import { LogoMark } from "./LogoMark";
import { PreloadedImage } from "./PreloadedImage";
import { CountryShapeMark } from "./visualMedia/CountryShapeMark";
import { SignSymbolMark } from "./visualMedia/SignSymbolMark";
import { EmojiRebusTile } from "./visualMedia/EmojiRebusTile";
import { VisualSwatchTile } from "./visualMedia/VisualSwatchTile";
import { FootballKitMark } from "./visualMedia/FootballKitMark";
import { LandmarkPostcardMark } from "./visualMedia/LandmarkPostcardMark";
import { AnimalVisualMark } from "./visualMedia/AnimalVisualMark";
import { SpaceVisualMark } from "./visualMedia/SpaceVisualMark";
import { DinoVisualMark } from "./visualMedia/DinoVisualMark";
import { PlayVisualMark } from "./visualMedia/PlayVisualMark";
import { HeroEmblemMark } from "./visualMedia/HeroEmblemMark";
import { CarVisualMark } from "./visualMedia/CarVisualMark";
import { VisualCardMark } from "./visualMedia/VisualCardMark";

interface QuestionMediaTileProps {
   media: string;
   variant?: "clue" | "grid" | "thumb";
   alt?: string;
   onError?: () => void;
}

/**
 * Generalized visual renderer for WordUp questions:
 *  - `logo:<id>[:mono|:tint:#HEX]`       -> inline multi-layer `<LogoMark>`
 *  - `map:<id>[:region|:mono]`           -> Natural Earth `<CountryShapeMark>`
 *  - `sign:<id>[:mono]`                  -> Vienna/ISO `<SignSymbolMark>`
 *  - `emoji:<id>`                        -> native `<EmojiRebusTile>`
 *  - `swatch:<solid|mix|stroop|comp:...>`-> procedural `<VisualSwatchTile>`
 *  - `kit:<id>[:zoom]`                   -> tailored SVG `<FootballKitMark>`
 *  - `landmark:<id>[:night|:mono]`       -> postcard SVG `<LandmarkPostcardMark>`
 *  - `animal:<id|pat:id>[:silhouette]`   -> wildlife `<AnimalVisualMark>`
 *  - 2-letter flag code                  -> cached FlagCDN / fallback SVG
 *  - Full URL                            -> `<PreloadedImage>`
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
   if (isMapMediaToken(media)) {
      return <CountryShapeMark token={media} variant={variant} />;
   }
   if (isSignMediaToken(media)) {
      return <SignSymbolMark token={media} variant={variant} />;
   }
   if (isEmojiMediaToken(media)) {
      return <EmojiRebusTile token={media} variant={variant} />;
   }
   if (isSwatchMediaToken(media)) {
      return <VisualSwatchTile token={media} variant={variant} />;
   }
   if (isKitMediaToken(media)) {
      return <FootballKitMark token={media} variant={variant} />;
   }
   if (isLandmarkMediaToken(media)) {
      return <LandmarkPostcardMark token={media} variant={variant} />;
   }
   if (isAnimalMediaToken(media)) {
      return <AnimalVisualMark token={media} variant={variant} />;
   }
   if (isSpaceMediaToken(media)) {
      return <SpaceVisualMark token={media} variant={variant} />;
   }
   if (isDinoMediaToken(media)) {
      return <DinoVisualMark token={media} variant={variant} />;
   }
   if (isPlayMediaToken(media)) {
      return <PlayVisualMark token={media} variant={variant} />;
   }
   if (isHeroMediaToken(media)) {
      return <HeroEmblemMark token={media} variant={variant} />;
   }
   if (isCarMediaToken(media)) {
      return <CarVisualMark token={media} variant={variant} />;
   }
   if (isCardMediaToken(media)) {
      return <VisualCardMark token={media} variant={variant} />;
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
