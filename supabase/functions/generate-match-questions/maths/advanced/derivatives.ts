import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatFracMath, pick, randInt } from "../mathUtils.ts";

export const derivativesModule: MathModule = {
   archetype: "adv_math_derivatives",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Power rule: d/dx [a x^n]
            const a = randInt(2, 7, rng);
            const n = randInt(2, 6, rng);
            const coeff = a * n;
            const newExp = n - 1;
            const ans = newExp === 1 ? `$${coeff}x$` : `$${coeff}x^{${newExp}}$`;
            const key = `adv:der:pow:${a}:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               `$${a}x^{${newExp}}$`, // forgot to multiply by n
               `$${coeff}x^{${n}}$`, // forgot to decrement exponent
               `$${a + n}x^{${newExp}}$`,
               `$${coeff}x^{${n + 1}}$`,
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$2x$", "$3x^2$", "$4x^3$"], rng);
            return {
               type: "adv_math_derivatives",
               prompt: `Find $\\frac{d}{dx}\\left(${a}x^{${n}}\\right)$:`,
               choices,
               answer,
               explanation: `Power rule $\\frac{d}{dx}[ax^n] = anx^{n-1}$ gives ${ans}.`,
               difficulty: 1,
               conceptKey: key,
               preserveCase: true,
            };
         }

         if (tier === 2) {
            if (roll < 0.55) {
               // Chain rule on e^{kx}
               const k = randInt(2, 8, rng);
               const ans = `$${k}e^{${k}x}$`;
               const key = `adv:der:exp:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  `$e^{${k}x}$`, // forgot chain rule!
                  `$${k}xe^{${k}x-1}$`, // power-rule trap on exponential!
                  `$\\frac{e^{${k}x}}{${k}}$`, // integrated instead!
                  `$${k}e^{x}$`,
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$e^x$", "$2e^{2x}$"], rng);
               return {
                  type: "adv_math_derivatives",
                  prompt: `Find $\\frac{d}{dx}\\left(e^{${k}x}\\right)$:`,
                  choices,
                  answer,
                  explanation: `Chain rule: $\\frac{d}{dx}[e^{kx}] = ke^{kx} = ${k}e^{${k}x}$.`,
                  difficulty: 2,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Derivative of sin(kx) or cos(kx)
               const k = randInt(2, 7, rng);
               const isCos = rng() < 0.5;
               const ans = isCos ? `$-${k}\\sin(${k}x)$` : `$${k}\\cos(${k}x)$`;
               const key = `adv:der:trig:${isCos ? "cos" : "sin"}:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = isCos
                  ? [`$${k}\\sin(${k}x)$`, `$-\\sin(${k}x)$`, `$${k}\\cos(${k}x)$`, `$-${k}\\sin(x)$`]
                  : [`$-${k}\\cos(${k}x)$`, `$\\cos(${k}x)$`, `$${k}\\sin(${k}x)$`, `$${k}\\cos(x)$`];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\cos(x)$", "$-\\sin(x)$"], rng);
               return {
                  type: "adv_math_derivatives",
                  prompt: `Find $\\frac{d}{dx}\\left(\\${isCos ? "cos" : "sin"}(${k}x)\\right)$:`,
                  choices,
                  answer,
                  explanation: isCos
                     ? `$\\frac{d}{dx}[\\cos(kx)] = -k\\sin(kx) = -${k}\\sin(${k}x)$.`
                     : `$\\frac{d}{dx}[\\sin(kx)] = k\\cos(kx) = ${k}\\cos(${k}x)$.`,
                  difficulty: 2,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Slope of tangent line at x = c for f(x) = a x^2 + b x
               const a = randInt(1, 4, rng);
               const b = pick([-5, -3, -2, 2, 3, 5] as const, rng);
               const x0 = randInt(1, 4, rng);
               const slope = 2 * a * x0 + b;
               const fStr = `${a === 1 ? "" : a}x^2 ${b > 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`}`;
               const key = `adv:der:slope:${a}:${b}:${x0}`;
               if (used.has(key) && attempt < 6) continue;
               const fValTrap = a * x0 * x0 + b * x0; // evaluated f(x0) instead of f'(x0)!
               const forgot2Trap = a * x0 + b;
               const { answer, choices } = buildNumericChoices(
                  slope,
                  [fValTrap, forgot2Trap, 2 * a * x0, slope + 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_derivatives",
                  prompt: `Find the slope of the tangent to $f(x) = ${fStr}$ at $x = ${x0}$:`,
                  choices,
                  answer,
                  explanation: `$f'(x) = ${2 * a}x ${b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`}$, so $f'(${x0}) = ${slope}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // d/dx [ln(kx)] = 1/x (classic k-cancellation trap!)
               const k = randInt(2, 9, rng);
               const ans = `$\\frac{1}{x}$`;
               const key = `adv:der:ln:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  `$\\frac{${k}}{x}$`, // forgot to cancel k!
                  `$\\frac{1}{${k}x}$`, // forgot chain rule numerator k!
                  `$\\frac{1}{x^2}$`,
                  `$${k}\\ln(x)$`,
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$x$"], rng);
               return {
                  type: "adv_math_derivatives",
                  prompt: `For $x > 0$, find $\\frac{d}{dx}\\left(\\ln(${k}x)\\right)$:`,
                  choices,
                  answer,
                  explanation: `$\\ln(${k}x) = \\ln(${k}) + \\ln(x)$, so its derivative is simply $\\frac{1}{x}$ (the $${k}$ cancels!).`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Second derivative of a x^n at x = 1 or symbolic
               const a = randInt(2, 5, rng);
               const n = randInt(3, 5, rng);
               const c2 = a * n * (n - 1);
               const e2 = n - 2;
               const ans = e2 === 1 ? `$${c2}x$` : `$${c2}x^{${e2}}$`;
               const key = `adv:der:d2:${a}:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  `$${a * n}x^{${n - 1}}$`, // first derivative only
                  `$${a * n * n}x^{${e2}}$`,
                  `$${c2}x^{${n - 1}}$`,
                  `$${c2 * (e2)}x^{${Math.max(1, e2 - 1)}}$`,
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$6x$", "$12x^2$"], rng);
               return {
                  type: "adv_math_derivatives",
                  prompt: `Find the second derivative $\\frac{d^2}{dx^2}\\left(${a}x^{${n}}\\right)$:`,
                  choices,
                  answer,
                  explanation: `First derivative is $${a * n}x^{${n - 1}}$; differentiate again to get ${ans}.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Critical point of quadratic f(x) = a x^2 + b x + c
               const a = randInt(1, 4, rng);
               const xCrit = pick([-4, -3, -2, -1, 1, 2, 3, 4, 5] as const, rng);
               const b = -2 * a * xCrit;
               const c = randInt(1, 9, rng);
               const fStr = `${a === 1 ? "" : a}x^2 ${b > 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`} + ${c}`;
               const key = `adv:der:crit:${a}:${xCrit}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  xCrit,
                  [-xCrit, 2 * xCrit, xCrit + 1, xCrit - 1],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_derivatives",
                  prompt: `At what $x$ does $f(x) = ${fStr}$ have a critical point ($f'(x) = 0$)?`,
                  choices,
                  answer,
                  explanation: `$f'(x) = ${2 * a}x ${b > 0 ? `+ ${b}` : `- ${Math.abs(b)}`} = 0 \\Rightarrow x = ${xCrit}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Iconic advanced derivatives (tan, arctan, x e^x, partial derivative)
         if (roll < 0.55) {
            const classics: ReadonlyArray<{ id: string; prompt: string; ans: string; traps: string[]; exp: string }> = [
               {
                  id: "tan",
                  prompt: "Find $\\frac{d}{dx}(\\tan x)$:",
                  ans: "$\\sec^2 x$",
                  traps: ["$\\sec x\\tan x$", "$\\cot x$", "$-\\csc^2 x$"],
                  exp: "$\\frac{d}{dx}[\\tan x] = \\sec^2 x$.",
               },
               {
                  id: "sec",
                  prompt: "Find $\\frac{d}{dx}(\\sec x)$:",
                  ans: "$\\sec x\\tan x$",
                  traps: ["$\\sec^2 x$", "$-\\csc x\\cot x$", "$\\tan^2 x$"],
                  exp: "$\\frac{d}{dx}[\\sec x] = \\sec x\\tan x$.",
               },
               {
                  id: "arctan",
                  prompt: "Find $\\frac{d}{dx}(\\arctan x)$:",
                  ans: "$\\frac{1}{1+x^2}$",
                  traps: ["$\\frac{1}{\\sqrt{1-x^2}}$", "$\\frac{1}{1-x^2}$", "$\\sec^2 x$"],
                  exp: "$\\frac{d}{dx}[\\arctan x] = \\frac{1}{1+x^2}$.",
               },
               {
                  id: "arcsin",
                  prompt: "Find $\\frac{d}{dx}(\\arcsin x)$:",
                  ans: "$\\frac{1}{\\sqrt{1-x^2}}$",
                  traps: ["$\\frac{1}{1+x^2}$", "$-\\frac{1}{\\sqrt{1-x^2}}$", "$\\frac{1}{\\sqrt{1+x^2}}$"],
                  exp: "$\\frac{d}{dx}[\\arcsin x] = \\frac{1}{\\sqrt{1-x^2}}$.",
               },
               {
                  id: "xex",
                  prompt: "Find $\\frac{d}{dx}(x e^x)$:",
                  ans: "$(x+1)e^x$",
                  traps: ["$e^x$", "$xe^x$", "$(x-1)e^x$"],
                  exp: "Product rule: $1\\cdot e^x + x\\cdot e^x = (x+1)e^x$.",
               },
               {
                  id: "xlnx",
                  prompt: "For $x > 0$, find $\\frac{d}{dx}(x\\ln x)$:",
                  ans: "$\\ln x + 1$",
                  traps: ["$\\frac{1}{x}$", "$\\ln x$", "$\\ln x - 1$"],
                  exp: "Product rule: $1\\cdot\\ln x + x\\cdot\\frac{1}{x} = \\ln x + 1$.",
               },
               {
                  id: "ax",
                  prompt: "Find $\\frac{d}{dx}(2^x)$:",
                  ans: "$2^x\\ln 2$",
                  traps: ["$x2^{x-1}$", "$2^x$", "$\\frac{2^x}{\\ln 2}$"],
                  exp: "$\\frac{d}{dx}[a^x] = a^x\\ln a$, so $\\frac{d}{dx}[2^x] = 2^x\\ln 2$.",
               },
               {
                  id: "sqrt",
                  prompt: "For $x > 0$, find $\\frac{d}{dx}(\\sqrt{x})$:",
                  ans: "$\\frac{1}{2\\sqrt{x}}$",
                  traps: ["$\\frac{1}{\\sqrt{x}}$", "$2\\sqrt{x}$", "$-\\frac{1}{2\\sqrt{x}}$"],
                  exp: "$\\frac{d}{dx}[x^{1/2}] = \\frac{1}{2}x^{-1/2} = \\frac{1}{2\\sqrt{x}}$.",
               },
            ];
            const item = pick(classics, rng);
            const key = `adv:der:t5:${item.id}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, [formatFracMath(1, 2)], rng);
            return {
               type: "adv_math_derivatives",
               prompt: item.prompt,
               choices,
               answer,
               explanation: item.exp,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            // Partial derivative ∂/∂x of a x^2 y + b y^3
            const a = randInt(2, 6, rng);
            const b = randInt(2, 7, rng);
            const ans = `$${2 * a}xy$`;
            const key = `adv:der:partial:${a}:${b}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               `$${2 * a}xy + ${3 * b}y^2$`, // differentiated y too!
               `$${a}x^2 + ${3 * b}y^2$`, // took ∂/∂y instead of ∂/∂x!
               `$${2 * a}x$`, // dropped constant y!
               `$${a}xy$`,
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$2xy$", "$4xy$"], rng);
            return {
               type: "adv_math_derivatives",
               prompt: `Find the partial derivative $\\frac{\\partial}{\\partial x}\\left(${a}x^2 y + ${b}y^3\\right)$:`,
               choices,
               answer,
               explanation: `Treat $y$ as constant: $\\frac{\\partial}{\\partial x}[${a}x^2y] = ${2 * a}xy$ and $\\frac{\\partial}{\\partial x}[${b}y^3] = 0$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         }
      }
      return null;
   },
};
