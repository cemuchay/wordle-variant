import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, cleanDecimal, pick, randInt } from "../mathUtils.ts";

export const arithmeticModule: MathModule = {
   archetype: "math_arithmetic",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.3) {
               const a = randInt(12, 68, rng);
               const b = randInt(11, 59, rng);
               const ans = a + b;
               const key = `arith:add:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(ans, [ans + 10, ans - 10, ans + 1, ans - 1], rng);
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} + ${b}$`,
                  choices,
                  answer,
                  explanation: `$${a} + ${b} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else if (roll < 0.55) {
               const b = randInt(11, 48, rng);
               const ans = randInt(12, 65, rng);
               const a = b + ans;
               const key = `arith:sub:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(ans, [ans + 10, ans - 10, ans + 2, ans - 2], rng);
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} - ${b}$`,
                  choices,
                  answer,
                  explanation: `$${a} - ${b} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else if (roll < 0.8) {
               const a = randInt(3, 12, rng);
               const b = randInt(3, 12, rng);
               const ans = a * b;
               const key = `arith:mul:${Math.min(a, b)}:${Math.max(a, b)}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [a * (b + 1), a * (b - 1), (a + 1) * b, a + b],
                  rng,
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} \\times ${b}$`,
                  choices,
                  answer,
                  explanation: `$${a} \\times ${b} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               const b = randInt(3, 12, rng);
               const ans = randInt(3, 12, rng);
               const a = b * ans;
               const key = `arith:div:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(ans, [ans + 1, ans - 1, ans + 2, b], rng, { minVal: 1 });
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} \\div ${b}$`,
                  choices,
                  answer,
                  explanation: `$${b} \\times ${ans} = ${a}$, so $${a} \\div ${b} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            if (roll < 0.35) {
               const a = randInt(45, 185, rng);
               const b = randInt(26, 98, rng);
               const ans = a + b;
               const key = `arith:t2add:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(ans, [ans - 10, ans + 10, ans - 1, ans + 2], rng);
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} + ${b}$`,
                  choices,
                  answer,
                  explanation: `$${a} + ${b} = ${ans}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            } else if (roll < 0.7) {
               const a = randInt(13, 19, rng);
               const b = randInt(4, 9, rng);
               const ans = a * b;
               const key = `arith:t2mul:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + b, ans - b, ans + 10, ans - 10],
                  rng,
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} \\times ${b}$`,
                  choices,
                  answer,
                  explanation: `$${a} \\times ${b} = 10 \\times ${b} + ${a - 10} \\times ${b} = ${ans}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            } else {
               const a = randInt(-18, -4, rng);
               const b = randInt(6, 25, rng);
               const ans = a + b;
               const key = `arith:t2signed:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [Math.abs(a) + b, -(Math.abs(a) + b), -ans, ans + 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} + ${b}$`,
                  choices,
                  answer,
                  explanation: `Start at $${a}$ and move up $${b}$: $${a} + ${b} = ${ans}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.35) {
               // Mental trick: 25 × 4k or 5 × even
               const k = randInt(3, 19, rng);
               const mult = k * 4;
               const ans = 25 * mult;
               const key = `arith:t3qtr:${mult}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + 25, ans - 25, ans + 100, ans - 100],
                  rng,
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Mental maths: $25 \\times ${mult}$`,
                  choices,
                  answer,
                  explanation: `$25 \\times ${mult} = 100 \\times ${k} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else if (roll < 0.68) {
               // Clean 1-decimal arithmetic
               const a10 = randInt(12, 85, rng);
               const b10 = randInt(11, 64, rng);
               const isSub = rng() < 0.45 && a10 > b10 + 5;
               const res10 = isSub ? a10 - b10 : a10 + b10;
               const aStr = cleanDecimal(a10 / 10, 1);
               const bStr = cleanDecimal(b10 / 10, 1);
               const ans = res10 / 10;
               const op = isSub ? "-" : "+";
               const key = `arith:t3dec:${a10}:${op}:${b10}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [(res10 + 10) / 10, (res10 - 10) / 10, (res10 + 1) / 10, (res10 - 1) / 10],
                  rng,
                  { step: 0.1, format: (n) => cleanDecimal(n, 1) },
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${aStr} ${op} ${bStr}$`,
                  choices,
                  answer,
                  explanation: `$${aStr} ${op} ${bStr} = ${cleanDecimal(ans, 1)}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Signed multiplication
               const a = -randInt(4, 14, rng);
               const b = rng() < 0.5 ? -randInt(3, 12, rng) : randInt(3, 12, rng);
               const ans = a * b;
               const key = `arith:t3negmul:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [-ans, ans + Math.abs(a), ans - Math.abs(a), a + b],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $(${a}) \\times (${b})$`,
                  choices,
                  answer,
                  explanation: `${a < 0 && b < 0 ? "Negative × negative is positive" : "Negative × positive is negative"}: $(${a}) \\times (${b}) = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.4) {
               // 99 × k or 101 × k mental shortcut
               const near = rng() < 0.5 ? 99 : 101;
               const k = randInt(12, 48, rng);
               const ans = near * k;
               const key = `arith:t4near:${near}:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const trapSign = near === 99 ? 100 * k + k : 100 * k - k;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [trapSign, ans + 10, ans - 10, 100 * k],
                  rng,
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Mental maths: $${near} \\times ${k}$`,
                  choices,
                  answer,
                  explanation: `$${near} \\times ${k} = (100 ${near === 99 ? "- 1" : "+ 1"}) \\times ${k} = ${100 * k} ${near === 99 ? "-" : "+"} ${k} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else if (roll < 0.72) {
               // 15 × even mental shortcut
               const half = randInt(7, 29, rng);
               const b = half * 2;
               const ans = 15 * b;
               const key = `arith:t4fifteen:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + 15, ans - 15, ans + 30, 10 * b + half],
                  rng,
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Mental maths: $15 \\times ${b}$`,
                  choices,
                  answer,
                  explanation: `$15 \\times ${b} = 30 \\times ${half} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Decimal division: a ÷ 0.25 or a ÷ 0.5
               const divisor = pick([0.25, 0.5, 0.2] as const, rng);
               const factor = Math.round(1 / divisor);
               const a = randInt(9, 45, rng);
               const ans = a * factor;
               const key = `arith:t4decdiv:${a}:${divisor}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [Math.round(a * divisor), a * (factor - 1), a * (factor + 1), ans + 10],
                  rng,
               );
               return {
                  type: "math_arithmetic",
                  prompt: `Calculate: $${a} \\div ${divisor}$`,
                  choices,
                  answer,
                  explanation: `Dividing by $${divisor}$ is multiplying by $${factor}$: $${a} \\times ${factor} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Difference-of-squares shortcut, 125 × 8k, and multi-term cancellation
         if (roll < 0.45) {
            const base = pick([20, 30, 40, 50, 60, 70, 80, 100] as const, rng);
            const d = randInt(1, 6, rng);
            const a = base - d;
            const b = base + d;
            const ans = base * base - d * d;
            const key = `arith:t5dos:${base}:${d}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [base * base + d * d, base * base - d, ans + 10, ans - 10],
               rng,
            );
            return {
               type: "math_arithmetic",
               prompt: `Mental maths: $${a} \\times ${b}$`,
               choices,
               answer,
               explanation: `Difference of squares: $(${base}-${d})(${base}+${d}) = ${base}^2 - ${d}^2 = ${base * base} - ${d * d} = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         } else if (roll < 0.75) {
            const k = randInt(2, 12, rng);
            const mult = k * 8;
            const ans = 125 * mult;
            const key = `arith:t5_125:${mult}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [ans + 125, ans - 125, ans + 1000, k * 800],
               rng,
            );
            return {
               type: "math_arithmetic",
               prompt: `Mental maths: $125 \\times ${mult}$`,
               choices,
               answer,
               explanation: `$125 \\times 8 = 1000$, so $125 \\times ${mult} = 1000 \\times ${k} = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         } else {
            // Difference of consecutive squares: n^2 - (n-1)^2 = 2n - 1
            const n = randInt(25, 95, rng);
            const ans = 2 * n - 1;
            const key = `arith:t5sqdiff:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [2 * n + 1, 2 * n, n - 1, ans - 2],
               rng,
            );
            return {
               type: "math_arithmetic",
               prompt: `Calculate: $${n}^2 - ${n - 1}^2$`,
               choices,
               answer,
               explanation: `$a^2 - b^2 = (a-b)(a+b) = 1 \\times (${n} + ${n - 1}) = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
