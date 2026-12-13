import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, pick, randInt } from "../mathUtils.ts";

export const sequencesModule: MathModule = {
   archetype: "math_sequences",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            const d = pick([2, 3, 4, 5, 6, 7, 8, -3, -4, -5] as const, rng);
            const start = d > 0 ? randInt(2, 18, rng) : randInt(35, 65, rng);
            const seq = [0, 1, 2, 3].map((i) => start + i * d);
            const ans = start + 4 * d;
            const key = `seq:t1arith:${start}:${d}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [ans + d, ans - d, seq[3] + 1, ans + 2],
               rng,
               { allowNegative: false, minVal: 0 },
            );
            return {
               type: "math_sequences",
               prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
               choices,
               answer,
               explanation: `Each term changes by $${d > 0 ? `+${d}` : d}$: $${seq[3]} ${d > 0 ? `+ ${d}` : `- ${Math.abs(d)}`} = ${ans}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            if (roll < 0.5) {
               // Geometric ×2 or ×3
               const r = rng() < 0.7 ? 2 : 3;
               const s = r === 2 ? randInt(1, 7, rng) : randInt(1, 3, rng);
               const seq = [s, s * r, s * r * r, s * r * r * r];
               const ans = seq[3] * r;
               const key = `seq:t2geo:${s}:${r}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [seq[3] + (seq[3] - seq[2]), ans + s, ans - s, ans + r],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_sequences",
                  prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
                  choices,
                  answer,
                  explanation: `Multiply by $${r}$ each step: $${seq[3]} \\times ${r} = ${ans}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            } else {
               // Consecutive squares
               const s = randInt(2, 9, rng);
               const seq = [0, 1, 2, 3].map((i) => (s + i) ** 2);
               const ans = (s + 4) ** 2;
               const key = `seq:t2sq:${s}`;
               if (used.has(key) && attempt < 6) continue;
               const lastGap = seq[3] - seq[2];
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [seq[3] + lastGap, ans - 1, ans + 2, (s + 3) * (s + 4)],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_sequences",
                  prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
                  choices,
                  answer,
                  explanation: `These are consecutive squares ending at $${s + 3}^2$, so the next is $${s + 4}^2 = ${ans}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Growing step (+1, +2, +3, +4, +5) or (+2, +4, +6, +8)
               const stepInc = rng() < 0.55 ? 1 : 2;
               const start = randInt(1, 14, rng);
               const seq = [start];
               let gap = stepInc;
               for (let i = 0; i < 4; i++) {
                  seq.push(seq[seq.length - 1] + gap);
                  gap += stepInc;
               }
               const ans = seq[seq.length - 1] + gap;
               const key = `seq:t3tri:${start}:${stepInc}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [seq[seq.length - 1] + (gap - stepInc), ans + stepInc, ans - stepInc, ans + 2],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_sequences",
                  prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
                  choices,
                  answer,
                  explanation: `Differences grow by $+${stepInc}$ each step; add $${gap}$ to $${seq[seq.length - 1]}$ to get $${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Fibonacci-like: a, b, a+b, a+2b, 2a+3b
               const a = randInt(1, 6, rng);
               const b = randInt(2, 8, rng);
               const seq = [a, b, a + b, a + 2 * b, 2 * a + 3 * b];
               const ans = seq[3] + seq[4];
               const key = `seq:t3fib:${a}:${b}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [seq[4] * 2, seq[4] + seq[2], ans + 2, ans - 2],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "math_sequences",
                  prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
                  choices,
                  answer,
                  explanation: `Each term is the sum of the previous two: $${seq[3]} + ${seq[4]} = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Recurrence: ×2 + c (e.g., 2, 5, 11, 23, 47)
               const c = pick([-1, 1, 2, 3] as const, rng);
               const start = randInt(2, 6, rng);
               const seq = [start];
               for (let i = 0; i < 3; i++) {
                  seq.push(seq[seq.length - 1] * 2 + c);
               }
               const ans = seq[3] * 2 + c;
               const key = `seq:t4rec:${start}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [seq[3] * 2, seq[3] * 2 - c, seq[3] + (seq[3] - seq[2]), ans + 2],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "math_sequences",
                  prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
                  choices,
                  answer,
                  explanation: `Rule is $\\times 2 ${c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`}$: $${seq[3]} \\times 2 ${c > 0 ? `+ ${c}` : `- ${Math.abs(c)}`} = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Alternating geometric ×(-2)
               const s = randInt(1, 5, rng);
               const seq = [s, -2 * s, 4 * s, -8 * s, 16 * s];
               const ans = -32 * s;
               const key = `seq:t4altgeo:${s}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [-ans, -24 * s, 24 * s, -16 * s],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "math_sequences",
                  prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
                  choices,
                  answer,
                  explanation: `Multiply by $-2$ each step: $${seq[4]} \\times (-2) = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Cubes ± 1, n(n+1), or interleaved dual sequence
         if (roll < 0.5) {
            const offset = pick([-1, 0, 1] as const, rng);
            const s = randInt(1, 3, rng);
            const seq = [0, 1, 2, 3].map((i) => (s + i) ** 3 + offset);
            const ans = (s + 4) ** 3 + offset;
            const key = `seq:t5cube:${s}:${offset}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [ans - offset, (s + 4) ** 2 + offset, seq[3] + (seq[3] - seq[2]), ans + 4],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_sequences",
               prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
               choices,
               answer,
               explanation:
                  offset === 0
                     ? `Consecutive cubes: $${s + 4}^3 = ${ans}$.`
                     : `Pattern is $n^3 ${offset > 0 ? "+ 1" : "- 1"}$: $${s + 4}^3 ${offset > 0 ? "+ 1" : "- 1"} = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         } else {
            // Interleaved two tracks: odd positions +d1, even positions +d2
            const a0 = randInt(2, 10, rng);
            const b0 = randInt(15, 30, rng);
            const d1 = randInt(3, 6, rng);
            const d2 = -randInt(2, 5, rng);
            const seq = [a0, b0, a0 + d1, b0 + d2, a0 + 2 * d1, b0 + 2 * d2];
            const ans = a0 + 3 * d1;
            const key = `seq:t5inter:${a0}:${b0}:${d1}:${d2}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [b0 + 3 * d2, seq[5] + d1, ans + d1, ans - d1],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_sequences",
               prompt: `Find the next number: $${seq.join(", ")}, \\text{?}$`,
               choices,
               answer,
               explanation: `Alternating tracks! Positions 1, 3, 5, 7 add $+${d1}$: $${seq[4]} + ${d1} = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
