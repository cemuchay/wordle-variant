import { getNumericDistractors, isNumeric, seededShuffle } from "./utils.ts";

export interface EntityRpcParams {
   p_category: string;
   p_user_ids: string[];
   p_limit_per_type: number;
   p_difficulty_max: number | null;
   p_difficulty_min: number | null;
   p_exclude_seen: boolean;
}

export interface RawWordupEntity {
   id: string;
   type?: string;
   label: string;
   metadata?: Record<string, unknown>;
   difficulty?: number;
   tags?: string[];
   created_at?: string;
   total_seen?: number;
   _bucket?: "comfort" | "stretch";
   _isFallback?: boolean;
}

export interface FetchEntityPoolOptions {
   category: string;
   playerIds: string[];
   targetDifficulty: number;
   targetQuestionCount?: number;
   comfortLimit?: number;
   stretchLimit?: number;
   minEntityPool?: number;
   fetchEntities: (params: EntityRpcParams) => Promise<RawWordupEntity[]>;
   log?: (message: string) => void;
}

export interface FetchEntityPoolResult {
   comfortEntities: RawWordupEntity[];
   stretchEntities: RawWordupEntity[];
   usedPass2: boolean;
   usedPass3: boolean;
}

/**
 * Fetches entities in up to 3 progressive passes:
 *   Pass 1: Unseen entities in comfort (<= targetDifficulty) and stretch ([targetDifficulty, +2]).
 *   Pass 2: Seen + unseen entities in the same difficulty bands when Pass 1 < minEntityPool.
 *   Pass 3: Difficulty-unrestricted entities (seen + unseen) when Pass 2 is still too sparse.
 *
 * Always passes all 6 named RPC parameters (`p_difficulty_max`, `p_difficulty_min`,
 * `p_exclude_seen`) so PostgREST resolves strictly to the canonical 6-parameter overload
 * and never triggers PGRST203 overload ambiguity.
 */
export async function fetchEntityPoolWithWidening(
   options: FetchEntityPoolOptions,
): Promise<FetchEntityPoolResult> {
   const {
      category,
      playerIds,
      targetDifficulty,
      targetQuestionCount = 7,
      comfortLimit = 80,
      stretchLimit = 40,
      minEntityPool = 20,
      fetchEntities,
      log,
   } = options;

   const stretchDifficultyMax = Math.min(5, targetDifficulty + 2);
   const hasStretchBand = stretchDifficultyMax > targetDifficulty;

   // Pass 1: unseen-first
   const comfortEntities = await fetchEntities({
      p_category: category,
      p_user_ids: playerIds,
      p_limit_per_type: comfortLimit,
      p_difficulty_max: targetDifficulty,
      p_difficulty_min: null,
      p_exclude_seen: true,
   });

   let stretchEntities = hasStretchBand
      ? await fetchEntities({
           p_category: category,
           p_user_ids: playerIds,
           p_limit_per_type: stretchLimit,
           p_difficulty_min: targetDifficulty,
           p_difficulty_max: stretchDifficultyMax,
           p_exclude_seen: true,
        })
      : [];

   const comfortIds = new Set(comfortEntities.map((e) => e.id));
   stretchEntities = stretchEntities.filter((e) => !comfortIds.has(e.id));

   let usedPass2 = false;
   let usedPass3 = false;

   // Pass 2: include seen entities (sorted least-seen-first by SQL)
   const totalFirstPass = comfortEntities.length + stretchEntities.length;
   if (totalFirstPass < minEntityPool) {
      usedPass2 = true;
      log?.(
         `Only ${totalFirstPass} unseen entities, widening pool with seen entities`,
      );
      const moreComfort = await fetchEntities({
         p_category: category,
         p_user_ids: playerIds,
         p_limit_per_type: comfortLimit,
         p_difficulty_max: targetDifficulty,
         p_difficulty_min: null,
         p_exclude_seen: false,
      });
      const moreStretch = hasStretchBand
         ? await fetchEntities({
              p_category: category,
              p_user_ids: playerIds,
              p_limit_per_type: stretchLimit,
              p_difficulty_min: targetDifficulty,
              p_difficulty_max: stretchDifficultyMax,
              p_exclude_seen: false,
           })
         : [];

      const seenIds = new Set<string>([
         ...comfortEntities.map((e) => e.id),
         ...stretchEntities.map((e) => e.id),
      ]);
      for (const entity of moreComfort) {
         if (!seenIds.has(entity.id)) {
            seenIds.add(entity.id);
            comfortEntities.push(entity);
         }
      }
      for (const entity of moreStretch) {
         if (!seenIds.has(entity.id)) {
            seenIds.add(entity.id);
            stretchEntities.push(entity);
         }
      }
   }

   // Pass 3: drop difficulty caps if the pool is still too small for a clean 4-choice match
   const minUsablePool = Math.max(4, Math.min(minEntityPool, targetQuestionCount));
   if (comfortEntities.length + stretchEntities.length < minUsablePool) {
      usedPass3 = true;
      log?.(
         `Pool still small (${comfortEntities.length + stretchEntities.length} < ${minUsablePool}), fetching unrestricted difficulty pool`,
      );
      const unrestricted = await fetchEntities({
         p_category: category,
         p_user_ids: playerIds,
         p_limit_per_type: comfortLimit,
         p_difficulty_max: null,
         p_difficulty_min: null,
         p_exclude_seen: false,
      });
      const existingIds = new Set<string>([
         ...comfortEntities.map((e) => e.id),
         ...stretchEntities.map((e) => e.id),
      ]);
      for (const entity of unrestricted) {
         if (!existingIds.has(entity.id)) {
            existingIds.add(entity.id);
            stretchEntities.push(entity);
         }
      }
   }

   return {
      comfortEntities,
      stretchEntities,
      usedPass2,
      usedPass3,
   };
}

