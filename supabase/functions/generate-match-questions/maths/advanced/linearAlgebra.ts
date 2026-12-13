import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, pick, randInt } from "../mathUtils.ts";

export const linearAlgebraModule: MathModule = {
   archetype: "adv_math_matrices",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Trace of a 2x2 or 3x3 matrix
            const a = randInt(-5, 9, rng);
            const b = randInt(-5, 8, rng);
            const c = randInt(-5, 8, rng);
            const d = randInt(-5, 9, rng);
            const tr = a + d;
            const key = `adv:mat:tr2:${a}:${b}:${c}:${d}`;
            if (used.has(key) && attempt < 6) continue;
            const detTrap = a * d - b * c;
            const antiDiagTrap = b + c;
            const sumAllTrap = a + b + c + d;
            const { answer, choices } = buildNumericChoices(
               tr,
               [detTrap, antiDiagTrap, sumAllTrap, tr + 2],
               rng,
               { allowNegative: true },
            );
            return {
               type: "adv_math_matrices",
               prompt: `Find the trace $\\text{tr}(A)$ of $A = \\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}$:`,
               choices,
               answer,
               explanation: `The trace is the sum of main diagonal entries: $${a} + (${d}) = ${tr}$.`,
               difficulty: 1,
               conceptKey: key,
            };
         }

         if (tier === 2) {
            // 2x2 Determinant: ad - bc (classic ad + bc and bc - ad traps!)
            const a = randInt(1, 7, rng);
            const b = randInt(1, 6, rng);
            const c = randInt(1, 6, rng);
            const d = randInt(1, 7, rng);
            const det = a * d - b * c;
            const key = `adv:mat:det2:${a}:${b}:${c}:${d}`;
            if (used.has(key) && attempt < 6) continue;
            const addTrap = a * d + b * c;
            const flipTrap = b * c - a * d;
            const rowTrap = a * b - c * d;
            const { answer, choices } = buildNumericChoices(
               det,
               [addTrap, flipTrap, rowTrap, det + 2],
               rng,
               { allowNegative: true },
            );
            return {
               type: "adv_math_matrices",
               prompt: `Find the determinant $\\det\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}$:`,
               choices,
               answer,
               explanation: `$\\det = ad - bc = (${a})(${d}) - (${b})(${c}) = ${a * d} - ${b * c} = ${det}$.`,
               difficulty: 2,
               conceptKey: key,
            };
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Singular matrix parameter: find k so det = 0
               const b = randInt(2, 6, rng);
               const c = randInt(2, 6, rng);
               const gCandidates = [2, 3, 4, 6].filter((g) => (b * c) % g === 0);
               const a = gCandidates.length > 0 ? pick(gCandidates, rng) : 2;
               if ((b * c) % a !== 0) continue;
               const k = (b * c) / a;
               const key = `adv:mat:sing:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  k,
                  [-k, b + c - a, k + 2, Math.max(1, k - 2)],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_matrices",
                  prompt: `Find $k$ so that $\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & k \\end{pmatrix}$ is singular ($\\det = 0$):`,
                  choices,
                  answer,
                  explanation: `$${a}k - (${b})(${c}) = 0 \\Rightarrow ${a}k = ${b * c} \\Rightarrow k = ${k}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Determinant scaling det(kA) = k^n det(A) (classic k vs k^2 vs k^3 trap!)
               const n = pick([2, 3] as const, rng);
               const k = pick([2, 3, -2] as const, rng);
               const detA = pick([2, 3, 4, 5, -3] as const, rng);
               const ans = (k ** n) * detA;
               const key = `adv:mat:detscale:${n}:${k}:${detA}`;
               if (used.has(key) && attempt < 6) continue;
               const linearTrap = k * detA;
               const wrongPowTrap = (k ** (n === 2 ? 3 : 2)) * detA;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [linearTrap, wrongPowTrap, -ans, detA + k],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_matrices",
                  prompt: `If $A$ is a $${n}\\times ${n}$ matrix with $\\det(A) = ${detA}$, find $\\det(${k}A)$:`,
                  choices,
                  answer,
                  explanation: `For an $n\\times n$ matrix, $\\det(kA) = k^n\\det(A) = (${k})^{${n}}(${detA}) = ${ans}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.5) {
               // 2x2 Matrix-vector product
               const a = randInt(1, 5, rng);
               const b = randInt(-3, 4, rng);
               const c = randInt(-3, 4, rng);
               const d = randInt(1, 5, rng);
               const x = randInt(1, 4, rng);
               const y = randInt(1, 4, rng);
               const r1 = a * x + b * y;
               const r2 = c * x + d * y;
               const ans = `$\\begin{pmatrix} ${r1} \\\\ ${r2} \\end{pmatrix}$`;
               const key = `adv:mat:mv:${a}:${b}:${c}:${d}:${x}:${y}`;
               if (used.has(key) && attempt < 6) continue;
               const colTrap1 = a * x + c * y;
               const colTrap2 = b * x + d * y;
               const traps = [
                  `$\\begin{pmatrix} ${colTrap1} \\\\ ${colTrap2} \\end{pmatrix}$`,
                  `$\\begin{pmatrix} ${r2} \\\\ ${r1} \\end{pmatrix}$`,
                  `$\\begin{pmatrix} ${r1 + 1} \\\\ ${r2} \\end{pmatrix}$`,
                  `$\\begin{pmatrix} ${r1} \\\\ ${r2 - 1} \\end{pmatrix}$`,
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$\\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}$"], rng);
               return {
                  type: "adv_math_matrices",
                  prompt: `Compute $\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix} \\begin{pmatrix} ${x} \\\\ ${y} \\end{pmatrix}$:`,
                  choices,
                  answer,
                  explanation: `Row 1: $${a}(${x}) + (${b})(${y}) = ${r1}$; Row 2: $${c}(${x}) + (${d})(${y}) = ${r2}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Triangular 3x3 determinant = product of diagonal entries!
               const d1 = pick([-3, -2, 2, 3, 4] as const, rng);
               const d2 = pick([-2, 2, 3, 5] as const, rng);
               const d3 = pick([2, 3, 4, -2] as const, rng);
               const u1 = randInt(1, 7, rng);
               const u2 = randInt(1, 7, rng);
               const u3 = randInt(1, 7, rng);
               const det = d1 * d2 * d3;
               const key = `adv:mat:tri3:${d1}:${d2}:${d3}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  det,
                  [d1 + d2 + d3, -det, det + u1, 0],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_matrices",
                  prompt: `Find $\\det\\begin{pmatrix} ${d1} & ${u1} & ${u2} \\\\ 0 & ${d2} & ${u3} \\\\ 0 & 0 & ${d3} \\end{pmatrix}$:`,
                  choices,
                  answer,
                  explanation: `For any triangular matrix, $\\det$ is the product of diagonal entries: $(${d1})(${d2})(${d3}) = ${det}$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: 2x2 Eigenvalues (triangular or symmetric clean integer pairs)
         if (roll < 0.6) {
            const l1 = pick([-3, -2, 1, 2, 3, 4] as const, rng);
            const l2 = pick([2, 3, 4, 5, 6, 7].filter((v) => v !== l1), rng);
            // Symmetric 2x2 or upper-triangular with distinct eigenvalues l1, l2
            const useTri = rng() < 0.5;
            const k = randInt(1, 6, rng);
            const a = useTri ? l1 : l1;
            const b = useTri ? k : 0;
            const c = 0;
            const d = l2;
            const askSum = !useTri && rng() < 0.4;
            if (askSum) {
               // General 2x2 trace = sum of eigenvalues, det = product
               const e1 = pick([1, 2, 3, 4] as const, rng);
               const e2 = pick([3, 4, 5, 6].filter((v) => v !== e1), rng);
               const p = randInt(1, 3, rng);
               const matA = e1 + p;
               const matD = e2 - p;
               const matB = p;
               const matC = e2 - e1 - p;
               // Verify det(A) = matA*matD - matB*matC = (e1+p)(e2-p) - p(e2-e1-p) = e1*e2!
               const prod = e1 * e2;
               const key = `adv:mat:eigprod:${matA}:${matB}:${matC}:${matD}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  prod,
                  [e1 + e2, matA * matD, prod + matB, -prod],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_matrices",
                  prompt: `Find the product of the eigenvalues of $\\begin{pmatrix} ${matA} & ${matB} \\\\ ${matC} & ${matD} \\end{pmatrix}$:`,
                  choices,
                  answer,
                  explanation: `Product of eigenvalues equals $\\det(A) = (${matA})(${matD}) - (${matB})(${matC}) = ${prod}$.`,
                  difficulty: 5,
                  conceptKey: key,
               };
            } else {
               const small = Math.min(l1, l2);
               const large = Math.max(l1, l2);
               const ans = `$${small},\\; ${large}$`;
               const key = `adv:mat:eig:${a}:${b}:${c}:${d}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = [
                  `$${small},\\; ${k}$`,
                  `$0,\\; ${small + large}$`,
                  `$-${small},\\; -${large}$`,
                  `$${small + 1},\\; ${large - 1}$`,
               ];
               const { answer, choices } = buildSymbolicChoices(ans, traps, ["$1,\\; 2$", "$2,\\; 3$"], rng);
               return {
                  type: "adv_math_matrices",
                  prompt: `What are the eigenvalues of $\\begin{pmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{pmatrix}$?`,
                  choices,
                  answer,
                  explanation: `The eigenvalues of a triangular matrix are simply its diagonal entries: $${small}$ and $${large}$.`,
                  difficulty: 5,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         } else {
            // det(A^{-1}) = 1 / det(A) or det(AB) = det(A) det(B)
            const detA = pick([2, 3, 4, 5, -2, -3] as const, rng);
            const detB = pick([2, 3, 4, 5, -4] as const, rng);
            const ans = detA * detB;
            const key = `adv:mat:detab:${detA}:${detB}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [detA + detB, -ans, detA * detA, ans + 2],
               rng,
               { allowNegative: true },
            );
            return {
               type: "adv_math_matrices",
               prompt: `If $\\det(A) = ${detA}$ and $\\det(B) = ${detB}$, what is $\\det(AB^T)$?`,
               choices,
               answer,
               explanation: `$\\det(B^T) = \\det(B)$ and $\\det(AB^T) = \\det(A)\\det(B) = (${detA})(${detB}) = ${ans}$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
