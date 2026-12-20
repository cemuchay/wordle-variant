// Pure-TS entry point for Animals & Wildlife (`animals`).
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import { generateAnimalMatch, generateAnimalRound } from "./visual/animalsEngine.ts";

export { generateAnimalMatch, generateAnimalRound };

export function generateAnimalsQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateAnimalRound(rng, ctx ?? {});
}