interface FlagSeedSpec {
   label: string;
   flag_code: string;
   continent: string;
   capital: string;
   primary_language: string;
   colors: string;
   difficulty: number;
}

const FLAG_SEED_SPECS: readonly FlagSeedSpec[] = [
   // Africa
   { label: "Nigeria", flag_code: "ng", continent: "Africa", capital: "Abuja", primary_language: "English", colors: "Green, White", difficulty: 1 },
   { label: "Ghana", flag_code: "gh", continent: "Africa", capital: "Accra", primary_language: "English", colors: "Red, Yellow, Green, Black", difficulty: 2 },
   { label: "Kenya", flag_code: "ke", continent: "Africa", capital: "Nairobi", primary_language: "Swahili", colors: "Black, Red, Green, White", difficulty: 2 },
   { label: "South Africa", flag_code: "za", continent: "Africa", capital: "Pretoria", primary_language: "English", colors: "Red, Blue, Green, Black, White, Yellow", difficulty: 2 },
   { label: "Egypt", flag_code: "eg", continent: "Africa", capital: "Cairo", primary_language: "Arabic", colors: "Red, White, Black, Gold", difficulty: 2 },
   { label: "Morocco", flag_code: "ma", continent: "Africa", capital: "Rabat", primary_language: "Arabic", colors: "Red, Green", difficulty: 3 },
   { label: "Ethiopia", flag_code: "et", continent: "Africa", capital: "Addis Ababa", primary_language: "Amharic", colors: "Green, Yellow, Red, Blue", difficulty: 3 },
   { label: "Senegal", flag_code: "sn", continent: "Africa", capital: "Dakar", primary_language: "French", colors: "Green, Yellow, Red", difficulty: 3 },

   // Europe
   { label: "France", flag_code: "fr", continent: "Europe", capital: "Paris", primary_language: "French", colors: "Blue, White, Red", difficulty: 1 },
   { label: "Germany", flag_code: "de", continent: "Europe", capital: "Berlin", primary_language: "German", colors: "Black, Red, Yellow", difficulty: 1 },
   { label: "United Kingdom", flag_code: "gb", continent: "Europe", capital: "London", primary_language: "English", colors: "Blue, White, Red", difficulty: 1 },
   { label: "Italy", flag_code: "it", continent: "Europe", capital: "Rome", primary_language: "Italian", colors: "Green, White, Red", difficulty: 1 },
   { label: "Spain", flag_code: "es", continent: "Europe", capital: "Madrid", primary_language: "Spanish", colors: "Red, Yellow", difficulty: 1 },
   { label: "Portugal", flag_code: "pt", continent: "Europe", capital: "Lisbon", primary_language: "Portuguese", colors: "Green, Red, Gold", difficulty: 2 },
   { label: "Sweden", flag_code: "se", continent: "Europe", capital: "Stockholm", primary_language: "Swedish", colors: "Blue, Yellow", difficulty: 2 },
   { label: "Switzerland", flag_code: "ch", continent: "Europe", capital: "Bern", primary_language: "German", colors: "Red, White", difficulty: 2 },
   { label: "Greece", flag_code: "gr", continent: "Europe", capital: "Athens", primary_language: "Greek", colors: "Blue, White", difficulty: 2 },
   { label: "Iceland", flag_code: "is", continent: "Europe", capital: "Reykjavik", primary_language: "Icelandic", colors: "Blue, White, Red", difficulty: 4 },

   // Asia (including Central Asia so rare flags like Turkmenistan have sensible regional peers)
   { label: "Japan", flag_code: "jp", continent: "Asia", capital: "Tokyo", primary_language: "Japanese", colors: "White, Red", difficulty: 1 },
   { label: "India", flag_code: "in", continent: "Asia", capital: "New Delhi", primary_language: "Hindi", colors: "Saffron, White, Green, Blue", difficulty: 1 },
   { label: "China", flag_code: "cn", continent: "Asia", capital: "Beijing", primary_language: "Chinese", colors: "Red, Yellow", difficulty: 1 },
   { label: "South Korea", flag_code: "kr", continent: "Asia", capital: "Seoul", primary_language: "Korean", colors: "White, Red, Blue, Black", difficulty: 2 },
   { label: "Saudi Arabia", flag_code: "sa", continent: "Asia", capital: "Riyadh", primary_language: "Arabic", colors: "Green, White", difficulty: 3 },
   { label: "Vietnam", flag_code: "vn", continent: "Asia", capital: "Hanoi", primary_language: "Vietnamese", colors: "Red, Yellow", difficulty: 3 },
   { label: "Thailand", flag_code: "th", continent: "Asia", capital: "Bangkok", primary_language: "Thai", colors: "Red, White, Blue", difficulty: 3 },
   { label: "Pakistan", flag_code: "pk", continent: "Asia", capital: "Islamabad", primary_language: "Urdu", colors: "Green, White", difficulty: 3 },
   { label: "Kazakhstan", flag_code: "kz", continent: "Asia", capital: "Astana", primary_language: "Kazakh", colors: "Blue, Yellow", difficulty: 4 },
   { label: "Uzbekistan", flag_code: "uz", continent: "Asia", capital: "Tashkent", primary_language: "Uzbek", colors: "Blue, White, Green, Red", difficulty: 4 },
   { label: "Kyrgyzstan", flag_code: "kg", continent: "Asia", capital: "Bishkek", primary_language: "Kyrgyz", colors: "Red, Yellow", difficulty: 5 },
   { label: "Tajikistan", flag_code: "tj", continent: "Asia", capital: "Dushanbe", primary_language: "Tajik", colors: "Red, White, Green, Gold", difficulty: 5 },
   { label: "Turkmenistan", flag_code: "tm", continent: "Asia", capital: "Ashgabat", primary_language: "Turkmen", colors: "Green, Red, White, Yellow", difficulty: 5 },
   { label: "Mongolia", flag_code: "mn", continent: "Asia", capital: "Ulaanbaatar", primary_language: "Mongolian", colors: "Red, Blue, Yellow", difficulty: 4 },
   { label: "Nepal", flag_code: "np", continent: "Asia", capital: "Kathmandu", primary_language: "Nepali", colors: "Blue, Red, White", difficulty: 4 },
   { label: "Bhutan", flag_code: "bt", continent: "Asia", capital: "Thimphu", primary_language: "Dzongkha", colors: "Yellow, Orange, White", difficulty: 5 },

   // North America
   { label: "United States", flag_code: "us", continent: "North America", capital: "Washington, D.C.", primary_language: "English", colors: "Red, White, Blue", difficulty: 1 },
   { label: "Canada", flag_code: "ca", continent: "North America", capital: "Ottawa", primary_language: "English", colors: "Red, White", difficulty: 1 },
   { label: "Mexico", flag_code: "mx", continent: "North America", capital: "Mexico City", primary_language: "Spanish", colors: "Green, White, Red", difficulty: 1 },
   { label: "Jamaica", flag_code: "jm", continent: "North America", capital: "Kingston", primary_language: "English", colors: "Green, Yellow, Black", difficulty: 3 },
   { label: "Cuba", flag_code: "cu", continent: "North America", capital: "Havana", primary_language: "Spanish", colors: "Blue, White, Red", difficulty: 3 },

   // South America
   { label: "Brazil", flag_code: "br", continent: "South America", capital: "Brasilia", primary_language: "Portuguese", colors: "Green, Yellow, Blue, White", difficulty: 1 },
   { label: "Argentina", flag_code: "ar", continent: "South America", capital: "Buenos Aires", primary_language: "Spanish", colors: "Light Blue, White, Yellow", difficulty: 2 },
   { label: "Colombia", flag_code: "co", continent: "South America", capital: "Bogota", primary_language: "Spanish", colors: "Yellow, Blue, Red", difficulty: 3 },
   { label: "Peru", flag_code: "pe", continent: "South America", capital: "Lima", primary_language: "Spanish", colors: "Red, White", difficulty: 3 },
   { label: "Chile", flag_code: "cl", continent: "South America", capital: "Santiago", primary_language: "Spanish", colors: "Red, White, Blue", difficulty: 3 },

   // Oceania
   { label: "Australia", flag_code: "au", continent: "Oceania", capital: "Canberra", primary_language: "English", colors: "Blue, White, Red", difficulty: 1 },
   { label: "New Zealand", flag_code: "nz", continent: "Oceania", capital: "Wellington", primary_language: "English", colors: "Blue, Red, White", difficulty: 2 },
   { label: "Fiji", flag_code: "fj", continent: "Oceania", capital: "Suva", primary_language: "English", colors: "Light Blue, Red, White", difficulty: 4 },
   { label: "Papua New Guinea", flag_code: "pg", continent: "Oceania", capital: "Port Moresby", primary_language: "English", colors: "Red, Black, Yellow, White", difficulty: 4 },
];

