// Pure-TS entry point for World Landmarks (`landmarks`).
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import { generateLandmarkMatch, generateLandmarkRound } from "./visual/landmarksEngine.ts";

export { generateLandmarkMatch, generateLandmarkRound };

export function generateLandmarksQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateLandmarkRound(rng, ctx ?? {});
}
