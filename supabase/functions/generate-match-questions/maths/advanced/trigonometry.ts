import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, pick } from "../mathUtils.ts";

interface ExactTrigItem {
   id: string;
   prompt: string;
   ans: string;
   traps: string[];
   exp: string;
   tier: DifficultyTier;
}

const EXACT_TRIG_BANK: readonly ExactTrigItem[] = [
   // Tier 1: Quadrant I fundamentals
   { id: "sin30", prompt: "What is $\\sin(30°)$?", ans: "$\\frac{1}{2}$", traps: ["$\\frac{\\sqrt{3}}{2}$", "$\\frac{\\sqrt{2}}{2}$", "$1$"], exp: "$\\sin(30°) = \\sin(\\frac{\\pi}{6}) = \\frac{1}{2}$." , tier: 1 },
   { id: "cos60", prompt: "What is $\\cos(60°)$?", ans: "$\\frac{1}{2}$", traps: ["$\\frac{\\sqrt{3}}{2}$", "$\\frac{\\sqrt{2}}{2}$", "$0$"], exp: "$\\cos(60°) = \\cos(\\frac{\\pi}{3}) = \\frac{1}{2}$." , tier: 1 },
   { id: "sin60", prompt: "What is $\\sin(60°)$?", ans: "$\\frac{\\sqrt{3}}{2}$", traps: ["$\\frac{1}{2}$", "$\\frac{\\sqrt{2}}{2}$", "$\\sqrt{3}$"], exp: "$\\sin(60°) = \\frac{\\sqrt{3}}{2}$." , tier: 1 },
   { id: "cos30", prompt: "What is $\\cos(30°)$?", ans: "$\\frac{\\sqrt{3}}{2}$", traps: ["$\\frac{1}{2}$", "$\\frac{\\sqrt{2}}{2}$", "$\\frac{1}{\\sqrt{3}}$"], exp: "$\\cos(30°) = \\frac{\\sqrt{3}}{2}$." , tier: 1 },
   { id: "tan45", prompt: "What is $\\tan(45°)$?", ans: "$1$", traps: ["$0$", "$\\frac{\\sqrt{2}}{2}$", "$\\sqrt{3}$"], exp: "$\\sin(45°) = \\cos(45°)$, so $\\tan(45°) = 1$." , tier: 1 },
   { id: "sin45", prompt: "What is $\\sin(45°)$?", ans: "$\\frac{\\sqrt{2}}{2}$", traps: ["$\\frac{1}{2}$", "$\\frac{\\sqrt{3}}{2}$", "$1$"], exp: "$\\sin(45°) = \\frac{1}{\\sqrt{2}} = \\frac{\\sqrt{2}}{2}$." , tier: 1 },
   { id: "cos0", prompt: "What is $\\cos(0°)$?", ans: "$1$", traps: ["$0$", "$-1$", "$\\frac{1}{2}$"], exp: "On the unit circle at $0°$, $(x, y) = (1, 0)$, so $\\cos(0°) = 1$." , tier: 1 },
   { id: "sin90", prompt: "What is $\\sin(90°)$?", ans: "$1$", traps: ["$0$", "$-1$", "$\\frac{\\sqrt{3}}{2}$"], exp: "At $90°$ on the unit circle, $y = 1$, so $\\sin(90°) = 1$." , tier: 1 },

   // Tier 2: Radians & Quadrant I-II
   { id: "sinpi6", prompt: "Evaluate $\\sin\\left(\\frac{\\pi}{6}\\right)$:", ans: "$\\frac{1}{2}$", traps: ["$\\frac{\\sqrt{3}}{2}$", "$\\frac{\\sqrt{2}}{2}$", "$0$"], exp: "$\\frac{\\pi}{6} = 30°$, so $\\sin(\\frac{\\pi}{6}) = \\frac{1}{2}$." , tier: 2 },
   { id: "cospi3", prompt: "Evaluate $\\cos\\left(\\frac{\\pi}{3}\\right)$:", ans: "$\\frac{1}{2}$", traps: ["$\\frac{\\sqrt{3}}{2}$", "$\\frac{\\sqrt{2}}{2}$", "$-\\frac{1}{2}$"], exp: "$\\frac{\\pi}{3} = 60°$, so $\\cos(\\frac{\\pi}{3}) = \\frac{1}{2}$." , tier: 2 },
   { id: "tanpi3", prompt: "Evaluate $\\tan\\left(\\frac{\\pi}{3}\\right)$:", ans: "$\\sqrt{3}$", traps: ["$\\frac{\\sqrt{3}}{3}$", "$1$", "$\\frac{\\sqrt{3}}{2}$"], exp: "$\\tan(60°) = \\frac{\\sqrt{3}/2}{1/2} = \\sqrt{3}$." , tier: 2 },
   { id: "cospi", prompt: "Evaluate $\\cos(\\pi)$:", ans: "$-1$", traps: ["$1$", "$0$", "$-\\frac{1}{2}$"], exp: "At $\\pi$ radians ($180°$), $x = -1$, so $\\cos(\\pi) = -1$." , tier: 2 },
   { id: "sinpi", prompt: "Evaluate $\\sin(\\pi)$:", ans: "$0$", traps: ["$1$", "$-1$", "$\\frac{1}{2}$"], exp: "At $\\pi$ radians ($180°$), $y = 0$, so $\\sin(\\pi) = 0$." , tier: 2 },
   { id: "tanpi6", prompt: "Evaluate $\\tan\\left(\\frac{\\pi}{6}\\right)$:", ans: "$\\frac{\\sqrt{3}}{3}$", traps: ["$\\sqrt{3}$", "$\\frac{1}{2}$", "$1$"], exp: "$\\tan(30°) = \\frac{1}{\\sqrt{3}} = \\frac{\\sqrt{3}}{3}$." , tier: 2 },

   // Tier 3: Unit circle Quadrants II-IV (ASTC sign traps!)
   { id: "cos2pi3", prompt: "Evaluate $\\cos\\left(\\frac{2\\pi}{3}\\right)$:", ans: "$-\\frac{1}{2}$", traps: ["$\\frac{1}{2}$", "$-\\frac{\\sqrt{3}}{2}$", "$\\frac{\\sqrt{3}}{2}$"], exp: "$\\frac{2\\pi}{3} = 120°$ is in Quadrant II where cosine is negative: $-\\frac{1}{2}$." , tier: 3 },
   { id: "sin5pi6", prompt: "Evaluate $\\sin\\left(\\frac{5\\pi}{6}\\right)$:", ans: "$\\frac{1}{2}$", traps: ["$-\\frac{1}{2}$", "$\\frac{\\sqrt{3}}{2}$", "$-\\frac{\\sqrt{3}}{2}$"], exp: "$\\frac{5\\pi}{6} = 150°$ is in Quadrant II where sine is positive: $+\\frac{1}{2}$." , tier: 3 },
   { id: "tan3pi4", prompt: "Evaluate $\\tan\\left(\\frac{3\\pi}{4}\\right)$:", ans: "$-1$", traps: ["$1$", "$-\\frac{\\sqrt{2}}{2}$", "$0$"], exp: "$135°$ is in Quadrant II where tangent is negative: $-1$." , tier: 3 },
   { id: "sin4pi3", prompt: "Evaluate $\\sin\\left(\\frac{4\\pi}{3}\\right)$:", ans: "$-\\frac{\\sqrt{3}}{2}$", traps: ["$\\frac{\\sqrt{3}}{2}$", "$-\\frac{1}{2}$", "$\\frac{1}{2}$"], exp: "$240°$ is in Quadrant III where sine is negative: $-\\frac{\\sqrt{3}}{2}$." , tier: 3 },
   { id: "cos5pi4", prompt: "Evaluate $\\cos\\left(\\frac{5\\pi}{4}\\right)$:", ans: "$-\\frac{\\sqrt{2}}{2}$", traps: ["$\\frac{\\sqrt{2}}{2}$", "$-\\frac{1}{2}$", "$-1$"], exp: "$225°$ is in Quadrant III where cosine is negative: $-\\frac{\\sqrt{2}}{2}$." , tier: 3 },
   { id: "sin7pi6", prompt: "Evaluate $\\sin\\left(\\frac{7\\pi}{6}\\right)$:", ans: "$-\\frac{1}{2}$", traps: ["$\\frac{1}{2}$", "$-\\frac{\\sqrt{3}}{2}$", "$\\frac{\\sqrt{3}}{2}$"], exp: "$210°$ is in Quadrant III: $\\sin(210°) = -\\frac{1}{2}$." , tier: 3 },
   { id: "cos11pi6", prompt: "Evaluate $\\cos\\left(\\frac{11\\pi}{6}\\right)$:", ans: "$\\frac{\\sqrt{3}}{2}$", traps: ["$-\\frac{\\sqrt{3}}{2}$", "$\\frac{1}{2}$", "$-\\frac{1}{2}$"], exp: "$330°$ is in Quadrant IV where cosine is positive: $+\\frac{\\sqrt{3}}{2}$." , tier: 3 },

   // Tier 4: Identities & periods
   { id: "pyth_sec", prompt: "Simplify $\\sec^2\\theta - \\tan^2\\theta$:", ans: "$1$", traps: ["$0$", "$-1$", "$\\cos^2\\theta$"], exp: "From $1 + \\tan^2\\theta = \\sec^2\\theta$, we get $\\sec^2\\theta - \\tan^2\\theta = 1$." , tier: 4 },
   { id: "dbl_sin", prompt: "Evaluate $2\\sin(15°)\\cos(15°)$:", ans: "$\\frac{1}{2}$", traps: ["$\\frac{\\sqrt{3}}{2}$", "$1$", "$\\frac{\\sqrt{2}}{2}$"], exp: "Double-angle identity: $2\\sin\\theta\\cos\\theta = \\sin(2\\theta) = \\sin(30°) = \\frac{1}{2}$." , tier: 4 },
   { id: "dbl_cos", prompt: "Evaluate $\\cos^2(15°) - \\sin^2(15°)$:", ans: "$\\frac{\\sqrt{3}}{2}$", traps: ["$\\frac{1}{2}$", "$1$", "$0$"], exp: "$\\cos^2\\theta - \\sin^2\\theta = \\cos(2\\theta) = \\cos(30°) = \\frac{\\sqrt{3}}{2}$." , tier: 4 },
   { id: "dbl_cos2", prompt: "Evaluate $\\cos^2(22.5°) - \\sin^2(22.5°)$:", ans: "$\\frac{\\sqrt{2}}{2}$", traps: ["$\\frac{1}{2}$", "$1$", "$\\frac{\\sqrt{3}}{2}$"], exp: "$\\cos(2 \\times 22.5°) = \\cos(45°) = \\frac{\\sqrt{2}}{2}$." , tier: 4 },
   { id: "per_sin4", prompt: "What is the fundamental period of $f(x) = \\sin(4x)$?", ans: "$\\frac{\\pi}{2}$", traps: ["$8\\pi$", "$4\\pi$", "$\\frac{\\pi}{4}$"], exp: "Period of $\\sin(kx)$ is $\\frac{2\\pi}{k} = \\frac{2\\pi}{4} = \\frac{\\pi}{2}$." , tier: 4 },
   { id: "per_cos3", prompt: "What is the fundamental period of $f(x) = \\cos(3x)$?", ans: "$\\frac{2\\pi}{3}$", traps: ["$6\\pi$", "$\\frac{\\pi}{3}$", "$3\\pi$"], exp: "Period of $\\cos(kx)$ is $\\frac{2\\pi}{k} = \\frac{2\\pi}{3}$." , tier: 4 },
   { id: "per_tan2", prompt: "What is the fundamental period of $f(x) = \\tan(2x)$?", ans: "$\\frac{\\pi}{2}$", traps: ["$\\pi$", "$2\\pi$", "$\\frac{\\pi}{4}$"], exp: "$\\tan(x)$ has base period $\\pi$, so $\\tan(2x)$ has period $\\frac{\\pi}{2}$." , tier: 4 },

   // Tier 5: Inverse trig & right-triangle compositions
   { id: "arcsin_neg", prompt: "Evaluate $\\arcsin\\left(-\\frac{1}{2}\\right)$:", ans: "$-\\frac{\\pi}{6}$", traps: ["$\\frac{7\\pi}{6}$", "$\\frac{11\\pi}{6}$", "$-\\frac{\\pi}{3}$"], exp: "Principal range of $\\arcsin$ is $[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$, so $\\arcsin(-\\frac{1}{2}) = -\\frac{\\pi}{6}$." , tier: 5 },
   { id: "arccos_neg", prompt: "Evaluate $\\arccos\\left(-\\frac{1}{2}\\right)$:", ans: "$\\frac{2\\pi}{3}$", traps: ["$-\\frac{\\pi}{3}$", "$\\frac{\\pi}{3}$", "$\\frac{5\\pi}{6}$"], exp: "Principal range of $\\arccos$ is $[0, \\pi]$, so $\\arccos(-\\frac{1}{2}) = \\frac{2\\pi}{3}$." , tier: 5 },
   { id: "arctan_neg1", prompt: "Evaluate $\\arctan(-1)$:", ans: "$-\\frac{\\pi}{4}$", traps: ["$\\frac{3\\pi}{4}$", "$\\frac{7\\pi}{4}$", "$\\frac{\\pi}{4}$"], exp: "Principal range of $\\arctan$ is $(-\\frac{\\pi}{2}, \\frac{\\pi}{2})$, giving $-\\frac{\\pi}{4}$." , tier: 5 },
   { id: "sin_arccos35", prompt: "Evaluate $\\sin\\left(\\arccos\\frac{3}{5}\\right)$:", ans: "$\\frac{4}{5}$", traps: ["$\\frac{3}{4}$", "$\\frac{2}{5}$", "$\\frac{3}{5}$"], exp: "3-4-5 right triangle: adjacent $= 3$, hypotenuse $= 5 \\Rightarrow$ opposite $= 4$, so $\\sin = \\frac{4}{5}$." , tier: 5 },
   { id: "tan_arcsin513", prompt: "Evaluate $\\tan\\left(\\arcsin\\frac{5}{13}\\right)$:", ans: "$\\frac{5}{12}$", traps: ["$\\frac{12}{13}$", "$\\frac{12}{5}$", "$\\frac{5}{8}$"], exp: "5-12-13 right triangle: opposite $= 5$, adjacent $= 12 \\Rightarrow \\tan = \\frac{5}{12}$." , tier: 5 },
   { id: "cos_arctan34", prompt: "Evaluate $\\cos\\left(\\arctan\\frac{3}{4}\\right)$:", ans: "$\\frac{4}{5}$", traps: ["$\\frac{3}{5}$", "$\\frac{4}{3}$", "$\\frac{3}{4}$"], exp: "3-4-5 triangle with opposite $= 3$, adjacent $= 4$, hypotenuse $= 5 \\Rightarrow \\cos = \\frac{4}{5}$." , tier: 5 },
   { id: "sin2_sum", prompt: "Evaluate $\\sin^2(20°) + \\sin^2(70°)$:", ans: "$1$", traps: ["$0$", "$\\frac{1}{2}$", "$\\sqrt{2}$"], exp: "Since $\\sin(70°) = \\cos(20°)$, $\\sin^2(20°) + \\cos^2(20°) = 1$." , tier: 5 },
];

