import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
   generateEnglishMatch,
   MAX_CHOICE_CHARS,
   MAX_PROMPT_CHARS,
} from "../../supabase/functions/generate-match-questions/english/engine.ts";
import {
   ALL_ENGLISH_ARCHETYPES,
   type DifficultyTier,
} from "../../supabase/functions/generate-match-questions/english/types.ts";
import { QUESTION_DURATION } from "../constants/wordup";
import {
   formatQuestionTypeBadge,
   getQuestionBadgeToneClass,
   isEnglishQuestion,
} from "../wordup/shared/questionDisplay";
import EnglishPromptRenderer from "../wordup/shared/EnglishPromptRenderer";
import { safeLocalStorage } from "../utils/storage";
import {
   addRecentConceptKeys,
   extractConceptKeys,
   getRecentConceptKeys,
   MAX_RECENT_CONCEPTS,
   RECENT_CONCEPTS_PREFIX,
} from "../wordup/shared/recentQuestions";

// Mock supabase client before importing englishMasteryService so tests run purely offline
vi.mock("../lib/supabaseClient", () => ({
   supabase: {
      auth: {
         getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      },
      rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
      from: vi.fn(() => ({
         select: vi.fn().mockReturnThis(),
         eq: vi.fn().mockReturnThis(),
         order: vi.fn().mockReturnThis(),
         limit: vi.fn().mockResolvedValue({ data: [], error: null }),
         upsert: vi.fn().mockResolvedValue({ error: null }),
         delete: vi.fn().mockReturnThis(),
      })),
   },
}));

import {
   buildEnglishRuleKey,
   computeEnglishMasterySummary,
   computeMatchDomainBreakdown,
   ENGLISH_SAVED_RULES_KEY,
   ENGLISH_SKILL_STATS_KEY,
   getEnglishRankTitle,
   getWeakEnglishArchetypes,
   loadLocalSavedRules,
   recordEnglishMatchPerformance,
   removeSavedEnglishRule,
   toggleSavedEnglishRule,
} from "../wordup/shared/englishMasteryService";

const DIALECT_DRIFT_REGEX =
   /\b(color|colour|colors|colours|favor|favour|favorite|favourite|center|centre|traveled|travelled|traveling|travelling|harbor|harbour|labor|labour|theater|theatre|neighbor|neighbour|behavior|behaviour|clamor|clamour|meager|meagre|rancor|rancour|scrutinize|scrutinise|skeptical|sceptical|somber|sombre|penalize|penalise|criticize|criticise|realize|realise|organize|organise|analyze|analyse|defense|defence|programme|catalogue|nominalization|nominalisation)\b/i;

