import type { WordUpQuestion } from "./types";
import { generateMathQuestion } from "./generators/math";
import { generateOddOneOutQuestion } from "./generators/oddOneOut";
import {
   generateRealFake,
   generateLengthQuestion,
   generateMissingLetter,
   generateReverseWordle,
   generateDefinitionQuestion,
   generateAnagram,
   generateAnagramScrambled,
   generatePatternQuestion,
   generateVowelDrop,
   generateRhymeMatch,
   generateLetterCount,
   generateWordLadder,
   generateSynonymMatch,
   generateWordChain,
   generateLetterShift,
   generateCompoundBreak,
   generateWordWithin,
   generateCryptogram,
   generateCategorySort,
   generateLetterAddRemove,
} from "./generators/newTypes";

const ALLOWED_LENGTHS_DEFAULT = [3, 4, 5, 6, 7, 8, 9, 10];

const resolveAllowedLengths = (category: string): number[] => {
   switch (category) {
      case "3_letters":
         return [3];
      case "4_letters":
         return [4];
      case "5_letters":
         return [5];
      case "6_letters":
         return [6];
      case "7_plus":
         return [7, 8, 9, 10];
      case "reverse_wordle":
         return [3, 4, 5];
      default:
         return ALLOWED_LENGTHS_DEFAULT;
   }
};

const getTypeByWeight = (
   isSpecificType: boolean,
   category: string,
): WordUpQuestion["type"] => {
   if (isSpecificType) {
      return category as WordUpQuestion["type"];
   }
   const typeWeights: { type: WordUpQuestion["type"]; weight: number }[] = [
      { type: "anagram", weight: 0.6 },
      { type: "anagram_scrambled", weight: 0.5 },
      { type: "real_fake", weight: 0.9 },
      { type: "pattern", weight: 0.9 },
      { type: "length", weight: 1.0 },
      { type: "missing_letter", weight: 1.0 },
      { type: "reverse_wordle", weight: 0.5 },
      { type: "definition", weight: 1.0 },
      { type: "math", weight: 0 },
      { type: "odd_one_out", weight: 0.8 },
      { type: "vowel_drop", weight: 0.8 },
      { type: "rhyme_match", weight: 0.8 },
      { type: "letter_count", weight: 0.5 },
      { type: "word_ladder", weight: 0.8 },
      { type: "synonym_match", weight: 0.8 },
      { type: "word_chain", weight: 0.8 },
      { type: "letter_shift", weight: 0 },
      { type: "compound_break", weight: 0.7 },
      { type: "word_within", weight: 0.5 },
      { type: "cryptogram", weight: 0.7 },
      { type: "category_sort", weight: 0.1 },
      { type: "letter_add_remove", weight: 0.7 },
   ];
   const totalWeight = typeWeights.reduce((sum, item) => sum + item.weight, 0);
   let randomVal = Math.random() * totalWeight;
   for (const item of typeWeights) {
      if (randomVal < item.weight) return item.type;
      randomVal -= item.weight;
   }
   return "anagram";
};

const TYPE_GENERATORS: Record<
   string,
   (allowedLengths: number[]) => WordUpQuestion | Promise<WordUpQuestion>
> = {
   real_fake: (a) => generateRealFake(a),
   length: (a) => generateLengthQuestion(a),
   missing_letter: (a) => generateMissingLetter(a),
   reverse_wordle: (a) => generateReverseWordle(a),
   definition: () => generateDefinitionQuestion(),
   anagram: (a) => generateAnagram(a),
   anagram_scrambled: (a) => generateAnagramScrambled(a),
   pattern: (a) => generatePatternQuestion(a),
   math: () => generateMathQuestion(),
   odd_one_out: (a) => generateOddOneOutQuestion(a),
   vowel_drop: (a) => generateVowelDrop(a),
   rhyme_match: (a) => generateRhymeMatch(a),
   letter_count: (a) => generateLetterCount(a),
   word_ladder: (a) => generateWordLadder(a),
   synonym_match: () => generateSynonymMatch(),
   word_chain: (a) => generateWordChain(a),
   letter_shift: (a) => generateLetterShift(a),
   compound_break: () => generateCompoundBreak(),
   word_within: (a) => generateWordWithin(a),
   cryptogram: (a) => generateCryptogram(a),
   category_sort: () => generateCategorySort(),
   letter_add_remove: (a) => generateLetterAddRemove(a),
};

const shuffleChoices = (q: WordUpQuestion): WordUpQuestion => ({
   ...q,
   choices: [...q.choices].sort(() => Math.random() - 0.5),
});

import { loadWordLists } from "../../data/words";

