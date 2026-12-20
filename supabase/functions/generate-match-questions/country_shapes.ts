// Pure-TS entry point for the Map Silhouettes (`country_shapes`) procedural topic.
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import {
   generateCountryShapeMatch,
   generateCountryShapeRound,
} from "./visual/countryShapesEngine.ts";

export { generateCountryShapeMatch, generateCountryShapeRound };

export function generateCountryShapesQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateCountryShapeRound(rng, ctx ?? {});
}
