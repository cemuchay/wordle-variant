import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { InlineCodeText } from "../wordup/shared/CodePromptRenderer";
import {
   COMPUTER_SCIENCE_ARCHETYPE_SPECS,
   generateComputerScienceMatch,
} from "../../supabase/functions/generate-match-questions/computers/engine.ts";
import { QUESTION_DURATION } from "../constants/wordup";
import {
   formatQuestionTypeBadge,
   shouldPreserveChoiceCase,
   supportsPostRoundInsight,
} from "../wordup/shared/questionDisplay";
import { OTDB_CATEGORIES } from "../wordup/shared/otdbCore";

describe("Wave 3: Computer Science 12-Archetype Procedural Engine", () => {
   it("passes 7,000-question CS fuzz sweep (T1-T5) covering all 12 archetypes with 0% back-to-back repeats", () => {
      const seenArch = new Set<string>();

      for (const tier of [1, 2, 3, 4, 5] as const) {
         for (let m = 0; m < 200; m++) {
            const match = generateComputerScienceMatch(`cs-fuzz-t${tier}-${m}`, 7, {
               targetDifficulty: tier,
               category: "computers",
            });
            expect(match).toHaveLength(7);

            for (let i = 0; i < match.length; i++) {
               const q = match[i];
               seenArch.add(q.type);
               expect(q.type.startsWith("cs_")).toBe(true);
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

      expect(seenArch.size).toBe(COMPUTER_SCIENCE_ARCHETYPE_SPECS.length);
      expect(shouldPreserveChoiceCase({ type: "cs_big_o" }, "computers")).toBe(true);
      expect(supportsPostRoundInsight({ type: "cs_code_trace" }, "computers")).toBe(true);
      expect(formatQuestionTypeBadge("cs_code_trace")).toBe("TRACE THE CODE");
      expect(OTDB_CATEGORIES.some((c) => c.internal === "computers")).toBe(false);
   }, 25000);

   it("handles 70-round Computer Science Marathon with determinism and zero adjacent repeats", () => {
      const m1 = generateComputerScienceMatch("cs-marathon-1", 70, { targetDifficulty: 4 });
      const m2 = generateComputerScienceMatch("cs-marathon-1", 70, { targetDifficulty: 4 });
      expect(m1).toEqual(m2);
      for (let i = 1; i < m1.length; i++) {
         expect(m1[i].type).not.toBe(m1[i - 1].type);
      }
   });

   it("verifies 158 Computer Science SQL migration mirror parity and 100% unique showcase prompts (50 rows)", () => {
      const sqlA = fs.readFileSync(
         path.resolve(process.cwd(), "sql_scripts/158_upgrade_computer_science.sql"),
         "utf8",
      );
      const sqlB = fs.readFileSync(
         path.resolve(
            process.cwd(),
            "supabase/migrations/20261215110000_upgrade_computer_science.sql",
         ),
         "utf8",
      );
      expect(sqlA).toBe(sqlB);

      const rowRe = /\('computers',\s*'((?:[^']|'')*)',\s*ARRAY\[/g;
      const prompts: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = rowRe.exec(sqlA)) !== null) {
         prompts.push(m[1]);
      }
      expect(prompts).toHaveLength(50);
      expect(new Set(prompts).size).toBe(50);
   });

   it("renders inline code chips and math formulas inside CS choices and explanations", () => {
      const choiceHtml = renderToStaticMarkup(
         React.createElement(InlineCodeText, {
            text: "`+` requires 1 or more repetitions; `*` allows 0 or more",
            tone: "light",
         }),
      );
      expect(choiceHtml).toContain('data-testid="inline-code-chip"');
      expect(choiceHtml).not.toContain("`+`");
      expect(choiceHtml).not.toContain("`*`");

      const explHtml = renderToStaticMarkup(
         React.createElement(InlineCodeText, {
            text: "Shifting left by 3 multiplies by $2^{3} = 8$ using `<<`.",
            compact: true,
         }),
      );
      expect(explHtml).toContain('data-testid="inline-code-chip"');
      expect(explHtml).toContain('data-testid="formula-inline"');
      expect(explHtml).toContain("<sup");
      expect(explHtml).not.toContain("`<<`");
   });
});
