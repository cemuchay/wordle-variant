import type { DifficultyTier } from "./types.ts";

export function clampTier(level: number | undefined): DifficultyTier {
   if (typeof level !== "number" || Number.isNaN(level)) return 3;
   const rounded = Math.round(level);
   if (rounded <= 1) return 1;
   if (rounded === 2) return 2;
   if (rounded === 3) return 3;
   if (rounded === 4) return 4;
   return 5;
}

export function hashString(str: string): number {
   let hash = 0;
   for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
   }
   return Math.abs(hash);
}

export function createSeededRng(seed: string | number): () => number {
   let s = typeof seed === "number" ? seed : hashString(seed);
   for (let i = 0; i < 5; i++) {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
   }
   return () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 4294967296;
   };
}

export function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
   const out = [...arr];
   for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
   }
   return out;
}

export function normalizePromptKey(prompt: string): string {
   return prompt.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Selects an item tuned to `targetTier` while avoiding `excludedConcepts`.
 * Search order:
 * 1. Exact tier, not excluded
 * 2. Within +/-1 tier, not excluded
 * 3. Any tier, not excluded
 * 4. Exact tier (even if excluded, as last resort)
 * 5. Any item
 */
export function selectTieredItem<T extends { tier: DifficultyTier }>(
   items: readonly T[],
   targetTier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
   conceptKeyOf: (item: T) => string,
): T {
   const notExcluded = items.filter((it) => !excludedConcepts.has(conceptKeyOf(it)));
   const exactFresh = notExcluded.filter((it) => it.tier === targetTier);
   if (exactFresh.length > 0) return pick(exactFresh, rng);

   const nearFresh = notExcluded.filter((it) => Math.abs(it.tier - targetTier) <= 1);
   if (nearFresh.length > 0) return pick(nearFresh, rng);

   if (notExcluded.length > 0) return pick(notExcluded, rng);

   const exactAny = items.filter((it) => it.tier === targetTier);
   if (exactAny.length > 0) return pick(exactAny, rng);

   return pick(items, rng);
}

/**
 * Known US/UK regional spelling pairs — never pit these against each other as
 * "correct vs incorrect" in dialect-neutral English mode.
 */
export const REGIONAL_VARIANT_PAIRS: ReadonlySet<string> = new Set([
   "color", "colour", "flavor", "flavour", "honor", "honour", "humor", "humour",
   "labor", "labour", "neighbor", "neighbour", "favor", "favour", "behavior", "behaviour",
   "center", "centre", "meter", "metre", "theater", "theatre", "fiber", "fibre",
   "liter", "litre", "caliber", "calibre", "defense", "defence", "offense", "offence",
   "license", "licence", "practice", "practise", "pretense", "pretence",
   "analyze", "analyse", "paralyze", "paralyse", "organize", "organise",
   "realize", "realise", "recognize", "recognise", "apologize", "apologise",
   "catalog", "catalogue", "dialog", "dialogue", "analog", "analogue",
   "traveled", "travelled", "traveler", "traveller", "canceled", "cancelled",
   "labeled", "labelled", "modeled", "modelled", "marveled", "marvelled",
   "jewelry", "jewellery", "gray", "grey", "judgment", "judgement",
   "acknowledgment", "acknowledgement", "aging", "ageing", "fulfill", "fulfil",
   "enroll", "enrol", "skillful", "skilful", "willful", "wilful",
   "program", "programme", "check", "cheque", "tire", "tyre", "curb", "kerb",
   "aluminum", "aluminium", "artifact", "artefact", "maneuver", "manoeuvre",
   "pediatric", "paediatric", "esthetic", "aesthetic", "encyclopedia", "encyclopaedia",
   "cactuses", "octopuses", "syllabuses", "formulas", "aquariums", "stadiums",
   "focuses", "appendixes", "indexes", "bureaus", "plateaus",
]);

export type SpellingTrap =
   | "ie_ei"
   | "double_consonant"
   | "silent_letter"
   | "able_ible"
   | "ance_ence"
   | "cede_ceed"
   | "vowel_trap"
   | "classical";

/**
 * Generates rule-appropriate plausible misspellings for a target word when
 * additional algorithmic distractors are needed alongside curated traps.
 */
export function synthesizeRuleMisspellings(
   word: string,
   trap: SpellingTrap,
   rng: () => number,
): string[] {
   const lower = word.toLowerCase();
   const candidates = new Set<string>();

   const addCandidate = (w: string) => {
      const cleaned = w.toLowerCase().trim();
      if (
         cleaned.length >= 3 &&
         cleaned !== lower &&
         !REGIONAL_VARIANT_PAIRS.has(cleaned)
      ) {
         candidates.add(cleaned);
      }
   };

   if (trap === "ie_ei") {
      if (lower.includes("ie")) addCandidate(lower.replace("ie", "ei"));
      if (lower.includes("ei")) addCandidate(lower.replace("ei", "ie"));
      if (lower.includes("cei")) addCandidate(lower.replace("cei", "cie"));
      if (lower.includes("cie")) addCandidate(lower.replace("cie", "cei"));
   }

   if (trap === "able_ible") {
      if (lower.endsWith("able")) addCandidate(lower.slice(0, -4) + "ible");
      if (lower.endsWith("ible")) addCandidate(lower.slice(0, -4) + "able");
      if (lower.endsWith("ably")) addCandidate(lower.slice(0, -4) + "ibly");
      if (lower.endsWith("ibly")) addCandidate(lower.slice(0, -4) + "ably");
   }

   if (trap === "ance_ence") {
      if (lower.endsWith("ance")) addCandidate(lower.slice(0, -4) + "ence");
      if (lower.endsWith("ence")) addCandidate(lower.slice(0, -4) + "ance");
      if (lower.endsWith("ant")) addCandidate(lower.slice(0, -3) + "ent");
      if (lower.endsWith("ent")) addCandidate(lower.slice(0, -3) + "ant");
   }

   if (trap === "cede_ceed") {
      if (lower.endsWith("cede")) {
         addCandidate(lower.slice(0, -4) + "ceed");
         addCandidate(lower.slice(0, -4) + "sede");
      }
      if (lower.endsWith("ceed")) {
         addCandidate(lower.slice(0, -4) + "cede");
         addCandidate(lower.slice(0, -4) + "sede");
      }
      if (lower.endsWith("sede")) {
         addCandidate(lower.slice(0, -4) + "cede");
         addCandidate(lower.slice(0, -4) + "ceed");
      }
   }

   // Double-letter drop or spurious double
   for (let i = 1; i < lower.length - 1; i++) {
      if (lower[i] === lower[i + 1]) {
         addCandidate(lower.slice(0, i) + lower.slice(i + 1));
      } else if (
         "bcdfglmnprst".includes(lower[i]) &&
         lower[i - 1] !== lower[i] &&
         lower[i + 1] !== lower[i]
      ) {
         addCandidate(lower.slice(0, i) + lower[i] + lower.slice(i));
      }
   }

   // Subtle vowel confusion in unstressed interior syllables
   const swapPairs: [string, string][] = [
      ["a", "e"],
      ["e", "a"],
      ["e", "i"],
      ["i", "e"],
      ["o", "u"],
      ["a", "i"],
   ];
   for (const [from, to] of swapPairs) {
      const idx = lower.indexOf(from, 2);
      if (idx > 1 && idx < lower.length - 1) {
         addCandidate(lower.slice(0, idx) + to + lower.slice(idx + 1));
      }
   }

   return shuffle(Array.from(candidates), rng);
}

/**
 * Ensures we always have `needed` unique distractors that differ from `answer`
 * (case-insensitively unless `preserveCase` is true).
 */
export function pickCleanDistractors(
   answer: string,
   pool: readonly string[],
   needed: number,
   rng: () => number,
   preserveCase = false,
): string[] {
   const norm = (s: string) => (preserveCase ? s.trim() : s.trim().toLowerCase());
   const seen = new Set<string>([norm(answer)]);
   const out: string[] = [];

   for (const raw of shuffle(pool, rng)) {
      const cleaned = raw.trim();
      if (!cleaned) continue;
      const key = norm(cleaned);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
      if (out.length >= needed) break;
   }
   return out;
}
