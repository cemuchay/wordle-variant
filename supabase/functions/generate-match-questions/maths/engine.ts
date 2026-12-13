import {
   ALL_ADVANCED_MATH_ARCHETYPES,
   ALL_BASIC_MATH_ARCHETYPES,
   MAX_MATH_CHOICE_CHARS,
   MAX_MATH_PROMPT_CHARS,
   SHOWDOWN_ADVANCED_ARCHETYPES,
   SHOWDOWN_BASIC_ARCHETYPES,
   type AdvancedMathArchetype,
   type BasicMathArchetype,
   type DifficultyTier,
   type MathArchetype,
   type MathMatchContext,
   type MathModule,
   type MathQuestion,
} from "./types.ts";
import { clampTier, createSeededRandom, hashSeed } from "./mathUtils.ts";

// 12 Basic Maths modules
import { arithmeticModule } from "./basic/arithmetic.ts";
import { orderOfOpsModule } from "./basic/orderOfOps.ts";
import { numberTheoryModule } from "./basic/numberTheory.ts";
import { fractionsModule } from "./basic/fractions.ts";
import { percentagesModule } from "./basic/percentages.ts";
import { ratiosModule } from "./basic/ratios.ts";
import { algebraModule } from "./basic/algebra.ts";
import { sequencesModule } from "./basic/sequences.ts";
import { exponentsRootsModule } from "./basic/exponentsRoots.ts";
import { geometryModule } from "./basic/geometry.ts";
import { probabilityStatsModule } from "./basic/probabilityStats.ts";
import { appliedUnitsModule } from "./basic/appliedUnits.ts";

// 12 Advanced Mathematics modules
import { derivativesModule } from "./advanced/derivatives.ts";
import { integralsModule } from "./advanced/integrals.ts";
import { limitsSeriesModule } from "./advanced/limitsSeries.ts";
import { quadraticsPolynomialsModule } from "./advanced/quadraticsPolynomials.ts";
import { logsExponentialsModule } from "./advanced/logsExponentials.ts";
import { complexNumbersModule } from "./advanced/complexNumbers.ts";
import { trigonometryModule } from "./advanced/trigonometry.ts";
import { linearAlgebraModule } from "./advanced/linearAlgebra.ts";
import { vectorsConicsModule } from "./advanced/vectorsConics.ts";
import { combinatoricsModule } from "./advanced/combinatorics.ts";
import { advancedProbabilityModule } from "./advanced/advancedProbability.ts";
import { numberTheoryLogicModule } from "./advanced/numberTheoryLogic.ts";

const BASIC_REGISTRY: Record<BasicMathArchetype, MathModule> = {
   math_arithmetic: arithmeticModule,
   math_order_ops: orderOfOpsModule,
   math_number_theory: numberTheoryModule,
   math_fractions: fractionsModule,
   math_percentages: percentagesModule,
   math_ratios: ratiosModule,
   math_algebra: algebraModule,
   math_sequences: sequencesModule,
   math_exponents: exponentsRootsModule,
   math_geometry: geometryModule,
   math_probability: probabilityStatsModule,
   math_word_units: appliedUnitsModule,
};

const ADVANCED_REGISTRY: Record<AdvancedMathArchetype, MathModule> = {
   adv_math_derivatives: derivativesModule,
   adv_math_integrals: integralsModule,
   adv_math_limits_series: limitsSeriesModule,
   adv_math_quadratics: quadraticsPolynomialsModule,
   adv_math_logs_exp: logsExponentialsModule,
   adv_math_complex: complexNumbersModule,
   adv_math_trig: trigonometryModule,
   adv_math_matrices: linearAlgebraModule,
   adv_math_vectors_conics: vectorsConicsModule,
   adv_math_combinatorics: combinatoricsModule,
   adv_math_adv_probability: advancedProbabilityModule,
   adv_math_number_theory: numberTheoryLogicModule,
};

const BASIC_WEIGHTS: Record<BasicMathArchetype, number> = {
   math_arithmetic: 1.25,
   math_order_ops: 1.15,
   math_number_theory: 1.0,
   math_fractions: 1.1,
   math_percentages: 1.15,
   math_ratios: 1.0,
   math_algebra: 1.15,
   math_sequences: 1.1,
   math_exponents: 1.05,
   math_geometry: 1.1,
   math_probability: 1.0,
   math_word_units: 0.95,
};

const ADVANCED_WEIGHTS: Record<AdvancedMathArchetype, number> = {
   adv_math_derivatives: 1.25,
   adv_math_integrals: 1.15,
   adv_math_limits_series: 1.05,
   adv_math_quadratics: 1.1,
   adv_math_logs_exp: 1.1,
   adv_math_complex: 1.1,
   adv_math_trig: 1.2,
   adv_math_matrices: 1.15,
   adv_math_vectors_conics: 1.0,
   adv_math_combinatorics: 1.05,
   adv_math_adv_probability: 1.0,
   adv_math_number_theory: 1.05,
};

