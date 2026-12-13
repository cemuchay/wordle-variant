import {
   ALL_ENGLISH_ARCHETYPES,
   SHOWDOWN_ARCHETYPES,
   type DifficultyTier,
   type EnglishArchetype,
   type EnglishMatchContext,
   type EnglishModuleGenerator,
   type EnglishProceduralQuestion,
   type RawEnglishCandidate,
} from "./types.ts";
import {
   clampTier,
   createSeededRng,
   normalizePromptKey,
   shuffle,
} from "./distractorUtils.ts";
import { generateGrammarAgreement } from "./modules/grammarAgreement.ts";
import { generateTenseAspectMood } from "./modules/tenseAspectMood.ts";
import { generateUsageTrap } from "./modules/usageTraps.ts";
import { generateSpellingOrthography } from "./modules/spellingOrthography.ts";
import { generateMorphologyRoots } from "./modules/morphologyRoots.ts";
import { generateVocabularyNuance } from "./modules/vocabularyNuance.ts";
import { generatePluralsAndCollectives } from "./modules/pluralsCollectives.ts";
import { generateIdiomsAndPhrasals } from "./modules/idiomsPhrasals.ts";
import { generateSpotTheError } from "./modules/spotTheError.ts";
import { generatePunctuationMechanics } from "./modules/punctuationMechanics.ts";
import { generateAnalogy } from "./modules/analogies.ts";
import { generateLiteraryDevice } from "./modules/literaryDevices.ts";
import { generatePrepositionsCollocations } from "./modules/prepositionsCollocations.ts";
import { generateWordClassSyntax } from "./modules/wordClassSyntax.ts";
import { generateSentenceCraft } from "./modules/sentenceCraft.ts";
import { generateEtymologyLoanwords } from "./modules/etymologyLoanwords.ts";

export const MODULE_REGISTRY: Record<EnglishArchetype, EnglishModuleGenerator> = {
   english_grammar: generateGrammarAgreement,
   english_tense: generateTenseAspectMood,
   english_usage_trap: generateUsageTrap,
   english_spelling: generateSpellingOrthography,
   english_roots: generateMorphologyRoots,
   english_vocab: generateVocabularyNuance,
   english_plural: generatePluralsAndCollectives,
   english_idiom: generateIdiomsAndPhrasals,
   english_spot_error: generateSpotTheError,
   english_punctuation: generatePunctuationMechanics,
   english_analogy: generateAnalogy,
   english_literary: generateLiteraryDevice,
   english_preposition: generatePrepositionsCollocations,
   english_word_class: generateWordClassSyntax,
   english_sentence_craft: generateSentenceCraft,
   english_etymology: generateEtymologyLoanwords,
};

const LANGUAGE_WEIGHTS: Record<EnglishArchetype, number> = {
   english_usage_trap: 1.3,
   english_grammar: 1.15,
   english_vocab: 1.2,
   english_spelling: 1.1,
   english_idiom: 1.1,
   english_analogy: 1.05,
   english_roots: 1.0,
   english_tense: 1.0,
   english_spot_error: 1.0,
   english_plural: 0.9,
   english_punctuation: 0.95,
   english_literary: 0.95,
   english_preposition: 1.15,
   english_word_class: 0.95,
   english_sentence_craft: 1.0,
   english_etymology: 0.95,
};

const FUNDAMENTALS_WEIGHTS: Record<EnglishArchetype, number> = {
   english_grammar: 1.45,
   english_tense: 1.3,
   english_punctuation: 1.3,
   english_spot_error: 1.25,
   english_preposition: 1.25,
   english_word_class: 1.25,
   english_sentence_craft: 1.15,
   english_plural: 1.05,
   english_literary: 1.15,
   english_roots: 1.0,
   english_usage_trap: 1.0,
   english_spelling: 0.85,
   english_idiom: 0.6,
   english_vocab: 0.55,
   english_analogy: 0.5,
   english_etymology: 0.6,
};

/** Hard limits enforcing strict 10-second QuizUp scannability on mobile screens. */
export const MAX_PROMPT_CHARS = 145;
export const MAX_CHOICE_CHARS = 44;

/**
 * Maps player ELO difficulty (1-5) + 0-based round index to a 7-round QuizUp pacing arc:
 * - Rounds 1-2: warm-up (target - 1)
 * - Rounds 3-5: core challenge (target)
 * - Round 6: stretch (target + 1)
 * - Round 7 (Double Points): showdown (target + 1)
 * For Marathon (>7 rounds), repeats the 7-round wave per game slice.
 */
export function computeRoundTier(
   targetDifficulty: number | undefined,
   roundIndex: number | undefined,
): DifficultyTier {
   const base = clampTier(targetDifficulty);
   if (typeof roundIndex !== "number" || roundIndex < 0) {
      return base;
   }
   const posInGame = roundIndex % 7;
   if (posInGame <= 1) return clampTier(base - 1);
   if (posInGame <= 4) return base;
   return clampTier(base + 1);
}