export const FLAG_BEARER_FALLBACK_ENTITIES: readonly RawWordupEntity[] = FLAG_SEED_SPECS.map(
   (spec) => ({
      id: `fallback-flag-${spec.flag_code}`,
      type: "flag_bearer",
      label: spec.label,
      metadata: {
         flag_code: spec.flag_code,
         continent: spec.continent,
         capital: spec.capital,
         primary_language: spec.primary_language,
         colors: spec.colors,
      },
      difficulty: spec.difficulty,
      tags: [spec.continent.toLowerCase()],
      total_seen: 0,
      _bucket: "stretch",
      _isFallback: true,
   }),
);

/**
 * Ensures Flag Bearer always has enough distinct country entities for full templates
 * and sensible distractors, without duplicating or mutating real DB entities.
 */
export function topUpFlagBearerEntities(
   existing: RawWordupEntity[],
   minCount: number,
   rng: () => number,
): RawWordupEntity[] {
   if (existing.length >= minCount) return existing;

   const seenLabels = new Set(
      existing.map((e) => (e.label || "").trim().toLowerCase()).filter(Boolean),
   );
   const seenCodes = new Set(
      existing
         .map((e) => String(e.metadata?.flag_code ?? "").trim().toLowerCase())
         .filter(Boolean),
   );

   const result: RawWordupEntity[] = [...existing];
   const shuffledBank = seededShuffle([...FLAG_BEARER_FALLBACK_ENTITIES], rng);

   for (const candidate of shuffledBank) {
      if (result.length >= minCount) break;
      const labelKey = candidate.label.trim().toLowerCase();
      const codeKey = String(candidate.metadata?.flag_code ?? "").trim().toLowerCase();
      if (seenLabels.has(labelKey) || (codeKey && seenCodes.has(codeKey))) {
         continue;
      }
      seenLabels.add(labelKey);
      if (codeKey) seenCodes.add(codeKey);
      result.push(candidate);
   }

   return result;
}

