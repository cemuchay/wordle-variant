// Physics Pillar 2: Gravity/Orbits, Fluids/Density & Thermodynamics
// - phys_gravity_orbits
// - phys_fluids_density
// - phys_thermodynamics

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 4. phys_gravity_orbits ───────────────────────────────────
export const physGravityOrbitsSpec: ArchetypeSpec<"phys_gravity_orbits"> = {
   id: "phys_gravity_orbits",
   weight: 0.95,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Inverse-square gravity scaling F ~ 1/r^2
         const factor = pick([2, 3, 4], rng);
         const sq = factor * factor;
         const f0 = sq * pick([2, 3, 4, 5], rng);
         const fNew = f0 / sq;
         const ans = `${fNew} N`;
         const choices = finalizeChoices(
            ans,
            [`${Math.round(f0 / factor)} N`, `${f0 * sq} N`, `${f0 * factor} N`, `${fNew * 2} N`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `Two masses attract each other with a gravitational force of ${f0} N. If the distance between them is multiplied by ${factor}, what is the new force?`,
            choices,
            answer: ans,
            explanation: `Gravity follows an inverse-square law ($F \\propto 1/r^2$): multiplying distance by ${factor} divides force by $${factor}^2 = ${sq}$ → ${fNew} N.`,
            conceptKey: `phys_grav_invsq_${f0}_${factor}`,
         };
      }

      if (mode === 1) {
         // Centripetal acceleration a_c = v^2 / r (or F_c = m v^2 / r)
         const r = pick([2, 4, 5, 8], rng);
         const v = r === 5 ? pick([5, 10, 15], rng) : pick([4, 8, 12], rng);
         const ac = (v * v) / r;
         if (!Number.isInteger(ac)) return null;
         const ans = `${ac} m/s²`;
         const traps = seededShuffle([v / r, v * r, ac * 2, Math.max(1, ac / 2), v + r], rng)
            .map((x) => Math.round(x * 10) / 10)
            .filter((x) => x > 0 && x !== ac)
            .map((x) => `${x} m/s²`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A car rounds a circular track of radius ${r} m at a steady ${v} m/s. What is its centripetal acceleration?`,
            choices,
            answer: ans,
            explanation: `$a_c = \\frac{v^2}{r} = \\frac{${v}^2}{${r}} = \\frac{${v * v}}{${r}} = ${ac}\\text{ m/s}^2$.`,
            conceptKey: `phys_centrip_${v}_${r}`,
         };
      }

      if (mode === 2) {
         // Torque tau = r * F (perpendicular lever arm)
         const f = pick([10, 15, 20, 25, 30, 40], rng);
         const rCm = pick([20, 25, 40, 50, 80], rng);
         const tau = (f * rCm) / 100;
         const ans = `${tau} N·m`;
         const traps = seededShuffle([f * rCm, tau * 2, tau / 2, tau + 5, f + rCm / 100], rng)
            .map((x) => Math.round(x * 100) / 100)
            .filter((x) => x > 0 && x !== tau)
            .map((x) => `${x} N·m`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A perpendicular force of ${f} N is applied at the end of a ${rCm} cm wrench. What torque is produced?`,
            choices,
            answer: ans,
            explanation: `Convert ${rCm} cm = ${rCm / 100} m. $\\tau = rF = ${rCm / 100} × ${f} = ${tau}\\text{ N·m}$.`,
            conceptKey: `phys_torque_${f}_${rCm}`,
         };
      }

      // Kepler & Orbital mechanics concepts
      const orbitFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 2,
            prompt: "According to Kepler's Third Law ($T^2 \\propto r^3$), if a planet's orbital radius quadruples (4×), its orbital period becomes:",
            answer: "8 times longer",
            distractors: ["4 times longer", "16 times longer", "2 times longer"],
            explanation: "$T \\propto r^{3/2} = 4^{3/2} = (\\sqrt{4})^3 = 8$.",
            key: "phys_kepler3_4x",
         },
         {
            tier: 2,
            prompt: "In uniform circular motion, in which direction does the net (centripetal) force always point?",
            answer: "Directly toward the center of the circle",
            distractors: [
               "Outward away from the center",
               "Tangent to the circular path",
               "Opposite to the velocity vector",
            ],
            explanation: "Centripetal ('center-seeking') force continuously bends velocity inward toward the center.",
            key: "phys_centripetal_dir",
         },
         {
            tier: 3,
            prompt: "Why do astronauts aboard the International Space Station float in 'weightlessness'?",
            answer: "Both the station and astronauts are in continuous free fall around Earth",
            distractors: [
               "Earth's gravity is zero at that altitude",
               "There is no air in space to push them down",
               "Centrifugal motors cancel gravity",
            ],
            explanation: "Gravity at ISS altitude is still ~90% of surface $g$; astronauts float because they fall around Earth at the same rate as the station.",
            key: "phys_iss_freefall",
         },
         {
            tier: 4,
            prompt: "When a spinning figure skater pulls their arms tightly inward, why do they spin faster?",
            answer: "Angular momentum ($L = I\\omega$) is conserved as moment of inertia $I$ decreases",
            distractors: [
               "Gravity applies extra torque",
               "Friction with the ice increases",
               "Moment of inertia increases",
            ],
            explanation: "Reducing radius cuts moment of inertia $I$, so angular velocity $\\omega$ rises to keep $L = I\\omega$ constant.",
            key: "phys_ang_mom_skater",
         },
      ];
      const eligible = orbitFacts.filter((o) => o.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : orbitFacts, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};

