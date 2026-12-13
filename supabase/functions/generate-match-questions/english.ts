import {
   generateEnglishMatch,
   generateProceduralEnglishQuestion,
} from "./english/engine.ts";
import type {
   EnglishMatchContext,
   EnglishProceduralQuestion,
} from "./english/types.ts";

export { generateEnglishMatch, generateProceduralEnglishQuestion };
export type { EnglishMatchContext, EnglishProceduralQuestion };

/**
 * Entry point invoked by `generate-match-questions/index.ts`.
 * Returns a QuizUp-level procedural English question when procedural mode wins
 * (or when no DB entity is available), or `null` to let the parent serve a
 * DB-entity/template question.
 */
export function generateEnglishQuestion(
   seed: string,
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   entity: any,
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   _allEntities: any[],
   rng: () => number,
   variant: number,
   proceduralWeight = 0.5,
   context?: EnglishMatchContext,
): EnglishProceduralQuestion | null {
   const logPrefix = "[english.ts]";
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   console.log(
      `${logPrefix} seed=${seed} entity=${entity?.label ?? "null"} useDB=${useDB} variant=${variant} tier=${context?.targetDifficulty ?? 3} round=${context?.roundIndex ?? "?"}`,
   );

   if (!useDB || !entity) {
      const q = generateProceduralEnglishQuestion(rng, context);
      console.log(
         `${logPrefix} Generated procedural type=${q.type} tier=${q.difficulty} concept=${q.conceptKey}`,
      );
      return q;
   }

   console.log(
      `${logPrefix} Returning null (useDB=true, entity exists) — letting parent handle via generateQuestion`,
   );
   return null;
}