function getWeightsForCategory(
   category?: string,
   weakArchetypes?: readonly string[],
): Record<EnglishArchetype, number> {
   const base = category === "english_fundamentals" ? FUNDAMENTALS_WEIGHTS : LANGUAGE_WEIGHTS;
   if (!weakArchetypes || weakArchetypes.length === 0) return base;
   const weakSet = new Set(weakArchetypes);
   const boosted: Record<EnglishArchetype, number> = { ...base };
   for (const a of ALL_ENGLISH_ARCHETYPES) {
      if (weakSet.has(a)) {
         boosted[a] = Number((base[a] * 1.25).toFixed(3));
      }
   }
   return boosted;
}

function weightedPickArchetype(
   candidates: readonly EnglishArchetype[],
   weights: Record<EnglishArchetype, number>,
   rng: () => number,
): EnglishArchetype {
   const total = candidates.reduce((acc, a) => acc + (weights[a] ?? 1), 0);
   let roll = rng() * total;
   for (const a of candidates) {
      roll -= weights[a] ?? 1;
      if (roll <= 0) return a;
   }
   return candidates[candidates.length - 1];
}

export function selectNextArchetype(
   context: EnglishMatchContext,
   rng: () => number,
   failedInRound?: ReadonlySet<EnglishArchetype>,
): EnglishArchetype {
   const weights = getWeightsForCategory(context.category, context.weakArchetypes);
   const usedSet = new Set<string>(
      Array.isArray(context.usedArchetypes)
         ? context.usedArchetypes
         : context.usedArchetypes
           ? Array.from(context.usedArchetypes)
           : [],
   );
   const last = context.lastArchetype ?? null;
   const isShowdownRound =
      typeof context.roundIndex === "number" && context.roundIndex % 7 === 6;

   const notFailed = (a: EnglishArchetype) => !failedInRound || !failedInRound.has(a);

   // 1. On Round 7 (Double Points), prioritize unused high-drama showdown archetypes
   if (isShowdownRound) {
      const freshShowdown = SHOWDOWN_ARCHETYPES.filter(
         (a) => !usedSet.has(a) && a !== last && notFailed(a),
      );
      if (freshShowdown.length > 0) {
         return weightedPickArchetype(freshShowdown, weights, rng);
      }
   }

   // 2. Unused archetypes in the current 7-round slice (not equal to last)
   const fresh = ALL_ENGLISH_ARCHETYPES.filter(
      (a) => !usedSet.has(a) && a !== last && notFailed(a),
   );
   if (fresh.length > 0) {
      return weightedPickArchetype(fresh, weights, rng);
   }

   // 3. Any archetype different from the immediately preceding round
   const notConsecutive = ALL_ENGLISH_ARCHETYPES.filter((a) => a !== last && notFailed(a));
   if (notConsecutive.length > 0) {
      return weightedPickArchetype(notConsecutive, weights, rng);
   }

   return weightedPickArchetype(ALL_ENGLISH_ARCHETYPES, weights, rng);
}

function hasAnswerLeak(prompt: string, answer: string): boolean {
   const trimmedAns = answer.trim();
   // Only check standalone word answers of 3+ alphanumeric chars
   if (trimmedAns.length < 3 || /\s/.test(trimmedAns)) return false;
   const plainPrompt = prompt.replace(/\*\*/g, "");
   const escaped = trimmedAns.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
   const rx = new RegExp(`\\b${escaped}\\b`, "i");
   return rx.test(plainPrompt);
}

/**
 * Enforces QuizUp quality invariants on every generated question before delivery.
 */
export function validateAndFinalizeQuestion(
   raw: RawEnglishCandidate | null,
   rng: () => number,
): EnglishProceduralQuestion | null {
   if (!raw) return null;

   const prompt = raw.prompt.trim();
   const answer = raw.answer.trim();
   const explanation = raw.explanation.trim();

   if (!prompt || !answer || !explanation) return null;
   if (prompt.length > MAX_PROMPT_CHARS) return null;

   if (!raw.allowAnswerInPrompt && hasAnswerLeak(prompt, answer)) {
      return null;
   }

   const norm = (s: string) => (raw.preserveCase ? s.trim() : s.trim().toLowerCase());
   const seen = new Set<string>([norm(answer)]);
   const cleanDistractors: string[] = [];

   for (const d of raw.distractors) {
      const cleaned = String(d ?? "").trim();
      if (!cleaned || cleaned.length > MAX_CHOICE_CHARS) continue;
      const key = norm(cleaned);
      if (seen.has(key)) continue;
      seen.add(key);
      cleanDistractors.push(cleaned);
      if (cleanDistractors.length === 3) break;
   }

   if (cleanDistractors.length < 3 || answer.length > MAX_CHOICE_CHARS) {
      return null;
   }

   const choices = shuffle([answer, ...cleanDistractors], rng);

   const finalized: EnglishProceduralQuestion = {
      type: raw.type,
      prompt,
      choices,
      answer,
      explanation,
      difficulty: raw.difficulty,
      conceptKey: raw.conceptKey,
   };

   if (raw.subPrompt && raw.subPrompt.trim()) {
      finalized.subPrompt = raw.subPrompt.trim();
   }
   if (raw.preserveCase) {
      finalized.preserveCase = true;
   }

   return finalized;
}