// ── 5. phys_fluids_density ───────────────────────────────────
export const physFluidsDensitySpec: ArchetypeSpec<"phys_fluids_density"> = {
   id: "phys_fluids_density",
   weight: 0.9,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Density rho = m / V (same-unit distractors!)
         const vol = pick([4, 5, 6, 8, 10, 12], rng);
         const rho = pick([2, 3, 4, 5, 6, 7, 8], rng);
         const mass = vol * rho;
         const ans = `${rho} g/cm³`;
         const traps = seededShuffle([mass, rho * 2, Math.max(1, Math.round(rho / 2)), rho + 2, vol + rho], rng)
            .filter((n) => n > 0 && n !== rho)
            .map((n) => `${n} g/cm³`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A metal sample has a mass of ${mass} g and displaces ${vol} cm³ of water. What is its density?`,
            choices,
            answer: ans,
            explanation: `$\\rho = \\frac{m}{V} = \\frac{${mass}}{${vol}} = ${rho}\\text{ g/cm}^3$.`,
            conceptKey: `phys_dens_${mass}_${vol}`,
         };
      }

      if (mode === 1) {
         // Pressure P = F / A
         const a = pick([2, 4, 5, 8, 10], rng);
         const p = pick([15, 20, 25, 30, 40, 50], rng);
         const f = a * p;
         const ans = `${p} Pa`;
         const traps = seededShuffle([f * a, p * 2, Math.max(5, Math.round(p / 2)), p + 10, f - a], rng)
            .filter((n) => n > 0 && n !== p)
            .map((n) => `${n} Pa`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A perpendicular force of ${f} N presses uniformly over an area of ${a} m². What pressure is exerted?`,
            choices,
            answer: ans,
            explanation: `$P = \\frac{F}{A} = \\frac{${f}}{${a}} = ${p}\\text{ Pa}$.`,
            conceptKey: `phys_pres_${f}_${a}`,
         };
      }

      if (mode === 2 && tier >= 2) {
         // Pascal's hydraulic press F2 / A2 = F1 / A1
         const f1 = pick([10, 20, 25, 40, 50], rng);
         const ratio = pick([4, 5, 6, 8, 10], rng);
         const a1 = pick([2, 3, 5], rng);
         const a2 = a1 * ratio;
         const f2 = f1 * ratio;
         const ans = `${f2} N`;
         const choices = finalizeChoices(
            ans,
            [`${Math.round(f1 / ratio) || 2} N`, `${f2 * 2} N`, `${f1 + a2} N`, `${f2 / 2} N`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `In a hydraulic lift, a ${f1} N force pushes on a ${a1} cm² piston. What force is lifted on a ${a2} cm² piston?`,
            choices,
            answer: ans,
            explanation: `Pascal's principle ($F_1/A_1 = F_2/A_2$): area increases ${ratio}×, so output force is ${f1} × ${ratio} = ${f2} N.`,
            conceptKey: `phys_pascal_${f1}_${ratio}`,
         };
      }

      // Hydrostatic pressure / Archimedes / Bernoulli
      const fluidFacts = [
         {
            prompt: "According to Archimedes' Principle, the upward buoyant force on a submerged object equals:",
            answer: "The weight of the fluid displaced by the object",
            distractors: [
               "The mass of the object itself",
               "The surface area of the container",
               "Half the atmospheric pressure",
            ],
            explanation: "Buoyant force $F_b = \\rho_{\\text{fluid}} V_{\\text{disp}} g$ = weight of displaced fluid.",
            key: "phys_archimedes",
         },
         {
            prompt: "According to Bernoulli's Principle for steady horizontal fluid flow, where fluid speed increases, its internal pressure:",
            answer: "Decreases",
            distractors: ["Increases", "Stays unchanged", "Drops to absolute zero"],
            explanation: "Energy conservation ($P + \\frac{1}{2}\\rho v^2 = \\text{const}$) means faster flow corresponds to lower static pressure.",
            key: "phys_bernoulli",
         },
         {
            prompt: "At a depth of 5 m in freshwater ($\\rho = 1000\\text{ kg/m}^3$, $g = 10\\text{ m/s}^2$), what is the gauge water pressure?",
            answer: "50,000 Pa (50 kPa)",
            distractors: ["5,000 Pa (5 kPa)", "500 Pa", "500,000 Pa (500 kPa)"],
            explanation: "$P = \\rho gh = 1000 × 10 × 5 = 50,000\\text{ Pa} = 50\\text{ kPa}$.",
            key: "phys_hydrostatic_5m",
         },
      ];
      const item = pick(fluidFacts, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};

// ── 6. phys_thermodynamics ───────────────────────────────────
export const physThermodynamicsSpec: ArchetypeSpec<"phys_thermodynamics"> = {
   id: "phys_thermodynamics",
   weight: 0.95,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Exact Celsius <-> Kelvin conversion (T_K = T_C + 273)
         const cVal = pick([-40, -10, 0, 20, 25, 27, 37, 50, 77, 100, 127], rng);
         const kVal = cVal + 273;
         if (rng() < 0.55) {
            const ans = `${kVal} K`;
            const traps = seededShuffle([Math.abs(cVal - 273), kVal + 10, kVal - 10, cVal + 100, kVal + 27], rng)
               .filter((n) => n >= 0 && n !== kVal)
               .map((n) => `${n} K`);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `Convert ${cVal}°C to Kelvin (using $0°\\text{C} = 273\\text{ K}$):`,
               choices,
               answer: ans,
               explanation: `$T(\\text{K}) = T(°\\text{C}) + 273 = ${cVal} + 273 = ${kVal}\\text{ K}$.`,
               conceptKey: `phys_c_to_k_${cVal}`,
            };
         }
         const ans = `${cVal}°C`;
         const traps = seededShuffle([kVal + 273, cVal + 10, cVal - 10, -cVal, cVal + 27], rng)
            .filter((n) => n !== cVal)
            .map((n) => `${n}°C`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Convert ${kVal} K to degrees Celsius (using $0°\\text{C} = 273\\text{ K}$):`,
            choices,
            answer: ans,
            explanation: `$T(°\\text{C}) = T(\\text{K}) - 273 = ${kVal} - 273 = ${cVal}°\\text{C}$.`,
            conceptKey: `phys_k_to_c_${kVal}`,
         };
      }

      if (mode === 1) {
         // Specific heat Q = m c ΔT (clean integer kJ / J)
         const m = pick([1, 2, 3, 4, 5], rng);
         const dt = pick([5, 10, 15, 20, 25], rng);
         const c = pick([200, 400, 500, 900, 1000], rng);
         const q = m * c * dt;
         const ans = `${q.toLocaleString("en-US")} J`;
         const traps = seededShuffle([c * dt, m * c, q * 2, q / 2, q + c], rng)
            .filter((n) => n > 0 && n !== q)
            .map((n) => `${Math.round(n).toLocaleString("en-US")} J`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `How much heat raises a ${m} kg block ($c = ${c}\\text{ J/(kg·K)}$) by ${dt} K?`,
            choices,
            answer: ans,
            explanation: `$Q = mc\\Delta T = ${m} × ${c} × ${dt} = ${q.toLocaleString("en-US")}\\text{ J}$.`,
            conceptKey: `phys_q_mcdt_${m}_${c}_${dt}`,
         };
      }

      if (mode === 2 && tier >= 3) {
         // Carnot efficiency eta = 1 - Tc / Th (clean integer %)
         const pairs: Array<[number, number, number]> = [
            [300, 600, 50],
            [300, 400, 25],
            [300, 500, 40],
            [300, 1000, 70],
            [400, 500, 20],
            [200, 800, 75],
            [400, 1000, 60],
         ];
         const [tc, th, eff] = pick(pairs, rng);
         const ans = `${eff}%`;
         const choices = finalizeChoices(
            ans,
            [`${100 - eff}%`, `${Math.min(95, eff + 15)}%`, `${Math.max(5, eff - 10)}%`, `${Math.round((tc / th) * 100)}%`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `What is the maximum theoretical (Carnot) efficiency of a heat engine operating between $T_H = ${th}\\text{ K}$ and $T_C = ${tc}\\text{ K}$?`,
            choices,
            answer: ans,
            explanation: `$\\eta = 1 - \\frac{T_C}{T_H} = 1 - \\frac{${tc}}{${th}} = ${eff}\\%$.`,
            conceptKey: `phys_carnot_${tc}_${th}`,
         };
      }

      // Heat transfer & Thermo laws
      const thermoFacts = [
         {
            prompt: "Through which mode of heat transfer does solar energy cross the vacuum of space to reach Earth?",
            answer: "Radiation",
            distractors: ["Conduction", "Convection", "Advection"],
            explanation: "Electromagnetic thermal radiation needs no material medium, unlike conduction and convection.",
            key: "phys_heat_radiation",
         },
         {
            prompt: "Which law of thermodynamics states that the total entropy of an isolated system can never decrease?",
            answer: "Second Law of Thermodynamics",
            distractors: [
               "Zeroth Law of Thermodynamics",
               "First Law of Thermodynamics",
               "Third Law of Thermodynamics",
            ],
            explanation: "The Second Law ($\\Delta S_{\\text{univ}} \\ge 0$) defines the arrow of time and irreversibility.",
            key: "phys_thermo_law2",
         },
         {
            prompt: "During boiling at constant atmospheric pressure, adding heat to liquid water at 100°C:",
            answer: "Breaks intermolecular bonds without raising temperature (latent heat)",
            distractors: [
               "Raises water temperature steadily above 100°C",
               "Decreases the entropy of the water",
               "Converts mass directly into energy",
            ],
            explanation: "Latent heat of vaporization goes into phase change at constant temperature (100°C).",
            key: "phys_latent_boil",
         },
         {
            prompt: "In $\\Delta U = Q - W$, if a gas absorbs 500 J of heat and does 200 J of work on its surroundings, what is $\\Delta U$?",
            answer: "+300 J",
            distractors: ["+700 J", "-300 J", "+200 J"],
            explanation: "First Law: $\\Delta U = Q - W = 500 - 200 = +300\\text{ J}$.",
            key: "phys_firstlaw_500_200",
         },
      ];
      const item = pick(thermoFacts, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};
