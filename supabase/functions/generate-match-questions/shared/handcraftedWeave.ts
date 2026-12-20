// Pure-TS round-aware handcrafted question selection & weaving helpers.
// Zero Deno or browser globals — shared between Edge Functions and Vitest suites.

import {
   computeRoundTier,
   type ProceduralPacingProfile,
} from "./matchDirector.ts";

export interface HandcraftedCandidate {
   id?: string;
   prompt?: string;
   choices?: unknown[];
   image_url?: string | null;
   difficulty?: number | null;
   seenStatus?: "none" | "some" | "all";
   clientExcluded?: boolean;
   difficultyProximity?: number;
}

export function isValidHandcraftedCandidate(s: HandcraftedCandidate | null | undefined): boolean {
   return Boolean(s && s.prompt && Array.isArray(s.choices) && s.choices.length >= 2);
}

export function getHandcraftedPromptDedupKey(s: HandcraftedCandidate | null | undefined): string {
   const base = String(s?.prompt || "").trim().toLowerCase();
   return s?.image_url ? `${base}::${String(s.image_url).trim().toLowerCase()}` : base;
}

/**
 * Computes effective handcrafted weave probability for the current round.
 * Respects DB-configured `handcraftedWeaveProbability` up to `0.55` for dedicated
 * procedural categories (lifting the legacy 0.25 cap that starved CS/trivia hybrids),
 * and applies a soft floor on Rounds 3 & 6 when `baseWeave >= 0.30` so 7-round matches
 * reliably showcase 2–3 curated handcrafted gems when unseen items are available.
 */
export function computeEffectiveWeaveProbability(params: {
   baseWeave: number;
   isDedicatedProceduralCategory: boolean;
   targetDifficulty: number;
   roundIndex: number;
   handcraftedPickedInSlice: number;
   hasAvailableHandcrafted: boolean;
}): number {
   const {
      baseWeave,
      isDedicatedProceduralCategory,
      targetDifficulty,
      roundIndex,
      handcraftedPickedInSlice,
      hasAvailableHandcrafted,
   } = params;

   if (!hasAvailableHandcrafted || baseWeave <= 0) return 0;

   const sliceRound = ((roundIndex % 7) + 7) % 7;

   if (isDedicatedProceduralCategory) {
      const capped = Math.min(Math.max(0, baseWeave), 0.55);
      // Soft floor for rich hybrid categories (e.g. Computer Science at 0.40, Movies/Music/Naija at 0.45-0.50):
      // guarantee at least 1 handcrafted by Round 3 and 2 by Round 6 when unseen candidates exist.
      if (capped >= 0.3) {
         if (sliceRound === 2 && handcraftedPickedInSlice === 0) return 0.92;
         if (sliceRound === 5 && handcraftedPickedInSlice < 2) return 0.92;
      }
      return capped;
   }

   return Math.min(1, Math.max(0, baseWeave * (1.5 - targetDifficulty * 0.15)));
}

/**
 * Picks the highest-priority valid, unused handcrafted question aligned to the current
 * round's difficulty tier (preventing Tier 5 essays from landing on Round 1 AND preventing
 * high-MMR players from starving out of handcrafted questions).
 *
 * Pass 1: exact or ±1 tier match against the round's computed tier.
 * Pass 2: ±2 tier match.
 * Pass 3: any valid non-duplicate candidate (never starves if the DB has unseen items).
 */
export function pickRoundMatchedHandcrafted<T extends HandcraftedCandidate>(params: {
   pool: readonly T[];
   usedIndices: Set<number>;
   generatedPrompts: Set<string>;
   targetDifficulty: number;
   roundIndex: number;
   pacingProfile: ProceduralPacingProfile;
}): { item: T; index: number } | null {
   const {
      pool,
      usedIndices,
      generatedPrompts,
      targetDifficulty,
      roundIndex,
      pacingProfile,
   } = params;

   if (pool.length === 0) return null;
   const roundTier = computeRoundTier(targetDifficulty, roundIndex, pacingProfile);

   const isEligible = (idx: number): boolean => {
      if (usedIndices.has(idx)) return false;
      const cand = pool[idx];
      if (!isValidHandcraftedCandidate(cand)) return false;
      if (generatedPrompts.has(getHandcraftedPromptDedupKey(cand))) return false;
      return true;
   };

   // Pass 1: exact or ±1 match to current round tier
   for (let idx = 0; idx < pool.length; idx++) {
      if (!isEligible(idx)) continue;
      const diff = Number(pool[idx].difficulty ?? 3);
      if (Math.abs(diff - roundTier) <= 1) {
         return { item: pool[idx], index: idx };
      }
   }

   // Pass 2: ±2 match
   for (let idx = 0; idx < pool.length; idx++) {
      if (!isEligible(idx)) continue;
      const diff = Number(pool[idx].difficulty ?? 3);
      if (Math.abs(diff - roundTier) <= 2) {
         return { item: pool[idx], index: idx };
      }
   }

   // Pass 3: any remaining valid non-duplicate handcrafted question
   for (let idx = 0; idx < pool.length; idx++) {
      if (!isEligible(idx)) continue;
      return { item: pool[idx], index: idx };
   }

   return null;
}
