import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, eulerTotient, modPow, pick, randInt } from "../mathUtils.ts";

export const numberTheoryLogicModule: MathModule = {
   archetype: "adv_math_number_theory",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.55) {
               // Modular remainder a mod m
               const m = pick([5, 6, 7, 8, 9, 11, 12] as const, rng);
               const q = randInt(3, 9, rng);
               const r = randInt(1, m - 1, rng);
               const a = q * m + r;
               const key = `adv:nt:mod:${a}:${m}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  r,
                  [q, m - r, (r + 1) % m, (r + 2) % m],
                  rng,
                  { minVal: 0 },
               );
               return {
                  type: "adv_math_number_theory",
                  prompt: `Evaluate $${a} \\bmod ${m}$:`,
                  choices,
                  answer,
                  explanation: `$${a} = ${q} \\times ${m} + ${r}$, so $${a} \\equiv ${r} \\pmod{${m}}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            } else {
               // Set cardinality |A U B| = |A| + |B| - |A ∩ B|
               const a = randInt(12, 28, rng);
               const b = randInt(12, 26, rng);
               const inter = randInt(4, Math.min(a, b) - 3, rng);
               const ans = a + b - inter;
               const key = `adv:nt:setu:${a}:${b}:${inter}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [a + b, a + b + inter, a + b - 2 * inter, ans + 2],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_number_theory",
                  prompt: `If $|A| = ${a}$, $|B| = ${b}$, and $|A \\cap B| = ${inter}$, find $|A \\cup B|$:`,
                  choices,
                  answer,
                  explanation: `Inclusion–exclusion: $|A \\cup B| = ${a} + ${b} - ${inter} = ${ans}$.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            // Propositional logic equivalences (Contrapositive, De Morgan)
            const logicItems: ReadonlyArray<{ id: string; prompt: string; ans: string; traps: string[]; exp: string }> = [
               {
                  id: "contra",
                  prompt: "Which statement is logically equivalent to $P \\Rightarrow Q$ (its contrapositive)?",
                  ans: "$\\neg Q \\Rightarrow \\neg P$",
                  traps: ["$Q \\Rightarrow P$", "$\\neg P \\Rightarrow \\neg Q$", "$P \\land \\neg Q$"],
                  exp: "An implication $P \\Rightarrow Q$ is always equivalent to its contrapositive $\\neg Q \\Rightarrow \\neg P$.",
               },
               {
                  id: "neg_imp",
                  prompt: "What is the logical negation of $P \\Rightarrow Q$?",
                  ans: "$P \\land \\neg Q$",
                  traps: ["$\\neg P \\Rightarrow \\neg Q$", "$\\neg P \\lor Q$", "$Q \\land \\neg P$"],
                  exp: "$P \\Rightarrow Q$ fails only when $P$ is true and $Q$ is false: $P \\land \\neg Q$.",
               },
               {
                  id: "demorgan_and",
                  prompt: "By De Morgan's law, $\\neg(P \\land Q)$ is logically equivalent to:",
                  ans: "$\\neg P \\lor \\neg Q$",
                  traps: ["$\\neg P \\land \\neg Q$", "$P \\lor \\neg Q$", "$\\neg(P \\lor Q)$"],
                  exp: "De Morgan's law flips AND to OR when distributing negation: $\\neg(P \\land Q) \\equiv \\neg P \\lor \\neg Q$.",
               },
               {
                  id: "demorgan_set",
                  prompt: "By De Morgan's law for sets, $(A \\cup B)^c$ equals:",
                  ans: "$A^c \\cap B^c$",
                  traps: ["$A^c \\cup B^c$", "$A \\cap B^c$", "$(A \\cap B)^c$"],
                  exp: "Complement of a union is the intersection of complements: $(A \\cup B)^c = A^c \\cap B^c$.",
               },
               {
                  id: "powerset",
                  prompt: "If set $S$ has $5$ elements, how many subsets are in its power set $\\mathcal{P}(S)$?",
                  ans: "$32$",
                  traps: ["$25$", "$10$", "$16$"],
                  exp: "A set of size $n$ has $2^n$ subsets: $2^5 = 32$.",
               },
            ];
            const item = pick(logicItems, rng);
            const key = `adv:nt:logic:${item.id}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, ["$P \\lor Q$"], rng);
            return {
               type: "adv_math_number_theory",
               prompt: item.prompt,
               choices,
               answer,
               explanation: item.exp,
               difficulty: 2,
               conceptKey: key,
               preserveCase: true,
            };
         }

         if (tier === 3) {
            // Last digit of d^n (mod 10 cycle!)
            const base = pick([2, 3, 7, 8] as const, rng);
            const exp = randInt(17, 99, rng);
            const ans = modPow(base, exp, 10);
            const key = `adv:nt:lastdig:${base}:${exp}`;
            if (used.has(key) && attempt < 6) continue;
            const cycle = [1, 2, 3, 4].map((k) => modPow(base, k, 10));
            const { answer, choices } = buildNumericChoices(ans, cycle, rng, { minVal: 0 });
            return {
               type: "adv_math_number_theory",
               prompt: `What is the last (units) digit of $${base}^{${exp}}$?`,
               choices,
               answer,
               explanation: `Units digits of $${base}^k$ cycle every $4$ (${cycle.join(", ")}); $${exp} \\equiv ${exp % 4 || 4} \\pmod{4} \\Rightarrow ${ans}$.`,
               difficulty: 3,
               conceptKey: key,
            };
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // Modular multiplicative inverse: a*x ≡ 1 (mod p)
               const pairs: ReadonlyArray<[number, number, number]> = [
                  [3, 7, 5],
                  [2, 7, 4],
                  [4, 7, 2],
                  [5, 7, 3],
                  [3, 11, 4],
                  [2, 11, 6],
                  [5, 11, 9],
                  [7, 11, 8],
                  [4, 9, 7],
                  [5, 12, 5],
                  [7, 10, 3],
                  [3, 10, 7],
               ];
               const [a, m, inv] = pick(pairs, rng);
               const key = `adv:nt:modinv:${a}:${m}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  inv,
                  [m - inv, a, (inv + 1) % m || 1, (inv + 2) % m || 2],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_number_theory",
                  prompt: `Find the modular inverse $x \\in \\{1,\\dots,${m - 1}\\}$ satisfying $${a}x \\equiv 1 \\pmod{${m}}$:`,
                  choices,
                  answer,
                  explanation: `$${a} \\times ${inv} = ${a * inv} = ${Math.floor((a * inv) / m)} \\times ${m} + 1 \\equiv 1 \\pmod{${m}}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            } else {
               // Euler's totient φ(n)
               const ns = [8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25];
               const n = pick(ns, rng);
               const ans = eulerTotient(n);
               const key = `adv:nt:phi:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [n - 1, Math.round(n / 2), ans + 2, Math.max(2, ans - 2)],
                  rng,
                  { minVal: 2 },
               );
               return {
                  type: "adv_math_number_theory",
                  prompt: `Evaluate Euler's totient function $\\varphi(${n})$ (integers in $1\\dots${n}$ coprime to $${n}$):`,
                  choices,
                  answer,
                  explanation: `Using $\\varphi(n) = n\\prod(1 - \\frac{1}{p})$ gives $\\varphi(${n}) = ${ans}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Fermat's Little Theorem a^exp mod p!
         const fltCases: ReadonlyArray<[number, number, number]> = [
            [2, 10, 11],
            [3, 12, 13],
            [5, 16, 17],
            [2, 12, 13],
            [2, 13, 13], // = 2!
            [3, 13, 13], // = 3!
            [5, 7, 7],   // = 5!
            [2, 100, 11], // 2^10 ≡ 1 -> 2^100 ≡ 1
            [3, 24, 13],  // 3^12 ≡ 1 -> 3^24 ≡ 1
            [4, 11, 11],  // = 4
            [2, 17, 17],  // = 2
            [3, 18, 17],  // 3^16 * 3^2 ≡ 9
         ];
         const [a, exp, p] = pick(fltCases, rng);
         const ans = modPow(a, exp, p);
         const key = `adv:nt:flt:${a}:${exp}:${p}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildNumericChoices(
            ans,
            [0, 1, a, (ans + 1) % p, p - 1],
            rng,
            { minVal: 0 },
         );
         return {
            type: "adv_math_number_theory",
            prompt: `Using Fermat's Little Theorem, evaluate $${a}^{${exp}} \\bmod ${p}$:`,
            choices,
            answer,
            explanation: `Since $${p}$ is prime, $${a}^{${p - 1}} \\equiv 1 \\pmod{${p}}$, reducing $${a}^{${exp}} \\equiv ${ans} \\pmod{${p}}$.`,
            difficulty: 5,
            conceptKey: key,
         };
      }
      return null;
   },
};
