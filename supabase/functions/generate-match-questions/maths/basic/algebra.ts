import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatSignedConst, pick, randInt } from "../mathUtils.ts";

export const algebraModule: MathModule = {
   archetype: "math_algebra",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               const a = randInt(4, 24, rng);
               const x = randInt(3, 25, rng);
               const b = x + a;
               const key = `alg:t1add:${a}:${x}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(x, [b + a, x + 2, x - 2, a], rng, { minVal: 1 });
               return {
                  type: "math_algebra",
                  prompt: `Solve for $x$: $x + ${a} = ${b}$`,
                  choices,
                  answer,
                  explanation: `Subtract $${a}$ from both sides: $x = ${b} - ${a} = ${x}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               const a = randInt(3, 12, rng);
               const x = randInt(2, 14, rng);
               const c = a * x;
               const key = `alg:t1mul:${a}:${x}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(x, [c - a, x + 1, x - 1, x + 2], rng, { minVal: 1 });
               return {
                  type: "math_algebra",
                  prompt: `Solve for $x$: $${a}x = ${c}$`,
                  choices,
                  answer,
                  explanation: `Divide both sides by $${a}$: $x = ${c} \\div ${a} = ${x}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            const a = randInt(2, 9, rng);
            const x = randInt(2, 12, rng);
            const b = pick([-12, -9, -7, -5, -4, -3, 3, 4, 5, 7, 8, 11] as const, rng);
            const c = a * x + b;
            const eq = `${a}x ${formatSignedConst(b)} = ${c}`;
            const key = `alg:t2lin:${a}:${b}:${x}`;
            if (used.has(key) && attempt < 6) continue;
            // Classic trap: adding/subtracting b the wrong way!
            const wrongSignX = Math.round((c + b) / a);
            const forgotDiv = c - b;
            const { answer, choices } = buildNumericChoices(
               x,
               [wrongSignX, forgotDiv, x + 1, x - 1],
               rng,
               { allowNegative: false, minVal: 1 },
            );
            return {
               type: "math_algebra",
               prompt: `Solve for $x$: $${eq}$`,
               choices,
               answer,
               explanation: `$${a}x = ${c - b}$, so $x = ${c - b} \\div ${a} = ${x}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.55) {
               // Expression substitution: ax^2 + bx + c
               const a = randInt(2, 5, rng);
               const b = pick([-5, -3, -2, 2, 3, 4, 5] as const, rng);
               const x = randInt(2, 5, rng);
               const ans = a * x * x + b * x;
               const expr = `${a}x^2 ${b > 0 ? `+ ${b}x` : `- ${Math.abs(b)}x`}`;
               const key = `alg:t3sub:${a}:${b}:${x}`;
               if (used.has(key) && attempt < 6) continue;
               const trapMulFirst = (a * x) * (a * x) + b * x;
               const trapWrongSign = a * x * x - b * x;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [trapMulFirst, trapWrongSign, a * x * 2 + b * x, ans + x],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_algebra",
                  prompt: `Evaluate $${expr}$ when $x = ${x}$:`,
                  choices,
                  answer,
                  explanation: `$${a}(${x}^2) ${b > 0 ? "+" : "-"} ${Math.abs(b)}(${x}) = ${a * x * x} ${b > 0 ? "+" : "-"} ${Math.abs(b * x)} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Distributive equation: a(x + b) = c
               const a = randInt(2, 7, rng);
               const b = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6] as const, rng);
               const x = randInt(2, 11, rng);
               if (x + b === 0) continue;
               const c = a * (x + b);
               const eq = `${a}(x ${formatSignedConst(b)}) = ${c}`;
               const key = `alg:t3dist:${a}:${b}:${x}`;
               if (used.has(key) && attempt < 6) continue;
               // Trap: forgot to distribute a to b -> a*x + b = c
               const noDistTrap = Math.round((c - b) / a);
               const wrongSign = x + 2 * b;
               const { answer, choices } = buildNumericChoices(
                  x,
                  [noDistTrap, wrongSign, x + b, x + 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_algebra",
                  prompt: `Solve for $x$: $${eq}$`,
                  choices,
                  answer,
                  explanation: `Divide by $${a}$: $x ${formatSignedConst(b)} = ${x + b}$, so $x = ${x}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            // Variables on both sides: a*x + b = c*x + d
            const c = randInt(2, 6, rng);
            const diff = randInt(2, 5, rng);
            const a = c + diff;
            const x = randInt(-6, 10, rng);
            if (x === 0) continue;
            const b = pick([-9, -7, -5, -4, -3, 3, 4, 5, 7, 9] as const, rng);
            const d = diff * x + b;
            const eq = `${a}x ${formatSignedConst(b)} = ${c}x ${formatSignedConst(d)}`;
            const key = `alg:t4both:${a}:${b}:${c}:${d}`;
            if (used.has(key) && attempt < 6) continue;
            const addCoeffTrap = Math.round((d - b) / (a + c));
            const wrongConstSign = Math.round((d + b) / diff);
            const { answer, choices } = buildNumericChoices(
               x,
               [addCoeffTrap, wrongConstSign, -x, x + 1],
               rng,
               { allowNegative: true },
            );
            return {
               type: "math_algebra",
               prompt: `Solve for $x$: $${eq}$`,
               choices,
               answer,
               explanation: `Collect terms: $${diff}x = ${d - b}$, so $x = ${x}$.`,
               difficulty: 4,
               conceptKey: key,
            };
         }

         // Tier 5: Negative inequality sign flip OR simple 2-variable sum/diff system
         if (roll < 0.5) {
            const a = randInt(2, 6, rng);
            const xBound = randInt(-6, 8, rng);
            const b = pick([-9, -6, -4, 3, 5, 7] as const, rng);
            const rhs = -a * xBound + b;
            const isGt = rng() < 0.5;
            const op = isGt ? ">" : "<";
            const flipped = isGt ? "<" : ">";
            const ans = `$x ${flipped} ${xBound}$`;
            const key = `alg:t5ineq:${a}:${b}:${xBound}:${op}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               `$x ${op} ${xBound}$`, // Forgot to flip inequality sign!
               `$x ${flipped} ${-xBound}$`,
               `$x ${op} ${-xBound}$`,
               `$x ${flipped} ${xBound + 1}$`,
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, [`$x < 0$`, `$x > 0$`], rng);
            return {
               type: "math_algebra",
               prompt: `Solve for $x$: $-${a}x ${formatSignedConst(b)} ${op} ${rhs}$`,
               choices,
               answer,
               explanation: `$-${a}x ${op} ${rhs - b}$. Dividing by negative $-${a}$ flips the sign: $x ${flipped} ${xBound}$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            const x = randInt(5, 18, rng);
            const y = randInt(2, x - 2, rng);
            const s = x + y;
            const d = x - y;
            const askX = rng() < 0.55;
            const ans = askX ? x : y;
            const key = `alg:t5sys:${x}:${y}:${askX ? "x" : "y"}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [askX ? y : x, Math.round(s / 2), ans + 2, Math.max(1, ans - 2)],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_algebra",
               prompt: `If $x + y = ${s}$ and $x - y = ${d}$, what is $${askX ? "x" : "y"}$?`,
               choices,
               answer,
               explanation: askX
                  ? `Add both equations: $2x = ${s + d}$, so $x = ${x}$.`
                  : `Subtract equations: $2y = ${s - d}$, so $y = ${y}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
