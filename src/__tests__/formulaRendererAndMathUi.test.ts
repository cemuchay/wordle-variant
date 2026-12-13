import fs from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("../lib/supabaseClient", () => ({
   supabase: {
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: null } }) },
      rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
      from: vi.fn(() => ({
         select: vi.fn().mockReturnThis(),
         eq: vi.fn().mockReturnThis(),
         order: vi.fn().mockReturnThis(),
         limit: vi.fn().mockResolvedValue({ data: [], error: null }),
         upsert: vi.fn().mockResolvedValue({ data: null, error: null }),
         delete: vi.fn().mockReturnThis(),
      })),
   },
}));

import FormulaRenderer from "../wordup/shared/FormulaRenderer";
import { isInlineMath } from "../wordup/shared/FormulaRenderer/mathParser";
import {
   formatQuestionTypeBadge,
   getQuestionBadgeToneClass,
   isAdvancedMathQuestion,
   isBasicMathQuestion,
   isMathQuestion,
   shouldPreserveChoiceCase,
} from "../wordup/shared/questionDisplay";
import { QUESTION_DURATION } from "../constants/wordup";
import { OTDB_CATEGORIES } from "../wordup/shared/otdbCore";
import { CATEGORIES } from "../wordup/shared/constants";
import { CATEGORY_STYLE_MAP } from "../wordup/shared/categorySelectConstants";
import { TOPIC_HUMAN_BASELINES } from "../wordup/shared/topicTelemetryService";
import { safeLocalStorage } from "../utils/storage";
import {
   ALL_ADVANCED_MATH_ARCHETYPES,
   ALL_BASIC_MATH_ARCHETYPES,
   ALL_MATH_ARCHETYPES,
} from "../../supabase/functions/generate-match-questions/maths/types.ts";
import {
   buildMathFormulaKey,
   computeMathMasterySummary,
   computeMathMatchDomainBreakdown,
   getMathRankTitle,
   getWeakMathArchetypes,
   loadLocalSavedMathFormulas,
   MATH_SAVED_FORMULAS_KEY,
   MATH_SKILL_STATS_KEY,
   recordMathMatchPerformance,
   removeSavedMathFormula,
   toggleSavedMathFormula,
} from "../wordup/shared/mathMasteryService";

