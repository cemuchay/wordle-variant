import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, cleanDecimal, pick, randInt } from "../mathUtils.ts";

export const percentagesModule: MathModule = {
   archetype: "math_percentages",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            const pct = pick([10, 20, 25, 50, 75] as const, rng);
            const base = pct === 25 || pct === 75 ? randInt(3, 18, rng) * 4 : randInt(3, 24, rng) * 10;
            const ans = (pct * base) / 100;
            const key = `pct:t1:${pct}:${base}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [base - ans, ans * 2, Math.max(1, Math.round(ans / 2)), ans + 10],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_percentages",
               prompt: `What is $${pct}\\%$ of $${base}$?`,
               choices,
               answer,
               explanation: `$${pct}\\% \\times ${base} = ${ans}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            // Currency-neutral discount or markup
            const isMarkup = roll < 0.35;
            const pct = pick([10, 15, 20, 25, 30, 40] as const, rng);
            const original = pick([40, 60, 80, 100, 120, 140, 160, 180, 200, 240] as const, rng);
            const delta = (original * pct) / 100;
            if (!Number.isInteger(delta)) continue;
            const ans = isMarkup ? original + delta : original - delta;
            const key = `pct:t2:${isMarkup ? "up" : "off"}:${original}:${pct}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = isMarkup
               ? [delta, original + pct, original - delta, ans + 10]
               : [delta, original - pct, original + delta, ans - 10];
            const { answer, choices } = buildNumericChoices(ans, traps, rng, { minVal: 1 });
            return {
               type: "math_percentages",
               prompt: isMarkup
                  ? `A ticket priced at $${original}$ increases by $${pct}\\%$. What is the new price?`
                  : `An item priced at $${original}$ is discounted by $${pct}\\%$. What is the sale price?`,
               choices,
               answer,
               explanation: `$${pct}\\%$ of $${original}$ is $${delta}$. New price $= ${original} ${isMarkup ? "+" : "-"} ${delta} = ${ans}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Percentage increase/decrease from A to B
               const orig = pick([20, 25, 40, 50, 80, 100, 120, 160, 200] as const, rng);
               const pct = pick([10, 15, 20, 25, 30, 40, 50, 60, 75] as const, rng);
               const isDrop = rng() < 0.45;
               const delta = (orig * pct) / 100;
               if (!Number.isInteger(delta)) continue;
               const nextVal = isDrop ? orig - delta : orig + delta;
               const key = `pct:t3chg:${orig}:${nextVal}`;
               if (used.has(key) && attempt < 6) continue;
               const wrongDenomTrap = Math.round((delta / nextVal) * 100);
               const { answer, choices } = buildNumericChoices(
                  pct,
                  [wrongDenomTrap, delta, pct + 10, Math.max(5, pct - 10)],
                  rng,
                  { minVal: 1, format: (n) => `${n}%` },
               );
               return {
                  type: "math_percentages",
                  prompt: `A score moves from $${orig}$ to $${nextVal}$. What is the percentage ${isDrop ? "decrease" : "increase"}?`,
                  choices,
                  answer,
                  explanation: `Change is $${delta}$ over original $${orig}$: $\\frac{${delta}}{${orig}} \\times 100\\% = ${pct}\\%$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Tricky percent-of (15%, 35%, 45%, 65%)
               const pct = pick([15, 35, 45, 65, 85] as const, rng);
               const base = pick([40, 60, 80, 120, 140, 160, 180, 220] as const, rng);
               const ans = (pct * base) / 100;
               if (!Number.isInteger(ans)) continue;
               const key = `pct:t3of:${pct}:${base}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + base / 10, ans - base / 10, base - ans, ans + 5],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_percentages",
                  prompt: `What is $${pct}\\%$ of $${base}$?`,
                  choices,
                  answer,
                  explanation: `$${pct}\\% \\times ${base} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            // Reverse percentage (huge QuizUp favorite!)
            const configs: ReadonlyArray<[number, number, boolean]> = [
               [20, 80, false],
               [20, 120, false],
               [20, 64, false],
               [25, 60, false],
               [25, 90, false],
               [25, 150, false],
               [10, 90, false],
               [10, 108, false],
               [40, 90, false],
               [20, 96, true],
               [25, 100, true],
               [25, 150, true],
               [10, 110, true],
               [50, 120, true],
               [20, 180, true],
            ];
            const [pct, finalVal, isIncrease] = pick(configs, rng);
            const orig = isIncrease
               ? Math.round((finalVal * 100) / (100 + pct))
               : Math.round((finalVal * 100) / (100 - pct));
            const key = `pct:t4rev:${pct}:${finalVal}:${isIncrease ? 1 : 0}`;
            if (used.has(key) && attempt < 6) continue;
            // Classic trap: applying +pct directly to finalVal instead of dividing!
            const symmetricTrap = isIncrease
               ? Math.round(finalVal * (1 - pct / 100))
               : Math.round(finalVal * (1 + pct / 100));
            const { answer, choices } = buildNumericChoices(
               orig,
               [symmetricTrap, finalVal + pct, finalVal - pct, orig + 10],
               rng,
               { minVal: 10 },
            );
            return {
               type: "math_percentages",
               prompt: isIncrease
                  ? `After a $${pct}\\%$ increase, a price is $${finalVal}$. What was the original price?`
                  : `After a $${pct}\\%$ discount, an item costs $${finalVal}$. What was its original price?`,
               choices,
               answer,
               explanation: isIncrease
                  ? `$${finalVal}$ is $${100 + pct}\\%$ of the original: $${finalVal} \\div ${cleanDecimal((100 + pct) / 100, 2)} = ${orig}$.`
                  : `$${finalVal}$ is $${100 - pct}\\%$ of the original: $${finalVal} \\div ${cleanDecimal((100 - pct) / 100, 2)} = ${orig}$.`,
               difficulty: 4,
               conceptKey: key,
            };
         }

         // Tier 5: Successive percentage change (+a% then -b%)
         const pairs: ReadonlyArray<[number, number]> = [
            [10, -10],
            [20, -20],
            [30, -30],
            [50, -50],
            [20, 20],
            [10, 20],
            [25, -20],
            [50, -20],
            [40, -25],
            [-20, -20],
            [20, -10],
            [10, -20],
         ];
         const [p1, p2] = pick(pairs, rng);
         const net = Math.round(((100 + p1) * (100 + p2)) / 100) - 100;
         const key = `pct:t5comp:${p1}:${p2}`;
         if (used.has(key) && attempt < 6) continue;
         const naiveSum = p1 + p2;
         const formatPct = (n: number) => (n > 0 ? `+${n}%` : `${n}%`);
         const { answer, choices } = buildNumericChoices(
            net,
            [naiveSum, -net, net + 2, net - 2],
            rng,
            { allowNegative: true, format: formatPct },
         );
         const phrase1 = p1 > 0 ? `rises by $${p1}\\%$` : `drops by $${Math.abs(p1)}\\%$`;
         const phrase2 = p2 > 0 ? `rises by $${p2}\\%$` : `drops by $${Math.abs(p2)}\\%$`;
         return {
            type: "math_percentages",
            prompt: `A value ${phrase1}, then ${phrase2}. What is the net percentage change?`,
            choices,
            answer,
            explanation: `Multiply factors: $${cleanDecimal((100 + p1) / 100, 2)} \\times ${cleanDecimal((100 + p2) / 100, 2)} = ${cleanDecimal((100 + net) / 100, 2)}$, a net change of $${formatPct(net)}$.`,
            difficulty: 5,
            conceptKey: key,
         };
      }
      return null;
   },
};
