// Edge Function facade for Procedural World Mythology (12-archetype engine)
import {
   generateProceduralMythologyRound,
   type MythologyQuestion,
} from "./mythology/engine.ts";
import type { ProceduralMatchContext } from "./shared/matchDirector.ts";

export function generateMythologyQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): MythologyQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateProceduralMythologyRound(rng, context);
   }
   return null;
}
