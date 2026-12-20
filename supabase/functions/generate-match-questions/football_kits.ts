// Pure-TS entry point for Iconic Football Kits (`football_kits`).
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import { generateFootballKitMatch, generateFootballKitRound } from "./visual/footballKitsEngine.ts";

export { generateFootballKitMatch, generateFootballKitRound };

export function generateFootballKitsQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateFootballKitRound(rng, ctx ?? {});
}