export const trigonometryModule: MathModule = {
   archetype: "adv_math_trig",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         if (tier <= 2 && rng() < 0.35) {
            // Radian <-> Degree conversions
            const convs: ReadonlyArray<[string, number]> = [
               ["\\frac{\\pi}{6}", 30],
               ["\\frac{\\pi}{4}", 45],
               ["\\frac{\\pi}{3}", 60],
               ["\\frac{2\\pi}{3}", 120],
               ["\\frac{3\\pi}{4}", 135],
               ["\\frac{5\\pi}{6}", 150],
               ["\\frac{3\\pi}{2}", 270],
            ];
            const [rad, deg] = pick(convs, rng);
            const key = `adv:trig:rad2deg:${deg}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               deg,
               [deg + 30, Math.max(15, deg - 30), 180 - deg, deg + 15],
               rng,
               { minVal: 15, format: (n) => `${n}°` },
            );
            return {
               type: "adv_math_trig",
               prompt: `Convert $${rad}$ radians to degrees:`,
               choices,
               answer,
               explanation: `Replace $\\pi$ with $180°$: $${rad} \\text{ rad} = ${deg}°$.`,
               difficulty: tier,
               conceptKey: key,
            };
         }

         const pool = EXACT_TRIG_BANK.filter((item) => item.tier === tier);
         const item = pick(pool.length > 0 ? pool : EXACT_TRIG_BANK, rng);
         const key = `adv:trig:${item.id}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, ["$0$", "$1$"], rng);
         return {
            type: "adv_math_trig",
            prompt: item.prompt,
            choices,
            answer,
            explanation: item.exp,
            difficulty: item.tier,
            conceptKey: key,
            preserveCase: true,
         };
      }
      return null;
   },
};
