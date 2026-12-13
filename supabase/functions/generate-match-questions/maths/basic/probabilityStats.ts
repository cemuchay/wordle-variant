import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatFracMath, pick, randInt, seededShuffle } from "../mathUtils.ts";

export const probabilityStatsModule: MathModule = {
   archetype: "math_probability",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               // Simple mean of 4 numbers
               const mean = randInt(6, 22, rng);
               const d1 = randInt(1, 5, rng);
               const d2 = randInt(2, 7, rng);
               const nums = seededShuffle([mean - d1, mean + d1, mean - d2, mean + d2], rng);
               const key = `prob:mean4:${mean}:${d1}:${d2}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  mean,
                  [mean + 1, mean - 1, mean + 2, mean * 4],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_probability",
                  prompt: `What is the mean (average) of $${nums.join(", ")}$?`,
                  choices,
                  answer,
                  explanation: `Sum $= ${mean * 4}$; divide by $4$ to get mean $= ${mean}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               // Parameterized marble bag single draw
               const red = randInt(2, 6, rng);
               const blue = randInt(2, 6, rng);
               const green = randInt(1, 5, rng);
               const total = red + blue + green;
               const ans = formatFracMath(red, total);
               const key = `prob:bag:${red}:${blue}:${green}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  formatFracMath(blue, total),
                  formatFracMath(red, blue + green), // odds vs probability trap!
                  formatFracMath(total - red, total),
                  formatFracMath(red + 1, total),
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{1}{2}$", "$\\frac{1}{3}$", "$\\frac{1}{4}$"], rng);
               return {
                  type: "math_probability",
                  prompt: `A bag holds $${red}$ red, $${blue}$ blue, and $${green}$ green marbles. Probability of drawing red?`,
                  choices,
                  answer,
                  explanation: `Total marbles $= ${total}$, so $P(\\text{red}) = \\frac{${red}}{${total}} = ${ans.slice(1, -1)}$.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 2 || tier === 3) {
            if (roll < 0.5) {
               // Unsorted median (odd or even count!)
               const isEven = tier === 3 && rng() < 0.55;
               if (isEven) {
                  const m1 = randInt(6, 20, rng);
                  const m2 = m1 + pick([2, 4, 6] as const, rng);
                  const sorted = [m1 - randInt(2, 5, rng), m1 - 1, m1, m2, m2 + 2, m2 + randInt(3, 6, rng)];
                  const unsorted = seededShuffle(sorted, rng);
                  const ans = (m1 + m2) / 2;
                  const key = `prob:medeven:${m1}:${m2}:${sorted[0]}`;
                  if (used.has(key) && attempt < 6) continue;
                  const middleUnsorted = Math.round((unsorted[2] + unsorted[3]) / 2);
                  const { answer, choices } = buildNumericChoices(
                     ans,
                     [m1, m2, middleUnsorted, ans + 1],
                     rng,
                     { minVal: 1 },
                  );
                  return {
                     type: "math_probability",
                     prompt: `Find the median of: $${unsorted.join(", ")}$`,
                     choices,
                     answer,
                     explanation: `Sort first: $${sorted.join(", ")}$. Average the two middle values: $\\frac{${m1}+${m2}}{2} = ${ans}$.`,
                     difficulty: 3,
                     conceptKey: key,
                  };
               } else {
                  const mid = randInt(8, 25, rng);
                  const sorted = [mid - randInt(4, 7, rng), mid - randInt(1, 3, rng), mid, mid + randInt(1, 4, rng), mid + randInt(5, 9, rng)];
                  const unsorted = seededShuffle(sorted, rng);
                  const key = `prob:medodd:${sorted.join(":")}`;
                  if (used.has(key) && attempt < 6) continue;
                  const { answer, choices } = buildNumericChoices(
                     mid,
                     [unsorted[2], sorted[1], sorted[3], Math.round(sorted.reduce((a, b) => a + b, 0) / 5)],
                     rng,
                     { minVal: 1 },
                  );
                  return {
                     type: "math_probability",
                     prompt: `Find the median of: $${unsorted.join(", ")}$`,
                     choices,
                     answer,
                     explanation: `Sorted order is $${sorted.join(", ")}$, so the middle value is $${mid}$.`,
                     difficulty: 2,
                     conceptKey: key,
                  };
               }
            } else {
               // Complement probability: "NOT drawing colour" or spinner
               const n1 = randInt(2, 5, rng);
               const n2 = randInt(2, 5, rng);
               const n3 = randInt(2, 5, rng);
               const total = n1 + n2 + n3;
               const ans = formatFracMath(total - n1, total);
               const key = `prob:not:${n1}:${n2}:${n3}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  formatFracMath(n1, total),
                  formatFracMath(n2, total),
                  formatFracMath(n1, total - n1),
                  formatFracMath(total - n2, total),
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{2}{3}$", "$\\frac{3}{4}$", "$\\frac{4}{5}$"], rng);
               return {
                  type: "math_probability",
                  prompt: `A spinner has $${n1}$ gold, $${n2}$ silver, and $${n3}$ blue equal sectors. Probability of NOT landing on gold?`,
                  choices,
                  answer,
                  explanation: `$${total - n1}$ of $${total}$ sectors are not gold: $P = \\frac{${total - n1}}{${total}} = ${ans.slice(1, -1)}$.`,
                  difficulty: tier,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 4) {
            // Find missing value for a target mean
            const targetMean = randInt(10, 22, rng);
            const a = targetMean + randInt(-6, 5, rng);
            const b = targetMean + randInt(-5, 6, rng);
            const c = targetMean + randInt(-4, 4, rng);
            const missing = targetMean * 4 - (a + b + c);
            if (missing <= 1 || missing > 40) continue;
            const key = `prob:missmean:${targetMean}:${a}:${b}:${c}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               missing,
               [targetMean, Math.round((a + b + c) / 3), missing + 4, Math.max(1, missing - 4)],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_probability",
               prompt: `The mean of $${a}, ${b}, ${c},$ and $x$ is $${targetMean}$. Find $x$:`,
               choices,
               answer,
               explanation: `Total must be $4 \\times ${targetMean} = ${targetMean * 4}$, so $x = ${targetMean * 4} - ${a + b + c} = ${missing}$.`,
               difficulty: 4,
               conceptKey: key,
            };
         }

         // Tier 5: Two-dice sum probability or two independent coin/die rolls
         if (roll < 0.55) {
            const sums: ReadonlyArray<[number, number]> = [
               [4, 3], [5, 4], [6, 5], [7, 6], [8, 5], [9, 4], [10, 3], [11, 2],
            ];
            const [targetSum, ways] = pick(sums, rng);
            const ans = formatFracMath(ways, 36);
            const key = `prob:2dice:${targetSum}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               formatFracMath(ways + 1, 36),
               formatFracMath(Math.max(1, ways - 1), 36),
               formatFracMath(1, 11),
               formatFracMath(ways, 12),
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{1}{6}$", "$\\frac{1}{9}$", "$\\frac{1}{12}$"], rng);
            return {
               type: "math_probability",
               prompt: `Two fair 6-sided dice are rolled. What is the probability their sum is $${targetSum}$?`,
               choices,
               answer,
               explanation: `There are $${ways}$ ways out of $36$ equally likely pairs to sum to $${targetSum}$: $\\frac{${ways}}{36} = ${ans.slice(1, -1)}$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            // Two independent draws with replacement
            const favorable = pick([1, 2, 3] as const, rng);
            const total = pick([4, 5, 6] as const, rng);
            if (favorable >= total) continue;
            const ans = formatFracMath(favorable * favorable, total * total);
            const key = `prob:indep2:${favorable}:${total}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               formatFracMath(favorable * 2, total * 2),
               formatFracMath(favorable, total),
               formatFracMath(favorable * (favorable - 1 || 1), total * (total - 1)),
               formatFracMath(total - favorable, total),
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\frac{1}{4}$", "$\\frac{1}{9}$", "$\\frac{1}{16}$"], rng);
            return {
               type: "math_probability",
               prompt: `A bag has $${favorable}$ gold and $${total - favorable}$ silver tokens. Drawing twice with replacement, probability of 2 gold?`,
               choices,
               answer,
               explanation: `Independent draws: $\\frac{${favorable}}{${total}} \\times \\frac{${favorable}}{${total}} = ${ans.slice(1, -1)}$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         }
      }
      return null;
   },
};
