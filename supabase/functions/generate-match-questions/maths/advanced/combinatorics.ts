import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, factorial, nCr, nPr, pick, randInt } from "../mathUtils.ts";

export const combinatoricsModule: MathModule = {
   archetype: "adv_math_combinatorics",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               // Factorial or ratio n! / (n-2)!
               const n = randInt(5, 11, rng);
               const ans = n * (n - 1);
               const key = `adv:comb:facratio:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [n * n, (n * (n - 1)) / 2, n * (n - 2), ans + n],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_combinatorics",
                  prompt: `Evaluate $\\frac{${n}!}{${n - 2}!}$:`,
                  choices,
                  answer,
                  explanation: `$\\frac{${n}!}{${n - 2}!} = ${n} \\times ${n - 1} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               const n = randInt(3, 6, rng);
               const ans = factorial(n);
               const key = `adv:comb:fac:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [n * (n - 1), factorial(n - 1), ans * 2, n * n],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_combinatorics",
                  prompt: `In how many ways can $${n}$ distinct books be arranged in a row?`,
                  choices,
                  answer,
                  explanation: `$${n}! = ${ans}$ linear arrangements.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            // Combinations C(n, r) with P(n, r) trap!
            const pairs: ReadonlyArray<[number, number]> = [
               [5, 2], [6, 2], [7, 2], [8, 2], [9, 2], [5, 3], [6, 3], [7, 3], [8, 3], [6, 4],
            ];
            const [n, r] = pick(pairs, rng);
            const ans = nCr(n, r);
            const permTrap = nPr(n, r);
            const key = `adv:comb:ncr:${n}:${r}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [permTrap, n * r, ans + n, Math.max(1, ans - r)],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_combinatorics",
               prompt: `Evaluate $\\binom{${n}}{${r}}$:`,
               choices,
               answer,
               explanation: `$\\binom{${n}}{${r}} = \\frac{${n}!}{${r}!${n - r}!} = ${ans}$ (whereas $P(${n},${r}) = ${permTrap}$).`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Permutations P(n, r) with C(n, r) trap
               const pairs: ReadonlyArray<[number, number]> = [[5, 2], [6, 2], [7, 2], [5, 3], [6, 3], [4, 3], [8, 2], [9, 2]];
               const [n, r] = pick(pairs, rng);
               const ans = nPr(n, r);
               const combTrap = nCr(n, r);
               const key = `adv:comb:npr:${n}:${r}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [combTrap, n ** r, n * r, ans + n],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_combinatorics",
                  prompt: `How many ways can Gold${r === 3 ? ", Silver, and Bronze" : " and Silver"} medals be awarded among $${n}$ runners?`,
                  choices,
                  answer,
                  explanation: `Order matters: $P(${n}, ${r}) = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Distinct anagrams with repeated letters!
               const words: ReadonlyArray<[string, number, string]> = [
                  ["LEVEL", 30, "5! / (2! × 2!) = 120 / 4 = 30"],
                  ["NOON", 6, "4! / (2! × 2!) = 24 / 4 = 6"],
                  ["BOOK", 12, "4! / 2! = 24 / 2 = 12"],
                  ["APPLE", 60, "5! / 2! = 120 / 2 = 60"],
                  ["ROBOT", 60, "5! / 2! = 120 / 2 = 60"],
                  ["SEEDS", 30, "5! / (2! × 2!) = 120 / 4 = 30"],
                  ["MAMA", 6, "4! / (2! × 2!) = 24 / 4 = 6"],
                  ["PEPPER", 60, "6! / (3! × 2!) = 720 / 12 = 60"],
                  ["BANANA", 60, "6! / (3! × 2!) = 720 / 12 = 60"],
                  ["RADAR", 30, "5! / (2! × 2!) = 120 / 4 = 30"],
               ];
               const [word, ans, why] = pick(words, rng);
               const key = `adv:comb:anag:${word}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [factorial(word.length), ans * 2, Math.max(2, Math.round(ans / 2)), ans + 12],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_combinatorics",
                  prompt: `How many distinct letter arrangements can be formed from the word "${word}"?`,
                  choices,
                  answer,
                  explanation: `Divide by factorials of repeated letters: $${why}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Binomial coefficient of x^k in (x + a)^n
               const configs: ReadonlyArray<[number, number, number]> = [
                  [4, 2, 2], // C(4,2)*2^2 = 24
                  [4, 2, 3], // C(4,1)*2^3 = 32
                  [5, 2, 2], // C(5,2)*2^2 = 40
                  [5, 2, 3], // C(5,3)*2^3 = 80
                  [4, 3, 2], // C(4,2)*3^2 = 54
                  [3, 2, 2], // C(3,2)*2^2 = 12
                  [3, 3, 2], // C(3,2)*3^2 = 27
                  [5, 2, 1], // C(5,1)*2 = 10
               ];
               const [n, a, k] = pick(configs, rng); // coefficient of x^{n-k} = C(n,k)*a^k
               const xPow = n - k;
               const ans = nCr(n, k) * (a ** k);
               const key = `adv:comb:binom:${n}:${a}:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const forgotATrap = nCr(n, k);
               const forgotCTrap = a ** k;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [forgotATrap, forgotCTrap, nCr(n, k) * a, ans * 2],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_combinatorics",
                  prompt: `Find the coefficient of $x${xPow === 1 ? "" : `^{${xPow}}`}$ in the expansion of $(x + ${a})^{${n}}$:`,
                  choices,
                  answer,
                  explanation: `$\\binom{${n}}{${k}} \\cdot ${a}^{${k}} = ${nCr(n, k)} \\times ${a ** k} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Circular permutations: (n - 1)!
               const n = pick([4, 5, 6, 7] as const, rng);
               const ans = factorial(n - 1);
               const key = `adv:comb:circ:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [factorial(n), Math.round(ans / 2), factorial(n - 2), n * (n - 1)],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_combinatorics",
                  prompt: `In how many distinct ways can $${n}$ people sit around a circular table (rotations identical)?`,
                  choices,
                  answer,
                  explanation: `Fix one seat to break rotation symmetry: $(${n} - 1)! = ${n - 1}! = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Pascal row sum, Stars & Bars, Derangements
         if (roll < 0.45) {
            const n = pick([5, 6, 7, 8, 9, 10] as const, rng);
            const ans = 2 ** n;
            const key = `adv:comb:pascal:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [2 ** (n - 1), 2 ** (n + 1), n * n, nCr(n, Math.floor(n / 2))],
               rng,
               { minVal: 4 },
            );
            return {
               type: "adv_math_combinatorics",
               prompt: `Evaluate $\\sum_{k=0}^{${n}} \\binom{${n}}{k}$:`,
               choices,
               answer,
               explanation: `Setting $x = y = 1$ in $(x+y)^{${n}}$ gives $\\sum_{k=0}^{${n}}\\binom{${n}}{k} = 2^{${n}} = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         } else {
            // Stars and bars: non-negative integer solutions to x + y + z = n -> C(n+2, 2)
            const n = randInt(4, 9, rng);
            const ans = nCr(n + 2, 2);
            const posTrap = nCr(n - 1, 2); // positive solutions trap!
            const key = `adv:comb:stars:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [posTrap, nCr(n, 2), n * 3, ans + n],
               rng,
               { minVal: 3 },
            );
            return {
               type: "adv_math_combinatorics",
               prompt: `How many non-negative integer solutions satisfy $x + y + z = ${n}$?`,
               choices,
               answer,
               explanation: `Stars and bars: $\\binom{${n} + 3 - 1}{3 - 1} = \\binom{${n + 2}}{2} = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
