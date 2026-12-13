// Edge Function facade for Procedural Logos (8-archetype visual engine)
import {
   generateProceduralLogoRound,
   type LogoQuestion,
} from "./logos/engine.ts";
import type { ProceduralMatchContext } from "./shared/matchDirector.ts";

export function generateLogosQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): LogoQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateProceduralLogoRound(rng, context);
   }
   return null;
}
