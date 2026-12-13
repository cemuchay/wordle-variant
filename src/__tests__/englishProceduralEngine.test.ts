import { describe, expect, it } from "vitest";
import {
   computeRoundTier,
   generateEnglishMatch,
   generateProceduralEnglishQuestion,
   MAX_CHOICE_CHARS,
   MAX_PROMPT_CHARS,
   MODULE_REGISTRY,
} from "../../supabase/functions/generate-match-questions/english/engine.ts";
import {
   createSeededRng,
   normalizePromptKey,
   REGIONAL_VARIANT_PAIRS,
} from "../../supabase/functions/generate-match-questions/english/distractorUtils.ts";
import {
   ALL_ENGLISH_ARCHETYPES,
   type DifficultyTier,
} from "../../supabase/functions/generate-match-questions/english/types.ts";
import { generateEnglishQuestion } from "../../supabase/functions/generate-match-questions/english.ts";
import { QUESTION_TEMPLATES } from "../../supabase/functions/generate-match-questions/templates.ts";
import { QUESTION_DURATION } from "../constants/wordup";
import {
   formatQuestionTypeBadge,
   shouldPreserveChoiceCase,
} from "../wordup/shared/questionDisplay";
import { generateWordUpQuestions } from "../utils/wordupQuestionGenerator/orchestrator";