export const generateWordUpQuestions = async (
   category: string,
   count: number = 7,
): Promise<WordUpQuestion[]> => {
   if (category === "english_language" || category === "english_fundamentals") {
      const [{ generateEnglishMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/english/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      const excludePrompts = getRecentPrompts(category);
      const excludeConceptKeys = getRecentConceptKeys(category);
      return generateEnglishMatch(seed, count, {
         category,
         targetDifficulty: 3,
         excludePrompts,
         excludeConceptKeys,
      });
   }

   if (
      category === "maths" ||
      category === "advanced_maths" ||
      category === "math_fundamentals" ||
      category === "mental_math_blitz"
   ) {
      const [{ generateMathMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/maths/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      const excludePrompts = getRecentPrompts(category);
      const excludeConceptKeys = getRecentConceptKeys(category);
      return generateMathMatch(seed, count, {
         category,
         targetDifficulty: 3,
         excludePrompts,
         excludeConceptKeys,
      });
   }

   if (category === "chemistry" || category === "element_arena" || category === "periodic_table") {
      const [{ generateChemistryMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/chemistry/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateChemistryMatch(seed, count, {
         category: "chemistry",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "physics") {
      const [{ generatePhysicsMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/physics/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generatePhysicsMatch(seed, count, {
         category: "physics",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "logos") {
      const [{ generateLogoMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/logos/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateLogoMatch(seed, count, {
         category: "logos",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "computers") {
      const [{ generateComputerScienceMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/computers/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateComputerScienceMatch(seed, count, {
         category: "computers",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "mythology") {
      const [{ generateMythologyMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/mythology/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateMythologyMatch(seed, count, {
         category: "mythology",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "anatomy") {
      const [{ generateAnatomyMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/anatomy/engine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateAnatomyMatch(seed, count, {
         category: "anatomy",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "country_shapes") {
      const [{ generateCountryShapeMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/countryShapesEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateCountryShapeMatch(seed, count, {
         category: "country_shapes",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "signs_symbols") {
      const [{ generateSignMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/signsEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateSignMatch(seed, count, {
         category: "signs_symbols",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "emoji_blitz") {
      const [{ generateEmojiBlitzMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/emojiBlitzEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateEmojiBlitzMatch(seed, count, {
         category: "emoji_blitz",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "color_eye") {
      const [{ generateColorEyeMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/colorEyeEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateColorEyeMatch(seed, count, {
         category: "color_eye",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "football_kits") {
      const [{ generateFootballKitMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/footballKitsEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateFootballKitMatch(seed, count, {
         category: "football_kits",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "landmarks") {
      const [{ generateLandmarkMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/landmarksEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateLandmarkMatch(seed, count, {
         category: "landmarks",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   if (category === "animals") {
      const [{ generateAnimalMatch }, { getRecentPrompts, getRecentConceptKeys }] = await Promise.all([
         import("../../../supabase/functions/generate-match-questions/visual/animalsEngine.ts"),
         import("../../wordup/shared/recentQuestions"),
      ]);
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateAnimalMatch(seed, count, {
         category: "animals",
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      });
   }

   const { isRetentionSuiteCategory, generateRetentionSuiteMatch } = await import(
      "../../../supabase/functions/generate-match-questions/retentionSuite.ts"
   );
   if (isRetentionSuiteCategory(category)) {
      const { getRecentPrompts, getRecentConceptKeys } = await import("../../wordup/shared/recentQuestions");
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2)}-${category}`;
      return generateRetentionSuiteMatch(category, seed, count, {
         category,
         targetDifficulty: 3,
         excludePrompts: new Set(getRecentPrompts(category)),
         excludeConceptKeys: new Set(getRecentConceptKeys(category)),
      }) as WordUpQuestion[];
   }

   const specificTypes: WordUpQuestion["type"][] = [
      "real_fake",
      "length",
      "missing_letter",
      "reverse_wordle",
      "definition",
      "anagram",
      "anagram_scrambled",
      "pattern",
      "math",
      "odd_one_out",
      "vowel_drop",
      "rhyme_match",
      "letter_count",
      "word_ladder",
      "synonym_match",
      "word_chain",
      "letter_shift",
      "compound_break",
      "word_within",
      "cryptogram",
      "category_sort",
      "letter_add_remove",
   ];
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   const isSpecificType = specificTypes.includes(category as any);
   const allowedLengths = resolveAllowedLengths(category);

   // Pre-warm in-memory word list caches for all allowed lengths
   await Promise.all(allowedLengths.map((len) => loadWordLists(len)));

   const questions: WordUpQuestion[] = [];

   for (let i = 0; i < count; i++) {
      // Yield control to browser event loop every 5 items to keep UI fluid during large batches
      if (i > 0 && i % 5 === 0) {
         await new Promise((r) => setTimeout(r, 0));
      }

      let type: WordUpQuestion["type"];
      let attempts = 0;
      do {
         type = getTypeByWeight(isSpecificType, category);
         attempts++;
      } while (i > 0 && type === questions[i - 1].type && attempts < 10);

      const generator = TYPE_GENERATORS[type];
      if (!generator) continue;

      const question = await generator(allowedLengths);
      questions.push(shuffleChoices(question));
   }

   return questions;
};