/**
 * Generates one QuizUp-grade procedural English question, respecting ELO difficulty,
 * round pacing, archetype diversity, and cross-match / intra-match novelty exclusions.
 */
export function generateProceduralEnglishQuestion(
   rng: () => number,
   context: EnglishMatchContext = {},
): EnglishProceduralQuestion {
   const tier = computeRoundTier(context.targetDifficulty, context.roundIndex);
   const combinedExcludedConcepts = new Set<string>();
   if (context.usedConceptKeys) {
      for (const k of context.usedConceptKeys) combinedExcludedConcepts.add(k);
   }
   if (context.excludeConceptKeys) {
      for (const k of context.excludeConceptKeys) combinedExcludedConcepts.add(k);
   }
   const excludePrompts = context.excludePrompts ?? new Set<string>();
   const failedArchetypes = new Set<EnglishArchetype>();

   // Pass 1: Strict novelty (avoid recently played prompts & used concepts)
   for (let attempt = 0; attempt < 18; attempt++) {
      const archetype = selectNextArchetype(context, rng, failedArchetypes);
      const generator = MODULE_REGISTRY[archetype];
      const candidate = generator(tier, rng, combinedExcludedConcepts);
      const finalized = validateAndFinalizeQuestion(candidate, rng);

      if (!finalized) {
         failedArchetypes.add(archetype);
         continue;
      }

      const pKey = normalizePromptKey(finalized.prompt);
      if (excludePrompts.has(pKey)) {
         combinedExcludedConcepts.add(finalized.conceptKey);
         continue;
      }

      return finalized;
   }

   // Pass 2: Relax cross-match prompt exclusion while still keeping match-local uniqueness
   const matchOnlyExcluded = new Set<string>(context.usedConceptKeys ?? []);
   for (let attempt = 0; attempt < 12; attempt++) {
      const archetype = selectNextArchetype(context, rng);
      const candidate = MODULE_REGISTRY[archetype](tier, rng, matchOnlyExcluded);
      const finalized = validateAndFinalizeQuestion(candidate, rng);
      if (finalized) return finalized;
   }

   // Pass 3: Guaranteed deterministic safety net
   const fallback = validateAndFinalizeQuestion(
      generateUsageTrap(tier, rng, new Set()),
      rng,
   );
   if (fallback) return fallback;

   return {
      type: "english_usage_trap",
      prompt: 'Choose the right word:\n"Poor sleep can seriously ___ your focus."',
      choices: shuffle(["affect", "effect", "infect", "defect"], rng),
      answer: "affect",
      explanation: 'Memory hook: Affect = Action (verb to influence); Effect = End result (noun).',
      difficulty: 2,
      conceptKey: "usage:affect_verb",
   };
}

export interface GenerateEnglishMatchOptions {
   targetDifficulty?: number;
   category?: string;
   excludePrompts?: readonly string[];
   excludeConceptKeys?: readonly string[];
   weakArchetypes?: readonly string[];
}

/**
 * Generates a cohesive multi-round English match (7 standard rounds or up to 70 Marathon rounds)
 * with guaranteed 7-round pacing waves, non-repeating archetypes, and concept deduplication.
 */
export function generateEnglishMatch(
   seed: string,
   count = 7,
   options: GenerateEnglishMatchOptions = {},
): EnglishProceduralQuestion[] {
   const totalRounds = Math.max(1, Math.min(70, Math.floor(count)));
   const usedConceptKeys = new Set<string>();
   const excludePrompts = new Set<string>(
      (options.excludePrompts ?? []).map((p) => normalizePromptKey(p)).filter(Boolean),
   );
   const excludeConceptKeys = new Set<string>(options.excludeConceptKeys ?? []);
   let sliceUsedArchetypes = new Set<string>();
   let lastArchetype: string | null = null;
   const results: EnglishProceduralQuestion[] = [];

   for (let i = 0; i < totalRounds; i++) {
      if (i > 0 && i % 7 === 0) {
         sliceUsedArchetypes = new Set<string>();
      }
      const roundRng = createSeededRng(`${seed}-en-${i}`);
      const q = generateProceduralEnglishQuestion(roundRng, {
         targetDifficulty: options.targetDifficulty ?? 3,
         roundIndex: i,
         totalRounds,
         category: options.category ?? "english_language",
         usedArchetypes: sliceUsedArchetypes,
         lastArchetype,
         usedConceptKeys,
         excludePrompts,
         excludeConceptKeys,
         weakArchetypes: options.weakArchetypes,
      });

      results.push(q);
      sliceUsedArchetypes.add(q.type);
      lastArchetype = q.type;
      usedConceptKeys.add(q.conceptKey);
      excludePrompts.add(normalizePromptKey(q.prompt));
   }

   return results;
}