export function isAdvancedMathCategory(category?: string): boolean {
   return (category || "").trim().toLowerCase() === "advanced_maths";
}

function getEffectiveTier(targetDifficulty: number, roundIndex: number): DifficultyTier {
   const posInSlice = roundIndex % 7;
   const base = clampTier(targetDifficulty);
   if (posInSlice === 0) return clampTier(base - 1);
   if (posInSlice === 5 || posInSlice === 6) return clampTier(base + 1);
   return base;
}

function normalizePrompt(p: string): string {
   return p.trim().toLowerCase().replace(/\s+/g, " ");
}

function stripLatexSyntaxForLength(s: string): string {
   return s
      .replace(/\\begin\{[a-z]+\}|\\end\{[a-z]+\}/g, "")
      .replace(/\\[a-zA-Z]+/g, "x")
      .replace(/[{}$]/g, "")
      .replace(/\s+/g, " ")
      .trim();
}

function isValidMathQuestion(q: MathQuestion | null): q is MathQuestion {
   if (!q) return false;
   if (!q.prompt || !q.answer || !Array.isArray(q.choices) || q.choices.length !== 4) return false;
   const visiblePromptLen = stripLatexSyntaxForLength(q.prompt).length;
   if (visiblePromptLen > MAX_MATH_PROMPT_CHARS) return false;
   if (!q.choices.includes(q.answer)) return false;

   const unique = new Set(q.choices.map((c) => c.trim()));
   if (unique.size !== 4) return false;

   for (const c of q.choices) {
      if (!c.trim()) return false;
      if (stripLatexSyntaxForLength(c).length > MAX_MATH_CHOICE_CHARS) return false;
      if (/\bNaN\b|\bInfinity\b|\bundefined\b|\bnull\b/.test(c)) return false;
      if (/\d+\.\d{5,}/.test(c)) return false;
   }
   if (/\bNaN\b|\bInfinity\b|\bundefined\b|\bnull\b/.test(q.prompt)) return false;
   // Check balanced $ delimiters (even number of single $)
   const singleDollars = q.prompt.replace(/\$\$/g, "").match(/\$/g);
   if (singleDollars && singleDollars.length % 2 !== 0) return false;
   return true;
}

function selectArchetypeOrder(
   context: MathMatchContext,
   rng: () => number,
): MathArchetype[] {
   const isAdv = isAdvancedMathCategory(context.category);
   const allArchs: readonly MathArchetype[] = isAdv
      ? ALL_ADVANCED_MATH_ARCHETYPES
      : ALL_BASIC_MATH_ARCHETYPES;
   const baseWeights: Record<string, number> = isAdv ? ADVANCED_WEIGHTS : BASIC_WEIGHTS;
   const showdowns: readonly MathArchetype[] = isAdv
      ? SHOWDOWN_ADVANCED_ARCHETYPES
      : SHOWDOWN_BASIC_ARCHETYPES;

   const posInSlice = context.roundIndex % 7;
   const isShowdown = posInSlice === 6;
   const weakSet = new Set(context.weakArchetypes || []);

   const scored = allArchs
      .filter((arch) => arch !== context.lastArchetype)
      .map((arch) => {
         let w = baseWeights[arch] ?? 1.0;

         // Strongly prefer unseen archetypes within current 7-round match slice
         if (context.usedArchetypes.has(arch)) {
            w *= 0.06;
         }
         // Showdown boost on Round 7 Double Points
         if (isShowdown && showdowns.includes(arch)) {
            w *= 1.85;
         }
         // Gentle +25% solo/bot weakness boost (only passed for solo/bot/prefetch)
         if (weakSet.has(arch)) {
            w *= 1.25;
         }
         // Deterministic jitter scaled by weight
         const key = Math.pow(Math.max(1e-9, rng()), 1 / Math.max(0.001, w));
         return { arch, key };
      });

   scored.sort((a, b) => b.key - a.key);
   const ordered = scored.map((s) => s.arch);
   // Strictly place lastArchetype dead-last so back-to-back repeats never occur unless all 11 others exhaust
   if (context.lastArchetype && allArchs.includes(context.lastArchetype as MathArchetype)) {
      ordered.push(context.lastArchetype as MathArchetype);
   }
   return ordered;
}

/**
 * Generates a single QuizUp-caliber Basic or Advanced Mathematics question
 * guided by the Match Director context.
 */
