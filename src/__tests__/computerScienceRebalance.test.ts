import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
   generateComputerScienceMatch,
   COMPUTER_SCIENCE_ARCHETYPE_SPECS,
} from "../../supabase/functions/generate-match-questions/computers/engine.ts";
import {
   computeRoundTier,
   isValidProceduralQuestion,
} from "../../supabase/functions/generate-match-questions/shared/matchDirector.ts";
import {
   computeEffectiveWeaveProbability,
   pickRoundMatchedHandcrafted,
   type HandcraftedCandidate,
} from "../../supabase/functions/generate-match-questions/shared/handcraftedWeave.ts";
import { createSeededRandom, hashSeed } from "../../supabase/functions/generate-match-questions/utils.ts";

describe("Computer Science Difficulty Rebalance & Handcrafted Representation", () => {
   it("registers 14 balanced archetypes including everyday tech and languages/AI", () => {
      const ids = COMPUTER_SCIENCE_ARCHETYPE_SPECS.map((s) => s.id);
      expect(ids).toHaveLength(14);
      expect(ids).toContain("cs_tech_everyday");
      expect(ids).toContain("cs_languages_ai");
   });

   it("gives high-MMR players (targetDifficulty = 5) crisp T2 warm-ups on Round 1 instead of T4-T5 walls", () => {
      const tiers = Array.from({ length: 7 }, (_, i) => computeRoundTier(5, i, "accessible"));
      expect(tiers).toEqual([2, 3, 3, 4, 5, 5, 5]);

      const beginnerTiers = Array.from({ length: 7 }, (_, i) => computeRoundTier(1, i, "accessible"));
      expect(beginnerTiers).toEqual([1, 1, 1, 1, 1, 2, 2]);
   });

   it("passes 100% validity and keeps procedural CS choices mobile-scannable (<= 56 chars) across 1,400 generated questions", () => {
      let total = 0;
      for (let tier = 1; tier <= 5; tier++) {
         for (let m = 0; m < 40; m++) {
            const match = generateComputerScienceMatch(`cs-rebal-t${tier}-m${m}`, 7, {
               targetDifficulty: tier,
            });
            expect(match).toHaveLength(7);

            // Check no back-to-back archetype repeats
            for (let i = 1; i < match.length; i++) {
               expect(match[i].type).not.toBe(match[i - 1].type);
            }

            for (const q of match) {
               total++;
               expect(isValidProceduralQuestion(q)).toBe(true);
               expect(q.preserveCase).toBe(true);
               for (const choice of q.choices) {
                  expect(choice.length, `Verbose choice in "${q.prompt}": "${choice}"`).toBeLessThanOrEqual(56);
               }
            }
         }
      }
      expect(total).toBe(1400);
   });

   it("strictly excludes heavy mental-math traps (bitwise XOR/AND on decimals, ASCII offsets, CIDR, chmod) from Tier 1-2 matches", () => {
      for (let m = 0; m < 80; m++) {
         const match = generateComputerScienceMatch(`cs-easy-guard-${m}`, 7, {
            targetDifficulty: 1,
         });
         for (const q of match) {
            expect(q.tier).toBeLessThanOrEqual(2);
            expect(q.prompt).not.toMatch(/bitwise (AND|OR|XOR) result/i);
            expect(q.prompt).not.toMatch(/ASCII code for/i);
            expect(q.prompt).not.toMatch(/CIDR subnet/i);
            expect(q.prompt).not.toMatch(/chmod.*octal/i);
            expect(q.prompt).not.toMatch(/s\[\d+:\d+\]/);
         }
      }
   });

   it("guarantees ~35-50% handcrafted representation per 7-round CS match even at targetDifficulty = 5 without starving", () => {
      // Simulate realistic 170-question tiered handcrafted pool
      const pool: HandcraftedCandidate[] = [];
      const tierCounts = [45, 45, 35, 25, 20];
      let idx = 1;
      for (let t = 1; t <= 5; t++) {
         for (let k = 0; k < tierCounts[t - 1]; k++) {
            pool.push({
               id: `hq-${idx++}`,
               prompt: `CS Handcrafted T${t} Question #${k + 1}`,
               choices: ["A", "B", "C", "D"],
               difficulty: t,
               seenStatus: "none",
            });
         }
      }

      for (const targetDifficulty of [1, 3, 5]) {
         let totalHandcrafted = 0;
         let zeroHandcraftedMatches = 0;
         let round1BossViolations = 0;
         const matchCount = 200;

         for (let m = 0; m < matchCount; m++) {
            const usedIndices = new Set<number>();
            const generatedPrompts = new Set<string>();
            let pickedInMatch = 0;

            for (let r = 0; r < 7; r++) {
               const rng = createSeededRandom(hashSeed(`weave-${targetDifficulty}-${m}-${r}`));
               const prob = computeEffectiveWeaveProbability({
                  baseWeave: 0.4,
                  isDedicatedProceduralCategory: true,
                  targetDifficulty,
                  roundIndex: r,
                  handcraftedPickedInSlice: pickedInMatch,
                  hasAvailableHandcrafted: usedIndices.size < pool.length,
               });
               if (rng() < prob) {
                  const picked = pickRoundMatchedHandcrafted({
                     pool,
                     usedIndices,
                     generatedPrompts,
                     targetDifficulty,
                     roundIndex: r,
                     pacingProfile: "accessible",
                  });
                  if (picked) {
                     usedIndices.add(picked.index);
                     generatedPrompts.add(String(picked.item.prompt).toLowerCase());
                     pickedInMatch++;
                     if (r === 0 && (picked.item.difficulty ?? 3) >= 4) {
                        round1BossViolations++;
                     }
                  }
               }
            }

            totalHandcrafted += pickedInMatch;
            if (pickedInMatch === 0) zeroHandcraftedMatches++;
         }

         const avgShare = totalHandcrafted / (matchCount * 7);
         expect(avgShare).toBeGreaterThanOrEqual(0.36);
         expect(avgShare).toBeLessThanOrEqual(0.55);
         expect(zeroHandcraftedMatches).toBeLessThanOrEqual(2);
         expect(round1BossViolations).toBe(0);
      }
   });

   it("keeps 167_rebalance_computer_science.sql and its supabase migration byte-identical and free of verbose choices", () => {
      const root = resolve(__dirname, "../..");
      const sqlScript = readFileSync(
         resolve(root, "sql_scripts/167_rebalance_computer_science.sql"),
         "utf8",
      );
      const migration = readFileSync(
         resolve(root, "supabase/migrations/20261225090000_rebalance_computer_science.sql"),
         "utf8",
      );
      expect(sqlScript).toBe(migration);
      expect(sqlScript).toContain("handcrafted_weave_probability = 0.40");
      expect(sqlScript).toContain("DELETE FROM public.wordup_handcrafted_questions");
      // Count new/updated INSERT tuples in the migration and validate every single row
      const lines = sqlScript
         .split(/\r?\n/)
         .filter((l) => l.startsWith("('computers',"));
      expect(lines.length).toBeGreaterThanOrEqual(120);

      const seenPrompts = new Set<string>();
      for (const line of lines) {
         const m = line.match(
            /^\('computers',\s*'((?:''|[^'])*)',\s*ARRAY\[(.*?)\],\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*(\d),\s*'([^']+)'\),?$/,
         );
         expect(m, `SQL row parse failure: ${line.slice(0, 120)}`).not.toBeNull();
         if (!m) continue;
         const prompt = m[1];
         const lower = prompt.toLowerCase();
         expect(seenPrompts.has(lower), `Duplicate SQL prompt: ${prompt}`).toBe(false);
         seenPrompts.add(lower);

         const choices = [...m[2].matchAll(/'((?:''|[^'])*)'/g)].map((x) => x[1]);
         expect(choices).toHaveLength(4);
         expect(choices).toContain(m[3]);
         for (const c of choices) {
            expect(c.length, `Long SQL choice in "${prompt}": "${c}"`).toBeLessThanOrEqual(62);
         }
      }
   });
});
