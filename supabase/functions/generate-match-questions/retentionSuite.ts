// Unified Pure-TS Router for the 13 Kid-Friendly & Adult-Friendly Retention Topics.
// Zero Deno or browser globals — shared seamlessly between Supabase Edge Functions and client offline mode.

import type { ProceduralMatchContext, ProceduralQuestion } from "./shared/matchDirector.ts";
import { generateSpaceCosmosMatch, generateSpaceCosmosRound } from "./kids/spaceCosmosEngine.ts";
import { generateDinosaurMatch, generateDinosaurRound } from "./kids/dinosaursEngine.ts";
import { generateShapesTimeMatch, generateShapesTimeRound } from "./kids/shapesTimeEngine.ts";
import { generateCartoonsMatch, generateCartoonsRound } from "./kids/cartoonsEngine.ts";
import { generateWorldFoodsMatch, generateWorldFoodsRound } from "./kids/worldFoodsEngine.ts";
import { generateSuperheroesMatch, generateSuperheroesRound } from "./kids/superheroesEngine.ts";
import { generateMoviesMatch, generateMoviesRound } from "./adults/moviesEngine.ts";
import { generateMusicMatch, generateMusicRound } from "./adults/musicEngine.ts";
import { generateNaijaCultureMatch, generateNaijaCultureRound } from "./adults/naijaCultureEngine.ts";
import { generateCarBrandsMatch, generateCarBrandsRound } from "./adults/carBrandsEngine.ts";
import { generateBusinessFinanceMatch, generateBusinessFinanceRound } from "./adults/businessFinanceEngine.ts";
import { generatePsychologyMatch, generatePsychologyRound } from "./adults/psychologyEngine.ts";
import { generateHealthFitnessMatch, generateHealthFitnessRound } from "./adults/healthFitnessEngine.ts";

export const RETENTION_SUITE_SLUGS = [
   "space_cosmos",
   "dinosaurs",
   "shapes_time",
   "cartoons_animation",
   "world_foods",
   "superheroes",
   "movies",
   "music",
   "naija_culture",
   "car_brands",
   "business_finance",
   "psychology_mind",
   "health_fitness",
] as const;

export type RetentionSuiteSlug = (typeof RETENTION_SUITE_SLUGS)[number];

const SLUG_SET = new Set<string>(RETENTION_SUITE_SLUGS);

export function isRetentionSuiteCategory(category: string | undefined | null): category is RetentionSuiteSlug {
   return Boolean(category && SLUG_SET.has(category));
}

export const RETENTION_SUITE_ARCHETYPE_PREFIXES = [
   "space_",
   "dino_",
   "play_",
   "toon_",
   "food_",
   "hero_",
   "movie_",
   "music_",
   "naija_",
   "car_",
   "biz_",
   "psych_",
   "health_",
] as const;

export function isRetentionSuiteArchetype(type: string | undefined | null): boolean {
   if (!type) return false;
   for (const p of RETENTION_SUITE_ARCHETYPE_PREFIXES) {
      if (type.startsWith(p)) return true;
   }
   return false;
}

export function generateRetentionSuiteRound(
   category: RetentionSuiteSlug,
   rng: () => number,
   ctx?: ProceduralMatchContext,
): ProceduralQuestion {
   switch (category) {
      case "space_cosmos":
         return generateSpaceCosmosRound(rng, ctx);
      case "dinosaurs":
         return generateDinosaurRound(rng, ctx);
      case "shapes_time":
         return generateShapesTimeRound(rng, ctx);
      case "cartoons_animation":
         return generateCartoonsRound(rng, ctx);
      case "world_foods":
         return generateWorldFoodsRound(rng, ctx);
      case "superheroes":
         return generateSuperheroesRound(rng, ctx);
      case "movies":
         return generateMoviesRound(rng, ctx);
      case "music":
         return generateMusicRound(rng, ctx);
      case "naija_culture":
         return generateNaijaCultureRound(rng, ctx);
      case "car_brands":
         return generateCarBrandsRound(rng, ctx);
      case "business_finance":
         return generateBusinessFinanceRound(rng, ctx);
      case "psychology_mind":
         return generatePsychologyRound(rng, ctx);
      case "health_fitness":
         return generateHealthFitnessRound(rng, ctx);
   }
}

export function generateRetentionSuiteQuestion(
   category: RetentionSuiteSlug,
   _seed: string,
   entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant: number,
   proceduralWeight: number = 1.0,
   context?: ProceduralMatchContext,
): ProceduralQuestion | null {
   const useDB = Boolean(entity) && rng() > proceduralWeight;
   if (!useDB || !entity) {
      return generateRetentionSuiteRound(category, rng, context);
   }
   return null;
}

export function generateRetentionSuiteMatch(
   category: RetentionSuiteSlug,
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion[] {
   switch (category) {
      case "space_cosmos":
         return generateSpaceCosmosMatch(seed, count, ctx);
      case "dinosaurs":
         return generateDinosaurMatch(seed, count, ctx);
      case "shapes_time":
         return generateShapesTimeMatch(seed, count, ctx);
      case "cartoons_animation":
         return generateCartoonsMatch(seed, count, ctx);
      case "world_foods":
         return generateWorldFoodsMatch(seed, count, ctx);
      case "superheroes":
         return generateSuperheroesMatch(seed, count, ctx);
      case "movies":
         return generateMoviesMatch(seed, count, ctx);
      case "music":
         return generateMusicMatch(seed, count, ctx);
      case "naija_culture":
         return generateNaijaCultureMatch(seed, count, ctx);
      case "car_brands":
         return generateCarBrandsMatch(seed, count, ctx);
      case "business_finance":
         return generateBusinessFinanceMatch(seed, count, ctx);
      case "psychology_mind":
         return generatePsychologyMatch(seed, count, ctx);
      case "health_fitness":
         return generateHealthFitnessMatch(seed, count, ctx);
   }
}
