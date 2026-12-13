export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export type EnglishArchetype =
   | "english_grammar"
   | "english_tense"
   | "english_usage_trap"
   | "english_spelling"
   | "english_roots"
   | "english_vocab"
   | "english_plural"
   | "english_idiom"
   | "english_spot_error"
   | "english_punctuation"
   | "english_analogy"
   | "english_literary"
   | "english_preposition"
   | "english_word_class"
   | "english_sentence_craft"
   | "english_etymology";

export const ALL_ENGLISH_ARCHETYPES: readonly EnglishArchetype[] = [
   "english_grammar",
   "english_tense",
   "english_usage_trap",
   "english_spelling",
   "english_roots",
   "english_vocab",
   "english_plural",
   "english_idiom",
   "english_spot_error",
   "english_punctuation",
   "english_analogy",
   "english_literary",
   "english_preposition",
   "english_word_class",
   "english_sentence_craft",
   "english_etymology",
] as const;

export const SHOWDOWN_ARCHETYPES: readonly EnglishArchetype[] = [
   "english_usage_trap",
   "english_analogy",
   "english_roots",
   "english_spot_error",
   "english_literary",
   "english_spelling",
   "english_idiom",
   "english_preposition",
   "english_sentence_craft",
   "english_etymology",
] as const;

export interface EnglishProceduralQuestion {
   type: EnglishArchetype;
   prompt: string;
   choices: string[];
   answer: string;
   explanation: string;
   subPrompt?: string;
   preserveCase?: boolean;
   difficulty: DifficultyTier;
   conceptKey: string;
}

export interface RawEnglishCandidate {
   type: EnglishArchetype;
   prompt: string;
   answer: string;
   distractors: string[];
   explanation: string;
   subPrompt?: string;
   preserveCase?: boolean;
   difficulty: DifficultyTier;
   conceptKey: string;
   /** True when the prompt intentionally quotes the target word (e.g., error spotting). */
   allowAnswerInPrompt?: boolean;
}

export interface EnglishMatchContext {
   /** 1 (Bronze) through 5 (Master), computed from player ELO */
   targetDifficulty?: number;
   /** 0-based round index inside the match */
   roundIndex?: number;
   /** Total rounds in match (7 standard, up to 70 marathon) */
   totalRounds?: number;
   /** Category slug ("english_language" | "english_fundamentals") */
   category?: string;
   /** Archetypes already used in the current 7-round game slice */
   usedArchetypes?: Set<string> | string[];
   /** Immediately preceding archetype to prevent consecutive repeats */
   lastArchetype?: string | null;
   /** Concept keys already used in this match */
   usedConceptKeys?: Set<string>;
   /** Normalized prompt keys from recent matches to skip */
   excludePrompts?: ReadonlySet<string>;
   /** Concept keys from recent matches to skip */
   excludeConceptKeys?: ReadonlySet<string>;
   /** Weak archetypes gently boosted (+25%) in solo/bot matches only (never PvP) */
   weakArchetypes?: readonly string[];
}

export type EnglishModuleGenerator = (
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
) => RawEnglishCandidate | null;