describe("QuizUp-level Procedural English Engine", () => {
   it("produces deterministic output for the same seed and context", () => {
      const a = generateEnglishMatch("deterministic-seed-42", 7, { targetDifficulty: 3 });
      const b = generateEnglishMatch("deterministic-seed-42", 7, { targetDifficulty: 3 });
      expect(a).toEqual(b);
   });

   it("covers all 16 distinct English archetypes across repeated matches", () => {
      expect(ALL_ENGLISH_ARCHETYPES).toHaveLength(16);
      const seenTypes = new Set<string>();
      for (let m = 0; m < 80; m++) {
         const match = generateEnglishMatch(`coverage-${m}`, 7, {
            targetDifficulty: ((m % 5) + 1) as DifficultyTier,
         });
         for (const q of match) {
            seenTypes.add(q.type);
         }
      }
      for (const archetype of ALL_ENGLISH_ARCHETYPES) {
         expect(seenTypes.has(archetype)).toBe(true);
      }
   });

   it("passes 5,000-question fuzz audit across all 5 ELO tiers and Marathon mode", () => {
      const tiers: DifficultyTier[] = [1, 2, 3, 4, 5];
      let totalQuestions = 0;

      for (const tier of tiers) {
         for (let m = 0; m < 120; m++) {
            const match = generateEnglishMatch(`fuzz-t${tier}-m${m}`, 7, {
               targetDifficulty: tier,
               category: m % 5 === 0 ? "english_fundamentals" : "english_language",
            });
            expect(match).toHaveLength(7);

            const matchArchetypes = new Set<string>();
            const matchConcepts = new Set<string>();

            for (let r = 0; r < match.length; r++) {
               const q = match[r];
               totalQuestions++;

               // Structural integrity
               expect(q.prompt.trim().length).toBeGreaterThan(5);
               expect(q.explanation.trim().length).toBeGreaterThan(10);
               expect(q.choices).toHaveLength(4);
               expect(q.choices).toContain(q.answer);

               // Uniqueness of choices
               const normChoices = q.choices.map((c) =>
                  q.preserveCase ? c.trim() : c.trim().toLowerCase(),
               );
               expect(new Set(normChoices).size).toBe(4);

               // Strict 10-second scannability budget
               expect(q.prompt.length).toBeLessThanOrEqual(MAX_PROMPT_CHARS);
               for (const c of q.choices) {
                  expect(c.length).toBeLessThanOrEqual(MAX_CHOICE_CHARS);
               }

               // Zero consecutive archetype repeats & 7 unique archetypes per 7-round match
               if (r > 0) {
                  expect(q.type).not.toBe(match[r - 1].type);
               }
               expect(matchArchetypes.has(q.type)).toBe(false);
               matchArchetypes.add(q.type);

               // Zero duplicate concepts within a match
               expect(matchConcepts.has(q.conceptKey)).toBe(false);
               matchConcepts.add(q.conceptKey);
            }
         }
      }

      // Marathon mode (70 rounds = 10 consecutive 7-round games)
      for (let run = 0; run < 15; run++) {
         const marathon = generateEnglishMatch(`marathon-${run}`, 70, {
            targetDifficulty: ((run % 5) + 1) as DifficultyTier,
         });
         expect(marathon).toHaveLength(70);
         for (let i = 0; i < marathon.length; i++) {
            totalQuestions++;
            expect(marathon[i].choices).toHaveLength(4);
            expect(marathon[i].choices).toContain(marathon[i].answer);
            if (i > 0) {
               expect(marathon[i].type).not.toBe(marathon[i - 1].type);
            }
         }
      }

      expect(totalQuestions).toBeGreaterThanOrEqual(5000);
   }, 25000);

   it("scales average difficulty monotonically from Tier 1 (Bronze) to Tier 5 (Master)", () => {
      const avgByTier: number[] = [];
      for (const tier of [1, 2, 3, 4, 5] as DifficultyTier[]) {
         let sum = 0;
         let count = 0;
         for (let m = 0; m < 80; m++) {
            const match = generateEnglishMatch(`mono-t${tier}-m${m}`, 7, {
               targetDifficulty: tier,
            });
            for (const q of match) {
               sum += q.difficulty;
               count++;
            }
         }
         avgByTier.push(sum / count);
      }

      for (let i = 1; i < avgByTier.length; i++) {
         expect(avgByTier[i]).toBeGreaterThan(avgByTier[i - 1]);
      }
      // Verify 7-round pacing arc: R1 warm-up <= R3 core <= R7 Double Points
      expect(computeRoundTier(3, 0)).toBe(2);
      expect(computeRoundTier(3, 2)).toBe(3);
      expect(computeRoundTier(3, 6)).toBe(4);
   });

   it("avoids cross-match repetition when excludePrompts is passed", () => {
      const match1 = generateEnglishMatch("novelty-seed-1", 7, { targetDifficulty: 3 });
      const prompts1 = match1.map((q) => normalizePromptKey(q.prompt));

      const match2 = generateEnglishMatch("novelty-seed-1", 7, {
         targetDifficulty: 3,
         excludePrompts: prompts1,
      });
      const prompts2 = match2.map((q) => normalizePromptKey(q.prompt));

      for (const p of prompts2) {
         expect(prompts1).not.toContain(p);
      }
   });

   it("stays dialect-neutral on spelling questions (no US/UK variant traps)", () => {
      const spellingGen = MODULE_REGISTRY.english_spelling;
      for (const tier of [1, 2, 3, 4, 5] as DifficultyTier[]) {
         for (let i = 0; i < 60; i++) {
            const rng = createSeededRng(`spell-neutral-${tier}-${i}`);
            const raw = spellingGen(tier, rng, new Set());
            expect(raw).not.toBeNull();
            if (!raw) continue;
            const allOptions = [raw.answer, ...raw.distractors];
            for (const opt of allOptions) {
               expect(REGIONAL_VARIANT_PAIRS.has(opt.toLowerCase())).toBe(false);
            }
         }
      }
   });

   it("eliminates all legacy bugs (tense clash, cactuses trap, missing template answerKeys)", () => {
      // 1. Regression check on procedural grammar & plurals
      for (let i = 0; i < 200; i++) {
         const rng = createSeededRng(`reg-${i}`);
         const q = generateProceduralEnglishQuestion(rng, {
            targetDifficulty: ((i % 5) + 1) as DifficultyTier,
            roundIndex: i % 7,
         });
         // Never generate the old broken "is ... yesterday" clash
         expect(
            q.prompt.includes("yesterday") && q.answer.toLowerCase() === "is",
         ).toBe(false);
         // Never mark "cactuses" as a wrong plural
         expect(q.choices.map((c) => c.toLowerCase())).not.toContain("cactuses");
      }

      // 2. Regression check on templates.ts English definitions
      const englishTemplates = QUESTION_TEMPLATES.filter((t) => t.category === "english_language");
      // No duplicate IDs
      const templateIds = englishTemplates.map((t) => t.id);
      expect(new Set(templateIds).size).toBe(templateIds.length);

      // Value-answering templates MUST declare answerKey
      const mustHaveAnswerKey = [
         "lang_antonym",
         "lang_synonym",
         "lang_part_of_speech",
         "lang_origin",
         "lang_idiom_meaning",
         "lang_confusion_reason",
         "lang_plural_form",
         "lang_derived_form",
      ];
      for (const id of mustHaveAnswerKey) {
         const tmpl = englishTemplates.find((t) => t.id === id);
         expect(tmpl).toBeDefined();
         expect(tmpl?.answerKey).toBeTruthy();
      }

      // lang_definition must never leak {label} in any prompt
      const defTmpl = englishTemplates.find((t) => t.id === "lang_definition");
      expect(defTmpl).toBeDefined();
      for (const p of defTmpl?.prompts ?? []) {
         expect(p).not.toContain("{label}");
      }
   });

   it("supports backward-compatible generateEnglishQuestion facade", () => {
      const rng = createSeededRng("facade-test");
      const q = generateEnglishQuestion("facade-test", null, [], rng, 0, 1.0, {
         targetDifficulty: 4,
         roundIndex: 6,
      });
      expect(q).not.toBeNull();
      expect(q?.choices).toHaveLength(4);
      expect(q?.choices).toContain(q?.answer);
   });

   it("integrates strict 10s timers, clean UI badges, case preservation, and offline fallback", async () => {
      // Strict 10-second duration on all 12 English archetypes
      for (const archetype of ALL_ENGLISH_ARCHETYPES) {
         expect(QUESTION_DURATION[archetype]).toBe(10);
         const badge = formatQuestionTypeBadge(archetype);
         expect(badge).not.toContain("_");
         expect(badge.length).toBeGreaterThan(2);
      }

      // Fallback replaces ALL underscores
      expect(formatQuestionTypeBadge("odd_one_out")).toBe("odd one out");

      // Case preservation for English & punctuation, uppercase preserved for non-English word games
      expect(shouldPreserveChoiceCase({ type: "english_punctuation", preserveCase: true }, "english_language")).toBe(true);
      expect(shouldPreserveChoiceCase({ type: "definition" }, "english_language")).toBe(true);
      expect(shouldPreserveChoiceCase({ type: "anagram" }, "mixed")).toBe(false);

      // Offline fallback serves real procedural English instead of Wordle puzzles
      const fallbackMatch = await generateWordUpQuestions("english_language", 7);
      expect(fallbackMatch).toHaveLength(7);
      for (const q of fallbackMatch) {
         expect(q.type.startsWith("english_")).toBe(true);
         expect(q.choices).toHaveLength(4);
         expect(q.choices).toContain(q.answer);
      }
   });
});