describe("FormulaRenderer, Math UI, Mastery Service & SQL Migration Audit", () => {
   beforeEach(() => {
      safeLocalStorage.clear();
   });

   it("renders fractions, exponents, matrices, limits, integrals, radicals & chemistry without HTML corruption", () => {
      // Previously broken $2 + 3$ and \frac{e^{5x}}{5}
      expect(isInlineMath("2 + 3")).toBe(true);
      expect(isInlineMath("3^2")).toBe(true);
      expect(isInlineMath("50 and saves ")).toBe(false);

      const fracHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "Evaluate $\\frac{e^{5x}}{5}$ and $2 + 3$",
            category: "advanced_maths",
         }),
      );
      expect(fracHtml).toContain('data-math-node="frac"');
      expect(fracHtml).toContain("<sup");
      expect(fracHtml).not.toContain("&divide; span");
      expect(fracHtml).not.toContain("$2 + 3$");

      const matrixHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "Find $\\det\\begin{pmatrix} 3 & 2 \\\\ 1 & 4 \\end{pmatrix}$",
            category: "advanced_maths",
         }),
      );
      expect(matrixHtml).toContain('data-math-node="matrix"');
      expect(matrixHtml).toContain("det");

      const calcHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "$\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$ and $\\int_0^{\\pi} \\sqrt{x}\\,dx$",
            category: "advanced_maths",
         }),
      );
      expect(calcHtml).toContain('data-math-node="lim"');
      expect(calcHtml).toContain('data-math-node="int"');
      expect(calcHtml).toContain('data-math-node="sqrt"');

      // LaTeX escaped percentages ($10\%$, $30\%$, $125\%$) must render cleanly without raw $ or \%
      expect(isInlineMath("10\\%")).toBe(true);
      expect(isInlineMath("30\\%")).toBe(true);
      expect(isInlineMath("125\\%")).toBe(true);

      const pctPromptHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "An item priced at $140$ is discounted by $30\\%$. What is the sale price?",
            category: "maths",
         }),
      );
      expect(pctPromptHtml.replace(/<[^>]+>/g, "")).toBe(
         "An item priced at 140 is discounted by 30%. What is the sale price?",
      );
      expect(pctPromptHtml).not.toContain("$30");
      expect(pctPromptHtml).not.toContain("\\%");

      const pctOfHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "What is $10\\%$ of $200$?",
            category: "maths",
         }),
      );
      expect(pctOfHtml.replace(/<[^>]+>/g, "")).toBe("What is 10% of 200?");

      // Plain currency must NOT trigger inline math parsing
      const priceHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "A jacket costs $50 and saves $10 today.",
            category: "general_knowledge",
         }),
      );
      expect(priceHtml.replace(/<[^>]+>/g, "")).toBe("A jacket costs $50 and saves $10 today.");
      expect(priceHtml).not.toContain('data-testid="formula-inline"');

      // Chemistry un-delimited formula formatting stays intact
      const chemHtml = renderToStaticMarkup(
         React.createElement(FormulaRenderer, {
            text: "Water is H2O and calcium ion is Ca2+",
            category: "chemistry",
         }),
      );
      expect(chemHtml).toContain("<sub");
      expect(chemHtml).toContain("<sup");
   });

   it("registers all 24 math archetypes with uniform 10s timers, clean badges, case preservation, and catalog entries", () => {
      for (const arch of ALL_MATH_ARCHETYPES) {
         expect(QUESTION_DURATION[arch]).toBe(10);
         expect(formatQuestionTypeBadge(arch)).not.toContain("_");
         expect(getQuestionBadgeToneClass(arch)).toMatch(/^text-/);
         expect(isMathQuestion({ type: arch })).toBe(true);
         expect(shouldPreserveChoiceCase({ type: arch })).toBe(true);
      }
      for (const arch of ALL_BASIC_MATH_ARCHETYPES) {
         expect(isBasicMathQuestion({ type: arch })).toBe(true);
         expect(isAdvancedMathQuestion({ type: arch })).toBe(false);
      }
      for (const arch of ALL_ADVANCED_MATH_ARCHETYPES) {
         expect(isAdvancedMathQuestion({ type: arch })).toBe(true);
         expect(isBasicMathQuestion({ type: arch })).toBe(false);
      }

      // Catalog, style map, telemetry, and OTDB removal
      expect(CATEGORIES.find((c) => c.id === "maths")?.name).toBe("Basic Maths");
      expect(CATEGORIES.find((c) => c.id === "advanced_maths")?.name).toBe("Advanced Mathematics");
      expect(CATEGORY_STYLE_MAP.advanced_maths?.svg).toContain("<svg");
      expect(TOPIC_HUMAN_BASELINES.advanced_maths).toBeDefined();
      expect(OTDB_CATEGORIES.some((c) => c.internal === "maths")).toBe(false);
   });

   it("tracks Basic & Advanced Math mastery stats, rank titles, weak archetypes, and Saved Formulas", () => {
      const sampleQs = [
         { type: "adv_math_derivatives", prompt: "Find d/dx(e^{5x})", answer: "$5e^{5x}$", explanation: "Chain rule", conceptKey: "adv:der:exp:5" },
         { type: "adv_math_matrices", prompt: "Find det [[3,2],[1,4]]", answer: "10", explanation: "ad - bc", conceptKey: "adv:mat:det2:3:2:1:4" },
         { type: "adv_math_matrices", prompt: "Find det [[2,1],[3,5]]", answer: "7", explanation: "ad - bc", conceptKey: "adv:mat:det2:2:1:3:5" },
         { type: "adv_math_matrices", prompt: "Find det [[4,1],[2,3]]", answer: "10", explanation: "ad - bc", conceptKey: "adv:mat:det2:4:1:2:3" },
      ];
      const sampleAns = [
         { question_idx: 0, correct: true, time_taken: 2.2 },
         { question_idx: 1, correct: false, time_taken: 5.5 },
         { question_idx: 2, correct: false, time_taken: 4.8 },
         { question_idx: 3, correct: false, time_taken: 6.1 },
      ];

      recordMathMatchPerformance("math-m1", "advanced_maths", sampleQs, sampleAns);
      // Duplicate matchId must be idempotent
      recordMathMatchPerformance("math-m1", "advanced_maths", sampleQs, sampleAns);

      expect(safeLocalStorage.getItem(MATH_SKILL_STATS_KEY)).toBeTruthy();
      const summary = computeMathMasterySummary("advanced_maths");
      expect(summary.totalAttempts).toBe(4);
      expect(summary.totalCorrect).toBe(1);
      expect(summary.overallAccuracyPct).toBe(25);
      expect(summary.weakestArchetype?.archetype).toBe("adv_math_matrices");
      expect(getWeakMathArchetypes("advanced_maths", 3, 3)).toContain("adv_math_matrices");

      const breakdown = computeMathMatchDomainBreakdown("advanced_maths", sampleQs, sampleAns);
      expect(breakdown.find((b) => b.id === "calculus_analysis")).toMatchObject({ correct: 1, total: 1 });
      expect(breakdown.find((b) => b.id === "linear_trig")).toMatchObject({ correct: 0, total: 3 });

      // Thematic rank ladders
      expect(getMathRankTitle(600, "maths")).toBe("Counter");
      expect(getMathRankTitle(1750, "maths")).toBe("Human Computer");
      expect(getMathRankTitle(600, "advanced_maths")).toBe("Initiate");
      expect(getMathRankTitle(1750, "advanced_maths")).toBe("Fields Medalist");

      // Saved formulas notebook toggle & remove
      const key = buildMathFormulaKey(sampleQs[0]);
      const saved = toggleSavedMathFormula(sampleQs[0], "advanced_maths");
      expect(saved.saved).toBe(true);
      expect(loadLocalSavedMathFormulas("advanced_maths")).toHaveLength(1);
      expect(loadLocalSavedMathFormulas("maths")).toHaveLength(0);
      expect(safeLocalStorage.getItem(MATH_SAVED_FORMULAS_KEY)).toBeTruthy();

      const afterRemove = removeSavedMathFormula(key, "advanced_maths");
      expect(afterRemove).toHaveLength(0);
   });

   it("validates 155 SQL migration & mirror: 110 unique prompts, exact choices, tables & Edge wiring", () => {
      const sqlPath = path.resolve(
         process.cwd(),
         "sql_scripts/155_upgrade_maths_and_add_advanced_maths.sql",
      );
      const migPath = path.resolve(
         process.cwd(),
         "supabase/migrations/20261214090000_upgrade_maths_and_add_advanced_maths.sql",
      );
      const sqlContent = fs.readFileSync(sqlPath, "utf8");
      const migContent = fs.readFileSync(migPath, "utf8");

      expect(migContent).toBe(sqlContent);
      expect(sqlContent).toContain("'advanced_maths'");
      expect(sqlContent).toContain("'Basic Maths'");
      expect(sqlContent).toContain("'Advanced Mathematics'");
      expect(sqlContent).toContain("CREATE TABLE IF NOT EXISTS public.wordup_math_skill_stats");
      expect(sqlContent).toContain("upsert_wordup_math_skill_stats");

      // Extract INSERT showcase block and ensure ZERO duplicate prompts (prevents Postgres ERROR 21000)
      const start = sqlContent.indexOf("INSERT INTO public.wordup_handcrafted_questions");
      const end = sqlContent.indexOf("ON CONFLICT (prompt) DO UPDATE");
      expect(start).toBeGreaterThan(-1);
      expect(end).toBeGreaterThan(start);
      const block = sqlContent.slice(start, end);

      const prompts: string[] = [];
      let basicCount = 0;
      let advCount = 0;
      const rowRe = /\('(maths|advanced_maths)',\s*'((?:[^']|'')*)',\s*ARRAY\[([^\]]+)\],\s*'((?:[^']|'')*)',\s*'((?:[^']|'')*)',\s*(\d),\s*'([^']+)'\)/g;
      let m: RegExpExecArray | null;
      while ((m = rowRe.exec(block)) !== null) {
         const cat = m[1];
         const prompt = m[2].replace(/''/g, "'");
         const choicesRaw = m[3];
         const answer = m[4].replace(/''/g, "'");
         const qtype = m[7];

         prompts.push(prompt);
         if (cat === "maths") {
            basicCount++;
            expect(qtype.startsWith("math_")).toBe(true);
         } else {
            advCount++;
            expect(qtype.startsWith("adv_math_")).toBe(true);
         }

         const choices = Array.from(choicesRaw.matchAll(/'((?:[^']|'')*)'/g)).map((cm) =>
            cm[1].replace(/''/g, "'"),
         );
         expect(choices).toHaveLength(4);
         expect(new Set(choices).size).toBe(4);
         expect(choices).toContain(answer);
      }

      expect(basicCount).toBe(50);
      expect(advCount).toBe(60);
      expect(prompts).toHaveLength(110);
      expect(new Set(prompts).size).toBe(110);

      // Edge Function fast-path & category routing check
      const edgeSrc = fs.readFileSync(
         path.resolve(process.cwd(), "supabase/functions/generate-match-questions/index.ts"),
         "utf8",
      );
      expect(edgeSrc).toContain('category === "advanced_maths"');
      expect(edgeSrc).toContain("isMathCategory");
      expect(edgeSrc).toContain("mathSliceUsedArchetypes");
   });
});
