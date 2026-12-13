import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, pick, randInt } from "../mathUtils.ts";

const RATIO_THEMES: ReadonlyArray<[string, string, string]> = [
   ["red", "blue", "paint mix"],
   ["apples", "oranges", "fruit basket"],
   ["flour", "sugar", "pastry recipe"],
   ["cats", "dogs", "animal shelter"],
   ["gold", "silver", "coin pouch"],
   ["fiction", "science", "bookshelf"],
   ["adults", "children", "tour group"],
];

export const ratiosModule: MathModule = {
   archetype: "math_ratios",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier <= 2) {
            const [itemA, itemB, context] = pick(RATIO_THEMES, rng);
            const [a, b] = pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 7], [5, 6]] as const, rng);
            const factor = randInt(3, 12, rng);
            const aVal = a * factor;
            const bVal = b * factor;
            const key = `ratio:scale:${a}:${b}:${factor}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               bVal,
               [aVal + b, factor * (a + b), b * (factor + 1), Math.max(1, b * (factor - 1))],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_ratios",
               prompt: `In a ${context}, the ratio of ${itemA} to ${itemB} is $${a}:${b}$. If there are $${aVal}$ ${itemA}, how many ${itemB}?`,
               choices,
               answer,
               explanation: `Scale factor is $${aVal} \\div ${a} = ${factor}$, so ${itemB} $= ${b} \\times ${factor} = ${bVal}$.`,
               difficulty: tier,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            // Split a total in ratio a:b
            const [a, b] = pick([[2, 3], [3, 5], [2, 7], [4, 5], [3, 7], [5, 7], [4, 7]] as const, rng);
            const unit = randInt(4, 15, rng);
            const total = (a + b) * unit;
            const askLarger = roll < 0.55;
            const ans = (askLarger ? Math.max(a, b) : Math.min(a, b)) * unit;
            const other = total - ans;
            const key = `ratio:split2:${a}:${b}:${unit}:${askLarger ? 1 : 0}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [other, Math.round(total / 2), unit, ans + unit],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_ratios",
               prompt: `Divide $${total}$ in the ratio $${a}:${b}$. What is the ${askLarger ? "larger" : "smaller"} share?`,
               choices,
               answer,
               explanation: `Total parts $= ${a} + ${b} = ${a + b}$. One part $= ${total} \\div ${a + b} = ${unit}$, so the ${askLarger ? "larger" : "smaller"} share is $${ans}$.`,
               difficulty: 3,
               conceptKey: key,
            };
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // 3-part ratio split a:b:c
               const [a, b, c] = pick([[1, 2, 3], [2, 3, 4], [2, 3, 5], [1, 3, 4], [2, 5, 3], [3, 4, 5]] as const, rng);
               const unit = randInt(3, 12, rng);
               const total = (a + b + c) * unit;
               const ans = Math.max(a, b, c) * unit;
               const key = `ratio:split3:${a}:${b}:${c}:${unit}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [b * unit, a * unit, Math.round(total / 3), ans + unit],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_ratios",
                  prompt: `$${total}$ points are split in the ratio $${a}:${b}:${c}$. What is the largest share?`,
                  choices,
                  answer,
                  explanation: `$${a}+${b}+${c}=${a + b + c}$ parts; $1$ part $= ${unit}$, so largest share $= ${Math.max(a, b, c)} \\times ${unit} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Unit rate scaling
               const items1 = pick([3, 4, 5, 6, 8] as const, rng);
               const unitCost = randInt(4, 14, rng);
               const cost1 = items1 * unitCost;
               const items2 = pick([5, 7, 9, 10, 12].filter((x) => x !== items1), rng);
               const ans = items2 * unitCost;
               const key = `ratio:rate:${items1}:${unitCost}:${items2}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans + unitCost, ans - unitCost, cost1 + (items2 - items1), unitCost * (items1 + items2)],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_ratios",
                  prompt: `If $${items1}$ identical notebooks cost $${cost1}$, how much do $${items2}$ notebooks cost?`,
                  choices,
                  answer,
                  explanation: `Unit price $= ${cost1} \\div ${items1} = ${unitCost}$, so $${items2}$ cost $${items2} \\times ${unitCost} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Inverse proportion (workers × days = constant)
         const setups: ReadonlyArray<[number, number, number]> = [
            [4, 12, 6],
            [6, 10, 4],
            [5, 12, 10],
            [6, 8, 12],
            [8, 9, 6],
            [4, 15, 10],
            [9, 8, 12],
            [6, 14, 7],
            [10, 6, 15],
            [8, 15, 12],
         ];
         const [w1, d1, w2] = pick(setups, rng);
         const ans = (w1 * d1) / w2;
         const directTrap = Math.round((d1 * w2) / w1);
         const key = `ratio:inv:${w1}:${d1}:${w2}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildNumericChoices(
            ans,
            [directTrap, d1 + (w1 - w2), ans + 2, Math.max(1, ans - 2)],
            rng,
            { minVal: 1 },
         );
         return {
            type: "math_ratios",
            prompt: `$${w1}$ builders finish a wall in $${d1}$ days. At the same rate, how many days for $${w2}$ builders?`,
            choices,
            answer,
            explanation: `Inverse proportion: total work $= ${w1} \\times ${d1} = ${w1 * d1}$ builder-days, so $${w1 * d1} \\div ${w2} = ${ans}$ days.`,
            difficulty: 5,
            conceptKey: key,
         };
      }
      return null;
   },
};
