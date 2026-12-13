import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, cleanDecimal, formatFracMath, nCr, pick, randInt } from "../mathUtils.ts";

export const advancedProbabilityModule: MathModule = {
   archetype: "adv_math_adv_probability",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Inclusion-exclusion P(A U B) = P(A) + P(B) - P(A ∩ B)
            const pa10 = randInt(3, 6, rng);
            const pb10 = randInt(3, 6, rng);
            const pab10 = randInt(1, Math.min(pa10, pb10) - 1, rng);
            const ans10 = pa10 + pb10 - pab10;
            if (ans10 > 9) continue;
            const ans = ans10 / 10;
            const key = `adv:prob:union:${pa10}:${pb10}:${pab10}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [(pa10 + pb10) / 10, (pa10 + pb10 + pab10) / 10, (ans10 - 1) / 10, (ans10 + 1) / 10],
               rng,
               { step: 0.1, minVal: 0.1, format: (n) => cleanDecimal(n, 2) },
            );
            return {
               type: "adv_math_adv_probability",
               prompt: `If $P(A) = ${pa10 / 10}$, $P(B) = ${pb10 / 10}$, and $P(A \\cap B) = ${pab10 / 10}$, find $P(A \\cup B)$:`,
               choices,
               answer,
               explanation: `$P(A \\cup B) = P(A) + P(B) - P(A \\cap B) = ${pa10 / 10} + ${pb10 / 10} - ${pab10 / 10} = ${ans}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            // Conditional probability P(A | B) = P(A ∩ B) / P(B)
            const configs: ReadonlyArray<[number, number, number, number]> = [
               [0.15, 0.5, 3, 10],
               [0.2, 0.5, 2, 5],
               [0.25, 0.5, 1, 2],
               [0.12, 0.4, 3, 10],
               [0.2, 0.4, 1, 2],
               [0.3, 0.4, 3, 4],
               [0.15, 0.3, 1, 2],
               [0.2, 0.8, 1, 4],
               [0.6, 0.8, 3, 4],
               [0.18, 0.6, 3, 10],
               [0.24, 0.6, 2, 5],
            ];
            const [pab, pb, n, d] = pick(configs, rng);
            const ans = n / d;
            const key = `adv:prob:cond:${pab}:${pb}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [Number((pab * pb).toFixed(2)), pab, pb, Number((1 - ans).toFixed(2))],
               rng,
               { step: 0.05, minVal: 0.05, format: (v) => cleanDecimal(v, 2) },
            );
            return {
               type: "adv_math_adv_probability",
               prompt: `If $P(A \\cap B) = ${pab}$ and $P(B) = ${pb}$, find $P(A \\mid B)$:`,
               choices,
               answer,
               explanation: `$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{${pab}}{${pb}} = ${cleanDecimal(ans, 2)}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // "At least one" complement: 1 - (1 - p)^n
               const setups: ReadonlyArray<[number, number, number, number, string]> = [
                  [1, 2, 3, 7, "flipping 3 fair coins and getting at least one head"],
                  [1, 2, 4, 15, "flipping 4 fair coins and getting at least one head"],
                  [1, 3, 2, 5, "two independent shots (each $p=\\frac{1}{3}$) scoring at least once"],
                  [1, 4, 2, 7, "two independent tries (each $p=\\frac{1}{4}$) succeeding at least once"],
                  [1, 6, 2, 11, "rolling two fair dice and getting at least one 6"],
               ];
               const [pn, pd, n, ansNum, desc] = pick(setups, rng);
               const ansDen = pd ** n;
               const ans = formatFracMath(ansNum, ansDen);
               const key = `adv:prob:atleast:${pn}/${pd}:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  formatFracMath(ansDen - ansNum, ansDen), // complement (zero successes)!
                  formatFracMath(pn * n, pd), // naive n*p trap!
                  formatFracMath(pn ** n, ansDen),
                  formatFracMath(ansNum - 1, ansDen),
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{1}{2}$", "$\\frac{3}{4}$"], rng);
               return {
                  type: "adv_math_adv_probability",
                  prompt: `Find the probability of ${desc}:`,
                  choices,
                  answer,
                  explanation: `$1 - \\left(1 - \\frac{${pn}}{${pd}}\\right)^{${n}} = 1 - \\frac{${ansDen - ansNum}}{${ansDen}} = ${ans.slice(1, -1)}$.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Expected value E[aX + b]
               const ex = randInt(2, 8, rng);
               const a = randInt(2, 5, rng);
               const b = pick([-7, -5, -3, 3, 5, 7, 9] as const, rng);
               const ans = a * ex + b;
               const key = `adv:prob:linex:${ex}:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [a * ex, a * a * ex + b, a * (ex + b), ans + a],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_adv_probability",
                  prompt: `If $E[X] = ${ex}$, find $E[${a}X ${b > 0 ? `+ ${b}` : `- ${Math.abs(b)}` }]$:`,
                  choices,
                  answer,
                  explanation: `Linearity of expectation: $E[${a}X ${b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`}] = ${a}(${ex}) ${b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            // Variance scaling trap: Var(aX + b) = a^2 Var(X)!
            const v = randInt(2, 7, rng);
            const a = pick([-4, -3, -2, 2, 3, 4, 5] as const, rng);
            const b = randInt(3, 15, rng);
            const ans = a * a * v;
            const key = `adv:prob:var:${v}:${a}:${b}`;
            if (used.has(key) && attempt < 6) continue;
            const linearTrap = Math.abs(a) * v;
            const addBTrap = a * a * v + b;
            const negTrap = a < 0 ? a * v : a * v + b;
            const { answer, choices } = buildNumericChoices(
               ans,
               [linearTrap, addBTrap, negTrap, ans + v],
               rng,
               { allowNegative: a < 0 },
            );
            return {
               type: "adv_math_adv_probability",
               prompt: `If $\\text{Var}(X) = ${v}$, find $\\text{Var}(${a}X + ${b})$:`,
               choices,
               answer,
               explanation: `$\\text{Var}(aX + b) = a^2\\text{Var}(X) = (${a})^2(${v}) = ${ans}$ (adding $${b}$ does not affect variance!).`,
               difficulty: 4,
               conceptKey: key,
            };
         }

         // Tier 5: Exact binomial probability P(X = k) OR Geometric mean 1/p
         if (roll < 0.55) {
            // Fair coin binomial P(X = k) for n = 4 or 5
            const n = pick([4, 5] as const, rng);
            const k = n === 4 ? pick([1, 2, 3] as const, rng) : pick([2, 3] as const, rng);
            const ways = nCr(n, k);
            const denom = 2 ** n;
            const ans = formatFracMath(ways, denom);
            const key = `adv:prob:binom:${n}:${k}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               formatFracMath(1, denom), // forgot C(n, k)!
               formatFracMath(k, n),
               formatFracMath(ways - 1, denom),
               formatFracMath(ways + 1, denom),
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{1}{2}$", "$\\frac{1}{4}$"], rng);
            return {
               type: "adv_math_adv_probability",
               prompt: `A fair coin is tossed $${n}$ times. Find $P(\\text{exactly } ${k} \\text{ heads})$:`,
               choices,
               answer,
               explanation: `$\\binom{${n}}{${k}} \\left(\\frac{1}{2}\\right)^{${n}} = \\frac{${ways}}{${denom}} = ${ans.slice(1, -1)}$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            // Geometric distribution expected trials: E[T] = 1/p
            const pDen = pick([4, 5, 6, 8, 10, 12] as const, rng);
            const key = `adv:prob:geom:${pDen}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               pDen,
               [pDen - 1, pDen + 1, Math.round(pDen / 2), pDen * 2],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_adv_probability",
               prompt: `Each independent trial succeeds with probability $p = \\frac{1}{${pDen}}$. Expected number of trials until the first success?`,
               choices,
               answer,
               explanation: `For a geometric random variable, $E[T] = \\frac{1}{p} = ${pDen}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