export const NORTH_AMERICA_ISO2_CODES = new Set([
   "ag", "bb", "bs", "bz", "ca", "cr", "cu", "dm", "do", "gd",
   "gt", "hn", "ht", "jm", "kn", "lc", "mx", "ni", "pa", "pr",
   "sv", "tt", "us", "vc",
]);

/**
 * Normalizes raw continent metadata (e.g. "Americas" -> "North America" / "South America",
 * "Australia" -> "Oceania") so continent grouping never mismatches or mislabels countries.
 */
export function normalizeFlagContinent(
   rawContinent: unknown,
   flagCode?: unknown,
): string {
   const trimmed = String(rawContinent ?? "").trim();
   if (!trimmed) return "";
   const lower = trimmed.toLowerCase();
   if (lower === "americas" || lower === "america") {
      const code = String(flagCode ?? "").trim().toLowerCase();
      return NORTH_AMERICA_ISO2_CODES.has(code) ? "North America" : "South America";
   }
   if (lower === "australia" || lower === "australia/oceania" || lower === "australasia") {
      return "Oceania";
   }
   return trimmed;
}

interface NormalizedFlagCandidate {
   label: string;
   flagCode: string;
   continent: string;
}

const VALID_ISO2_RX = /^[a-z]{2}$/;

function extractFlagCandidates(
   primaryEntities: readonly RawWordupEntity[],
   includeFallbackBank: boolean,
): NormalizedFlagCandidate[] {
   const seenLabels = new Set<string>();
   const seenCodes = new Set<string>();
   const candidates: NormalizedFlagCandidate[] = [];

   const sources = includeFallbackBank
      ? [primaryEntities, FLAG_BEARER_FALLBACK_ENTITIES]
      : [primaryEntities];

   for (const source of sources) {
      for (const e of source) {
         const label = String(e?.label ?? "").trim();
         const flagCode = String(e?.metadata?.flag_code ?? "").trim().toLowerCase();
         if (!label || !VALID_ISO2_RX.test(flagCode)) continue;
         const labelKey = label.toLowerCase();
         if (seenLabels.has(labelKey) || seenCodes.has(flagCode)) continue;
         seenLabels.add(labelKey);
         seenCodes.add(flagCode);
         candidates.push({
            label,
            flagCode,
            continent: normalizeFlagContinent(e?.metadata?.continent, flagCode),
         });
      }
   }

   return candidates;
}

