// Edge Function facade for Procedural Human Body & Anatomy (12-archetype engine)
import {
   generateProceduralAnatomyRound,
   type AnatomyQuestion,
} from "./anatomy/engine.ts";
import type { ProceduralMatchContext } from "./shared/matchDirector.ts";

export function generateAnatomyQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): AnatomyQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateProceduralAnatomyRound(rng, context);
   }
   return null;
}
