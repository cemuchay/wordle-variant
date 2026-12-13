import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, gcd, isPrime, lcm, numDivisors, pick, randInt, seededShuffle } from "../mathUtils.ts";

const PSEUDO_PRIME_COMPOSITES = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93, 99];
const MID_PRIMES = [23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

export const numberTheoryModule: MathModule = {
   archetype: "math_number_theory",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29];
               const idx = randInt(1, primes.length - 2, rng);
               const start = primes[idx];
               const nextP = primes[idx + 1];
               const key = `nt:nextprime:${start}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  nextP,
                  [start + 2, start + 4, nextP + 2, nextP - 1],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "math_number_theory",
                  prompt: `What is the next prime number after $${start}$?`,
                  choices,
                  answer,
                  explanation: `$${nextP}$ has only two factors ($1$ and $${nextP}$), making it the next prime after $${start}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               // Which number is prime?
               const p = pick([7, 11, 13, 17, 19, 23, 29] as const, rng);
               const comps = seededShuffle([1, 9, 15, 21, 25, 27, 33], rng).slice(0, 3);
               const key = `nt:whichprime:${p}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(p, comps, rng, { minVal: 1 });
               return {
                  type: "math_number_theory",
                  prompt: "Which of these numbers is a prime number?",
                  choices,
                  answer,
                  explanation: `$${p}$ is divisible only by $1$ and itself ($1$ is not prime).`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            // GCD or LCM of small clean pairs
            const g = pick([3, 4, 6, 8, 9, 12] as const, rng);
            const m1 = pick([2, 3, 5] as const, rng);
            const m2 = pick([3, 4, 5, 7].filter((x) => gcd(x, m1) === 1), rng);
            const a = g * m1;
            const b = g * m2;
            const askGcd = roll < 0.55;
            const ans = askGcd ? g : lcm(a, b);
            const key = `nt:${askGcd ? "gcd" : "lcm"}:${Math.min(a, b)}:${Math.max(a, b)}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               askGcd ? [g * 2, Math.max(1, g / 2), lcm(a, b), Math.abs(a - b)] : [g, a * b, ans / 2, ans + g],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_number_theory",
               prompt: askGcd
                  ? `What is the greatest common divisor (GCD) of $${a}$ and $${b}$?`
                  : `What is the least common multiple (LCM) of $${a}$ and $${b}$?`,
               choices,
               answer,
               explanation: askGcd
                  ? `Both $${a} = ${g} \\times ${m1}$ and $${b} = ${g} \\times ${m2}$ share largest factor $${g}$.`
                  : `$\\text{LCM}(${a}, ${b}) = \\frac{${a} \\times ${b}}{${g}} = ${ans}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Tricky prime spotter against 51, 57, 87, 91!
               const p = pick(MID_PRIMES, rng);
               const comps = seededShuffle(PSEUDO_PRIME_COMPOSITES.filter((c) => Math.abs(c - p) <= 35), rng).slice(0, 3);
               const key = `nt:t3prime:${p}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(p, comps, rng, { minVal: 2 });
               return {
                  type: "math_number_theory",
                  prompt: "Which of these numbers is prime?",
                  choices,
                  answer,
                  explanation: `$${p}$ is prime; the other choices are composite (e.g., $51=3\\times 17$, $91=7\\times 13$).`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Divisibility by 9 digit-sum puzzle
               const d1 = randInt(1, 8, rng);
               const d2 = randInt(0, 8, rng);
               const d3 = randInt(1, 8, rng);
               const rem = (d1 + d2 + d3) % 9;
               const missing = rem === 0 ? 9 : 9 - rem;
               const key = `nt:div9:${d1}:${d2}:${d3}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  missing,
                  [(missing + 3) % 10, (missing + 1) % 10, Math.abs(missing - 3), (missing + 2) % 10],
                  rng,
                  { minVal: 0 },
               );
               return {
                  type: "math_number_theory",
                  prompt: `Find digit $d$ so that $${d1}${d2}d${d3}$ is divisible by $9$:`,
                  choices,
                  answer,
                  explanation: `A number is divisible by $9$ when its digit sum is a multiple of $9$: $${d1}+${d2}+${missing}+${d3} = ${d1 + d2 + missing + d3}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // LCM of 3 small numbers
               const triples = [
                  [4, 6, 9],
                  [4, 6, 10],
                  [6, 8, 9],
                  [4, 5, 6],
                  [6, 8, 12],
                  [3, 8, 10],
                  [5, 6, 8],
                  [4, 9, 12],
                  [6, 9, 15],
               ];
               const [a, b, c] = pick(triples, rng);
               const ans = lcm(lcm(a, b), c);
               const key = `nt:lcm3:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans / 2, ans * 2, a * b * c, lcm(a, b)],
                  rng,
                  { minVal: 6 },
               );
               return {
                  type: "math_number_theory",
                  prompt: `What is the smallest positive integer divisible by $${a}$, $${b}$, and $${c}$?`,
                  choices,
                  answer,
                  explanation: `$\\text{LCM}(${a}, ${b}, ${c}) = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Number of positive divisors
               const n = pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 48, 50, 60] as const, rng);
               const ans = numDivisors(n);
               const key = `nt:divcount:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [ans - 2, ans + 2, ans - 1, ans / 2],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "math_number_theory",
                  prompt: `How many positive factors (divisors) does $${n}$ have?`,
                  choices,
                  answer,
                  explanation: `Counting all factor pairs of $${n}$ yields exactly $${ans}$ positive divisors.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: GCD × LCM = a × b or remainder puzzle
         if (roll < 0.55) {
            const g = pick([4, 6, 8, 9, 12, 15] as const, rng);
            const p = pick([2, 3, 5] as const, rng);
            const q = pick([3, 4, 5, 7].filter((x) => gcd(x, p) === 1), rng);
            const a = g * p;
            const b = g * q;
            const L = lcm(a, b);
            const key = `nt:gcdlcm:${a}:${b}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               b,
               [g * (q + 1), a, L / p, b + g],
               rng,
               { minVal: 2 },
            );
            return {
               type: "math_number_theory",
               prompt: `Two numbers have $\\text{GCD} = ${g}$ and $\\text{LCM} = ${L}$. If one is $${a}$, find the other:`,
               choices,
               answer,
               explanation: `$a \\times b = \\text{GCD} \\times \\text{LCM}$, so $b = \\frac{${g} \\times ${L}}{${a}} = ${b}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         } else {
            // Sum of prime factors or largest prime factor
            const p = pick([7, 11, 13, 17, 19, 23] as const, rng);
            const mult = pick([6, 8, 9, 10, 12, 14] as const, rng);
            const n = p * mult;
            // Ensure p is strictly the largest prime factor
            if (!isPrime(p) || p <= 7 && mult === 14) continue;
            const key = `nt:maxprime:${n}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               p,
               [mult, p + 2, p - 2, p * 2],
               rng,
               { minVal: 2 },
            );
            return {
               type: "math_number_theory",
               prompt: `What is the largest prime factor of $${n}$?`,
               choices,
               answer,
               explanation: `$${n} = ${mult} \\times ${p}$, and $${p}$ is its largest prime factor.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
