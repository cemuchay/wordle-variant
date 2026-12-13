export interface WordUpQuestion {
   type:
      | "real_fake"
      | "length"
      | "missing_letter"
      | "reverse_wordle"
      | "definition"
      | "anagram"
      | "anagram_scrambled"
      | "pattern"
      | "math"
      | "odd_one_out"
      | "vowel_drop"
      | "rhyme_match"
      | "letter_count"
      | "word_ladder"
      | "synonym_match"
      | "word_chain"
      | "letter_shift"
      | "compound_break"
      | "word_within"
      | "cryptogram"
      | "category_sort"
      | "letter_add_remove"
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
   prompt: string;
   subPrompt?: string; // Additional context (e.g., target word in reverse Wordle)
   choices: string[];
   answer: string;
   explanation?: string; // Shown after the game to explain why the correct answer is right
   imageUrl?: string; // Optional URL pointing to the Supabase Storage bucket asset
   imageUrls?: string[]; // Optional array of image codes/urls for multi-image questions
   id?: string; // Handcrafted/curated question UUID when applicable
   entityId?: string; // Entity UUID for entity-generated procedural questions
   preserveCase?: boolean; // Keep natural casing on answer buttons (e.g., punctuation/capitalization)
   difficulty?: number; // 1-5 difficulty tier
   conceptKey?: string; // Procedural concept identifier for novelty control
}

export const getQuestionImageUrl = (path: string): string => {
   const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
   return `${supabaseUrl}/storage/v1/object/public/wordup-questions/${path}`;
};
