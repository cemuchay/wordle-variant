import { describe, expect, it, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
   CHEMISTRY_ARCHETYPE_SPECS,
   generateChemistryMatch,
} from "../../supabase/functions/generate-match-questions/chemistry/engine.ts";
import {
   PHYSICS_ARCHETYPE_SPECS,
   generatePhysicsMatch,
} from "../../supabase/functions/generate-match-questions/physics/engine.ts";
import FormulaRenderer from "../wordup/shared/FormulaRenderer";
import CodePromptRenderer from "../wordup/shared/CodePromptRenderer";
import {
   buildTopicRuleKey,
   computeTopicMasterySummary,
   computeTopicMatchDomainBreakdown,
   getTopicRankTitle,
   getWeakTopicArchetypes,
   loadLocalSavedTopicNotes,
   recordTopicMatchPerformance,
   removeSavedTopicNote,
   toggleSavedTopicNote,
   TOPIC_SAVED_NOTES_KEY,
   TOPIC_SKILL_STATS_KEY,
} from "../wordup/shared/topicMasteryService";
import { QUESTION_DURATION } from "../constants/wordup";
import {
   formatQuestionTypeBadge,
   shouldPreserveChoiceCase,
   supportsPostRoundInsight,
} from "../wordup/shared/questionDisplay";

describe("Wave 0 + Wave 1: Chemistry & Physics Procedural Engines", () => {
   it("passes 14,000-question fuzz audit across Chemistry & Physics (T1-T5) with 0% back-to-back repeats", () => {
      const seenChem = new Set<string>();
      const seenPhys = new Set<string>();

      for (const tier of [1, 2, 3, 4, 5] as const) {
         for (let m = 0; m < 200; m++) {
            const chemMatch = generateChemistryMatch(`chem-fuzz-t${tier}-${m}`, 7, {
               targetDifficulty: tier,
               category: "chemistry",
            });
            expect(chemMatch).toHaveLength(7);
            for (let i = 0; i < chemMatch.length; i++) {
               const q = chemMatch[i];
               seenChem.add(q.type);
               expect(q.type.startsWith("chem_")).toBe(true);
               expect(q.choices).toHaveLength(4);
               expect(new Set(q.choices.map((c) => c.toLowerCase())).size).toBe(4);
               expect(q.choices).toContain(q.answer);
               expect(q.explanation.length).toBeGreaterThan(6);
               expect(q.preserveCase).toBe(true);
               expect(QUESTION_DURATION[q.type]).toBe(10);
               if (i > 0) expect(q.type).not.toBe(chemMatch[i - 1].type);
            }

            const physMatch = generatePhysicsMatch(`phys-fuzz-t${tier}-${m}`, 7, {
               targetDifficulty: tier,
               category: "physics",
            });
            expect(physMatch).toHaveLength(7);
            for (let i = 0; i < physMatch.length; i++) {
               const q = physMatch[i];
               seenPhys.add(q.type);
               expect(q.type.startsWith("phys_")).toBe(true);
               expect(q.choices).toHaveLength(4);
               expect(new Set(q.choices.map((c) => c.toLowerCase())).size).toBe(4);
               expect(q.choices).toContain(q.answer);
               expect(q.explanation.length).toBeGreaterThan(6);
               expect(q.preserveCase).toBe(true);
               expect(QUESTION_DURATION[q.type]).toBe(10);
               if (i > 0) expect(q.type).not.toBe(physMatch[i - 1].type);
            }
         }
      }

      expect(seenChem.size).toBe(CHEMISTRY_ARCHETYPE_SPECS.length);
      expect(seenPhys.size).toBe(PHYSICS_ARCHETYPE_SPECS.length);
   }, 25000);

   it("handles 70-round Marathons with zero back-to-back repeats and deterministic seeding", () => {
      const m1 = generateChemistryMatch("marathon-chem-1", 70, { targetDifficulty: 3 });
      const m2 = generateChemistryMatch("marathon-chem-1", 70, { targetDifficulty: 3 });
      expect(m1).toEqual(m2);
      for (let i = 1; i < m1.length; i++) {
         expect(m1[i].type).not.toBe(m1[i - 1].type);
      }

      const p1 = generatePhysicsMatch("marathon-phys-1", 70, { targetDifficulty: 4 });
      expect(p1).toHaveLength(70);
      for (let i = 1; i < p1.length; i++) {
         expect(p1[i].type).not.toBe(p1[i - 1].type);
      }
   });
});

