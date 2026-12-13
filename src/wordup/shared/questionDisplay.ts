const QUESTION_TYPE_LABELS: Record<string, string> = {
   // English Language (16 archetypes)
   english_grammar: "GRAMMAR",
   english_tense: "VERB TENSE",
   english_usage_trap: "USAGE TRAP",
   english_spelling: "SPELLING",
   english_roots: "WORD ROOTS",
   english_vocab: "VOCABULARY",
   english_plural: "PLURALS & COLLECTIVES",
   english_idiom: "IDIOMS & PHRASALS",
   english_spot_error: "SPOT THE ERROR",
   english_punctuation: "PUNCTUATION",
   english_analogy: "ANALOGY",
   english_literary: "LITERARY DEVICE",
   english_preposition: "PREPOSITIONS",
   english_word_class: "WORD CLASS",
   english_sentence_craft: "SENTENCE CRAFT",
   english_etymology: "WORD ORIGINS",

   // Basic Maths (12 archetypes + legacy aliases)
   math_arithmetic: "MENTAL ARITHMETIC",
   math_calculation: "MENTAL ARITHMETIC",
   math_order_ops: "ORDER OF OPS",
   math_number_theory: "FACTORS & PRIMES",
   math_fractions: "FRACTIONS",
   math_fraction: "FRACTIONS",
   math_percentages: "PERCENTAGES",
   math_percentage: "PERCENTAGES",
   math_ratios: "RATIOS & RATES",
   math_ratio: "RATIOS & RATES",
   math_algebra: "BASIC ALGEBRA",
   math_sequences: "NUMBER PATTERNS",
   math_sequence: "NUMBER PATTERNS",
   math_exponents: "POWERS & ROOTS",
   math_geometry: "GEOMETRY",
   math_probability: "STATS & CHANCE",
   math_word_units: "APPLIED MATH",

   // Advanced Mathematics (12 archetypes)
   adv_math_derivatives: "DERIVATIVES",
   adv_math_integrals: "INTEGRALS",
   adv_math_limits_series: "LIMITS & SERIES",
   adv_math_quadratics: "POLYNOMIALS",
   adv_math_logs_exp: "LOGS & EXPONENTIALS",
   adv_math_complex: "COMPLEX NUMBERS",
   adv_math_trig: "TRIGONOMETRY",
   adv_math_matrices: "LINEAR ALGEBRA",
   adv_math_vectors_conics: "VECTORS & CONICS",
   adv_math_combinatorics: "COMBINATORICS",
   adv_math_adv_probability: "ADV. PROBABILITY",
   adv_math_number_theory: "NUMBER THEORY",
};

const GRAMMAR_TYPES = new Set([
   "english_grammar",
   "english_tense",
   "english_preposition",
   "english_word_class",
]);

const USAGE_EDITING_TYPES = new Set([
   "english_usage_trap",
   "english_spot_error",
   "english_punctuation",
   "english_sentence_craft",
]);

const VOCAB_WORD_TYPES = new Set([
   "english_vocab",
   "english_roots",
   "english_spelling",
   "english_plural",
   "english_analogy",
]);

const EXPRESSION_TYPES = new Set([
   "english_idiom",
   "english_literary",
   "english_etymology",
]);

// Basic Maths 4-pillar accent groups
const MATH_ARITHMETIC_TYPES = new Set([
   "math_arithmetic",
   "math_calculation",
   "math_order_ops",
   "math_number_theory",
]);
const MATH_PROPORTION_TYPES = new Set([
   "math_fractions",
   "math_fraction",
   "math_percentages",
   "math_percentage",
   "math_ratios",
   "math_ratio",
]);
const MATH_ALGEBRA_TYPES = new Set([
   "math_algebra",
   "math_sequences",
   "math_sequence",
   "math_exponents",
]);
const MATH_GEOMETRY_TYPES = new Set([
   "math_geometry",
   "math_probability",
   "math_word_units",
]);

// Advanced Maths 4-pillar accent groups
const ADV_MATH_CALCULUS_TYPES = new Set([
   "adv_math_derivatives",
   "adv_math_integrals",
   "adv_math_limits_series",
]);
const ADV_MATH_ALGEBRA_TYPES = new Set([
   "adv_math_quadratics",
   "adv_math_logs_exp",
   "adv_math_complex",
]);
const ADV_MATH_LINEAR_TRIG_TYPES = new Set([
   "adv_math_trig",
   "adv_math_matrices",
   "adv_math_vectors_conics",
]);
const ADV_MATH_DISCRETE_TYPES = new Set([
   "adv_math_combinatorics",
   "adv_math_adv_probability",
   "adv_math_number_theory",
]);

/**
 * Formats a question `type` into a clean QuizUp-style round badge label.
 * Replaces all underscores cleanly instead of only the first one.
 */
export function formatQuestionTypeBadge(type?: string | null): string {
   const key = (type || "definition").trim().toLowerCase();
   return QUESTION_TYPE_LABELS[key] ?? key.replace(/_/g, " ");
}

/**
 * Returns a subtle domain accent text class for English and Mathematics archetype badges
 * so players immediately recognize the domain gear.
 */
export function getQuestionBadgeToneClass(type?: string | null): string {
   const key = (type || "").trim().toLowerCase();
   // English
   if (GRAMMAR_TYPES.has(key)) return "text-emerald-400";
   if (USAGE_EDITING_TYPES.has(key)) return "text-amber-400";
   if (VOCAB_WORD_TYPES.has(key)) return "text-sky-400";
   if (EXPRESSION_TYPES.has(key)) return "text-violet-400";
   // Basic Maths
   if (MATH_ARITHMETIC_TYPES.has(key)) return "text-emerald-400";
   if (MATH_PROPORTION_TYPES.has(key)) return "text-amber-400";
   if (MATH_ALGEBRA_TYPES.has(key)) return "text-sky-400";
   if (MATH_GEOMETRY_TYPES.has(key)) return "text-violet-400";
   // Advanced Mathematics
   if (ADV_MATH_CALCULUS_TYPES.has(key)) return "text-cyan-400";
   if (ADV_MATH_ALGEBRA_TYPES.has(key)) return "text-amber-400";
   if (ADV_MATH_LINEAR_TRIG_TYPES.has(key)) return "text-emerald-400";
   if (ADV_MATH_DISCRETE_TYPES.has(key)) return "text-violet-400";
   return "text-correct";
}

/**
 * Returns true when the question or match belongs to the English Language topic.
 */
export function isEnglishQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("english_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "english_language" || cat === "english_fundamentals";
}

/**
 * Returns true when the question or match belongs to Advanced Mathematics.
 */
export function isAdvancedMathQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("adv_math_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "advanced_maths";
}

/**
 * Returns true when the question or match belongs to Basic Maths.
 */
export function isBasicMathQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("math_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "maths" || cat === "math_fundamentals" || cat === "mental_math_blitz";
}

/**
 * Returns true when the question or match belongs to either Basic Maths or Advanced Mathematics.
 */
export function isMathQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   return isBasicMathQuestion(question, category) || isAdvancedMathQuestion(question, category);
}

/**
 * Determines whether answer choices should preserve natural letter casing
 * rather than being forced to CSS `uppercase`.
 * Essential for English punctuation/grammar and Mathematics variables/functions (x, sin, e^x, cm², i, π).
 */
export function shouldPreserveChoiceCase(
   question?: { type?: string; preserveCase?: boolean } | null,
   category?: string | null,
): boolean {
   if (question?.preserveCase) return true;
   return isEnglishQuestion(question, category) || isMathQuestion(question, category);
}
