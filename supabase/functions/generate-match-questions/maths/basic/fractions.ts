import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import {
   buildNumericChoices,
   buildSymbolicChoices,
   cleanDecimal,
   formatFracMath,
   gcd,
   pick,
   randInt,
   simplifyFrac,
} from "../mathUtils.ts";

const BASE_FRACS: ReadonlyArray<[number, number]> = [
   [1, 2],
   [1, 3],
   [2, 3],
   [1, 4],
   [3, 4],
   [1, 5],
   [2, 5],
   [3, 5],
   [4, 5],
   [1, 6],
   [5, 6],
   [3, 8],
   [5, 8],
   [7, 8],
   [2, 7],
   [3, 7],
   [4, 9],
   [5, 9],
];

export const fractionsModule: MathModule = {
   archetype: "math_fractions",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.55) {
               // Simplify fraction
               const [n, d] = pick(BASE_FRACS.slice(0, 11), rng);
               const mult = randInt(2, 7, rng);
               const qn = n * mult;
               const qd = d * mult;
               const ans = formatFracMath(n, d);
               const key = `frac:simp:${qn}:${qd}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  formatFracMath(n + 1, d),
                  formatFracMath(n, d + 1),
                  formatFracMath(d - n, d),
                  formatFracMath(n * 2, d + 1),
               ];
               const fallbacks = ["$\\frac{1}{2}$", "$\\frac{2}{3}$", "$\\frac{3}{4}$", "$\\frac{4}{5}$", "$\\frac{3}{5}$"];
               const { answer, choices } = buildSymbolicChoices(ans, traps, fallbacks, rng);
               return {
                  type: "math_fractions",
                  prompt: `Simplify $\\frac{${qn}}{${qd}}$ to lowest terms:`,
                  choices,
                  answer,
                  explanation: `Divide top and bottom by $\\text{GCD}(${qn}, ${qd}) = ${mult}$ to get ${ans}.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Fraction of an integer
               const [n, d] = pick([[1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [5, 6]] as const, rng);
               const k = randInt(4, 15, rng);
               const total = d * k;
               const ans = n * k;
               const key = `frac:of:${n}:${d}:${total}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [k, total - ans, ans + k, Math.max(1, ans - k)],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_fractions",
                  prompt: `What is $\\frac{${n}}{${d}}$ of $${total}$?`,
                  choices,
                  answer,
                  explanation: `$${total} \\div ${d} = ${k}$, then $${k} \\times ${n} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2 || tier === 3) {
            if (roll < 0.5) {
               // Add/subtract fractions with unlike denominators (classic add-num-add-den trap!)
               const pairs: ReadonlyArray<[number, number, number, number]> = [
                  [1, 2, 1, 3],
                  [1, 2, 1, 4],
                  [1, 3, 1, 4],
                  [2, 3, 1, 6],
                  [3, 4, 1, 8],
                  [2, 5, 1, 10],
                  [1, 3, 1, 6],
                  [3, 4, 1, 6],
                  [2, 3, 1, 4],
                  [3, 5, 1, 4],
                  [5, 6, 1, 4],
                  [5, 8, 1, 4],
               ];
               const [n1, d1, n2, d2] = pick(pairs, rng);
               const isSub = rng() < 0.45 && n1 * d2 > n2 * d1;
               const num = isSub ? n1 * d2 - n2 * d1 : n1 * d2 + n2 * d1;
               const den = d1 * d2;
               const [sn, sd] = simplifyFrac(num, den);
               const ans = formatFracMath(sn, sd);
               const op = isSub ? "-" : "+";
               const key = `frac:addsub:${n1}/${d1}:${op}:${n2}/${d2}`;
               if (used.has(key) && attempt < 6) continue;

               const naiveNum = isSub ? Math.abs(n1 - n2) || 1 : n1 + n2;
               const naiveDen = isSub ? Math.abs(d1 - d2) || (d1 + d2) : d1 + d2;
               const traps = [
                  formatFracMath(naiveNum, naiveDen),
                  formatFracMath(sn + 1, sd),
                  formatFracMath(Math.max(1, sn - 1), sd),
                  formatFracMath(sn, sd + 1),
               ];
               const fallbacks = ["$\\frac{1}{2}$", "$\\frac{5}{6}$", "$\\frac{7}{12}$", "$\\frac{11}{12}$", "$\\frac{3}{8}$"];
               const { answer, choices } = buildSymbolicChoices(ans, traps, fallbacks, rng);
               return {
                  type: "math_fractions",
                  prompt: `Calculate: $\\frac{${n1}}{${d1}} ${op} \\frac{${n2}}{${d2}}$`,
                  choices,
                  answer,
                  explanation: `Using a common denominator gives $\\frac{${num}}{${den}} = ${ans.slice(1, -1)}$.`,
                  difficulty: tier,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Fraction to decimal
               const items: ReadonlyArray<[number, number]> = [
                  [1, 8],
                  [3, 8],
                  [5, 8],
                  [7, 8],
                  [3, 5],
                  [4, 5],
                  [3, 4],
                  [7, 20],
                  [9, 20],
                  [11, 20],
                  [3, 25],
                  [7, 25],
                  [1, 16],
               ];
               const [n, d] = pick(items, rng);
               const ans = n / d;
               const key = `frac:dec:${n}:${d}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + 0.1, ans - 0.1, ans + 0.05, Number((n / (d + 2)).toFixed(3))],
                  rng,
                  { step: 0.025, minVal: 0.01, format: (v) => cleanDecimal(v, 4) },
               );
               return {
                  type: "math_fractions",
                  prompt: `Express $\\frac{${n}}{${d}}$ as a decimal:`,
                  choices,
                  answer,
                  explanation: `$${n} \\div ${d} = ${cleanDecimal(ans, 4)}$.`,
                  difficulty: tier,
                  conceptKey: key,
               };
            }
         }

         // Tier 4-5: Fraction division (invert-and-multiply trap) or comparing fractions
         if (roll < 0.6) {
            const [n1, d1] = pick([[2, 3], [3, 4], [4, 5], [5, 6], [3, 8], [5, 8], [2, 7], [4, 9]] as const, rng);
            const [n2, d2] = pick([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [5, 6]] as const, rng);
            if (n1 === n2 && d1 === d2 && attempt < 6) continue;
            const isDiv = roll < 0.38 || tier === 5;
            const rawNum = isDiv ? n1 * d2 : n1 * n2;
            const rawDen = isDiv ? d1 * n2 : d1 * d2;
            const [sn, sd] = simplifyFrac(rawNum, rawDen);
            const ans = formatFracMath(sn, sd);
            const op = isDiv ? "\\div" : "\\times";
            const key = `frac:${isDiv ? "div" : "mul"}:${n1}/${d1}:${n2}/${d2}`;
            if (used.has(key) && attempt < 6) continue;

            // Trap: forgot to invert on division (multiplied straight across instead!)
            const swapTrap = isDiv ? formatFracMath(n1 * n2, d1 * d2) : formatFracMath(n1 * d2, d1 * n2);
            const recipTrap = formatFracMath(sd, sn);
            const traps = [swapTrap, recipTrap, formatFracMath(sn + 1, sd), formatFracMath(sn, sd + 1)];
            const fallbacks = ["$\\frac{1}{2}$", "$\\frac{3}{4}$", "$\\frac{4}{3}$", "$\\frac{5}{6}$", "$\\frac{8}{9}$"];
            const { answer, choices } = buildSymbolicChoices(ans, traps, fallbacks, rng);
            return {
               type: "math_fractions",
               prompt: `Calculate: $\\frac{${n1}}{${d1}} ${op} \\frac{${n2}}{${d2}}$`,
               choices,
               answer,
               explanation: isDiv
                  ? `Invert and multiply: $\\frac{${n1}}{${d1}} \\times \\frac{${d2}}{${n2}} = ${ans.slice(1, -1)}$.`
                  : `Multiply straight across and simplify by $\\text{GCD} = ${gcd(rawNum, rawDen)}$: ${ans}.`,
               difficulty: tier,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            // Which fraction is largest?
            const quads: ReadonlyArray<ReadonlyArray<[number, number]>> = [
               [[5, 8], [7, 12], [3, 5], [11, 18]],
               [[7, 9], [3, 4], [5, 7], [11, 15]],
               [[5, 6], [7, 9], [4, 5], [13, 16]],
               [[4, 7], [5, 9], [7, 12], [11, 20]],
               [[8, 11], [5, 7], [7, 10], [9, 13]],
               [[9, 14], [5, 8], [7, 11], [3, 5]],
            ];
            const set = pick(quads, rng);
            const sorted = [...set].sort((a, b) => b[0] / b[1] - a[0] / a[1]);
            const best = sorted[0];
            const ans = formatFracMath(best[0], best[1]);
            const key = `frac:cmp:${best[0]}/${best[1]}:${sorted[1][0]}/${sorted[1][1]}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = sorted.slice(1).map(([n, d]) => formatFracMath(n, d));
            const { answer, choices } = buildSymbolicChoices(ans, traps, [], rng);
            return {
               type: "math_fractions",
               prompt: "Which of these fractions has the greatest value?",
               choices,
               answer,
               explanation: `${ans} $\\approx ${cleanDecimal(best[0] / best[1], 3)}$, larger than the other three options.`,
               difficulty: tier,
               conceptKey: key,
               preserveCase: true,
            };
         }
      }
      return null;
   },
};
