import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, buildSymbolicChoices, pick, randInt } from "../mathUtils.ts";

const PYTHAG_TRIPLES: ReadonlyArray<[number, number, number]> = [
   [3, 4, 5],
   [5, 12, 13],
   [6, 8, 10],
   [8, 15, 17],
   [9, 12, 15],
   [7, 24, 25],
   [10, 24, 26],
   [12, 16, 20],
];

export const geometryModule: MathModule = {
   archetype: "math_geometry",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               const w = randInt(4, 14, rng);
               const h = randInt(3, 12, rng);
               if (w === h) continue;
               const askPerim = rng() < 0.5;
               const ans = askPerim ? 2 * (w + h) : w * h;
               const key = `geom:rect:${askPerim ? "p" : "a"}:${w}:${h}`;
               if (used.has(key) && attempt < 6) continue;
               const unit = askPerim ? " cm" : " cm²";
               const traps = askPerim ? [w + h, w * h, 2 * w + h] : [2 * (w + h), w + h, w * h + w];
               const { answer, choices } = buildNumericChoices(ans, traps, rng, {
                  minVal: 1,
                  format: (n) => `${n}${unit}`,
               });
               return {
                  type: "math_geometry",
                  prompt: `A rectangle is $${w}\\text{ cm}$ by $${h}\\text{ cm}$. Find its ${askPerim ? "perimeter" : "area"}:`,
                  choices,
                  answer,
                  explanation: askPerim
                     ? `Perimeter $= 2(${w} + ${h}) = ${ans}\\text{ cm}$.`
                     : `Area $= ${w} \\times ${h} = ${ans}\\text{ cm}^2$.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               const polys: ReadonlyArray<[string, number]> = [
                  ["pentagon", 5],
                  ["hexagon", 6],
                  ["heptagon", 7],
                  ["octagon", 8],
                  ["nonagon", 9],
                  ["decagon", 10],
                  ["dodecagon", 12],
               ];
               const [name, sides] = pick(polys, rng);
               const key = `geom:poly:${name}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(sides, [sides - 1, sides + 1, sides + 2, sides - 2], rng, { minVal: 3 });
               return {
                  type: "math_geometry",
                  prompt: `How many sides does a ${name} have?`,
                  choices,
                  answer,
                  explanation: `A ${name} is a polygon with exactly $${sides}$ sides.`,
                  difficulty: 1,
                  conceptKey: key,
               };
            }
         }

         if (tier === 2) {
            if (roll < 0.5) {
               const b = randInt(3, 11, rng) * 2;
               const h = randInt(3, 13, rng);
               const area = (b * h) / 2;
               const key = `geom:triarea:${b}:${h}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  area,
                  [b * h, b + h, 2 * (b + h), area + b],
                  rng,
                  { minVal: 1, format: (n) => `${n} cm²` },
               );
               return {
                  type: "math_geometry",
                  prompt: `Find the area of a triangle with base $${b}\\text{ cm}$ and height $${h}\\text{ cm}$:`,
                  choices,
                  answer,
                  explanation: `Area $= \\frac{1}{2} \\times ${b} \\times ${h} = ${area}\\text{ cm}^2$.`,
                  difficulty: 2,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               const isComp = rng() < 0.45;
               const target = isComp ? 90 : 180;
               const a = isComp ? randInt(15, 75, rng) : randInt(35, 145, rng);
               const ans = target - a;
               const key = `geom:ang:${target}:${a}`;
               if (used.has(key) && attempt < 6) continue;
               const otherTrap = isComp ? 180 - a : Math.abs(90 - a);
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [otherTrap, ans + 10, Math.max(5, ans - 10), 360 - a],
                  rng,
                  { minVal: 1, format: (n) => `${n}°` },
               );
               return {
                  type: "math_geometry",
                  prompt: `Two angles are ${isComp ? "complementary" : "supplementary"}. If one is $${a}°$, find the other:`,
                  choices,
                  answer,
                  explanation: `${isComp ? "Complementary angles sum to $90°$" : "Supplementary angles sum to $180°$"}: $${target}° - ${a}° = ${ans}°$.`,
                  difficulty: 2,
                  conceptKey: key,
               };
            }
         }

         if (tier === 3) {
            if (roll < 0.5) {
               // Triangle third angle
               const a1 = randInt(25, 85, rng);
               const a2 = randInt(25, Math.min(85, 145 - a1), rng);
               const ans = 180 - a1 - a2;
               const key = `geom:triang:${a1}:${a2}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [a1 + a2, 360 - a1 - a2, ans + 10, Math.max(5, ans - 10)],
                  rng,
                  { minVal: 5, format: (n) => `${n}°` },
               );
               return {
                  type: "math_geometry",
                  prompt: `Two angles of a triangle measure $${a1}°$ and $${a2}°$. Find the third angle:`,
                  choices,
                  answer,
                  explanation: `Angles in a triangle sum to $180°$: $180° - (${a1}° + ${a2}°) = ${ans}°$.`,
                  difficulty: 3,
                  conceptKey: key,
               };
            } else {
               // Circle area or circumference in terms of π
               const r = randInt(3, 12, rng);
               const askArea = rng() < 0.55;
               const ansVal = askArea ? r * r : 2 * r;
               const ans = `$${ansVal}\\pi$`;
               const key = `geom:circle:${askArea ? "a" : "c"}:${r}`;
               if (used.has(key) && attempt < 6) continue;
               const swapTrap = askArea ? `$${2 * r}\\pi$` : `$${r * r}\\pi$`;
               const diamTrap = askArea ? `$${4 * r * r}\\pi$` : `$${r}\\pi$`;
               const { answer, choices } = buildSymbolicChoices(
                  ans,
                  [swapTrap, diamTrap, `$${ansVal + r}\\pi$`, `$${Math.max(2, ansVal - 2)}\\pi$`],
                  ["$4\\pi$", "$9\\pi$", "$16\\pi$"],
                  rng,
               );
               return {
                  type: "math_geometry",
                  prompt: `A circle has radius $${r}$. Find its ${askArea ? "area" : "circumference"} in terms of $\\pi$:`,
                  choices,
                  answer,
                  explanation: askArea
                     ? `Area $= \\pi r^2 = \\pi(${r}^2) = ${r * r}\\pi$.`
                     : `Circumference $= 2\\pi r = 2\\pi(${r}) = ${2 * r}\\pi$.`,
                  difficulty: 3,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 4) {
            if (roll < 0.55) {
               // Pythagorean triple
               const [a, b, c] = pick(PYTHAG_TRIPLES, rng);
               const askHyp = rng() < 0.6;
               const ans = askHyp ? c : b;
               const key = `geom:pyth:${a}:${b}:${c}:${askHyp ? "h" : "l"}`;
               if (used.has(key) && attempt < 6) continue;
               const traps = askHyp ? [a + b, b + 1, c + 2, c - 1] : [c - a, c + a, b + 2, Math.max(1, b - 2)];
               const { answer, choices } = buildNumericChoices(ans, traps, rng, {
                  minVal: 1,
                  format: (n) => `${n} cm`,
               });
               return {
                  type: "math_geometry",
                  prompt: askHyp
                     ? `A right triangle has legs $${a}\\text{ cm}$ and $${b}\\text{ cm}$. Find its hypotenuse:`
                     : `A right triangle has hypotenuse $${c}\\text{ cm}$ and one leg $${a}\\text{ cm}$. Find the other leg:`,
                  choices,
                  answer,
                  explanation: `$${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c} = ${c}^2$, so the missing side is $${ans}\\text{ cm}$.`,
                  difficulty: 4,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Polygon interior angle sum (n-2) × 180
               const polys: ReadonlyArray<[string, number]> = [
                  ["pentagon", 5],
                  ["hexagon", 6],
                  ["heptagon", 7],
                  ["octagon", 8],
                  ["nonagon", 9],
                  ["decagon", 10],
               ];
               const [name, n] = pick(polys, rng);
               const ans = (n - 2) * 180;
               const key = `geom:polysum:${n}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [n * 180, (n - 1) * 180, (n - 3) * 180, 360],
                  rng,
                  { minVal: 180, format: (v) => `${v}°` },
               );
               return {
                  type: "math_geometry",
                  prompt: `What is the sum of the interior angles of a ${name}?`,
                  choices,
                  answer,
                  explanation: `Interior angle sum $= (n - 2) \\times 180° = (${n} - 2) \\times 180° = ${ans}°$.`,
                  difficulty: 4,
                  conceptKey: key,
               };
            }
         }

         // Tier 5: Cube surface area vs volume OR Trapezoid area
         if (roll < 0.5) {
            const s = randInt(3, 8, rng);
            const askSA = rng() < 0.55;
            const ans = askSA ? 6 * s * s : s ** 3;
            const unit = askSA ? " cm²" : " cm³";
            const key = `geom:cube:${askSA ? "sa" : "v"}:${s}`;
            if (used.has(key) && attempt < 6) continue;
            const traps = askSA ? [s ** 3, 4 * s * s, 12 * s, s * s] : [6 * s * s, 3 * s * s, s * s, ans + s];
            const { answer, choices } = buildNumericChoices(ans, traps, rng, {
               minVal: 1,
               format: (n) => `${n}${unit}`,
            });
            return {
               type: "math_geometry",
               prompt: `A cube has edge length $${s}\\text{ cm}$. Find its ${askSA ? "total surface area" : "volume"}:`,
               choices,
               answer,
               explanation: askSA
                  ? `A cube has $6$ square faces: $6 \\times ${s}^2 = ${ans}\\text{ cm}^2$.`
                  : `Volume $= ${s}^3 = ${ans}\\text{ cm}^3$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            const b1 = randInt(4, 12, rng);
            const b2 = b1 + randInt(2, 8, rng) * 2;
            const h = randInt(3, 9, rng);
            const ans = ((b1 + b2) / 2) * h;
            const key = `geom:trap:${b1}:${b2}:${h}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [(b1 + b2) * h, b1 * h, b2 * h, ans + h],
               rng,
               { minVal: 1, format: (n) => `${n} cm²` },
            );
            return {
               type: "math_geometry",
               prompt: `Find the area of a trapezoid with parallel sides $${b1}\\text{ cm}$, $${b2}\\text{ cm}$ and height $${h}\\text{ cm}$:`,
               choices,
               answer,
               explanation: `Area $= \\frac{${b1} + ${b2}}{2} \\times ${h} = ${(b1 + b2) / 2} \\times ${h} = ${ans}\\text{ cm}^2$.`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         }
      }
      return null;
   },
};