export interface FlagVisualQuestion {
   type: string;
   prompt: string;
   choices: string[];
   answer: string;
   explanation: string;
   imageUrl?: string;
   imageUrls?: string[];
   suppress_image?: boolean;
}

/**
 * Builds a 2x2 visual flag-grid question: "Which flag belongs to {label}?"
 * Strictly guarantees 4 distinct countries with 4 aligned 2-letter ISO flag codes,
 * preferring same-continent peers when available and topping up from built-in flags.
 */
export function buildFlagGridPickQuestion(
   entity: RawWordupEntity,
   allEntities: readonly RawWordupEntity[],
   promptText: string,
   rng: () => number,
): FlagVisualQuestion | null {
   const targetLabel = String(entity?.label ?? "").trim();
   const targetCode = String(entity?.metadata?.flag_code ?? "").trim().toLowerCase();
   if (!targetLabel || !VALID_ISO2_RX.test(targetCode)) return null;

   const targetContinent = normalizeFlagContinent(entity?.metadata?.continent, targetCode);
   const targetLabelKey = targetLabel.toLowerCase();

   const allCandidates = extractFlagCandidates(allEntities, true).filter(
      (c) => c.label.toLowerCase() !== targetLabelKey && c.flagCode !== targetCode,
   );
   if (allCandidates.length < 3) return null;

   const sameContPeers = targetContinent
      ? allCandidates.filter((c) => c.continent === targetContinent)
      : [];

   const pickedDistractors: NormalizedFlagCandidate[] = [];
   const usedLabels = new Set<string>([targetLabelKey]);
   const usedCodes = new Set<string>([targetCode]);

   const drawFrom = (pool: NormalizedFlagCandidate[]) => {
      for (const c of seededShuffle(pool, rng)) {
         if (pickedDistractors.length >= 3) break;
         const lk = c.label.toLowerCase();
         if (usedLabels.has(lk) || usedCodes.has(c.flagCode)) continue;
         usedLabels.add(lk);
         usedCodes.add(c.flagCode);
         pickedDistractors.push(c);
      }
   };

   drawFrom(sameContPeers);
   if (pickedDistractors.length < 3) {
      drawFrom(allCandidates);
   }
   if (pickedDistractors.length < 3) return null;

   const targetCandidate: NormalizedFlagCandidate = {
      label: targetLabel,
      flagCode: targetCode,
      continent: targetContinent,
   };
   const ordered = seededShuffle([targetCandidate, ...pickedDistractors], rng);

   return {
      type: "definition",
      prompt: promptText,
      choices: ordered.map((c) => c.label),
      answer: targetLabel,
      explanation: `That is the official national flag of ${targetLabel}.`,
      imageUrl: undefined,
      imageUrls: ordered.map((c) => c.flagCode),
      suppress_image: true,
   };
}

