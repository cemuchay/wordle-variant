import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, formatFracMath, pick, randInt } from "../mathUtils.ts";

export const vectorsConicsModule: MathModule = {
   archetype: "adv_math_vectors_conics",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            // Perpendicular slope (-1/m)
            const pairs: ReadonlyArray<[number, number]> = [[2, 1], [3, 1], [4, 1], [2, 3], [3, 4], [5, 2], [-2, 1], [-3, 2]];
            const [num, den] = pick(pairs, rng);
            const mStr = den === 1 ? `${num}` : `\\frac{${num}}{${den}}`;
            const ans = formatFracMath(-den, num);
            const key = `adv:vec:perp:${num}:${den}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               formatFracMath(den, num), // forgot negative!
               formatFracMath(-num, den), // forgot reciprocal!
               formatFracMath(num, den),
               `$0$`,
            ];
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$-1$", "$1$"], rng);
            return {
               type: "adv_math_vectors_conics",
               prompt: `A line has slope $m = ${mStr}$. What is the slope of any line perpendicular to it?`,
               choices,
               answer,
               explanation: `Perpendicular slopes are negative reciprocals ($m_1 m_2 = -1$), giving ${ans}.`,
               difficulty: 1,
               conceptKey: key,
               preserveCase: true,
            };
         }

         if (tier === 2) {
            if (roll < 0.5) {
               // 2D/3D Dot product
               const u1 = randInt(-4, 6, rng);
               const u2 = randInt(-4, 6, rng);
               const v1 = randInt(-4, 6, rng);
               const v2 = randInt(-4, 6, rng);
               const dot = u1 * v1 + u2 * v2;
               const key = `adv:vec:dot2:${u1}:${u2}:${v1}:${v2}`;
               if (used.has(key) && attempt < 6) continue;
               const crossTrap = u1 * v2 - u2 * v1;
               const subTrap = u1 * v1 - u2 * v2;
               const { answer, choices } = buildNumericChoices(
                  dot,
                  [crossTrap, subTrap, u1 + u2 + v1 + v2, dot + 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_vectors_conics",
                  prompt: `Compute the dot product $(${u1}, ${u2}) \\cdot (${v1}, ${v2})$:`,
                  choices,
                  answer,
                  explanation: `$(${u1})(${v1}) + (${u2})(${v2}) = ${u1 * v1} + (${u2 * v2}) = ${dot}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            } else {
               // Circle radius from (x - h)^2 + (y - k)^2 = r^2
               const h = randInt(-6, 6, rng);
               const k = randInt(-6, 6, rng);
               const r = randInt(3, 12, rng);
               const r2 = r * r;
               const xPart = h === 0 ? "x^2" : h > 0 ? `(x - ${h})^2` : `(x + ${Math.abs(h)})^2`;
               const yPart = k === 0 ? "y^2" : k > 0 ? `(y - ${k})^2` : `(y + ${Math.abs(k)})^2`;
               const key = `adv:conic:rad:${h}:${k}:${r}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  r,
                  [r2, 2 * r, Math.round(r2 / 2), r + 1],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_vectors_conics",
                  prompt: `What is the radius of the circle $${xPart} + ${yPart} = ${r2}$?`,
                  choices,
                  answer,
                  explanation: `Standard form $(x-h)^2 + (y-k)^2 = r^2$: $r = \\sqrt{${r2}} = ${r}$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.55) {
               // Orthogonality condition: find k so (a, b) · (c, k) = 0
               const b = pick([2, 3, 4, 5] as const, rng);
               const k = pick([-6, -4, -3, -2, 2, 3, 4, 6] as const, rng);
               const prod = -b * k;
               const a = pick([2, 3, 4, 6].filter((x) => prod % x === 0), rng);
               if (!a || prod % a !== 0) continue;
               const c = prod / a;
               const key = `adv:vec:ortho:${a}:${b}:${c}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  k,
                  [-k, Math.round((a * b) / (c || 1)), k + 2, k - 2],
                  rng,
                  { allowNegative: true },
               );
               return {
                  type: "adv_math_vectors_conics",
                  prompt: `Find $k$ so vectors $(${a}, ${b})$ and $(${c}, k)$ are orthogonal:`,
                  choices,
                  answer,
                  explanation: `Orthogonal means dot product $= 0$: $(${a})(${c}) + ${b}k = 0 \\Rightarrow k = ${k}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // 3D vector magnitude on integer 3D triples
               const triples: ReadonlyArray<[number, number, number, number]> = [
                  [1, 2, 2, 3],
                  [2, 3, 6, 7],
                  [2, 6, 9, 11],
                  [3, 4, 12, 13],
                  [4, 4, 7, 9],
                  [1, 4, 8, 9],
                  [2, 4, 4, 6],
               ];
               const [x, y, z, mag] = pick(triples, rng);
               const sx = rng() < 0.4 ? -x : x;
               const key = `adv:vec:mag3:${sx}:${y}:${z}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  mag,
                  [mag * mag, Math.abs(sx) + y + z, mag + 2, Math.max(1, mag - 2)],
                  rng,
                  { minVal: 1 },
               );
               return {
                  type: "adv_math_vectors_conics",
                  prompt: `Find the magnitude $\\|(${sx}, ${y}, ${z})\\|$:`,
                  choices,
                  answer,
                  explanation: `$\\sqrt{(${sx})^2 + ${y}^2 + ${z}^2} = \\sqrt{${mag * mag}} = ${mag}$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            // Circle center by completing the square: x^2 + y^2 + Dx + Ey = C
            const h = pick([-5, -4, -3, -2, 2, 3, 4, 5] as const, rng);
            const k = pick([-5, -4, -3, -2, 2, 3, 4, 5] as const, rng);
            const D = -2 * h;
            const E = -2 * k;
            const ans = `$(${h}, ${k})$`;
            const key = `adv:conic:center:${h}:${k}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = [
               `$(${-h}, ${-k})$`, // sign flip trap!
               `$(${D}, ${E})$`, // forgot to divide by -2!
               `$(${k}, ${h})$`,
               `$(${h}, ${-k})$`,
            ];
            const eq = `x^2 + y^2 ${D > 0 ? `+ ${D}x` : `- ${Math.abs(D)}x`} ${E > 0 ? `+ ${E}y` : `- ${Math.abs(E)}y`} = 10`;
            const { answer, choices } = buildSymbolicChoices(ans, traps, ["$(0, 0)$"], rng);
            return {
               type: "adv_math_vectors_conics",
               prompt: `Find the center of the circle $${eq}$:`,
               choices,
               answer,
               explanation: `Center is $(-\\frac{D}{2}, -\\frac{E}{2}) = (${h}, ${k})$.`,
               difficulty: 4,
               conceptKey: key,
               preserveCase: true,
            };
         }

         // Tier 5: 3D Cross-product basis & conic section eccentricity/foci
         const t5Items: ReadonlyArray<{ id: string; prompt: string; ans: string; traps: string[]; exp: string }> = [
            { id: "cross_ij", prompt: "In $\\mathbb{R}^3$, what is $\\mathbf{i} \\times \\mathbf{j}$?", ans: "$\\mathbf{k}$", traps: ["$-\\mathbf{k}$", "$0$", "$1$"], exp: "By the right-hand rule, $\\mathbf{i} \\times \\mathbf{j} = \\mathbf{k}$." },
            { id: "cross_ji", prompt: "In $\\mathbb{R}^3$, what is $\\mathbf{j} \\times \\mathbf{i}$?", ans: "$-\\mathbf{k}$", traps: ["$\\mathbf{k}$", "$0$", "$-1$"], exp: "Cross product is anti-commutative: $\\mathbf{j} \\times \\mathbf{i} = -(\\mathbf{i} \\times \\mathbf{j}) = -\\mathbf{k}$." },
            { id: "cross_ki", prompt: "In $\\mathbb{R}^3$, what is $\\mathbf{k} \\times \\mathbf{i}$?", ans: "$\\mathbf{j}$", traps: ["$-\\mathbf{j}$", "$\\mathbf{k}$", "$0$"], exp: "Cyclic order $\\mathbf{i} \\to \\mathbf{j} \\to \\mathbf{k} \\to \\mathbf{i}$ gives $\\mathbf{k} \\times \\mathbf{i} = \\mathbf{j}$." },
            { id: "cross_ik", prompt: "In $\\mathbb{R}^3$, what is $\\mathbf{i} \\times \\mathbf{k}$?", ans: "$-\\mathbf{j}$", traps: ["$\\mathbf{j}$", "$\\mathbf{k}$", "$0$"], exp: "Reverse cyclic order gives $\\mathbf{i} \\times \\mathbf{k} = -\\mathbf{j}$." },
            { id: "ecc_parab", prompt: "What is the eccentricity $e$ of every parabola?", ans: "$1$", traps: ["$0$", "$\\frac{1}{2}$", "$2$"], exp: "Circle: $e=0$; Ellipse: $0<e<1$; Parabola: $e=1$; Hyperbola: $e>1$." },
            { id: "ecc_ellip", prompt: "Find the eccentricity of the ellipse $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$:", ans: "$\\frac{4}{5}$", traps: ["$\\frac{3}{5}$", "$\\frac{5}{4}$", "$\\frac{16}{25}$"], exp: "$c = \\sqrt{a^2 - b^2} = \\sqrt{25 - 9} = 4$, so $e = \\frac{c}{a} = \\frac{4}{5}$." },
            { id: "ecc_hyp", prompt: "Find the eccentricity of the hyperbola $\\frac{x^2}{9} - \\frac{y^2}{16} = 1$:", ans: "$\\frac{5}{3}$", traps: ["$\\frac{4}{3}$", "$\\frac{5}{4}$", "$\\frac{3}{5}$"], exp: "For a hyperbola, $c = \\sqrt{a^2 + b^2} = \\sqrt{9 + 16} = 5$, so $e = \\frac{c}{a} = \\frac{5}{3}$." },
            { id: "parab_focus", prompt: "Find the focus of the parabola $y^2 = 12x$:", ans: "$(3, 0)$", traps: ["$(0, 3)$", "$(6, 0)$", "$(12, 0)$"], exp: "$y^2 = 4px$ with $4p = 12 \\Rightarrow p = 3$, so the focus is $(3, 0)$." },
         ];
         const item = pick(t5Items, rng);
         const key = `adv:vec:t5:${item.id}`;
         if (used.has(key) && attempt < 6) continue;
         const { answer, choices } = buildSymbolicChoices(item.ans, item.traps, ["$0$"], rng);
         return {
            type: "adv_math_vectors_conics",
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
