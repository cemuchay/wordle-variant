import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatFracMath, pick, randInt } from "../mathUtils.ts";

export const limitsSeriesModule: MathModule = {
   archetype: "adv_math_limits_series",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Arithmetic series sum: Σ_{k=1}^n k = n(n+1)/2
            const n = pick([6, 8, 9, 10, 12, 15, 20] as const, rng);
            const ans = (n * (n + 1)) / 2;
            const key = `adv:lim:sumn:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [n * n, (n * (n - 1)) / 2, ans + n, ans - n],
               rng,
               { minVal: 1 },
            );
            return {
               type: "adv_math_limits_series",
               prompt: `Evaluate $\\sum_{k=1}^{${n}} k$:`,
               choices,
               answer,
               explanation: `Gauss formula: $\\frac{n(n+1)}{2} = \\frac{${n} \\times ${n + 1}}{2} = ${ans}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            // Factorable 0/0 limit: lim_{x->a} (x^2 - a^2)/(x - a) = 2a
            const a = randInt(2, 9, rng);
            const ans = 2 * a;
            const key = `adv:lim:fac00:${a}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [0, a, a * a, 2 * a + 1],
               rng,
               { minVal: 0 },
            );
            return {
               type: "adv_math_limits_series",
               prompt: `Evaluate $\\lim_{x \\to ${a}} \\frac{x^2 - ${a * a}}{x - ${a}}$:`,
               choices,
               answer,
               explanation: `Factor: $\\frac{(x-${a})(x+${a})}{x-${a}} = x + ${a} \\to ${a} + ${a} = ${ans}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Rational limit at infinity: lim_{x->∞} (a x^2 + b x)/(c x^2 + d) = a/c
               const [a, c] = pick([[6, 2], [9, 3], [8, 2], [10, 5], [3, 2], [5, 2], [4, 3], [7, 3]] as const, rng);
               const b = randInt(1, 9, rng);
               const d = randInt(1, 9, rng);
               const ans = formatFracMath(a, c);
               const key = `adv:lim:inf:${a}:${c}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = ["$0$", "$\\infty$", formatFracMath(b, d), formatFracMath(c, a)];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$1$", "$2$"], rng);
               return {
                  type: "adv_math_limits_series",
                  prompt: `Evaluate $\\lim_{x \\to \\infty} \\frac{${a}x^2 + ${b}x}{${c}x^2 + ${d}}$:`,
                  choices,
                  answer,
                  explanation: `Equal highest degree ($x^2$): limit equals ratio of leading coefficients ${ans}.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Infinite geometric series: a / (1 - r)
               const configs: ReadonlyArray<[number, number, number, string]> = [
                  [1, 1, 2, "2"],
                  [3, 1, 2, "6"],
                  [4, 1, 2, "8"],
                  [2, 1, 3, "3"],
                  [4, 1, 3, "6"],
                  [6, 1, 3, "9"],
                  [3, 1, 4, "4"],
                  [6, 1, 4, "8"],
                  [4, 1, 5, "5"],
                  [3, 2, 3, "9"],
                  [2, 1, 2, "4"],
                  [5, 1, 2, "10"],
               ];
               const [a, rn, rd, ansStr] = pick(configs, rng);
               const ans = Number(ansStr);
               const key = `adv:ser:geo:${a}:${rn}/${rd}`;
               if (used.has(key) && attempt < 6) continue;
               const wrongSign = Math.round((a * rd) / (rd + rn));
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [wrongSign, ans + a, Math.max(1, ans - a), a * rd],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_limits_series",
                  prompt: `Find the sum of the infinite geometric series with first term $a = ${a}$ and ratio $r = \\frac{${rn}}{${rd}}$:`,
                  choices,
                  answer,
                  explanation: `$S_{\\infty} = \\frac{a}{1 - r} = \\frac{${a}}{1 - \\frac{${rn}}{${rd}}} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.55) {
               // Famous sin(ax)/(bx) limit as x -> 0
               const [a, b] = pick([[3, 1], [5, 1], [6, 2], [4, 3], [5, 2], [7, 3], [3, 4], [2, 5]] as const, rng);
               const ans = formatFracMath(a, b);
               const key = `adv:lim:sinx:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = ["$0$", "$1$", formatFracMath(b, a), `$${a * b}$`];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\infty$"], rng);
               return {
                  type: "adv_math_limits_series",
                  prompt: `Evaluate $\\lim_{x \\to 0} \\frac{\\sin(${a}x)}{${b === 1 ? "" : b}x}$:`,
                  choices,
                  answer,
                  explanation: `Since $\\lim_{u\\to 0}\\frac{\\sin u}{u} = 1$, $\\lim_{x\\to 0}\\frac{\\sin(${a}x)}{${b === 1 ? "" : b}x} = ${ans.slice(1, -1)}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Exponential limit (1 + k/n)^n -> e^k
               const k = pick([-2, -1, 1, 2, 3, 4, 5] as const, rng);
               const ans = k === 1 ? "$e$" : `$e^{${k}}$`;
               const key = `adv:lim:euler:${k}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = ["$1$", "$\\infty$", `$${Math.abs(k)}e$`, `$e^{${-k}}$`, "$0$"];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$e^2$"], rng);
               const inner = k > 0 ? `1 + \\frac{${k}}{n}` : `1 - \\frac{${Math.abs(k)}}{n}`;
               return {
                  type: "adv_math_limits_series",
                  prompt: `Evaluate $\\lim_{n \\to \\infty} \\left(${inner}\\right)^n$:`,
                  choices,
                  answer,
                  explanation: `Standard exponential limit: $\\lim_{n\\to\\infty}(1 + \\frac{k}{n})^n = e^k = ${ans.slice(1, -1)}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         // Tier 5: Maclaurin series, L'Hôpital, and p-series convergence
         const t5Items: ReadonlyArray<{ id: string; prompt: string; ans: string; traps: string[]; exp: string }> = [
            {
               id: "lhop_ex",
               prompt: "Evaluate $\\lim_{x \\to 0} \\frac{e^{3x} - 1}{x}$:",
               ans: "$3$",
               traps: ["$0$", "$1$", "$e^3$"],
               exp: "L'Hôpital's rule ($0/0$): $\\lim_{x\\to 0}\\frac{3e^{3x}}{1} = 3$.",
            },
            {
               id: "lhop_cos",
               prompt: "Evaluate $\\lim_{x \\to 0} \\frac{1 - \\cos x}{x^2}$:",
               ans: "$\\frac{1}{2}$",
               traps: ["$0$", "$1$", "$2$"],
               exp: "Apply L'Hôpital twice (or $\\cos x \\approx 1 - \\frac{x^2}{2}$): limit is $\\frac{1}{2}$.",
            },
            {
               id: "lhop_ln",
               prompt: "Evaluate $\\lim_{x \\to 0} \\frac{\\ln(1 + 4x)}{x}$:",
               ans: "$4$",
               traps: ["$0$", "$1$", "$\\frac{1}{4}$"],
               exp: "L'Hôpital: $\\lim_{x\\to 0}\\frac{4/(1+4x)}{1} = 4$.",
            },
            {
               id: "mac_ex",
               prompt: "What is the coefficient of $x^3$ in the Maclaurin series of $e^x$?",
               ans: "$\\frac{1}{6}$",
               traps: ["$\\frac{1}{3}$", "$\\frac{1}{2}$", "$6$"],
               exp: "$e^x = \\sum \\frac{x^n}{n!}$, so the $x^3$ coefficient is $\\frac{1}{3!} = \\frac{1}{6}$.",
            },
            {
               id: "mac_sin",
               prompt: "What is the coefficient of $x^3$ in the Maclaurin series of $\\sin x$?",
               ans: "$-\\frac{1}{6}$",
               traps: ["$\\frac{1}{6}$", "$-\\frac{1}{3}$", "$0$"],
               exp: "$\\sin x = x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\dots$, so the $x^3$ coefficient is $-\\frac{1}{6}$.",
            },
            {
               id: "mac_cos",
               prompt: "What is the coefficient of $x^4$ in the Maclaurin series of $\\cos x$?",
               ans: "$\\frac{1}{24}$",
               traps: ["$-\\frac{1}{24}$", "$\\frac{1}{4}$", "$-\\frac{1}{6}$"],
               exp: "$\\cos x = 1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\dots$, so the $x^4$ coefficient is $\\frac{1}{24}$.",
            },
            {
               id: "pseries",
               prompt: "The $p$-series $\\sum_{n=1}^{\\infty} \\frac{1}{n^p}$ converges if and only if:",
               ans: "$p > 1$",
               traps: ["$p \\ge 1$", "$p > 0$", "$0 < p < 1$"],
               exp: "The harmonic series ($p = 1$) diverges; $\\sum 1/n^p$ converges strictly for $p > 1$.",
            },
            {
               id: "basel",
               prompt: "Euler's Basel problem showed $\\sum_{n=1}^{\\infty} \\frac{1}{n^2}$ equals:",
               ans: "$\\frac{\\pi^2}{6}$",
               traps: ["$\\frac{\\pi^2}{4}$", "$\\frac{\\pi}{2}$", "$2$"],
               exp: "Euler proved $\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}$.",
            },
         ];
         const item = pick(t5Items, rng);
         const key = `adv:lim:t5:${item.id}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, ["$1$"], rng);
         return {
            type: "adv_math_limits_series",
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
