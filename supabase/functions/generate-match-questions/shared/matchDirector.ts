// Pure TypeScript shared procedural Match Director for QuizUp-tier WordUp topics.
// Zero Deno or browser globals — shared seamlessly between Edge Functions and client offline mode.

import { createSeededRandom, hashSeed, seededShuffle } from "../utils.ts";

export type ProceduralTier = 1 | 2 | 3 | 4 | 5;

export interface ProceduralQuestion<TArchetype extends string = string> {
   type: TArchetype;
   prompt: string;
   choices: string[];
   answer: string;
   explanation: string;
   conceptKey: string;
   tier: ProceduralTier;
   preserveCase?: boolean;
   subPrompt?: string;
   imageUrl?: string;
   imageUrls?: string[];
}

export interface ProceduralMatchContext {
   targetDifficulty?: number;
   roundIndex?: number;
   totalRounds?: number;
   category?: string;
   usedArchetypes?: Set<string>;
   lastArchetype?: string | null;
   usedConceptKeys?: Set<string>;
   excludePrompts?: Set<string>;
   excludeConceptKeys?: Set<string>;
   weakArchetypes?: string[];
}

export interface ArchetypeSpec<TArchetype extends string = string> {
   id: TArchetype;
   weight: number;
   minTier?: ProceduralTier;
   generate: (
      tier: ProceduralTier,
      rng: () => number,
   ) => Omit<ProceduralQuestion<TArchetype>, "type" | "tier"> | null;
}

export function clampTier(n: number | undefined): ProceduralTier {
   const v = Math.round(Number(n ?? 3));
   if (v <= 1) return 1;
   if (v === 2) return 2;
   if (v === 3) return 3;
   if (v === 4) return 4;
   return 5;
}

export type ProceduralPacingProfile = "classic" | "accessible";

/**
 * QuizUp 7-round pacing wave (repeats cleanly for Marathon 7-round slices):
 *  - "classic" (default):
 *      R1: base - 1 | R2-R4: base | R5: base (+1 if <=3) | R6-R7: base + 1
 *  - "accessible" (Computer Science, Kid-Friendly & broad-appeal arenas):
 *      Guarantees crisp T1-T2 warm-ups on R1-R2 even for high-MMR players so
 *      strong players are never locked into 7 straight rounds of Tier 4-5 essays,
 *      while still ramping smoothly to peak challenge on Rounds 6-7 (Double Points).
 */
export function computeRoundTier(
   baseDifficulty: number | undefined,
   roundIndex: number = 0,
   pacingProfile: ProceduralPacingProfile = "classic",
): ProceduralTier {
   const base = clampTier(baseDifficulty);
   const sliceRound = ((roundIndex % 7) + 7) % 7;

   if (pacingProfile === "accessible") {
      if (sliceRound === 0) return clampTier(Math.min(2, base));
      if (sliceRound === 1) return clampTier(Math.min(3, Math.max(1, base - 1)));
      if (sliceRound === 2) return clampTier(Math.min(3, base));
      if (sliceRound === 3) return clampTier(Math.min(4, base));
      if (sliceRound === 4) return base;
      if (sliceRound === 5) return clampTier(base <= 3 ? base + 1 : base);
      return clampTier(base + 1);
   }

   if (sliceRound === 0) return clampTier(base - 1);
   if (sliceRound <= 2) return base;
   if (sliceRound === 3) return base;
   if (sliceRound === 4) return clampTier(base + (base <= 3 ? 1 : 0));
   return clampTier(base + 1);
}

export function normalizePromptKey(prompt: string): string {
   return (prompt || "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function normalizeQuestionDedupKey(q: {
   prompt?: string;
   imageUrl?: string;
   imageUrls?: string[];
}): string {
   const base = normalizePromptKey(q.prompt || "");
   if (q.imageUrl) return `${base}::${q.imageUrl.trim().toLowerCase()}`;
   if (Array.isArray(q.imageUrls) && q.imageUrls.length > 0) {
      return `${base}::${q.imageUrls.join(",").toLowerCase()}`;
   }
   return base;
}

