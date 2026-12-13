import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, pick, randInt } from "../mathUtils.ts";

function formatComplex(re: number, im: number): string {
   if (im === 0) return `$${re}$`;
   if (re === 0) return im === 1 ? "$i$" : im === -1 ? "$-i$" : `$${im}i$`;
   const sign = im > 0 ? "+" : "-";
   const absIm = Math.abs(im);
   return `$${re} ${sign} ${absIm === 1 ? "" : absIm}i$`;
}

export const complexNumbersModule: MathModule = {
   archetype: "adv_math_complex",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               // Powers of i (small exponents 2..12)
               const n = randInt(2, 12, rng);
               const cycle = ["$1$", "$i$", "$-1$", "$-i$"];
               const ans = cycle[n % 4];
               const key = `adv:cx:ipow1:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildSymbolicChoices(ans, cycle, [], rng);
               return {
                  type: "adv_math_complex",
                  prompt: `Simplify $i^{${n}}$ (where $i^2 = -1$):`,
                  choices,
                  answer,
                  explanation: `$i^n$ repeats every $4$: $${n} \\equiv ${n % 4} \\pmod{4}$, so $i^{${n}} = ${ans.slice(1, -1)}$.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Complex conjugate
               const a = randInt(-7, 8, rng);
               const b = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6] as const, rng);
               if (a === 0) continue;
               const z = formatComplex(a, b);
               const ans = formatComplex(a, -b);
               const key = `adv:cx:conj:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [formatComplex(-a, -b), formatComplex(-a, b), formatComplex(b, a), z];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$1 - i$", "$1 + i$"], rng);
               return {
                  type: "adv_math_complex",
                  prompt: `What is the complex conjugate of ${z}?`,
                  choices,
                  answer,
                  explanation: `Flip the sign of the imaginary part only: $\\overline{a+bi} = a-bi$, giving ${ans}.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 2) {
            // Modulus |a + bi| on Pythagorean triples
            const triples: ReadonlyArray<[number, number, number]> = [
               [3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10], [8, 15, 17], [9, 12, 15], [7, 24, 25],
            ];
            const [a0, b0, mod] = pick(triples, rng);
            const a = rng() < 0.4 ? -a0 : a0;
            const b = rng() < 0.5 ? -b0 : b0;
            const z = formatComplex(a, b).slice(1, -1);
            const key = `adv:cx:mod:${a}:${b}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               mod,
               [mod * mod, Math.abs(a) + Math.abs(b), Math.abs(Math.abs(b) - Math.abs(a)), mod + 2],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_complex",
               prompt: `Find the modulus $|${z}|$:`,
               choices,
               answer,
               explanation: `$|a+bi| = \\sqrt{a^2 + b^2} = \\sqrt{${a * a} + ${b * b}} = \\sqrt{${mod * mod}} = ${mod}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Product with conjugate: (a + bi)(a - bi) = a^2 + b^2 (classic a^2 - b^2 trap!)
               const a = randInt(2, 7, rng);
               const b = randInt(2, 6, rng);
               if (a === b) continue;
               const ans = a * a + b * b;
               const key = `adv:cx:zzbar:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const diffSqTrap = a * a - b * b;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [diffSqTrap, (a + b) ** 2, a * b * 2, ans + 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_complex",
                  prompt: `Evaluate $(${a} + ${b}i)(${a} - ${b}i)$:`,
                  choices,
                  answer,
                  explanation: `$a^2 - (bi)^2 = a^2 + b^2 = ${a * a} + ${b * b} = ${ans}$ (since $i^2 = -1$).`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // High powers of i (20..199)
               const n = randInt(21, 199, rng);
               const cycle = ["$1$", "$i$", "$-1$", "$-i$"];
               const ans = cycle[n % 4];
               const key = `adv:cx:ipow3:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildSymbolicChoices(ans, cycle, [], rng);
               return {
                  type: "adv_math_complex",
                  prompt: `Simplify $i^{${n}}$:`,
                  choices,
                  answer,
                  explanation: `$${n} = 4 \\times ${Math.floor(n / 4)} + ${n % 4}$, so $i^{${n}} = i^{${n % 4}} = ${ans.slice(1, -1)}$.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Square of a + bi: (a + bi)^2 = (a^2 - b^2) + 2abi
               const a = randInt(1, 4, rng);
               const b = pick([-3, -2, -1, 1, 2, 3] as const, rng);
               const re = a * a - b * b;
               const im = 2 * a * b;
               const ans = formatComplex(re, im);
               const z = formatComplex(a, b).slice(1, -1);
               const key = `adv:cx:sq:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  formatComplex(a * a + b * b, im), // forgot i^2 = -1!
                  formatComplex(re, -im),
                  formatComplex(a * a - b * b, 0), // dropped 2abi!
                  formatComplex(re, a * b),
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$2i$", "$-2i$"], rng);
               return {
                  type: "adv_math_complex",
                  prompt: `Expand $(${z})^2$:`,
                  choices,
                  answer,
                  explanation: `$(${z})^2 = ${a * a} ${im > 0 ? `+ ${im}i` : `- ${Math.abs(im)}i`} - ${b * b} = ${ans.slice(1, -1)}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Complex division simplified cleanly: k / i = -ki or (a+bi)/(1+i)
               const k = randInt(2, 9, rng);
               const ans = `$-${k}i$`;
               const key = `adv:cx:divi:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [`$${k}i$`, `$-${k}$`, `$${k}$`, `$\\frac{${k}}{i}$`];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$i$", "$-i$"], rng);
               return {
                  type: "adv_math_complex",
                  prompt: `Simplify $\\frac{${k}}{i}$:`,
                  choices,
                  answer,
                  explanation: `Multiply top and bottom by $i$: $\\frac{${k}i}{i^2} = \\frac{${k}i}{-1} = -${k}i$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         // Tier 5: Euler's formula, principal argument, and |z^n|
         const t5Items: ReadonlyArray<{ id: string; prompt: string; ans: string; traps: string[]; exp: string }> = [
            { id: "eipi", prompt: "By Euler's formula, what is $e^{i\\pi}$?", ans: "$-1$", traps: ["$1$", "$i$", "$-i$"], exp: "$e^{i\\pi} = \\cos\\pi + i\\sin\\pi = -1$." },
            { id: "eipihalf", prompt: "Evaluate $e^{i\\pi/2}$:", ans: "$i$", traps: ["$-i$", "$1$", "$-1$"], exp: "$e^{i\\pi/2} = \\cos(\\frac{\\pi}{2}) + i\\sin(\\frac{\\pi}{2}) = i$." },
            { id: "ei3pi2", prompt: "Evaluate $e^{3i\\pi/2}$:", ans: "$-i$", traps: ["$i$", "$-1$", "$1$"], exp: "$\\cos(\\frac{3\\pi}{2}) + i\\sin(\\frac{3\\pi}{2}) = -i$." },
            { id: "ei2pi", prompt: "Evaluate $e^{2i\\pi}$:", ans: "$1$", traps: ["$-1$", "$i$", "$2\\pi i$"], exp: "$\\cos(2\\pi) + i\\sin(2\\pi) = 1$." },
            { id: "1pi4", prompt: "Evaluate $(1 + i)^4$:", ans: "$-4$", traps: ["$4$", "$4i$", "$-4i$"], exp: "$(1+i)^2 = 2i$, so $(1+i)^4 = (2i)^2 = -4$." },
            { id: "modz3", prompt: "If $|z| = 3$, what is $|z^4|$?", ans: "$81$", traps: ["$12$", "$27$", "$64$"], exp: "$|z^n| = |z|^n = 3^4 = 81$." },
            { id: "argq2", prompt: "What is the principal argument $\\arg(-1 + i)$?", ans: "$\\frac{3\\pi}{4}$", traps: ["$-\\frac{\\pi}{4}$", "$\\frac{\\pi}{4}$", "$\\frac{5\\pi}{4}$"], exp: "$-1 + i$ sits in Quadrant II at angle $\\pi - \\frac{\\pi}{4} = \\frac{3\\pi}{4}$." },
            { id: "div1pi", prompt: "Simplify $\\frac{1 + i}{1 - i}$:", ans: "$i$", traps: ["$-i$", "$1$", "$-1$"], exp: "Multiply by $\\frac{1+i}{1+i}$: $\\frac{(1+i)^2}{2} = \\frac{2i}{2} = i$." },
         ];
         const item = pick(t5Items, rng);
         const key = `adv:cx:t5:${item.id}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, ["$0$"], rng);
         return {
            type: "adv_math_complex",
            prompt: item.prompt,
            choices,
            answer,
            explanation: item.exp,
            difficulty: 5,
            conceptKey: key,
            preserveCase: true,
         };
      }
      return null;
   },
};
