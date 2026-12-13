const QUESTION_TYPE_LABELS: Record<string, string> = {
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

/**
 * Formats a question `type` into a clean QuizUp-style round badge label.
 * Replaces all underscores cleanly instead of only the first one.
 */
export function formatQuestionTypeBadge(type?: string | null): string {
   const key = (type || "definition").trim().toLowerCase();
   return QUESTION_TYPE_LABELS[key] ?? key.replace(/_/g, " ");
}

/**
 * Returns a subtle domain accent text class for English archetype badges
 * so players immediately recognize the linguistic gear (Grammar, Usage, Vocab, Rhetoric).
 */
export function getQuestionBadgeToneClass(type?: string | null): string {
   const key = (type || "").trim().toLowerCase();
   if (GRAMMAR_TYPES.has(key)) return "text-emerald-400";
   if (USAGE_EDITING_TYPES.has(key)) return "text-amber-400";
   if (VOCAB_WORD_TYPES.has(key)) return "text-sky-400";
   if (EXPRESSION_TYPES.has(key)) return "text-violet-400";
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
 * Determines whether answer choices should preserve natural letter casing
 * rather than being forced to CSS `uppercase`.
 * Essential for English punctuation, capitalization, spelling, and grammar questions.
 */
export function shouldPreserveChoiceCase(
   question?: { type?: string; preserveCase?: boolean } | null,
   category?: string | null,
): boolean {
   if (question?.preserveCase) return true;
   return isEnglishQuestion(question, category);
}
