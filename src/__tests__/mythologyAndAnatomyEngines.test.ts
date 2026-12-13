import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
   MYTHOLOGY_ARCHETYPE_SPECS,
   generateMythologyMatch,
} from "../../supabase/functions/generate-match-questions/mythology/engine.ts";
import {
   ANATOMY_ARCHETYPE_SPECS,
   generateAnatomyMatch,
} from "../../supabase/functions/generate-match-questions/anatomy/engine.ts";
import { canDonateRbc } from "../../supabase/functions/generate-match-questions/anatomy/bloodHormonesSensesModules.ts";
import { QUESTION_DURATION } from "../constants/wordup";
import { CATEGORIES } from "../wordup/shared/constants";
import { CATEGORY_STYLE_MAP } from "../wordup/shared/categorySelectConstants";
import { TOPIC_HUMAN_BASELINES } from "../wordup/shared/topicTelemetryService";
import { getTopicMasteryConfig } from "../wordup/shared/topicMasteryService";
import {
   formatQuestionTypeBadge,
   shouldPreserveChoiceCase,
   supportsPostRoundInsight,
} from "../wordup/shared/questionDisplay";

describe("Wave 4: World Mythology & Human Body & Anatomy 12-Archetype Engines", () => {
   it("passes 7,000-question World Mythology fuzz sweep (T1-T5) covering all 12 archetypes with 0% back-to-back repeats", () => {
      const seenArch = new Set<string>();

      for (const tier of [1, 2, 3, 4, 5] as const) {
         for (let m = 0; m < 200; m++) {
            const match = generateMythologyMatch(`myth-fuzz-t${tier}-${m}`, 7, {
               targetDifficulty: tier,
               category: "mythology",
            });
            expect(match).toHaveLength(7);

            for (let i = 0; i < match.length; i++) {
               const q = match[i];
               seenArch.add(q.type);
               expect(q.type.startsWith("myth_")).toBe(true);
               expect(q.choices).toHaveLength(4);
               expect(new Set(q.choices.map((c) => c.toLowerCase())).size).toBe(4);
               expect(q.choices).toContain(q.answer);
               expect(q.explanation.length).toBeGreaterThan(6);
               expect(QUESTION_DURATION[q.type]).toBe(10);
               if (i > 0) expect(q.type).not.toBe(match[i - 1].type);
            }
         }
      }

      expect(seenArch.size).toBe(MYTHOLOGY_ARCHETYPE_SPECS.length);
   }, 25000);

   it("passes 7,000-question Human Body & Anatomy fuzz sweep (T1-T5) covering all 12 archetypes with 0% back-to-back repeats", () => {
      const seenArch = new Set<string>();

      for (const tier of [1, 2, 3, 4, 5] as const) {
         for (let m = 0; m < 200; m++) {
            const match = generateAnatomyMatch(`anat-fuzz-t${tier}-${m}`, 7, {
               targetDifficulty: tier,
               category: "anatomy",
            });
            expect(match).toHaveLength(7);

            for (let i = 0; i < match.length; i++) {
               const q = match[i];
               seenArch.add(q.type);
               expect(q.type.startsWith("anat_")).toBe(true);
               expect(q.choices).toHaveLength(4);
               expect(new Set(q.choices.map((c) => c.toLowerCase())).size).toBe(4);
               expect(q.choices).toContain(q.answer);
               expect(q.explanation.length).toBeGreaterThan(6);
               expect(q.preserveCase).toBe(true);
               expect(QUESTION_DURATION[q.type]).toBe(10);
               if (i > 0) expect(q.type).not.toBe(match[i - 1].type);
            }
         }
      }

      expect(seenArch.size).toBe(ANATOMY_ARCHETYPE_SPECS.length);
   }, 25000);

   it("handles 70-round Marathons deterministically with zero adjacent archetype repeats for both topics", () => {
      const myth1 = generateMythologyMatch("myth-marathon-seed", 70, { targetDifficulty: 4 });
      const myth2 = generateMythologyMatch("myth-marathon-seed", 70, { targetDifficulty: 4 });
      expect(myth1).toEqual(myth2);
      for (let i = 1; i < myth1.length; i++) {
         expect(myth1[i].type).not.toBe(myth1[i - 1].type);
      }

      const anat1 = generateAnatomyMatch("anat-marathon-seed", 70, { targetDifficulty: 4 });
      const anat2 = generateAnatomyMatch("anat-marathon-seed", 70, { targetDifficulty: 4 });
      expect(anat1).toEqual(anat2);
      for (let i = 1; i < anat1.length; i++) {
         expect(anat1[i].type).not.toBe(anat1[i - 1].type);
      }
   });

   it("enforces exact ABO/Rh red blood cell transfusion compatibility rules", () => {
      const allTypes = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"] as const;
      // O- is universal RBC donor
      for (const r of allTypes) {
         expect(canDonateRbc("O-", r)).toBe(true);
      }
      // AB+ is universal RBC recipient
      for (const d of allTypes) {
         expect(canDonateRbc(d, "AB+")).toBe(true);
      }
      // Rh+ cannot donate to Rh-
      expect(canDonateRbc("O+", "O-")).toBe(false);
      expect(canDonateRbc("A+", "A-")).toBe(false);
      expect(canDonateRbc("AB+", "AB-")).toBe(false);
      // A/B incompatibility
      expect(canDonateRbc("A-", "B+")).toBe(false);
      expect(canDonateRbc("B-", "A+")).toBe(false);
      expect(canDonateRbc("AB-", "A+")).toBe(false);
      // Valid partial matches
      expect(canDonateRbc("A-", "A+")).toBe(true);
      expect(canDonateRbc("A-", "AB-")).toBe(true);
      expect(canDonateRbc("O+", "B+")).toBe(true);
   });

   it("wires World Mythology & Human Body into Catalog, Styles, Telemetry, Mastery & UI display helpers", () => {
      expect(CATEGORIES.some((c) => c.id === "mythology" && c.name === "World Mythology")).toBe(true);
      expect(CATEGORIES.some((c) => c.id === "anatomy" && c.name === "Human Body & Anatomy")).toBe(true);
      expect(CATEGORY_STYLE_MAP.mythology?.svg).toContain("<svg");
      expect(CATEGORY_STYLE_MAP.anatomy?.svg).toContain("<svg");
      expect(TOPIC_HUMAN_BASELINES.mythology).toBeDefined();
      expect(TOPIC_HUMAN_BASELINES.anatomy).toBeDefined();

      const mythMastery = getTopicMasteryConfig("mythology");
      const anatMastery = getTopicMasteryConfig("anatomy");
      expect(mythMastery?.disciplineCount).toBe(12);
      expect(anatMastery?.disciplineCount).toBe(12);

      expect(supportsPostRoundInsight({ type: "myth_african_folklore" }, "mythology")).toBe(true);
      expect(supportsPostRoundInsight({ type: "anat_blood_immunity" }, "anatomy")).toBe(true);
      expect(shouldPreserveChoiceCase({ type: "anat_blood_immunity" }, "anatomy")).toBe(true);
      expect(formatQuestionTypeBadge("myth_african_folklore")).toBe("AFRICAN FOLKLORE");
      expect(formatQuestionTypeBadge("anat_cardiovascular")).toBe("HEART & VESSELS");
   });

   it("verifies 159 SQL migration mirror parity and 100% unique showcase prompts (50 Mythology + 50 Anatomy)", () => {
      const sqlA = fs.readFileSync(
         path.resolve(process.cwd(), "sql_scripts/159_add_mythology_and_anatomy.sql"),
         "utf8",
      );
      const sqlB = fs.readFileSync(
         path.resolve(
            process.cwd(),
            "supabase/migrations/20261215120000_add_mythology_and_anatomy.sql",
         ),
         "utf8",
      );
      expect(sqlA).toBe(sqlB);

      const mythRe = /\('mythology',\s*'((?:[^']|'')*)',\s*ARRAY\[/g;
      const anatRe = /\('anatomy',\s*'((?:[^']|'')*)',\s*ARRAY\[/g;
      const mythPrompts: string[] = [];
      const anatPrompts: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = mythRe.exec(sqlA)) !== null) mythPrompts.push(m[1]);
      while ((m = anatRe.exec(sqlA)) !== null) anatPrompts.push(m[1]);

      expect(mythPrompts).toHaveLength(50);
      expect(anatPrompts).toHaveLength(50);
      expect(new Set([...mythPrompts, ...anatPrompts]).size).toBe(100);
   });
});
