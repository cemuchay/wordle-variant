import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatFracMath, pick, randInt } from "../mathUtils.ts";

export const logsExponentialsModule: MathModule = {
   archetype: "adv_math_logs_exp",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            const pairs: ReadonlyArray<[number, number]> = [
               [2, 3], [2, 4], [2, 5], [2, 6], [3, 2], [3, 3], [3, 4], [4, 3], [5, 2], [5, 3], [10, 3], [10, 4],
            ];
            const [b, exp] = pick(pairs, rng);
            const val = b ** exp;
            const key = `adv:log:t1:${b}:${exp}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               exp,
               [Math.round(val / b), exp + 1, Math.max(1, exp - 1), exp * 2],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_logs_exp",
               prompt: `Evaluate $\\log_{${b}}(${val})$:`,
               choices,
               answer,
               explanation: `Since $${b}^{${exp}} = ${val}$, $\\log_{${b}}(${val}) = ${exp}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            if (roll < 0.5) {
               // Negative log: log_b(1 / b^k) = -k
               const pairs: ReadonlyArray<[number, number]> = [[2, 2], [2, 3], [2, 4], [3, 2], [3, 3], [5, 2], [10, 2], [10, 3]];
               const [b, k] = pick(pairs, rng);
               const denom = b ** k;
               const ans = -k;
               const key = `adv:log:neg:${b}:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [k, -k - 1, -k + 1, -denom],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_logs_exp",
                  prompt: `Evaluate $\\log_{${b}}\\left(\\frac{1}{${denom}}\\right)$:`,
                  choices,
                  answer,
                  explanation: `$\\frac{1}{${denom}} = ${b}^{-${k}}$, so $\\log_{${b}}(\\frac{1}{${denom}}) = -${k}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            } else {
               // ln(e^k) + ln(1)
               const k = randInt(2, 9, rng);
               const addConst = rng() < 0.5;
               const ans = k;
               const key = `adv:log:lne:${k}:${addConst ? 1 : 0}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [k + 1, k - 1, 1, k * 2],
                  rng,
                  { minVal: 0 },
               );
               return {
                  type: "adv_math_logs_exp",
                  prompt: addConst
                     ? `Evaluate $\\ln(e^{${k}}) + \\ln(1)$:`
                     : `Evaluate $\\ln(e^{${k}})$:`,
                  choices,
                  answer,
                  explanation: `$\\ln(e^{${k}}) = ${k}$ and $\\ln(1) = 0$, giving $${k}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Log sum / difference law: log_b(x) + log_b(y) = integer
               const setups: ReadonlyArray<[number, number, number, number]> = [
                  [6, 4, 9, 2],
                  [6, 12, 3, 2],
                  [10, 4, 25, 2],
                  [10, 20, 5, 2],
                  [10, 50, 2, 2],
                  [2, 12, 3, 2], // subtraction handled separately
                  [4, 2, 8, 2],
                  [6, 18, 2, 2],
                  [12, 4, 3, 1],
                  [15, 3, 5, 1],
               ];
               const [b, x, y, ans] = pick(setups.filter((s) => s[0] !== 2), rng);
               const key = `adv:log:sum:${b}:${x}:${y}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + 1, ans + 2, x + y, Math.max(1, ans - 1)],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_logs_exp",
                  prompt: `Evaluate $\\log_{${b}}(${x}) + \\log_{${b}}(${y})$:`,
                  choices,
                  answer,
                  explanation: `Combine logs: $\\log_{${b}}(${x} \\times ${y}) = \\log_{${b}}(${x * y}) = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Fractional exponent equation: (b^p)^x = b^q -> x = q/p
               const items: ReadonlyArray<[number, number, number, number]> = [
                  [4, 8, 3, 2],
                  [8, 4, 2, 3],
                  [9, 27, 3, 2],
                  [27, 9, 2, 3],
                  [4, 32, 5, 2],
                  [8, 16, 4, 3],
                  [16, 8, 3, 4],
                  [25, 125, 3, 2],
               ];
               const [base, rhs, q, p] = pick(items, rng);
               const ans = formatFracMath(q, p);
               const key = `adv:log:expeq:${base}:${rhs}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [formatFracMath(p, q), `$${Math.round(rhs / base) || 2}$`, formatFracMath(q + 1, p), `$${q}$`];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$2$", "$\\frac{1}{2}$"], rng);
               return {
                  type: "adv_math_logs_exp",
                  prompt: `Solve for $x$: $${base}^x = ${rhs}$`,
                  choices,
                  answer,
                  explanation: `Write both sides with common base: $${p}x = ${q} \\Rightarrow x = ${ans.slice(1, -1)}$.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Fractional log: log_{b^p}(b^q) = q/p
               const items: ReadonlyArray<[number, number, number, number]> = [
                  [4, 8, 3, 2],
                  [9, 27, 3, 2],
                  [8, 16, 4, 3],
                  [16, 8, 3, 4],
                  [27, 9, 2, 3],
                  [25, 5, 1, 2],
                  [8, 2, 1, 3],
                  [16, 2, 1, 4],
               ];
               const [base, val, q, p] = pick(items, rng);
               const ans = formatFracMath(q, p);
               const key = `adv:log:fraclog:${base}:${val}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [formatFracMath(p, q), `$${q}$`, `$${p}$`, formatFracMath(-q, p)];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$2$", "$3$"], rng);
               return {
                  type: "adv_math_logs_exp",
                  prompt: `Evaluate $\\log_{${base}}(${val})$:`,
                  choices,
                  answer,
                  explanation: `Since $${base}^{${q}/${p}} = ${val}$, $\\log_{${base}}(${val}) = ${ans.slice(1, -1)}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // e^{k ln(a)} = a^k
               const a = randInt(2, 5, rng);
               const k = a <= 3 ? randInt(2, 4, rng) : 2;
               const ans = a ** k;
               const key = `adv:log:eln:${k}:${a}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [k * a, k ** a, a + k, ans * a],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_logs_exp",
                  prompt: `Evaluate $e^{${k}\\ln(${a})}$:`,
                  choices,
                  answer,
                  explanation: `$e^{${k}\\ln(${a})} = e^{\\ln(${a}^{${k}})} = ${a}^{${k}} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Nested logs OR change-of-base telescoping product
         if (roll < 0.5) {
            const nested: ReadonlyArray<{ id: string; prompt: string; ans: number; traps: number[]; exp: string }> = [
               { id: "n1", prompt: "Evaluate $\\log_2(\\log_3(81))$:", ans: 2, traps: [4, 3, 1], exp: "$\\log_3(81) = 4$, then $\\log_2(4) = 2$." },
               { id: "n2", prompt: "Evaluate $\\log_2(\\log_2(16))$:", ans: 2, traps: [4, 8, 1], exp: "$\\log_2(16) = 4$, then $\\log_2(4) = 2$." },
               { id: "n3", prompt: "Evaluate $\\log_3(\\log_2(8))$:", ans: 1, traps: [3, 2, 0], exp: "$\\log_2(8) = 3$, then $\\log_3(3) = 1$." },
               { id: "n4", prompt: "Evaluate $\\log_2(\\log_2(256))$:", ans: 3, traps: [8, 4, 2], exp: "$\\log_2(256) = 8$, then $\\log_2(8) = 3$." },
               { id: "n5", prompt: "Evaluate $\\log_3(\\log_2(512))$:", ans: 2, traps: [9, 3, 1], exp: "$\\log_2(512) = 9$, then $\\log_3(9) = 2$." },
               { id: "n6", prompt: "Evaluate $\\log_5(\\log_2(32))$:", ans: 1, traps: [5, 2, 0], exp: "$\\log_2(32) = 5$, then $\\log_5(5) = 1$." },
            ];
            const item = pick(nested, rng);
            const key = `adv:log:nest:${item.id}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(item.ans, item.traps, rng, { minVal: 0 });
            return {
               type: "adv_math_logs_exp",
               prompt: item.prompt,
               choices,
               answer,
               explanation: item.exp,
               difficulty: 5,
               conceptKey: key,
            };
         } else {
            // Change-of-base telescoping: log_a(b) * log_b(a^k) = k
            const chains: ReadonlyArray<[number, number, number]> = [
               [2, 3, 8],
               [2, 5, 16],
               [3, 5, 27],
               [3, 7, 81],
               [2, 7, 32],
               [5, 3, 25],
               [5, 2, 125],
            ];
            const [a, b, c] = pick(chains, rng);
            const ans = Math.round(Math.log(c) / Math.log(a));
            const key = `adv:log:cob:${a}:${b}:${c}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [ans + 1, Math.max(1, ans - 1), b, ans * 2],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_logs_exp",
               prompt: `Evaluate $\\log_{${a}}(${b}) \\cdot \\log_{${b}}(${c})$:`,
               choices,
               answer,
               explanation: `By change of base, $\\frac{\\ln ${b}}{\\ln ${a}} \\cdot \\frac{\\ln ${c}}{\\ln ${b}} = \\log_{${a}}(${c}) = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
