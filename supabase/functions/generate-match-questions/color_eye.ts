// Pure-TS entry point for the Color & Optical Eye (`color_eye`) procedural topic.
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import { generateColorEyeMatch, generateColorEyeRound } from "./visual/colorEyeEngine.ts";

export { generateColorEyeMatch, generateColorEyeRound };

export function generateColorEyeQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateColorEyeRound(rng, ctx ?? {});
}