/**
 * Builds a 2x2 visual flag-grid continent question:
 * - mode === "not_same": 3 distinct flags strictly IN {continent} + 1 distinct flag strictly NOT in {continent}.
 * - mode === "same":     1 distinct flag strictly IN {continent} (excluding {label}) + 3 distinct flags strictly NOT in {continent}.
 *
 * Always tops up from FLAG_BEARER_FALLBACK_ENTITIES if the DB slice is sparse, and returns null
 * (never a broken or ambiguous 3-choice/double-correct question) if an exotic continent still cannot satisfy the invariant.
 */
export function buildFlagContinentGridQuestion(
   mode: "same" | "not_same",
   entity: RawWordupEntity,
   allEntities: readonly RawWordupEntity[],
   promptText: string,
   rng: () => number,
): FlagVisualQuestion | null {
   const targetLabel = String(entity?.label ?? "").trim();
   const targetCode = String(entity?.metadata?.flag_code ?? "").trim().toLowerCase();
   const targetContinent = normalizeFlagContinent(entity?.metadata?.continent, targetCode);
   if (!targetContinent) return null;

   const targetLabelKey = targetLabel.toLowerCase();
   const dbPool = extractFlagCandidates(allEntities, false).filter((c) => Boolean(c.continent));
   const fullPool = extractFlagCandidates(allEntities, true).filter((c) => Boolean(c.continent));

   const isAllowedInPool = (c: NormalizedFlagCandidate): boolean => {
      if (mode === "same") {
         // Prompt names {label}, so {label} must never appear as a choice or answer
         return c.label.toLowerCase() !== targetLabelKey && c.flagCode !== targetCode;
      }
      return true;
   };

   const selectDistinct = (
      needed: number,
      predicate: (c: NormalizedFlagCandidate) => boolean,
      usedLabels: Set<string>,
      usedCodes: Set<string>,
   ): NormalizedFlagCandidate[] => {
      const picked: NormalizedFlagCandidate[] = [];
      const trySource = (pool: NormalizedFlagCandidate[]) => {
         for (const c of seededShuffle(pool.filter((item) => isAllowedInPool(item) && predicate(item)), rng)) {
            if (picked.length >= needed) break;
            const lk = c.label.toLowerCase();
            if (usedLabels.has(lk) || usedCodes.has(c.flagCode)) continue;
            usedLabels.add(lk);
            usedCodes.add(c.flagCode);
            picked.push(c);
         }
      };
      trySource(dbPool);
      if (picked.length < needed) {
         trySource(fullPool);
      }
      return picked;
   };

   const usedLabels = new Set<string>();
   const usedCodes = new Set<string>();

   if (mode === "not_same") {
      // Prompt does not name {label}, so the anchor entity itself is eligible among the 3 target-continent flags
      const sameCont = selectDistinct(3, (c) => c.continent === targetContinent, usedLabels, usedCodes);
      const diffCont = selectDistinct(1, (c) => c.continent !== targetContinent, usedLabels, usedCodes);
      if (sameCont.length < 3 || diffCont.length < 1) return null;

      const odd = diffCont[0];
      const ordered = seededShuffle([...sameCont, odd], rng);
      const sameNames = sameCont.map((c) => c.label).join(", ");

      return {
         type: "definition",
         prompt: promptText,
         choices: ordered.map((c) => c.label),
         answer: odd.label,
         explanation: `${odd.label} is in ${odd.continent}, while ${sameNames} are in ${targetContinent}.`,
         imageUrl: undefined,
         imageUrls: ordered.map((c) => c.flagCode),
         suppress_image: true,
      };
   }

   // mode === "same"
   const sameCont = selectDistinct(1, (c) => c.continent === targetContinent, usedLabels, usedCodes);
   const diffCont = selectDistinct(3, (c) => c.continent !== targetContinent, usedLabels, usedCodes);
   if (sameCont.length < 1 || diffCont.length < 3) return null;

   const match = sameCont[0];
   const ordered = seededShuffle([match, ...diffCont], rng);

   return {
      type: "definition",
      prompt: promptText,
      choices: ordered.map((c) => c.label),
      answer: match.label,
      explanation: `${match.label} is located in ${targetContinent}, sharing a continent with ${targetLabel}.`,
      imageUrl: undefined,
      imageUrls: ordered.map((c) => c.flagCode),
      suppress_image: true,
   };
}

