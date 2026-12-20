// Pure-TS 5-Archetype Procedural World Landmarks Visual Match Director
// Shared between Supabase Edge Functions and client offline fallback.

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";
import {
   buildLandmarkToken,
   LANDMARKS_CATALOG,
   type LandmarkEntry,
} from "./landmarksCatalog.ts";

export type LandmarkArchetype =
   | "landmark_identify"
   | "landmark_reverse_grid"
   | "landmark_night_silhouette"
   | "landmark_country"
   | "landmark_city";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function poolForTier(tier: ProceduralTier): LandmarkEntry[] {
   const maxT = Math.min(5, tier + 1);
   const narrowed = LANDMARKS_CATALOG.filter((l) => l.tier <= maxT);
   return narrowed.length >= 8 ? narrowed : [...LANDMARKS_CATALOG];
}

function pickRivalLandmarks(target: LandmarkEntry, rng: () => number): LandmarkEntry[] {
   const pool = seededShuffle(
      LANDMARKS_CATALOG.filter((l) => l.id !== target.id && l.name !== target.name),
      rng,
   );
   return pool.slice(0, 3);
}

const landmarkIdentifySpec: ArchetypeSpec<"landmark_identify"> = {
   id: "landmark_identify",
   weight: 3.0,
   generate(tier, rng) {
      const pool = poolForTier(tier);
      const target = pick(pool, rng);
      const rivals = pickRivalLandmarks(target, rng);
      const choices = finalizeChoices(target.name, rivals.map((r) => r.name), rng);
      if (!choices) return null;
      return {
         prompt: "Name this iconic world landmark:",
         choices,
         answer: target.name,
         imageUrl: buildLandmarkToken(target.id, "day"),
         explanation: `${target.name} (${target.city}, ${target.country}) — ${target.explanation}`,
         conceptKey: `lm:id:${target.id}`,
      };
   },
};

const landmarkReverseGridSpec: ArchetypeSpec<"landmark_reverse_grid"> = {
   id: "landmark_reverse_grid",
   weight: 2.6,
   generate(tier, rng) {
      const pool = poolForTier(tier);
      const target = pick(pool, rng);
      const rivals = pickRivalLandmarks(target, rng);
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: `Spot ${target.name}:`,
         choices: candidates.map((c) => c.name),
         imageUrls: candidates.map((c) => buildLandmarkToken(c.id, "day")),
         answer: target.name,
         explanation: `${target.name} (${target.city}, ${target.country}) — ${target.explanation}`,
         conceptKey: `lm:grid:${target.id}`,
      };
   },
};

const landmarkNightSpec: ArchetypeSpec<"landmark_night_silhouette"> = {
   id: "landmark_night_silhouette",
   weight: 1.8,
   minTier: 2,
   generate(tier, rng) {
      const pool = poolForTier(tier);
      const target = pick(pool, rng);
      const rivals = pickRivalLandmarks(target, rng);
      const choices = finalizeChoices(target.name, rivals.map((r) => r.name), rng);
      if (!choices) return null;
      return {
         prompt: "Identify this midnight skyline silhouette:",
         choices,
         answer: target.name,
         imageUrl: buildLandmarkToken(target.id, "night"),
         explanation: `${target.name} in ${target.city}, ${target.country}.`,
         conceptKey: `lm:night:${target.id}`,
      };
   },
};

const landmarkCountrySpec: ArchetypeSpec<"landmark_country"> = {
   id: "landmark_country",
   weight: 1.8,
   generate(tier, rng) {
      const pool = poolForTier(tier);
      const target = pick(pool, rng);
      const otherCountries = seededShuffle(
         Array.from(new Set(LANDMARKS_CATALOG.map((l) => l.country))).filter(
            (c) => c !== target.country,
         ),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.country, otherCountries, rng);
      if (!choices) return null;
      return {
         prompt: "Which country is this landmark located in?",
         choices,
         answer: target.country,
         imageUrl: buildLandmarkToken(target.id, "day"),
         explanation: `${target.name} stands in ${target.city}, ${target.country}.`,
         conceptKey: `lm:cty:${target.id}`,
      };
   },
};

const landmarkCitySpec: ArchetypeSpec<"landmark_city"> = {
   id: "landmark_city",
   weight: 1.2,
   generate(tier, rng) {
      const pool = poolForTier(tier);
      const target = pick(pool, rng);
      const otherCities = seededShuffle(
         Array.from(new Set(LANDMARKS_CATALOG.map((l) => l.city))).filter(
            (c) => c !== target.city,
         ),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.city, otherCities, rng);
      if (!choices) return null;
      return {
         prompt: "Which city or region is home to this monument?",
         choices,
         answer: target.city,
         imageUrl: buildLandmarkToken(target.id, "day"),
         explanation: `${target.name} is located in ${target.city}, ${target.country}.`,
         conceptKey: `lm:city:${target.id}`,
      };
   },
};

export const LANDMARK_ARCHETYPES: readonly ArchetypeSpec<LandmarkArchetype>[] = [
   landmarkIdentifySpec,
   landmarkReverseGridSpec,
   landmarkNightSpec,
   landmarkCountrySpec,
   landmarkCitySpec,
];

export function generateLandmarkRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<LandmarkArchetype> {
   return runMatchDirectorRound(LANDMARK_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateLandmarkMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<LandmarkArchetype>[] {
   return runMatchDirectorMatch(seed, count, LANDMARK_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