export function generateMathQuestionWithDirector(
   context: MathMatchContext,
   rng: () => number,
): MathQuestion {
   const isAdv = isAdvancedMathCategory(context.category);
   const registry: Record<string, MathModule> = isAdv ? ADVANCED_REGISTRY : BASIC_REGISTRY;
   const tier = getEffectiveTier(context.targetDifficulty, context.roundIndex);
   const order = selectArchetypeOrder(context, rng);

   const combinedUsedConcepts = new Set<string>([
      ...(context.usedConceptKeys || []),
      ...(context.excludeConceptKeys || []),
   ]);
   const excludePrompts = context.excludePrompts || new Set<string>();

   // Pass 1: Strict novelty (unused concepts & unseen prompts)
   for (const arch of order) {
      const mod = registry[arch];
      if (!mod) continue;
      for (let t = 0; t < 3; t++) {
         const q = mod.generate(tier, rng, combinedUsedConcepts);
         if (!isValidMathQuestion(q)) continue;
         const norm = normalizePrompt(q.prompt);
         if (excludePrompts.has(norm)) continue;
         if (combinedUsedConcepts.has(q.conceptKey)) continue;
         return { ...q, preserveCase: true };
      }
   }

   // Pass 2: Relax cross-session concept exclusion, keep current-match uniqueness
   for (const arch of order) {
      const mod = registry[arch];
      if (!mod) continue;
      const altTier = clampTier(tier === 5 ? 4 : tier + 1);
      for (const tryTier of [tier, altTier]) {
         const q = mod.generate(tryTier, rng, context.usedConceptKeys);
         if (!isValidMathQuestion(q)) continue;
         if (context.usedConceptKeys.has(q.conceptKey)) continue;
         if (excludePrompts.has(normalizePrompt(q.prompt))) continue;
         return { ...q, preserveCase: true };
      }
   }

   // Pass 3: Guaranteed safe fallback (different seed variation)
   const fallbackMod = isAdv ? derivativesModule : arithmeticModule;
   const fallbackQ = fallbackMod.generate(tier, rng, new Set<string>());
   if (isValidMathQuestion(fallbackQ)) {
      return { ...fallbackQ, preserveCase: true };
   }

   // Absolute last-resort invariant guard
   return isAdv
      ? {
           type: "adv_math_derivatives",
           prompt: "Find $\\frac{d}{dx}(x^4)$:",
           choices: ["$4x^3$", "$4x^4$", "$x^3$", "$3x^4$"],
           answer: "$4x^3$",
           explanation: "Power rule: $\\frac{d}{dx}[x^4] = 4x^3$.",
           difficulty: 1,
           conceptKey: `adv:fallback:${context.roundIndex}`,
           preserveCase: true,
        }
      : {
           type: "math_arithmetic",
           prompt: "Calculate: $14 \\times 6$",
           choices: ["84", "74", "94", "78"],
           answer: "84",
           explanation: "$14 \\times 6 = 84$.",
           difficulty: 1,
           conceptKey: `basic:fallback:${context.roundIndex}`,
           preserveCase: true,
        };
}

export interface GenerateMathMatchOptions {
   category?: string;
   targetDifficulty?: number;
   excludePrompts?: Iterable<string>;
   excludeConceptKeys?: Iterable<string>;
   weakArchetypes?: string[];
}

/**
 * Generates an entire match (7 rounds, or 70-round Marathon) of Basic or Advanced Mathematics
 * with pacing waves, zero consecutive archetype repeats, and zero concept repeats.
 */
export function generateMathMatch(
   seed: string,
   count: number = 7,
   options: GenerateMathMatchOptions = {},
): MathQuestion[] {
   const category = options.category || "maths";
   const targetDifficulty = options.targetDifficulty ?? 3;
   const excludePrompts = new Set<string>(
      Array.from(options.excludePrompts || []).map(normalizePrompt),
   );
   const excludeConceptKeys = new Set<string>(options.excludeConceptKeys || []);

   const questions: MathQuestion[] = [];
   let sliceUsedArchetypes = new Set<string>();
   let lastArchetype: string | null = null;
   const usedConceptKeys = new Set<string>();

   for (let i = 0; i < count; i++) {
      if (i > 0 && i % 7 === 0) {
         sliceUsedArchetypes = new Set<string>();
      }

      const roundRng = createSeededRandom(hashSeed(`${seed}:math:${i}`));
      const q = generateMathQuestionWithDirector(
         {
            targetDifficulty,
            roundIndex: i,
            totalRounds: count,
            category,
            usedArchetypes: sliceUsedArchetypes,
            lastArchetype,
            usedConceptKeys,
            excludePrompts,
            excludeConceptKeys,
            weakArchetypes: options.weakArchetypes,
         },
         roundRng,
      );

      questions.push(q);
      sliceUsedArchetypes.add(q.type);
      lastArchetype = q.type;
      usedConceptKeys.add(q.conceptKey);
      excludePrompts.add(normalizePrompt(q.prompt));
   }

   return questions;
}
