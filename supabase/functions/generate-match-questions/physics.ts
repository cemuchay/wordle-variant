// Edge Function facade for Procedural Physics (12-archetype QuizUp engine)
import {
   generateProceduralPhysicsRound,
   type PhysicsQuestion,
} from "./physics/engine.ts";
import type { ProceduralMatchContext } from "./shared/matchDirector.ts";

export function generatePhysicsQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): PhysicsQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateProceduralPhysicsRound(rng, context);
   }
   return null;
}
