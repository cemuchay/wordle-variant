import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import {
   buildNumericChoices,
   formatLeadingCoeff,
   formatMiddleCoeff,
   formatSignedConst,
   pick,
   randInt,
} from "../mathUtils.ts";

function formatQuadratic(a: number, b: number, c: number): string {
   const parts = [formatLeadingCoeff(a, "x^2")];
   const mid = formatMiddleCoeff(b, "x");
   if (mid) parts.push(mid);
   const cst = formatSignedConst(c);
   if (cst) parts.push(cst);
   return parts.join(" ");
}

export const quadraticsPolynomialsModule: MathModule = {
   archetype: "adv_math_quadratics",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Discriminant Δ = b^2 - 4ac
            const a = randInt(1, 3, rng);
            const b = pick([-7, -6, -5, -4, 3, 4, 5, 6, 7] as const, rng);
            const c = pick([-4, -3, -2, 1, 2, 3, 4, 5] as const, rng);
            const disc = b * b - 4 * a * c;
            const eq = `${formatQuadratic(a, b, c)} = 0`;
            const key = `adv:quad:disc:${a}:${b}:${c}`;
            if (used.has(key) && attempt < 6) continue;
            const addTrap = b * b + 4 * a * c;
            const no4Trap = b * b - a * c;
            const { answer, choices } = buildNumericChoices(
               disc,
               [addTrap, no4Trap, -disc, disc + 4],
               rng,
               { allowNegative: true },
            );
            return {
               type: "adv_math_quadratics",
               prompt: `Find the discriminant $\\Delta = b^2 - 4ac$ of $${eq}$:`,
               choices,
               answer,
               explanation: `$\\Delta = (${b})^2 - 4(${a})(${c}) = ${b * b} - ${4 * a * c} = ${disc}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            // Vertex x-coordinate: x = -b / (2a)
            const a = randInt(1, 4, rng);
            const h = pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5] as const, rng);
            const b = -2 * a * h;
            const c = randInt(-6, 9, rng);
            const expr = formatQuadratic(a, b, c);
            const key = `adv:quad:vert:${a}:${h}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               h,
               [-h, 2 * h, -2 * h, h + 1],
               rng,
               { allowNegative: true },
            );
            return {
               type: "adv_math_quadratics",
               prompt: `Find the $x$-coordinate of the vertex of $y = ${expr}$:`,
               choices,
               answer,
               explanation: `Vertex $x = -\\frac{b}{2a} = -\\frac{${b}}{${2 * a}} = ${h}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            // Vieta's formulas: sum (-b/a) or product (c/a) of roots
            const a = pick([1, 2, 3] as const, rng);
            const sum = pick([-7, -5, -4, -3, 2, 3, 4, 5, 6, 7] as const, rng);
            const prod = pick([-6, -5, -4, -3, 2, 3, 4, 5, 6, 8] as const, rng);
            const b = -a * sum;
            const c = a * prod;
            const askSum = roll < 0.55;
            const ans = askSum ? sum : prod;
            const eq = `${formatQuadratic(a, b, c)} = 0`;
            const key = `adv:quad:vieta:${a}:${sum}:${prod}:${askSum ? "s" : "p"}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = askSum
               ? [-sum, prod, b, -prod]
               : [-prod, sum, c, -sum];
            const { answer, choices } = buildNumericChoices(ans, traps, rng, { allowNegative: true });
            return {
               type: "adv_math_quadratics",
               prompt: `Find the ${askSum ? "sum" : "product"} of the roots of $${eq}$:`,
               choices,
               answer,
               explanation: askSum
                  ? `By Vieta's formulas, $r_1 + r_2 = -\\frac{b}{a} = -\\frac{${b}}{${a}} = ${sum}$.`
                  : `By Vieta's formulas, $r_1 r_2 = \\frac{c}{a} = \\frac{${c}}{${a}} = ${prod}$.`,
               difficulty: 3,
               conceptKey: key,
            };
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Remainder Theorem: remainder when P(x) is divided by (x - r) is P(r)
               const r = pick([-2, -1, 1, 2, 3] as const, rng);
               const a = randInt(1, 3, rng);
               const b = pick([-4, -3, -2, 2, 3, 4] as const, rng);
               const c = randInt(-5, 6, rng);
               const rem = a * r * r + b * r + c;
               const negRTrap = a * r * r - b * r + c; // plugged in -r instead of r!
               const pStr = formatQuadratic(a, b, c);
               const divStr = r > 0 ? `x - ${r}` : `x + ${Math.abs(r)}`;
               const key = `adv:quad:rem:${a}:${b}:${c}:${r}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  rem,
                  [negRTrap, c, rem + r, rem - r],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_quadratics",
                  prompt: `Find the remainder when $P(x) = ${pStr}$ is divided by $(${divStr})$:`,
                  choices,
                  answer,
                  explanation: `Remainder Theorem: evaluate $P(${r}) = ${a}(${r}^2) ${b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`}(${r}) ${formatSignedConst(c)} = ${rem}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Repeated root parameter k: x^2 + kx + c = 0 -> k = ±2√c (ask positive k)
               const r = randInt(2, 9, rng);
               const c = r * r;
               const kAns = 2 * r;
               const key = `adv:quad:rep:${r}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  kAns,
                  [r, c, 4 * r, kAns + 2],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_quadratics",
                  prompt: `For what positive $k$ does $x^2 + kx + ${c} = 0$ have exactly one real root?`,
                  choices,
                  answer,
                  explanation: `Set $\\Delta = k^2 - 4(${c}) = 0 \\Rightarrow k^2 = ${4 * c} \\Rightarrow k = ${kAns}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Sum of squares of roots r1^2 + r2^2 = (r1+r2)^2 - 2 r1 r2!
         const s = pick([-6, -5, -4, 3, 4, 5, 6, 7] as const, rng);
         const p = pick([-5, -4, -3, 2, 3, 4, 5] as const, rng);
         const ans = s * s - 2 * p;
         const eq = `${formatQuadratic(1, -s, p)} = 0`;
         const key = `adv:quad:sumsq:${s}:${p}`;
         if (used.has(key) && attempt < 6) continue;
         const forgot2p = s * s - p;
         const plus2p = s * s + 2 * p;
         const { answer, choices } = buildNumericChoices(
            ans,
            [forgot2p, plus2p, s * s, ans - 2],
            rng,
            { allowNegative: false, minVal: 1 },
         );
         return {
            type: "adv_math_quadratics",
            prompt: `If $r_1, r_2$ are roots of $${eq}$, find $r_1^2 + r_2^2$:`,
            choices,
            answer,
            explanation: `$r_1^2 + r_2^2 = (r_1 + r_2)^2 - 2r_1r_2 = (${s})^2 - 2(${p}) = ${ans}$.`,
            difficulty: 5,
            conceptKey: key,
         };
      }
      return null;
   },
};
