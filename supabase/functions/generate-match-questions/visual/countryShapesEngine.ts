// Pure-TS 6-Archetype Procedural Map Silhouettes Visual Match Director
// Shared between Supabase Edge Functions and client offline fallback.
// Zero Deno-only globals; uses opaque `map:<id>[:region|:mono]` vector tokens (0ms load).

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
   buildMapToken,
   COUNTRY_SHAPES,
   type CountryShapeEntry,
   type MapContinent,
} from "./countryShapesCatalog.ts";

export type MapShapeArchetype =
   | "map_identify"
   | "map_reverse_grid"
   | "map_region_highlight"
   | "map_flag_to_shape"
   | "map_shape_to_flag"
   | "map_continent_spot";

const ALL_CONTINENTS: readonly MapContinent[] = [
   "Africa",
   "Europe",
   "Asia",
   "North America",
   "South America",
   "Oceania",
];

// Countries with standard universally available ISO-2 flags for Flag ↔ Map crossover
const FLAG_SAFE_TIER_MAX = 3;

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function countriesForTier(
   tier: ProceduralTier,
   predicate?: (c: CountryShapeEntry) => boolean,
): readonly CountryShapeEntry[] {
   const base = predicate ? COUNTRY_SHAPES.filter(predicate) : COUNTRY_SHAPES;
   const minT = tier <= 2 ? 1 : tier - 2;
   const maxT = tier;
   const narrowed = base.filter((c) => c.tier >= minT && c.tier <= maxT);
   return narrowed.length >= 6 ? narrowed : base;
}

function pickRivalCountries(
   target: CountryShapeEntry,
   rng: () => number,
   sameContinentOnly = false,
   predicate?: (c: CountryShapeEntry) => boolean,
): CountryShapeEntry[] {
   const chosen: CountryShapeEntry[] = [];
   const usedIds = new Set<string>([target.id]);
   const usedNames = new Set<string>([target.name.toLowerCase()]);

   const tryAdd = (c: CountryShapeEntry) => {
      if (usedIds.has(c.id) || usedNames.has(c.name.toLowerCase())) return;
      if (predicate && !predicate(c)) return;
      usedIds.add(c.id);
      usedNames.add(c.name.toLowerCase());
      chosen.push(c);
   };

   // 1. Same subregion first for juicy look-alike distractors
   const sameSubregion = seededShuffle(
      COUNTRY_SHAPES.filter(
         (c) => c.subregion === target.subregion && c.id !== target.id,
      ),
      rng,
   );
   for (const c of sameSubregion) {
      if (chosen.length >= 2) break;
      tryAdd(c);
   }

   // 2. Same continent
   const sameContinent = seededShuffle(
      COUNTRY_SHAPES.filter(
         (c) => c.continent === target.continent && c.id !== target.id,
      ),
      rng,
   );
   for (const c of sameContinent) {
      if (chosen.length >= 3) break;
      tryAdd(c);
   }

   // 3. Global fallback if not strictly same-continent
   if (!sameContinentOnly && chosen.length < 3) {
      const globalPool = seededShuffle(
         COUNTRY_SHAPES.filter((c) => c.id !== target.id),
         rng,
      );
      for (const c of globalPool) {
         if (chosen.length >= 3) break;
         tryAdd(c);
      }
   }

   return chosen;
}

function buildCountryExplanation(target: CountryShapeEntry): string {
   if (target.clue) {
      return `${target.name} (${target.continent}) — ${target.clue}`;
   }
   const cap = target.capital ? ` • Capital: ${target.capital}` : "";
   return `${target.name} is located in ${target.subregion}, ${target.continent}${cap}.`;
}

// ── 1. map_identify (Solo glowing silhouette → 4 country names) ──
const IDENTIFY_PROMPTS = [
   "Which country's silhouette is this?",
   "Name the country from its map outline:",
   "Identify this country shape:",
   "Spot the nation by its borders:",
];

const mapIdentifySpec: ArchetypeSpec<"map_identify"> = {
   id: "map_identify",
   weight: 3.0,
   generate(tier, rng) {
      const pool = countriesForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalCountries(target, rng, false);
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(
         target.name,
         rivals.map((r) => r.name),
         rng,
      );
      if (!choices) return null;
      return {
         prompt: pick(IDENTIFY_PROMPTS, rng),
         choices,
         answer: target.name,
         imageUrl: buildMapToken(target.id, "solo"),
         explanation: buildCountryExplanation(target),
         conceptKey: `map:id:${target.id}`,
      };
   },
};

// ── 2. map_reverse_grid (Country name → 2×2 map silhouette grid) ──
const REVERSE_GRID_PROMPTS = [
   (n: string) => `Which map outline is ${n}?`,
   (n: string) => `Spot the silhouette of ${n}:`,
   (n: string) => `Tap the borders of ${n}:`,
];