describe("English Language V2 Editorial Audit & Feature Suite", () => {
   beforeEach(() => {
      safeLocalStorage.clear();
   });

   it("enforces strict dialect neutrality across all 16 modules (10,000-question audit)", () => {
      let audited = 0;
      const violations: string[] = [];
      const tiers: DifficultyTier[] = [1, 2, 3, 4, 5];

      for (const tier of tiers) {
         for (let m = 0; m < 290; m++) {
            const match = generateEnglishMatch(`v2-audit-t${tier}-m${m}`, 7, {
               targetDifficulty: tier,
               category: m % 4 === 0 ? "english_fundamentals" : "english_language",
            });
            if (match.length !== 7) {
               violations.push(`Wrong match length ${match.length} for t${tier}-m${m}`);
            }

            for (const q of match) {
               audited++;
               if (q.prompt.length > MAX_PROMPT_CHARS) {
                  violations.push(`Prompt too long (${q.prompt.length}) on ${q.conceptKey}`);
               }
               if (q.choices.length !== 4 || !q.choices.includes(q.answer)) {
                  violations.push(`Invalid choices on ${q.conceptKey}`);
               }
               if (q.explanation.trim().length <= 10) {
                  violations.push(`Short explanation on ${q.conceptKey}`);
               }

               // Zero US/UK dialect divergence traps in prompts, choices, or explanations
               if (DIALECT_DRIFT_REGEX.test(q.prompt)) {
                  violations.push(`Dialect drift in prompt (${q.conceptKey}): ${q.prompt}`);
               }
               for (const c of q.choices) {
                  if (c.length > MAX_CHOICE_CHARS) {
                     violations.push(`Choice too long (${c.length}) on ${q.conceptKey}: ${c}`);
                  }
                  if (DIALECT_DRIFT_REGEX.test(c)) {
                     violations.push(`Dialect drift in choice (${q.conceptKey}): ${c}`);
                  }
               }
               if (DIALECT_DRIFT_REGEX.test(q.explanation)) {
                  violations.push(`Dialect drift in explanation (${q.conceptKey}): ${q.explanation}`);
               }

               // Anti-tell length symmetry guard on multi-word options (prevent "longest choice is always right")
               const distractors = q.choices.filter((c) => c !== q.answer);
               const avgDistractorLen =
                  distractors.reduce((acc, d) => acc + d.length, 0) / Math.max(1, distractors.length);
               if (q.answer.length >= 24 && q.answer.length / Math.max(1, avgDistractorLen) >= 2.6) {
                  violations.push(
                     `Length-tell outlier on ${q.conceptKey}: answer="${q.answer}" vs distractors=${JSON.stringify(distractors)}`,
                  );
               }
            }
         }
      }

      expect(violations).toEqual([]);
      expect(audited).toBeGreaterThanOrEqual(10000);
   }, 30000);

   it("guarantees ZERO concept repeats across full 70-round Marathons at every ELO tier (1-5)", () => {
      for (const tier of [1, 2, 3, 4, 5] as DifficultyTier[]) {
         for (let run = 0; run < 3; run++) {
            const marathon = generateEnglishMatch(`v2-marathon-t${tier}-r${run}`, 70, {
               targetDifficulty: tier,
            });
            expect(marathon).toHaveLength(70);

            const seenConcepts = new Set<string>();
            const seenArchetypes = new Set<string>();
            for (let i = 0; i < marathon.length; i++) {
               const q = marathon[i];
               expect(
                  seenConcepts.has(q.conceptKey),
                  `Duplicate conceptKey "${q.conceptKey}" at round ${i} in T${tier} Marathon`,
               ).toBe(false);
               seenConcepts.add(q.conceptKey);
               seenArchetypes.add(q.type);
               if (i > 0) {
                  expect(q.type).not.toBe(marathon[i - 1].type);
               }
            }

            // A 70-round Marathon should touch all 16 English archetypes
            expect(seenArchetypes.size).toBe(ALL_ENGLISH_ARCHETYPES.length);
         }
      }
   });

   it("skips recently played conceptKeys across consecutive matches", () => {
      const m1 = generateEnglishMatch("concept-novelty-seed", 7, { targetDifficulty: 3 });
      const concepts1 = m1.map((q) => q.conceptKey);

      const m2 = generateEnglishMatch("concept-novelty-seed", 7, {
         targetDifficulty: 3,
         excludeConceptKeys: concepts1,
      });
      const concepts2 = m2.map((q) => q.conceptKey);

      for (const ck of concepts2) {
         expect(concepts1).not.toContain(ck);
      }
   });

   it("gently boosts weak archetypes when weakArchetypes is passed for solo/bot matches", () => {
      const targets = ["english_preposition", "english_punctuation"] as const;
      let baselineHits = 0;
      let boostedHits = 0;

      for (let m = 0; m < 120; m++) {
         const neutral = generateEnglishMatch(`boost-seed-${m}`, 7, { targetDifficulty: 3 });
         const boosted = generateEnglishMatch(`boost-seed-${m}`, 7, {
            targetDifficulty: 3,
            weakArchetypes: [...targets],
         });
         for (const q of neutral) {
            if (targets.includes(q.type as (typeof targets)[number])) baselineHits++;
         }
         for (const q of boosted) {
            if (targets.includes(q.type as (typeof targets)[number])) boostedHits++;
         }
      }

      expect(boostedHits).toBeGreaterThan(baselineHits);
   });

   it("tracks concept-key novelty ring buffer up to MAX_RECENT_CONCEPTS", () => {
      const sampleKeys = Array.from({ length: 130 }, (_, i) => `prep:item_${i}`);
      addRecentConceptKeys("english_language", sampleKeys);

      const stored = getRecentConceptKeys("english_language");
      expect(stored).toHaveLength(MAX_RECENT_CONCEPTS);
      expect(stored[0]).toBe("prep:item_0");
      expect(safeLocalStorage.getItem(`${RECENT_CONCEPTS_PREFIX}english_language`)).toBeTruthy();

      expect(
         extractConceptKeys([
            { conceptKey: "USAGE:Affect_Effect" },
            { conceptKey: "" },
            {},
         ]),
      ).toEqual(["usage:affect_effect"]);
   });

   it("records English mastery stats (deduped by matchId), computes pillars, and manages Saved Rules", () => {
      const sampleQuestions = [
         {
            type: "english_grammar",
            prompt: 'Choose the right verb:\n"Each box ___ heavy."',
            answer: "is",
            explanation: '"Each" is singular.',
            conceptKey: "sva:each",
         },
         {
            type: "english_preposition",
            prompt: 'Choose the right preposition:\n"She insisted ___ paying."',
            answer: "on",
            explanation: '"Insist" pairs with "on".',
            conceptKey: "prep:insist_on",
         },
         {
            type: "english_preposition",
            prompt: 'Choose the right preposition:\n"He is afraid ___ thunder."',
            answer: "of",
            explanation: '"Afraid" pairs with "of".',
            conceptKey: "prep:afraid_of",
         },
         {
            type: "english_vocab",
            prompt: 'Choose the most precise word:\n"Her reply was ___."',
            answer: "concise",
            explanation: '"Concise" means brief and clear.',
            conceptKey: "vocab:concise",
         },
      ];
      const sampleAnswers = [
         { question_idx: 0, correct: true, time_taken: 2.0 },
         { question_idx: 1, correct: false, time_taken: 4.5 },
         { question_idx: 2, correct: false, time_taken: 3.5 },
         { question_idx: 3, correct: true, time_taken: 1.8 },
      ];

      recordEnglishMatchPerformance("match-abc", "english_language", sampleQuestions, sampleAnswers);
      // Recording the exact same matchId again must be a no-op
      recordEnglishMatchPerformance("match-abc", "english_language", sampleQuestions, sampleAnswers);

      expect(safeLocalStorage.getItem(ENGLISH_SKILL_STATS_KEY)).toBeTruthy();
      const summary = computeEnglishMasterySummary();
      expect(summary.totalAttempts).toBe(4);
      expect(summary.totalCorrect).toBe(2);
      expect(summary.overallAccuracyPct).toBe(50);
      expect(summary.weakestArchetype?.archetype).toBe("english_preposition");
      expect(summary.weakestArchetype?.accuracyPct).toBe(0);

      expect(getWeakEnglishArchetypes(2, 3)).toContain("english_preposition");

      const breakdown = computeMatchDomainBreakdown(sampleQuestions, sampleAnswers);
      expect(breakdown.find((b) => b.id === "grammar_mechanics")).toMatchObject({
         correct: 1,
         total: 3,
      });
      expect(breakdown.find((b) => b.id === "vocab_spelling")).toMatchObject({
         correct: 1,
         total: 1,
      });

      // Rank title ladder
      expect(getEnglishRankTitle(600)).toBe("Apprentice");
      expect(getEnglishRankTitle(800)).toBe("Scribe");
      expect(getEnglishRankTitle(1000)).toBe("Wordsmith");
      expect(getEnglishRankTitle(1300)).toBe("Grammarian");
      expect(getEnglishRankTitle(1500)).toBe("Rhetorician");
      expect(getEnglishRankTitle(1750)).toBe("Lexicographer");

      // Saved rules toggle & remove
      const rKey = buildEnglishRuleKey(sampleQuestions[1]);
      const saved1 = toggleSavedEnglishRule(sampleQuestions[1], "english_language");
      expect(saved1.saved).toBe(true);
      expect(loadLocalSavedRules("english_language")).toHaveLength(1);
      expect(safeLocalStorage.getItem(ENGLISH_SAVED_RULES_KEY)).toBeTruthy();

      const removed = removeSavedEnglishRule(rKey);
      expect(removed).toHaveLength(0);
   });

   it("renders EnglishPromptRenderer kickers, glowing blanks, inline reveal fills, and **spotlight** words", () => {
      const hiddenHtml = renderToStaticMarkup(
         React.createElement(EnglishPromptRenderer, {
            prompt: 'Choose the right verb:\n"Neither the coach nor the players ___ ready."',
            revealAnswer: null,
         }),
      );
      expect(hiddenHtml).toContain("Choose the right verb:");
      expect(hiddenHtml).toContain('data-testid="english-blank-slot"');
      expect(hiddenHtml).not.toContain('data-testid="english-blank-filled"');

      const revealedHtml = renderToStaticMarkup(
         React.createElement(EnglishPromptRenderer, {
            prompt: 'Choose the right verb:\n"Neither the coach nor the players ___ ready."',
            revealAnswer: "are",
         }),
      );
      expect(revealedHtml).toContain('data-testid="english-blank-filled"');
      expect(revealedHtml).toContain(">are<");

      const spotlightHtml = renderToStaticMarkup(
         React.createElement(EnglishPromptRenderer, {
            prompt: 'What part of speech is "fast" here?\n"They broke their **fast** at sundown."',
            revealAnswer: null,
         }),
      );
      expect(spotlightHtml).toContain("bg-sky-500/20");
      expect(spotlightHtml).toContain(">fast<");
      expect(spotlightHtml).not.toContain("**fast**");
   });

   it("verifies all 16 archetypes have clean badges, tone colors, strict 10s timers, and clean SQL/Edge wiring", () => {
      for (const arch of ALL_ENGLISH_ARCHETYPES) {
         expect(QUESTION_DURATION[arch]).toBe(10);
         expect(formatQuestionTypeBadge(arch)).not.toContain("_");
         expect(getQuestionBadgeToneClass(arch)).toMatch(/^text-/);
         expect(isEnglishQuestion({ type: arch }, "english_language")).toBe(true);
      }

      // Audit SQL V2 showcase migration for dialect neutrality & sync tables
      const sqlPath = path.resolve(
         process.cwd(),
         "sql_scripts/154_enhance_english_language_v2.sql",
      );
      const migrationPath = path.resolve(
         process.cwd(),
         "supabase/migrations/20261213090000_enhance_english_language_v2.sql",
      );
      const sqlContent = fs.readFileSync(sqlPath, "utf8");
      const migrationContent = fs.readFileSync(migrationPath, "utf8");

      expect(sqlContent).toContain("CREATE TABLE IF NOT EXISTS public.wordup_english_skill_stats");
      expect(sqlContent).toContain("CREATE TABLE IF NOT EXISTS public.wordup_saved_rules");
      expect(sqlContent).toContain("upsert_wordup_english_skill_stats");
      expect(migrationContent).toContain("wordup_english_skill_stats");
      expect(migrationContent).toContain("wordup_saved_rules");

      // Check INSERT blocks in both SQL files for dialect neutrality and prompt uniqueness
      // (prevents Postgres ERROR 21000: ON CONFLICT DO UPDATE affecting same row twice)
      const extractShowcasePrompts = (content: string): string[] => {
         const start = content.indexOf("INSERT INTO public.wordup_handcrafted_questions");
         const end = content.indexOf("ON CONFLICT (prompt) DO UPDATE");
         expect(start).toBeGreaterThan(-1);
         expect(end).toBeGreaterThan(start);
         const block = content.slice(start, end);
         expect(block).not.toMatch(DIALECT_DRIFT_REGEX);

         const prompts: string[] = [];
         const rowRe = /\('english_language',\s*'((?:[^']|'')*)',/g;
         let match: RegExpExecArray | null;
         while ((match = rowRe.exec(block)) !== null) {
            prompts.push(match[1].replace(/''/g, "'"));
         }
         return prompts;
      };

      const sqlPrompts = extractShowcasePrompts(sqlContent);
      const migrationPrompts = extractShowcasePrompts(migrationContent);
      expect(sqlPrompts).toHaveLength(75);
      expect(new Set(sqlPrompts).size).toBe(75);
      expect(migrationPrompts).toEqual(sqlPrompts);

      // Verify Edge Function fast-path & handcrafted tier gating
      const edgePath = path.resolve(
         process.cwd(),
         "supabase/functions/generate-match-questions/index.ts",
      );
      const edgeSrc = fs.readFileSync(edgePath, "utf8");
      expect(edgeSrc).toContain("skipUnusedEntityFetch");
      expect(edgeSrc).toContain("q.difficultyProximity > 1");
      expect(edgeSrc).toContain("chosenConceptKeys");
      expect(edgeSrc).toContain("excludeConceptKeys");
      expect(edgeSrc).toContain("weakArchetypes");
   });
});
