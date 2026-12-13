export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export type BasicMathArchetype =
   | "math_arithmetic"
   | "math_order_ops"
   | "math_number_theory"
   | "math_fractions"
   | "math_percentages"
   | "math_ratios"
   | "math_algebra"
   | "math_sequences"
   | "math_exponents"
   | "math_geometry"
   | "math_probability"
   | "math_word_units";

export type AdvancedMathArchetype =
   | "adv_math_derivatives"
   | "adv_math_integrals"
   | "adv_math_limits_series"
   | "adv_math_quadratics"
   | "adv_math_logs_exp"
   | "adv_math_complex"
   | "adv_math_trig"
   | "adv_math_matrices"
   | "adv_math_vectors_conics"
   | "adv_math_combinatorics"
   | "adv_math_adv_probability"
   | "adv_math_number_theory";

export type MathArchetype = BasicMathArchetype | AdvancedMathArchetype;

export const ALL_BASIC_MATH_ARCHETYPES: readonly BasicMathArchetype[] = [
   "math_arithmetic",
   "math_order_ops",
   "math_number_theory",
   "math_fractions",
   "math_percentages",
   "math_ratios",
   "math_algebra",
   "math_sequences",
   "math_exponents",
   "math_geometry",
   "math_probability",
   "math_word_units",
] as const;

export const ALL_ADVANCED_MATH_ARCHETYPES: readonly AdvancedMathArchetype[] = [
   "adv_math_derivatives",
   "adv_math_integrals",
   "adv_math_limits_series",
   "adv_math_quadratics",
   "adv_math_logs_exp",
   "adv_math_complex",
   "adv_math_trig",
   "adv_math_matrices",
   "adv_math_vectors_conics",
   "adv_math_combinatorics",
   "adv_math_adv_probability",
   "adv_math_number_theory",
] as const;

export const ALL_MATH_ARCHETYPES: readonly MathArchetype[] = [
   ...ALL_BASIC_MATH_ARCHETYPES,
   ...ALL_ADVANCED_MATH_ARCHETYPES,
] as const;

/** Signature Round 7 Double-Points Showdown archetypes for Basic Maths */
export const SHOWDOWN_BASIC_ARCHETYPES: readonly BasicMathArchetype[] = [
   "math_order_ops",
   "math_percentages",
   "math_algebra",
   "math_sequences",
   "math_geometry",
   "math_number_theory",
   "math_word_units",
] as const;

/** Signature Round 7 Double-Points Showdown archetypes for Advanced Mathematics */
export const SHOWDOWN_ADVANCED_ARCHETYPES: readonly AdvancedMathArchetype[] = [
   "adv_math_derivatives",
   "adv_math_integrals",
   "adv_math_limits_series",
   "adv_math_matrices",
   "adv_math_complex",
   "adv_math_trig",
   "adv_math_number_theory",
] as const;

export interface MathQuestion {
   type: MathArchetype;
   prompt: string;
   choices: string[];
   answer: string;
   explanation: string;
   difficulty: DifficultyTier;
   conceptKey: string;
   preserveCase?: boolean;
}

export interface MathMatchContext {
   targetDifficulty: number;
   roundIndex: number;
   totalRounds: number;
   category: string;
   usedArchetypes: Set<string>;
   lastArchetype: string | null;
   usedConceptKeys: Set<string>;
   excludePrompts?: Set<string>;
   excludeConceptKeys?: Set<string>;
   weakArchetypes?: string[];
}

export interface MathModule {
   archetype: MathArchetype;
   generate: (
      tier: DifficultyTier,
      rng: () => number,
      usedConcepts: Set<string>,
   ) => MathQuestion | null;
}

export const MAX_MATH_PROMPT_CHARS = 140;
export const MAX_MATH_CHOICE_CHARS = 36;