const mapReverseGridSpec: ArchetypeSpec<"map_reverse_grid"> = {
   id: "map_reverse_grid",
   weight: 2.5,
   generate(tier, rng) {
      const pool = countriesForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalCountries(target, rng, false);
      if (rivals.length < 3) return null;
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: pick(REVERSE_GRID_PROMPTS, rng)(target.name),
         choices: candidates.map((c) => c.name),
         imageUrls: candidates.map((c) => buildMapToken(c.id, "mono")),
         answer: target.name,
         explanation: buildCountryExplanation(target),
         conceptKey: `map:grid:${target.id}`,
      };
   },
};

// ── 3. map_region_highlight (Continent map with glowing coral country) ──
const REGION_PROMPTS = [
   (cont: string) => `Which highlighted country in ${cont} is this?`,
   (cont: string) => `Name the country highlighted in ${cont}:`,
   (cont: string) => `Spot the highlighted ${cont} nation:`,
];

const mapRegionHighlightSpec: ArchetypeSpec<"map_region_highlight"> = {
   id: "map_region_highlight",
   weight: 2.3,
   generate(tier, rng) {
      const pool = countriesForTier(
         tier,
         (c) => Boolean(c.regionD) && c.continent !== "Oceania",
      );
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalCountries(target, rng, true, (c) => Boolean(c.regionD));
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(
         target.name,
         rivals.map((r) => r.name),
         rng,
      );
      if (!choices) return null;
      return {
         prompt: pick(REGION_PROMPTS, rng)(target.continent),
         choices,
         answer: target.name,
         imageUrl: buildMapToken(target.id, "region"),
         explanation: buildCountryExplanation(target),
         conceptKey: `map:reg:${target.id}`,
      };
   },
};

// ── 4. map_flag_to_shape (Flag clue → 2×2 map silhouette grid) ──
const mapFlagToShapeSpec: ArchetypeSpec<"map_flag_to_shape"> = {
   id: "map_flag_to_shape",
   weight: 1.5,
   generate(tier, rng) {
      const pool = countriesForTier(tier, (c) => c.tier <= FLAG_SAFE_TIER_MAX);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalCountries(target, rng, false, (c) => c.tier <= FLAG_SAFE_TIER_MAX);
      if (rivals.length < 3) return null;
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: "Which map silhouette belongs to this flag?",
         choices: candidates.map((c) => c.name),
         imageUrl: target.iso2,
         imageUrls: candidates.map((c) => buildMapToken(c.id, "mono")),
         answer: target.name,
         explanation: `That flag belongs to ${target.name} (${target.continent}).`,
         conceptKey: `map:f2s:${target.id}`,
      };
   },
};

// ── 5. map_shape_to_flag (Map silhouette clue → 2×2 flag grid) ──
const mapShapeToFlagSpec: ArchetypeSpec<"map_shape_to_flag"> = {
   id: "map_shape_to_flag",
   weight: 1.5,
   generate(tier, rng) {
      const pool = countriesForTier(tier, (c) => c.tier <= FLAG_SAFE_TIER_MAX);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalCountries(target, rng, false, (c) => c.tier <= FLAG_SAFE_TIER_MAX);
      if (rivals.length < 3) return null;
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: "Which flag matches this country outline?",
         choices: candidates.map((c) => c.name),
         imageUrl: buildMapToken(target.id, "solo"),
         imageUrls: candidates.map((c) => c.iso2),
         answer: target.name,
         explanation: `This is ${target.name}'s outline and national flag.`,
         conceptKey: `map:s2f:${target.id}`,
      };
   },
};

// ── 6. map_continent_spot (Quick continent snap from silhouette) ──
const mapContinentSpotSpec: ArchetypeSpec<"map_continent_spot"> = {
   id: "map_continent_spot",
   weight: 0.9,
   generate(tier, rng) {
      const pool = countriesForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const wrongContinents = seededShuffle(
         ALL_CONTINENTS.filter((cont) => cont !== target.continent),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.continent, wrongContinents, rng);
      if (!choices) return null;
      return {
         prompt: "Which continent is this country in?",
         choices,
         answer: target.continent,
         imageUrl: buildMapToken(target.id, "solo"),
         explanation: `${target.name} sits in ${target.subregion}, ${target.continent}.`,
         conceptKey: `map:cont:${target.id}`,
      };
   },
};

export const MAP_SHAPE_ARCHETYPES: readonly ArchetypeSpec<MapShapeArchetype>[] = [
   mapIdentifySpec,
   mapReverseGridSpec,
   mapRegionHighlightSpec,
   mapFlagToShapeSpec,
   mapShapeToFlagSpec,
   mapContinentSpotSpec,
];

export function generateCountryShapeRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<MapShapeArchetype> {
   return runMatchDirectorRound(MAP_SHAPE_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateCountryShapeMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<MapShapeArchetype>[] {
   return runMatchDirectorMatch(seed, count, MAP_SHAPE_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