export function isValidProceduralQuestion<TArchetype extends string>(
   q: ProceduralQuestion<TArchetype> | null | undefined,
): q is ProceduralQuestion<TArchetype> {
   if (!q) return false;
   if (!q.prompt || !q.prompt.trim()) return false;
   if (!q.answer || !q.answer.trim()) return false;
   if (!Array.isArray(q.choices) || q.choices.length !== 4) return false;
   const trimmed = q.choices.map((c) => (typeof c === "string" ? c.trim() : ""));
   if (trimmed.some((c) => !c)) return false;
   if (new Set(trimmed.map((c) => c.toLowerCase())).size !== 4) return false;
   if (!q.choices.includes(q.answer)) return false;
   const checkStr = `${q.prompt} ${q.answer} ${q.explanation || ""} ${q.choices.join(" ")}`;
   if (
      checkStr.includes("undefined") ||
      checkStr.includes("[object Object]") ||
      /\bNaN\b/.test(q.prompt) ||
      (/\bInfinity\b/.test(q.prompt) && !String(q.type).startsWith("sign_"))
   ) {
      // Allow literal JS `NaN` / `undefined` only inside Computer Science code topics
      if (!String(q.type).startsWith("cs_")) {
         return false;
      }
   }
   return true;
}

/**
 * Ensures strictly 4 unique choices containing the exact answer, shuffled deterministically.
 */
export function finalizeChoices(
   answer: string,
   distractors: string[],
   rng: () => number,
   fallbackPool: string[] = [],
): string[] | null {
   const ans = answer.trim();
   if (!ans) return null;
   const seenLower = new Set<string>([ans.toLowerCase()]);
   const picked: string[] = [ans];

   const addCandidate = (raw: string) => {
      const c = String(raw ?? "").trim();
      if (!c) return;
      const key = c.toLowerCase();
      if (seenLower.has(key)) return;
      seenLower.add(key);
      picked.push(c);
   };

   for (const d of distractors) {
      if (picked.length >= 4) break;
      addCandidate(d);
   }
   if (picked.length < 4 && fallbackPool.length > 0) {
      for (const fb of seededShuffle(fallbackPool, rng)) {
         if (picked.length >= 4) break;
         addCandidate(fb);
      }
   }
   if (picked.length !== 4) return null;
   return seededShuffle(picked, rng);
}

/**
 * Weighted archetype ordering that:
 *  - Filters out archetypes ineligible for the current tier (when enough eligible exist)
 *  - Strongly prefers archetypes not yet used in this 7-round slice
 *  - Applies a +25% weight boost to weak archetypes (solo/bot practice only)
 *  - STRICTLY appends `lastArchetype` dead-last so back-to-back repeats are 0%
 */
export function buildArchetypeOrder<TArchetype extends string>(
   specs: ReadonlyArray<ArchetypeSpec<TArchetype>>,
   tier: ProceduralTier,
   rng: () => number,
   ctx?: ProceduralMatchContext,
): ArchetypeSpec<TArchetype>[] {
   const usedSet = ctx?.usedArchetypes;
   const lastArch = ctx?.lastArchetype || null;
   const weakSet =
      ctx?.weakArchetypes && ctx.weakArchetypes.length > 0
         ? new Set(ctx.weakArchetypes)
         : null;

   const eligible = specs.filter((s) => !s.minTier || tier >= s.minTier);
   const pool = eligible.length >= 2 ? eligible : [...specs];

   const nonLast = pool.filter((s) => s.id !== lastArch);
   const lastSpec = lastArch ? pool.find((s) => s.id === lastArch) : undefined;

   const scored = nonLast.map((spec) => {
      let w = Math.max(0.05, spec.weight);
      if (usedSet?.has(spec.id)) {
         w *= 0.08;
      }
      if (weakSet?.has(spec.id)) {
         w *= 1.25;
      }
      // Exponential key sort (A-Res weighted sampling without replacement)
      const u = Math.max(1e-9, rng());
      const score = Math.pow(u, 1 / w);
      return { spec, score };
   });

   scored.sort((a, b) => b.score - a.score);
   const ordered = scored.map((s) => s.spec);
   if (lastSpec) ordered.push(lastSpec);
   return ordered;
}

