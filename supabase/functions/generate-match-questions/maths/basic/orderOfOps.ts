import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, randInt } from "../mathUtils.ts";

export const orderOfOpsModule: MathModule = {
   archetype: "math_order_ops",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier <= 2) {
            if (roll < 0.55) {
               // Classic a + b × c left-to-right trap
               const a = randInt(3, 15, rng);
               const b = randInt(2, 9, rng);
               const c = randInt(2, 8, rng);
               const ans = a + b * c;
               const ltrTrap = (a + b) * c;
               const key = `bodmas:addmul:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ltrTrap, a * b + c, ans + c, ans - b],
                  rng,
               );
               return {
                  type: "math_order_ops",
                  prompt: `Evaluate: $${a} + ${b} \\times ${c}$`,
                  choices,
                  answer,
                  explanation: `Multiply before adding: $${b} \\times ${c} = ${b * c}$, then $${a} + ${b * c} = ${ans}$.`,
                  difficulty: tier,
                  conceptKey: key,
               };
            } else {
               // Parentheses override: (a + b) × c or a - b × c
               const a = randInt(2, 9, rng);
               const b = randInt(2, 8, rng);
               const c = randInt(2, 7, rng);
               const ans = (a + b) * c;
               const noParenTrap = a + b * c;
               const key = `bodmas:paren:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [noParenTrap, a * c + b, ans + c, ans - c],
                  rng,
               );
               return {
                  type: "math_order_ops",
                  prompt: `Evaluate: $(${a} + ${b}) \\times ${c}$`,
                  choices,
                  answer,
                  explanation: `Parentheses first: $${a} + ${b} = ${a + b}$, then $${a + b} \\times ${c} = ${ans}$.`,
                  difficulty: tier,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Left-to-right ÷ then × trap: (k*b*c) ÷ b × c
               const b = randInt(2, 7, rng);
               const c = randInt(2, 5, rng);
               const q = randInt(2, 8, rng);
               const a = q * b;
               // Ensure a ÷ (b × c) is a distinct integer trap when possible
               const ans = q * c;
               const mulFirstTrap = a % (b * c) === 0 ? a / (b * c) : Math.max(1, Math.round(q / c));
               const key = `bodmas:divmul:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [mulFirstTrap, q + c, ans + b, Math.max(1, ans - c)],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_order_ops",
                  prompt: `Evaluate: $${a} \\div ${b} \\times ${c}$`,
                  choices,
                  answer,
                  explanation: `Division and multiplication run left-to-right: $(${a} \\div ${b}) \\times ${c} = ${q} \\times ${c} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Power before multiplication: a + b × c^2
               const a = randInt(2, 12, rng);
               const b = randInt(2, 5, rng);
               const c = randInt(2, 5, rng);
               const ans = a + b * c * c;
               const mulBeforePowTrap = a + (b * c) * (b * c);
               const addFirstTrap = (a + b) * c * c;
               const key = `bodmas:powmul:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [mulBeforePowTrap, addFirstTrap, a + b * c * 2, ans + b],
                  rng,
               );
               return {
                  type: "math_order_ops",
                  prompt: `Evaluate: $${a} + ${b} \\times ${c}^2$`,
                  choices,
                  answer,
                  explanation: `Powers first ($${c}^2 = ${c * c}$), then multiply ($${b} \\times ${c * c} = ${b * c * c}$), then add $${a} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Two-term subtraction & division: a - b × c + d ÷ e
               const e = randInt(2, 6, rng);
               const dq = randInt(2, 9, rng);
               const d = e * dq;
               const b = randInt(2, 6, rng);
               const c = randInt(2, 6, rng);
               const a = randInt(b * c + 2, b * c + 25, rng);
               const ans = a - b * c + dq;
               const trapSubAll = a - (b * c + dq);
               const trapLtr = (a - b) * c + dq;
               const key = `bodmas:t4mix:${a}:${b}:${c}:${d}:${e}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [trapSubAll, trapLtr, ans + 2 * dq, ans - 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_order_ops",
                  prompt: `Evaluate: $${a} - ${b} \\times ${c} + ${d} \\div ${e}$`,
                  choices,
                  answer,
                  explanation: `$${a} - ${b * c} + ${dq} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Classic unary minus before exponent: -a^2 + (-b)^2
               const a = randInt(2, 7, rng);
               const b = randInt(2, 7, rng);
               if (a === b && attempt < 5) continue;
               const ans = -(a * a) + b * b;
               const bothPosTrap = a * a + b * b;
               const bothNegTrap = -(a * a) - b * b;
               const key = `bodmas:t4negsq:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [bothPosTrap, bothNegTrap, -ans, (b - a) * (b - a)],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_order_ops",
                  prompt: `Evaluate: $-${a}^2 + (-${b})^2$`,
                  choices,
                  answer,
                  explanation: `$-${a}^2 = -(${a}^2) = -${a * a}$, while $(-${b})^2 = ${b * b}$, giving $-${a * a} + ${b * b} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Nested brackets + powers + division
         const p = randInt(2, 4, rng);
         const q = randInt(2, 5, rng);
         const r = randInt(2, 5, rng);
         const k = randInt(2, 4, rng);
         const inner = p * p + q; // e.g. 4 + 3 = 7
         const ans = r * inner - k * k;
         const trapOrder = r * (p * p) + q - k * k;
         const trapNegSq = r * inner + k * k;
         const key = `bodmas:t5nest:${p}:${q}:${r}:${k}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildNumericChoices(
            ans,
            [trapOrder, trapNegSq, ans + k, ans - q],
            rng,
            { allowNegative: true },
         );
         return {
            type: "math_order_ops",
            prompt: `Evaluate: $${r}(${p}^2 + ${q}) - ${k}^2$`,
            choices,
            answer,
            explanation: `Inside brackets: $${p}^2 + ${q} = ${inner}$. Then $${r} \\times ${inner} - ${k * k} = ${r * inner} - ${k * k} = ${ans}$.`,
            difficulty: 5,
            conceptKey: key,
         };
      }
      return null;
   },
};
