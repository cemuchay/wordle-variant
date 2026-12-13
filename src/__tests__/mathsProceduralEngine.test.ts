import { describe, expect, it } from "vitest";
import {
   generateMathMatch,
} from "../../supabase/functions/generate-match-questions/maths/engine.ts";
import {
   ALL_ADVANCED_MATH_ARCHETYPES,
   ALL_BASIC_MATH_ARCHETYPES,
} from "../../supabase/functions/generate-match-questions/maths/types.ts";
import {
   eulerTotient,
   gcd,
   lcm,
   modPow,
   nCr,
   nPr,
   simplifyFrac,
} from "../../supabase/functions/generate-match-questions/maths/mathUtils.ts";

describe("QuizUp Mathematics Engine — Basic Maths & Advanced Mathematics", () => {
   it("passes 20,000-question fuzz & strict separation sweep (10k Basic + 10k Advanced across T1-T5)", () => {
      const violations: string[] = [];
      const seenBasicArch = new Set<string>();
      const seenAdvArch = new Set<string>();

      const auditCategory = (category: "maths" | "advanced_maths", seenSet: Set<string>) => {
         const matchesPerTier = 286; // 286 * 7 * 5 = 10,010 questions!
         for (let tier = 1; tier <= 5; tier++) {
            for (let m = 0; m < matchesPerTier; m++) {
               const qs = generateMathMatch(`fuzz-${category}-t${tier}-m${m}`, 7, {
                  category,
                  targetDifficulty: tier,
               });
               if (qs.length !== 7) {
                  violations.push(`${category} t${tier} m${m}: expected 7 questions, got ${qs.length}`);
                  continue;
               }
               for (let i = 0; i < qs.length; i++) {
                  const q = qs[i];
                  seenSet.add(q.type);

                  if (category === "maths" && !q.type.startsWith("math_")) {
                     violations.push(`Basic leaked non-basic type: ${q.type}`);
                  }
                  if (category === "advanced_maths" && !q.type.startsWith("adv_math_")) {
                     violations.push(`Advanced leaked non-adv type: ${q.type}`);
                  }
                  if (i > 0 && q.type === qs[i - 1].type) {
                     violations.push(`${category} back-to-back repeat archetype: ${q.type}`);
                  }
                  if (q.choices.length !== 4) {
                     violations.push(`${category} ${q.type}: choice count ${q.choices.length}`);
                  }
                  if (new Set(q.choices.map((c) => c.trim())).size !== 4) {
                     violations.push(`${category} ${q.type}: duplicate choices in [${q.choices.join(" | ")}]`);
                  }
                  if (!q.choices.includes(q.answer)) {
                     violations.push(`${category} ${q.type}: answer "${q.answer}" not in choices`);
                  }
                  if (/\bNaN\b|\bInfinity\b|\bundefined\b|\bnull\b/.test(q.prompt + " " + q.choices.join(" "))) {
                     violations.push(`${category} ${q.type}: corrupt numeric literal in "${q.prompt}"`);
                  }
                  if (/\d+\.\d{5,}/.test(q.prompt + " " + q.choices.join(" "))) {
                     violations.push(`${category} ${q.type}: IEEE float tail in "${q.prompt}"`);
                  }
                  // Verify balanced inline $ delimiters
                  const singlePromptDollars = q.prompt.replace(/\$\$/g, "").match(/\$/g);
                  if (singlePromptDollars && singlePromptDollars.length % 2 !== 0) {
                     violations.push(`${category} ${q.type}: unbalanced $ in prompt "${q.prompt}"`);
                  }
                  // Ensure currency-neutral Basic Maths (no US $ prices like "$50" outside math)
                  if (category === "maths" && /\$\d+\s+(and|is|off|shirt|jacket)/i.test(q.prompt)) {
                     violations.push(`Basic currency leak: "${q.prompt}"`);
                  }
               }
            }
         }
      };

      auditCategory("maths", seenBasicArch);
      auditCategory("advanced_maths", seenAdvArch);

      expect(violations.slice(0, 20)).toEqual([]);
      expect(seenBasicArch.size).toBe(ALL_BASIC_MATH_ARCHETYPES.length);
      expect(seenAdvArch.size).toBe(ALL_ADVANCED_MATH_ARCHETYPES.length);
   }, 30000);

   it("guarantees ZERO concept repeats across full 70-round Marathons at every tier (T1-T5) for both topics", () => {
      for (const category of ["maths", "advanced_maths"] as const) {
         for (let tier = 1; tier <= 5; tier++) {
            const marathon = generateMathMatch(`marathon-${category}-t${tier}`, 70, {
               category,
               targetDifficulty: tier,
            });
            expect(marathon).toHaveLength(70);
            const keys = marathon.map((q) => q.conceptKey);
            expect(new Set(keys).size).toBe(70);
            const prompts = marathon.map((q) => q.prompt.trim().toLowerCase());
            expect(new Set(prompts).size).toBe(70);
         }
      }
   });

   it("is 100% deterministic for the same seed and respects cross-match excludeConceptKeys", () => {
      const m1 = generateMathMatch("det-seed-42", 7, { category: "advanced_maths", targetDifficulty: 4 });
      const m2 = generateMathMatch("det-seed-42", 7, { category: "advanced_maths", targetDifficulty: 4 });
      expect(m1).toEqual(m2);

      const excludeConceptKeys = m1.map((q) => q.conceptKey);
      const excludePrompts = m1.map((q) => q.prompt);
      const m3 = generateMathMatch("det-seed-43", 7, {
         category: "advanced_maths",
         targetDifficulty: 4,
         excludeConceptKeys,
         excludePrompts,
      });
      const excludedSet = new Set(excludeConceptKeys);
      for (const q of m3) {
         expect(excludedSet.has(q.conceptKey)).toBe(false);
      }
   });

   it("applies gentle solo/bot weakArchetypes boost without breaking diversity", () => {
      let baseCount = 0;
      let boostedCount = 0;
      const target = "adv_math_matrices";

      for (let i = 0; i < 160; i++) {
         const base = generateMathMatch(`wk-${i}`, 7, { category: "advanced_maths", targetDifficulty: 3 });
         const boosted = generateMathMatch(`wk-${i}`, 7, {
            category: "advanced_maths",
            targetDifficulty: 3,
            weakArchetypes: [target],
         });
         baseCount += base.filter((q) => q.type === target).length;
         boostedCount += boosted.filter((q) => q.type === target).length;
      }
      expect(boostedCount).toBeGreaterThan(baseCount);
   });

   it("verifies exact math utility functions against known mathematical identities", () => {
      expect(gcd(48, 18)).toBe(6);
      expect(lcm(12, 18)).toBe(36);
      expect(simplifyFrac(18, 24)).toEqual([3, 4]);
      expect(simplifyFrac(-6, 9)).toEqual([-2, 3]);
      expect(nCr(8, 3)).toBe(56);
      expect(nPr(8, 3)).toBe(336);
      expect(eulerTotient(12)).toBe(4);
      expect(eulerTotient(24)).toBe(8);
      expect(modPow(2, 16, 17)).toBe(1);
      expect(modPow(7, 100, 10)).toBe(1);
   });
});