export function runMatchDirectorRound<TArchetype extends string>(
   specs: ReadonlyArray<ArchetypeSpec<TArchetype>>,
   rng: () => number,
   ctx?: ProceduralMatchContext,
   options?: {
      defaultPreserveCase?: boolean;
      pacingProfile?: ProceduralPacingProfile;
   },
): ProceduralQuestion<TArchetype> {
   const roundIndex = ctx?.roundIndex ?? 0;
   const tier = computeRoundTier(
      ctx?.targetDifficulty,
      roundIndex,
      options?.pacingProfile ?? "classic",
   );
   const ordered = buildArchetypeOrder(specs, tier, rng, ctx);

   const excludePrompts = ctx?.excludePrompts;
   const excludeConcepts = ctx?.excludeConceptKeys;
   const usedConcepts = ctx?.usedConceptKeys;

   // Pass 1: Strict dedup (no prompt repeat, no conceptKey repeat)
   for (const spec of ordered) {
      for (let attempt = 0; attempt < 5; attempt++) {
         const raw = spec.generate(tier, rng);
         if (!raw) continue;
         const candidate: ProceduralQuestion<TArchetype> = {
            ...raw,
            type: spec.id,
            tier,
            preserveCase: raw.preserveCase ?? options?.defaultPreserveCase,
         };
         if (!isValidProceduralQuestion(candidate)) continue;

         const pKey = normalizeQuestionDedupKey(candidate);
         const cKey = (candidate.conceptKey || "").trim().toLowerCase();
         if (excludePrompts?.has(pKey)) continue;
         if (cKey && (usedConcepts?.has(cKey) || excludeConcepts?.has(cKey))) continue;
         return candidate;
      }
   }

   // Pass 2: Relax external concept exclusions, still block exact prompt duplicates
   for (const spec of ordered) {
      for (let attempt = 0; attempt < 4; attempt++) {
         const raw = spec.generate(tier, rng);
         if (!raw) continue;
         const candidate: ProceduralQuestion<TArchetype> = {
            ...raw,
            type: spec.id,
            tier,
            preserveCase: raw.preserveCase ?? options?.defaultPreserveCase,
         };
         if (!isValidProceduralQuestion(candidate)) continue;
         const pKey = normalizeQuestionDedupKey(candidate);
         if (excludePrompts?.has(pKey)) continue;
         return candidate;
      }
   }

   // Pass 3: Guaranteed valid output from any spec
   for (const spec of ordered) {
      for (let attempt = 0; attempt < 6; attempt++) {
         const raw = spec.generate(tier, rng);
         if (!raw) continue;
         const candidate: ProceduralQuestion<TArchetype> = {
            ...raw,
            type: spec.id,
            tier,
            preserveCase: raw.preserveCase ?? options?.defaultPreserveCase,
         };
         if (isValidProceduralQuestion(candidate)) return candidate;
      }
   }

   // Ultimate safety net (should never trigger if specs are healthy)
   const fallbackSpec = specs[0];
   const raw = fallbackSpec.generate(1, rng)!;
   return {
      ...raw,
      type: fallbackSpec.id,
      tier: 1,
      preserveCase: raw.preserveCase ?? options?.defaultPreserveCase,
   };
}

export function runMatchDirectorMatch<TArchetype extends string>(
   seed: string,
   count: number,
   specs: ReadonlyArray<ArchetypeSpec<TArchetype>>,
   baseCtx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
   options?: {
      defaultPreserveCase?: boolean;
      pacingProfile?: ProceduralPacingProfile;
   },
): ProceduralQuestion<TArchetype>[] {
   const results: ProceduralQuestion<TArchetype>[] = [];
   let sliceUsedArchetypes = new Set<string>(baseCtx?.usedArchetypes || []);
   let lastArchetype: string | null = baseCtx?.lastArchetype || null;
   const usedConceptKeys = new Set<string>(baseCtx?.usedConceptKeys || []);
   const excludePrompts = new Set<string>(baseCtx?.excludePrompts || []);

   for (let i = 0; i < count; i++) {
      if (i > 0 && i % 7 === 0) {
         sliceUsedArchetypes = new Set<string>();
      }
      const roundRng = createSeededRandom(hashSeed(`${seed}-r${i}`));
      const q = runMatchDirectorRound(
         specs,
         roundRng,
         {
            ...baseCtx,
            roundIndex: i,
            totalRounds: count,
            usedArchetypes: sliceUsedArchetypes,
            lastArchetype,
            usedConceptKeys,
            excludePrompts,
         },
         options,
      );
      results.push(q);
      sliceUsedArchetypes.add(q.type);
      lastArchetype = q.type;
      if (q.conceptKey) usedConceptKeys.add(q.conceptKey.toLowerCase());
      excludePrompts.add(normalizeQuestionDedupKey(q));
   }

   return results;
}
