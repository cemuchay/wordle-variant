// Edge Function facade for Procedural Chemistry
import {
   generateProceduralChemistryRound,
   type ChemistryQuestion,
} from "./chemistry/engine.ts";
import type { ProceduralMatchContext } from "./shared/matchDirector.ts";

export function generateChemistryQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): ChemistryQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateProceduralChemistryRound(rng, context);
   }
   return null;
}