const FALLBACK_SKIP_KEYS = new Set([
   "_distractors",
   "_symbolDistractors",
   "_directorDistractors",
   "_entity_type",
   "id",
   "image",
   "images",
   "difficulty",
   "popularity",
   "aliases",
   "related",
   "facts",
   "primary_val",
   "secondary_val",
   "flag_code",
]);

const KNOWN_CONTINENTS = [
   "Africa",
   "Asia",
   "Europe",
   "North America",
   "South America",
   "Oceania",
];

export interface FallbackQuestion {
   type: string;
   prompt: string;
   choices: string[];
   answer: string;
   explanation: string;
   imageUrl?: string;
}

/**
 * Safe replacement for the old degenerate `Identify: ${label}` / `["Unknown", "None", "All"]`
 * fallback when an entity pool has < 2 entries.
 * Never leaks the answer inside an "Identify: <answer>" prompt and never emits placeholder choices.
 */
export function buildLowPoolFallbackQuestion(
   entity: RawWordupEntity | null | undefined,
   categoryType: string,
   rng: () => number,
): FallbackQuestion {
   const meta = entity?.metadata ?? {};
   const rawFlagCode = typeof meta.flag_code === "string" ? meta.flag_code.trim().toLowerCase() : "";

   if (categoryType === "flag_bearer" || rawFlagCode.length === 2) {
      const targetEntity =
         entity && entity.label
            ? entity
            : seededShuffle([...FLAG_BEARER_FALLBACK_ENTITIES], rng)[0];
      const targetLabel = targetEntity.label;
      const targetMeta = targetEntity.metadata ?? {};
      const targetCode = String(targetMeta.flag_code ?? "").trim().toLowerCase() || undefined;
      const targetContinent = typeof targetMeta.continent === "string" ? targetMeta.continent : "";

      const sameContinentPeers = targetContinent
         ? FLAG_BEARER_FALLBACK_ENTITIES.filter(
              (c) =>
                 c.label.toLowerCase() !== targetLabel.toLowerCase() &&
                 c.metadata?.continent === targetContinent,
           )
         : [];
      const anyPeers = FLAG_BEARER_FALLBACK_ENTITIES.filter(
         (c) => c.label.toLowerCase() !== targetLabel.toLowerCase(),
      );

      const distractorSource = sameContinentPeers.length >= 3 ? sameContinentPeers : anyPeers;
      const distractors = seededShuffle(distractorSource, rng)
         .slice(0, 3)
         .map((c) => c.label);

      return {
         type: "definition",
         prompt: "Which country's flag is shown in the image?",
         choices: seededShuffle([targetLabel, ...distractors], rng),
         answer: targetLabel,
         explanation: `This is the official national flag of ${targetLabel}.`,
         ...(targetCode ? { imageUrl: targetCode } : {}),
      };
   }

   const label = entity?.label?.trim() || "General Knowledge";
   const usableKeys = Object.keys(meta).filter((k) => {
      if (FALLBACK_SKIP_KEYS.has(k)) return false;
      const val = meta[k];
      return val !== null && val !== undefined && String(val).trim() !== "";
   });

   // 1. Prefer numeric metadata keys because we can synthesize 3 plausible numeric distractors
   for (const key of usableKeys) {
      const val = String(meta[key]).trim();
      if (isNumeric(val)) {
         const distractors = getNumericDistractors(val, rng).slice(0, 3);
         if (distractors.length === 3) {
            const keyLabel = key.replace(/_/g, " ");
            return {
               type: "definition",
               prompt: `What is the ${keyLabel} of "${label}"?`,
               choices: seededShuffle([val, ...distractors], rng),
               answer: val,
               explanation: `"${label}" has a ${keyLabel} of "${val}".`,
            };
         }
      }
   }

   // 2. Next, use a known small-domain attribute for clean True/False without needing peers
   for (const key of usableKeys) {
      const val = String(meta[key]).trim();
      const keyLabel = key.replace(/_/g, " ");
      const lowerKey = key.toLowerCase();
      const lowerVal = val.toLowerCase();

      let wrongVal: string | null = null;
      if (lowerKey === "testament" && (lowerVal === "old" || lowerVal === "new")) {
         wrongVal = lowerVal === "old" ? "New" : "Old";
      } else if (lowerKey === "continent") {
         const others = KNOWN_CONTINENTS.filter((c) => c.toLowerCase() !== lowerVal);
         if (others.length > 0) wrongVal = seededShuffle(others, rng)[0];
      } else if (lowerVal === "true" || lowerVal === "false") {
         wrongVal = lowerVal === "true" ? "False" : "True";
      }

      if (wrongVal) {
         const isTrue = rng() < 0.5;
         const shown = isTrue ? val : wrongVal;
         return {
            type: "definition",
            prompt: `True or False: The ${keyLabel} of "${label}" is "${shown}".`,
            choices: ["True", "False"],
            answer: isTrue ? "True" : "False",
            explanation: isTrue
               ? `True — "${label}" has ${keyLabel} "${val}".`
               : `False — "${label}" actually has ${keyLabel} "${val}", not "${shown}".`,
         };
      }
   }

   // 3. Final non-leaking fallback: True/False on an available fact (never "Identify: <answer>" or Unknown/None/All)
   if (usableKeys.length > 0) {
      const chosenKey = seededShuffle(usableKeys, rng)[0];
      const val = String(meta[chosenKey]).trim();
      const keyLabel = chosenKey.replace(/_/g, " ");
      return {
         type: "definition",
         prompt: `True or False: The ${keyLabel} of "${label}" is "${val}".`,
         choices: ["True", "False"],
         answer: "True",
         explanation: `"${label}" has a ${keyLabel} of "${val}".`,
      };
   }

   // Absolute last resort if entity has zero metadata and zero peers: delegate to a real flag question
   return buildLowPoolFallbackQuestion(null, "flag_bearer", rng);
}
