import { generateMathQuestionWithDirector } from "./maths/engine.ts";
import type { MathMatchContext } from "./maths/types.ts";

export { generateMathMatch, generateMathQuestionWithDirector, isAdvancedMathCategory } from "./maths/engine.ts";
export type { MathMatchContext, MathQuestion, MathArchetype, BasicMathArchetype, AdvancedMathArchetype } from "./maths/types.ts";

/**
 * Backwards-compatible facade called by supabase/functions/generate-match-questions/index.ts.
 * Delegates to the QuizUp-grade Basic Maths (12 archetypes) and Advanced Mathematics (12 archetypes)
 * Match Director engine.
 */
export function generateMathsQuestion(
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: Partial<MathMatchContext>,
): ReturnType<typeof generateMathQuestionWithDirector> | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (useDB) {
      return null;
   }

   const fullContext: MathMatchContext = {
      targetDifficulty: context?.targetDifficulty ?? 3,
      roundIndex: context?.roundIndex ?? 0,
      totalRounds: context?.totalRounds ?? 7,
      category: context?.category ?? "maths",
      usedArchetypes: context?.usedArchetypes ?? new Set<string>(),
      lastArchetype: context?.lastArchetype ?? null,
      usedConceptKeys: context?.usedConceptKeys ?? new Set<string>(),
      excludePrompts: context?.excludePrompts,
      excludeConceptKeys: context?.excludeConceptKeys,
      weakArchetypes: context?.weakArchetypes,
   };

   return generateMathQuestionWithDirector(fullContext, rng);
}