describe("Wave 0: FormulaRenderer polyatomic polish, CodePromptRenderer & Unified Mastery Hub", () => {
   beforeEach(() => {
      localStorage.removeItem(TOPIC_SKILL_STATS_KEY);
      localStorage.removeItem(TOPIC_SAVED_NOTES_KEY);
      localStorage.removeItem("wordup_topic_recorded_matches_v1");
   });

   it("renders polyatomic ions (SO4^2-, NH4+, Ca(OH)2) cleanly in pure React", () => {
      const html = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "React SO4^2- with NH4+ and Ca(OH)2 to yield H2O",
            category: "chemistry",
         }),
      );
      expect(html).toContain("<sub");
      expect(html).toContain("<sup");
      expect(html).toContain("2−");
      expect(html).toContain("SO");
      expect(html).toContain("NH");
   });

   it("renders Computer Science inline chips and fenced multi-line code blocks cleanly", () => {
      const html = renderToStaticMarkup(
         React.createElement(CodePromptRenderer, {
            prompt: "What does this `js` snippet print?\n```js\nconst a = [1, 2, 3];\nconsole.log(a.length);\n```",
         }),
      );
      expect(html).toContain('data-testid="inline-code-chip"');
      expect(html).toContain('data-testid="code-snippet-block"');
      expect(html).toContain("const");
      expect(html).toContain("console");
   });

   it("tracks 4-pillar Mastery, weak archetypes, rank titles & Saved Notes via topicMasteryService", () => {
      const qs = [
         { type: "chem_symbol_element", prompt: "Symbol for Gold?", answer: "Au", explanation: "Latin aurum." },
         { type: "chem_ph_acids", prompt: "pH of 10^-3 M H+?", answer: "3", explanation: "-log(10^-3) = 3." },
         { type: "chem_ph_acids", prompt: "pH of 10^-4 M OH-?", answer: "10", explanation: "14 - 4 = 10." },
         { type: "chem_ph_acids", prompt: "Conjugate base of HCl?", answer: "Cl-", explanation: "Lose H+." },
      ];
      const ans = [
         { question_idx: 0, correct: true, time_taken: 2.0 },
         { question_idx: 1, correct: false, time_taken: 4.5 },
         { question_idx: 2, correct: false, time_taken: 5.0 },
         { question_idx: 3, correct: false, time_taken: 4.0 },
      ];

      recordTopicMatchPerformance("chem-m1", "chemistry", qs, ans);
      // Idempotency check
      recordTopicMatchPerformance("chem-m1", "chemistry", qs, ans);

      const summary = computeTopicMasterySummary("chemistry");
      expect(summary?.totalAttempts).toBe(4);
      expect(summary?.totalCorrect).toBe(1);
      expect(getWeakTopicArchetypes("chemistry", 3, 3)).toContain("chem_ph_acids");

      const breakdown = computeTopicMatchDomainBreakdown("chemistry", qs, ans);
      expect(breakdown.length).toBeGreaterThanOrEqual(2);
      expect(getTopicRankTitle(600, "chemistry")).toBe("Lab Novice");
      expect(getTopicRankTitle(1750, "chemistry")).toBe("Nobel Chemist");
      expect(getTopicRankTitle(1750, "physics")).toBe("Nobel Physicist");

      const saved = toggleSavedTopicNote(qs[1], "chemistry");
      expect(saved.saved).toBe(true);
      expect(loadLocalSavedTopicNotes("chemistry")).toHaveLength(1);
      const key = buildTopicRuleKey(qs[1]);
      expect(removeSavedTopicNote(key, "chemistry")).toHaveLength(0);

      expect(shouldPreserveChoiceCase({ type: "chem_symbol_element" }, "chemistry")).toBe(true);
      expect(shouldPreserveChoiceCase({ type: "phys_units_dimensions" }, "physics")).toBe(true);
      expect(supportsPostRoundInsight({ type: "phys_kinematics" }, "physics")).toBe(true);
      expect(formatQuestionTypeBadge("chem_oxidation_redox")).toBe("REDOX & OXIDATION");
   });

   it("verifies 156 SQL migration mirror parity and 100% unique showcase prompts (100 rows)", () => {
      const sqlA = fs.readFileSync(
         path.resolve(process.cwd(), "sql_scripts/156_upgrade_chemistry_and_physics.sql"),
         "utf8",
      );
      const sqlB = fs.readFileSync(
         path.resolve(
            process.cwd(),
            "supabase/migrations/20261215090000_upgrade_chemistry_and_physics.sql",
         ),
         "utf8",
      );
      expect(sqlA).toBe(sqlB);

      const rowRe = /\('(chemistry|physics)',\s*'((?:[^']|'')*)',\s*ARRAY\[/g;
      const prompts: string[] = [];
      let chemCount = 0;
      let physCount = 0;
      let m: RegExpExecArray | null;
      while ((m = rowRe.exec(sqlA)) !== null) {
         if (m[1] === "chemistry") chemCount++;
         if (m[1] === "physics") physCount++;
         prompts.push(m[2]);
      }
      expect(chemCount).toBe(50);
      expect(physCount).toBe(50);
      expect(new Set(prompts).size).toBe(prompts.length);
   });
});
