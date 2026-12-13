// Edge Function facade for Procedural Computer Science (12-archetype QuizUp engine)
import {
   generateProceduralComputerScienceRound,
   type ComputerScienceQuestion,
} from "./computers/engine.ts";
import type { ProceduralMatchContext } from "./shared/matchDirector.ts";

export function generateComputerScienceQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): ComputerScienceQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateProceduralComputerScienceRound(rng, context);
   }
   return null;
}
