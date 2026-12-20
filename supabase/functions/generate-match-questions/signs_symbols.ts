// Pure-TS entry point for the Signs & Symbols (`signs_symbols`) procedural topic.
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import { generateSignMatch, generateSignRound } from "./visual/signsEngine.ts";

export { generateSignMatch, generateSignRound };

export function generateSignsSymbolsQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateSignRound(rng, ctx ?? {});
}
