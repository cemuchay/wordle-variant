import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, pick, randInt } from "../mathUtils.ts";

export const integralsModule: MathModule = {
   archetype: "adv_math_integrals",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Clean power antiderivative where coefficient is a multiple of (n+1)
            const n = randInt(1, 4, rng);
            const k = randInt(1, 4, rng);
            const coeff = k * (n + 1);
            const ans = k === 1 ? `$x^{${n + 1}} + C$` : `$${k}x^{${n + 1}} + C$`;
            const key = `adv:int:pow:${coeff}:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               `$${coeff}x^{${n + 1}} + C$`, // forgot to divide by n+1
               `$${coeff * n}x^{${Math.max(1, n - 1)}} + C$`, // differentiated instead!
               `$${k}x^{${n}} + C$`,
               `$${coeff}x^{${n + 2}} + C$`,
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$x^2 + C$", "$x^3 + C$"], rng);
            return {
               type: "adv_math_integrals",
               prompt: `Evaluate $\\int ${coeff}x${n === 1 ? "" : `^{${n}}`}\\,dx$:`,
               choices,
               answer,
               explanation: `$\\int ax^n\\,dx = \\frac{a}{n+1}x^{n+1} + C$, giving ${ans}.`,
               difficulty: 1,
               conceptKey: key,
               preserveCase: true,
            };
         }

         if (tier === 2) {
            // Definite polynomial integral ∫_0^b c x^n dx
            const n = pick([1, 2] as const, rng);
            const k = randInt(1, 3, rng);
            const coeff = k * (n + 1);
            const b = n === 1 ? randInt(2, 6, rng) : randInt(2, 4, rng);
            const ans = k * b ** (n + 1);
            const key = `adv:int:def0:${coeff}:${n}:${b}`;
            if (used.has(key) && attempt < 6) continue;
            const forgotDivTrap = coeff * b ** (n + 1);
            const evalIntegrandTrap = coeff * b ** n;
            const { answer, choices } = buildNumericChoices(
               ans,
               [forgotDivTrap, evalIntegrandTrap, ans + b, Math.max(1, ans - b)],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_integrals",
               prompt: `Evaluate $\\int_0^{${b}} ${coeff}x${n === 1 ? "" : `^2`}\\,dx$:`,
               choices,
               answer,
               explanation: `Antiderivative is $${k === 1 ? "" : k}x^{${n + 1}}$; at $x=${b}$ minus $x=0$ gives $${ans}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // ∫ e^{kx} dx = e^{kx}/k + C
               const k = randInt(2, 7, rng);
               const ans = `$\\frac{e^{${k}x}}{${k}} + C$`;
               const key = `adv:int:exp:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  `$${k}e^{${k}x} + C$`, // differentiated instead!
                  `$e^{${k}x} + C$`, // forgot 1/k
                  `$\\frac{e^{${k}x+1}}{${k}} + C$`,
                  `$\\frac{e^{x}}{${k}} + C$`,
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$e^x + C$"], rng);
               return {
                  type: "adv_math_integrals",
                  prompt: `Evaluate $\\int e^{${k}x}\\,dx$:`,
                  choices,
                  answer,
                  explanation: `$\\int e^{kx}\\,dx = \\frac{e^{kx}}{k} + C = \\frac{e^{${k}x}}{${k}} + C$.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Definite trig / 1/x integrals
               const items: ReadonlyArray<{ id: string; prompt: string; ans: number; traps: number[]; exp: string }> = [
                  { id: "sin0pi", prompt: "Evaluate $\\int_0^{\\pi} \\sin x\\,dx$:", ans: 2, traps: [0, 1, -2], exp: "$[-\\cos x]_0^{\\pi} = -(-1) - (-1) = 2$." },
                  { id: "sin0half", prompt: "Evaluate $\\int_0^{\\pi/2} \\sin x\\,dx$:", ans: 1, traps: [0, 2, -1], exp: "$[-\\cos x]_0^{\\pi/2} = 0 - (-1) = 1$." },
                  { id: "cos0half", prompt: "Evaluate $\\int_0^{\\pi/2} \\cos x\\,dx$:", ans: 1, traps: [0, 2, -1], exp: "$[\\sin x]_0^{\\pi/2} = 1 - 0 = 1$." },
                  { id: "cos0pi", prompt: "Evaluate $\\int_0^{\\pi} \\cos x\\,dx$:", ans: 0, traps: [2, 1, -2], exp: "$[\\sin x]_0^{\\pi} = 0 - 0 = 0$." },
                  { id: "1x1e", prompt: "Evaluate $\\int_1^{e} \\frac{1}{x}\\,dx$:", ans: 1, traps: [0, 2, -1], exp: "$[\\ln x]_1^{e} = \\ln e - \\ln 1 = 1 - 0 = 1$." },
                  { id: "1x1e2", prompt: "Evaluate $\\int_1^{e^2} \\frac{1}{x}\\,dx$:", ans: 2, traps: [1, 4, 0], exp: "$[\\ln x]_1^{e^2} = \\ln(e^2) - 0 = 2$." },
                  { id: "1x1e3", prompt: "Evaluate $\\int_1^{e^3} \\frac{1}{x}\\,dx$:", ans: 3, traps: [1, 9, 0], exp: "$[\\ln x]_1^{e^3} = \\ln(e^3) - 0 = 3$." },
               ];
               const item = pick(items, rng);
               const key = `adv:int:def:${item.id}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(item.ans, item.traps, rng, { allowNegative: true });
               return {
                  type: "adv_math_integrals",
                  prompt: item.prompt,
                  choices,
                  answer,
                  explanation: item.exp,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Odd-function symmetric interval trick: ∫_{-a}^a (odd) dx = 0!
               const a = randInt(2, 9, rng);
               const variant = pick([
                  { expr: "x^3", why: "$x^3$ is an odd function" },
                  { expr: "x^5", why: "$x^5$ is an odd function" },
                  { expr: "\\sin x", why: "$\\sin x$ is an odd function" },
                  { expr: "x^3 \\cos x", why: "odd $\\times$ even = odd function" },
                  { expr: "x e^{x^2}", why: "$xe^{x^2}$ is an odd function" },
               ] as const, rng);
               const key = `adv:int:odd:${variant.expr}:${a}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(0, [2 * a, a * a, 1, -1], rng, { allowNegative: true });
               return {
                  type: "adv_math_integrals",
                  prompt: `Evaluate $\\int_{-${a}}^{${a}} ${variant.expr}\\,dx$:`,
                  choices,
                  answer,
                  explanation: `Symmetric interval $[-${a}, ${a}]$ and ${variant.why}, so the integral is $0$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Definite integral with non-zero lower bound: ∫_a^b 2x dx = b^2 - a^2
               const a = randInt(1, 4, rng);
               const b = a + randInt(2, 4, rng);
               const ans = b * b - a * a;
               const key = `adv:int:ab2x:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [b * b, b * b + a * a, 2 * (b - a), (b - a) ** 2],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_integrals",
                  prompt: `Evaluate $\\int_{${a}}^{${b}} 2x\\,dx$:`,
                  choices,
                  answer,
                  explanation: `$[x^2]_{${a}}^{${b}} = ${b}^2 - ${a}^2 = ${b * b} - ${a * a} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Clean u-substitution & Fundamental Theorem of Calculus
         const t5Items: ReadonlyArray<{ id: string; prompt: string; ans: string; traps: string[]; exp: string }> = [
            {
               id: "usub_ex2",
               prompt: "Evaluate $\\int 2x e^{x^2}\\,dx$:",
               ans: "$e^{x^2} + C$",
               traps: ["$2e^{x^2} + C$", "$x^2 e^{x^2} + C$", "$\\frac{1}{2}e^{x^2} + C$"],
               exp: "Substitute $u = x^2,\\, du = 2x\\,dx$: $\\int e^u\\,du = e^{x^2} + C$.",
            },
            {
               id: "usub_sin_cos",
               prompt: "Evaluate $\\int \\sin(x)\\cos(x)\\,dx$:",
               ans: "$\\frac{1}{2}\\sin^2 x + C$",
               traps: ["$\\sin^2 x + C$", "$\\cos^2 x + C$", "$-\\sin x\\cos x + C$"],
               exp: "Let $u = \\sin x,\\, du = \\cos x\\,dx$: $\\int u\\,du = \\frac{1}{2}\\sin^2 x + C$.",
            },
            {
               id: "usub_lnx_x",
               prompt: "For $x > 0$, evaluate $\\int \\frac{\\ln x}{x}\\,dx$:",
               ans: "$\\frac{1}{2}(\\ln x)^2 + C$",
               traps: ["$(\\ln x)^2 + C$", "$\\ln(\\ln x) + C$", "$\\frac{1}{x^2} + C$"],
               exp: "Let $u = \\ln x,\\, du = \\frac{1}{x}dx$: $\\int u\\,du = \\frac{1}{2}(\\ln x)^2 + C$.",
            },
            {
               id: "usub_sec2",
               prompt: "Evaluate $\\int \\sec^2(3x)\\,dx$:",
               ans: "$\\frac{1}{3}\\tan(3x) + C$",
               traps: ["$3\\tan(3x) + C$", "$\\tan(3x) + C$", "$\\frac{1}{3}\\sec(3x) + C$"],
               exp: "$\\int \\sec^2(kx)\\,dx = \\frac{1}{k}\\tan(kx) + C$.",
            },
            {
               id: "usub_arctan",
               prompt: "Evaluate $\\int \\frac{1}{1+x^2}\\,dx$:",
               ans: "$\\arctan x + C$",
               traps: ["$\\ln(1+x^2) + C$", "$\\arcsin x + C$", "$-\\frac{1}{x} + C$"],
               exp: "Standard antiderivative: $\\int \\frac{1}{1+x^2}\\,dx = \\arctan x + C$.",
            },
            {
               id: "ftc_x2",
               prompt: "Using the Fundamental Theorem of Calculus, find $\\frac{d}{dx}\\int_0^{x^2} \\cos(t)\\,dt$:",
               ans: "$2x\\cos(x^2)$",
               traps: ["$\\cos(x^2)$", "$2x\\sin(x^2)$", "$-2x\\sin(x^2)$"],
               exp: "FTC + chain rule: $\\cos(x^2)\\cdot\\frac{d}{dx}(x^2) = 2x\\cos(x^2)$.",
            },
            {
               id: "ftc_x3",
               prompt: "Find $\\frac{d}{dx}\\int_1^{x^3} e^t\\,dt$:",
               ans: "$3x^2 e^{x^3}$",
               traps: ["$e^{x^3}$", "$e^{x^3} - e$", "$3x^2 e^x$"],
               exp: "FTC + chain rule: $e^{x^3}\\cdot 3x^2 = 3x^2 e^{x^3}$.",
            },
            {
               id: "ibp_lnx",
               prompt: "For $x > 0$, evaluate $\\int \\ln(x)\\,dx$:",
               ans: "$x\\ln x - x + C$",
               traps: ["$\\frac{1}{x} + C$", "$x\\ln x + x + C$", "$\\frac{(\\ln x)^2}{2} + C$"],
               exp: "Integration by parts gives $\\int \\ln x\\,dx = x\\ln x - x + C$.",
            },
         ];
         const item = pick(t5Items, rng);
         const key = `adv:int:t5:${item.id}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, ["$x + C$"], rng);
         return {
            type: "adv_math_integrals",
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
