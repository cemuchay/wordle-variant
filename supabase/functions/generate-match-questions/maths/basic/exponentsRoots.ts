import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatFracMath, pick, randInt } from "../mathUtils.ts";

export const exponentsRootsModule: MathModule = {
   archetype: "math_exponents",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               const n = randInt(4, 15, rng);
               const ans = n * n;
               const key = `exp:sq:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(ans, [n * 2, (n + 1) ** 2, (n - 1) ** 2, ans + 10], rng, { minVal: 4 });
               return {
                  type: "math_exponents",
                  prompt: `Evaluate: $${n}^2$`,
                  choices,
                  answer,
                  explanation: `$${n}^2 = ${n} \\times ${n} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               const r = randInt(3, 15, rng);
               const val = r * r;
               const key = `exp:sqrt:${val}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(r, [Math.round(val / 2), r + 1, r - 1, r + 2], rng, { minVal: 2 });
               return {
                  type: "math_exponents",
                  prompt: `Evaluate: $\\sqrt{${val}}$`,
                  choices,
                  answer,
                  explanation: `$${r} \\times ${r} = ${val}$, so $\\sqrt{${val}} = ${r}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            if (roll < 0.55) {
               const pairs: ReadonlyArray<[number, number]> = [
                  [2, 4], [2, 5], [2, 6], [2, 7], [3, 3], [3, 4], [4, 3], [5, 3], [6, 3], [10, 4],
               ];
               const [b, e] = pick(pairs, rng);
               const ans = b ** e;
               const key = `exp:pow:${b}:${e}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [b * e, b ** (e - 1), b ** (e + 1), e ** b],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "math_exponents",
                  prompt: `Evaluate: $${b}^${e}$`,
                  choices,
                  answer,
                  explanation: `$${b}^${e} = ${Array(e).fill(b).join(" \\times ")} = ${ans}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            } else {
               const r = pick([2, 3, 4, 5, 6, 7, 10] as const, rng);
               const val = r ** 3;
               const key = `exp:cbrt:${val}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(r, [Math.round(val / 3), r + 1, r - 1, r * 2], rng, { minVal: 1 });
               return {
                  type: "math_exponents",
                  prompt: `Evaluate: $\\sqrt[3]{${val}}$`,
                  choices,
                  answer,
                  explanation: `$${r}^3 = ${val}$, so $\\sqrt[3]{${val}} = ${r}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.55) {
               // Exponent laws: a^m × a^n = a^{m+n}
               const base = pick([2, 3, 5, 7, 10] as const, rng);
               const m = randInt(2, 6, rng);
               const n = randInt(2, 5, rng);
               const isMul = rng() < 0.65;
               const resExp = isMul ? m + n : m + n - n; // if div: (m+n) - n = m
               const qM = isMul ? m : m + n;
               const qN = n;
               const ans = `$${base}^{${resExp}}$`;
               const key = `exp:law:${base}:${isMul ? "mul" : "div"}:${qM}:${qN}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = isMul
                  ? [`$${base}^{${m * n}}$`, `$${base * base}^{${m + n}}$`, `$${base}^{${Math.abs(m - n) || 1}}$`]
                  : [`$${base}^{${Math.max(1, Math.round(qM / qN))}}$`, `$${base}^{${qM + qN}}$`, `$${base}^{${resExp + 1}}$`];
               const { answer, choices } = buildSymbolicChoices(
                  ans,
                  traps,
                  [`$${base}^{${resExp + 2}}$`, `$${base}^{${resExp + 1}}$`],
                  rng,
               );
               return {
                  type: "math_exponents",
                  prompt: `Simplify: $${base}^{${qM}} ${isMul ? "\\times" : "\\div"} ${base}^{${qN}}$`,
                  choices,
                  answer,
                  explanation: isMul
                     ? `Same base: add exponents ($${qM} + ${qN} = ${resExp}$) to get ${ans}.`
                     : `Same base: subtract exponents ($${qM} - ${qN} = ${resExp}$) to get ${ans}.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Zero exponent trap: a^0 + b^1
               const a = randInt(3, 19, rng);
               const b = randInt(2, 12, rng);
               const ans = 1 + b;
               const key = `exp:zero:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(ans, [b, a + b, 1, 0], rng, { minVal: 0 });
               return {
                  type: "math_exponents",
                  prompt: `Evaluate: $${a}^0 + ${b}^1$`,
                  choices,
                  answer,
                  explanation: `Any non-zero number to the power $0$ equals $1$: $1 + ${b} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Negative exponents: b^{-e} = 1 / b^e
               const pairs: ReadonlyArray<[number, number]> = [[2, 2], [2, 3], [2, 4], [3, 2], [3, 3], [4, 2], [5, 2], [10, 2]];
               const [b, e] = pick(pairs, rng);
               const denom = b ** e;
               const ans = formatFracMath(1, denom);
               const key = `exp:neg:${b}:${e}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [`$-${denom}$`, `$-${b * e}$`, formatFracMath(1, b * e), `$${denom}$`];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{1}{2}$", "$\\frac{1}{4}$"], rng);
               return {
                  type: "math_exponents",
                  prompt: `Evaluate: $${b}^{-${e}}$`,
                  choices,
                  answer,
                  explanation: `A negative exponent means reciprocal: $${b}^{-${e}} = \\frac{1}{${b}^${e}} = \\frac{1}{${denom}}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Power of a power: (a^m)^n = a^{mn}
               const base = pick([2, 3, 5, 7] as const, rng);
               const m = randInt(2, 4, rng);
               const n = randInt(2, 4, rng);
               const ans = `$${base}^{${m * n}}$`;
               const key = `exp:powpow:${base}:${m}:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [`$${base}^{${m + n}}$`, `$${base}^{${m ** n}}$`, `$${base * n}^{${m}}$`];
               const { answer, choices } = buildSymbolicChoices(ans, traps, [`$${base}^{${m * n + 1}}$`], rng);
               return {
                  type: "math_exponents",
                  prompt: `Simplify: $(${base}^${m})^${n}$`,
                  choices,
                  answer,
                  explanation: `Multiply exponents: $(${base}^${m})^${n} = ${base}^{${m} \\times ${n}} = ${base}^{${m * n}}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         // Tier 5: Fractional exponents a^{p/q} or simplifying radicals sqrt(k^2 * r)
         if (roll < 0.55) {
            const items: ReadonlyArray<[number, number, number, number]> = [
               [4, 3, 2, 8],
               [9, 3, 2, 27],
               [16, 3, 2, 64],
               [25, 3, 2, 125],
               [8, 2, 3, 4],
               [27, 2, 3, 9],
               [64, 2, 3, 16],
               [16, 3, 4, 8],
               [32, 2, 5, 4],
               [81, 3, 4, 27],
            ];
            const [base, num, den, ans] = pick(items, rng);
            const key = `exp:fracpow:${base}:${num}:${den}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [Math.round((base * num) / den), ans * 2, Math.max(2, Math.round(ans / 2)), ans + base],
               rng,
               { minVal: 2 },
            );
            return {
               type: "math_exponents",
               prompt: `Evaluate: $${base}^{\\frac{${num}}{${den}}}$`,
               choices,
               answer,
               explanation: `Take the $${den}$-th root of $${base}$ first, then raise to power $${num}$: result is $${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         } else {
            const rads: ReadonlyArray<[number, number]> = [
               [2, 2], [3, 2], [4, 2], [5, 2], [6, 2],
               [2, 3], [3, 3], [4, 3], [5, 3],
               [2, 5], [3, 5], [4, 5],
            ];
            const [outer, inner] = pick(rads, rng);
            const n = outer * outer * inner;
            const ans = `$${outer}\\sqrt{${inner}}$`;
            const key = `exp:rad:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               `$${inner}\\sqrt{${outer}}$`,
               `$${outer * outer}\\sqrt{${inner}}$`,
               `$${outer + 1}\\sqrt{${inner}}$`,
               `$${outer}\\sqrt{${inner * 2}}$`,
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$2\\sqrt{2}$", "$3\\sqrt{2}$"], rng);
            return {
               type: "math_exponents",
               prompt: `Simplify: $\\sqrt{${n}}$`,
               choices,
               answer,
               explanation: `$\\sqrt{${n}} = \\sqrt{${outer * outer} \\times ${inner}} = ${outer}\\sqrt{${inner}}$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         }
      }
      return null;
   },
};
