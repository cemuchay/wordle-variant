// Physics Pillar 1: Kinematics, Forces/Newton's Laws & Energy/Momentum
// - phys_kinematics
// - phys_forces_newton
// - phys_energy_momentum
// Zero unit-giveaway distractors: every numeric choice uses the exact target SI unit.

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 1. phys_kinematics ───────────────────────────────────────
export const physKinematicsSpec: ArchetypeSpec<"phys_kinematics"> = {
   id: "phys_kinematics",
   weight: 1.05,
   generate(tier, rng) {
      const mode = tier === 1 ? Math.floor(rng() * 2) : Math.floor(rng() * 5);

      if (mode === 0) {
         // v = d / t (same-unit numerical cognitive traps)
         const t = Math.floor(rng() * 10) + 3; // 3..12 s
         const v = Math.floor(rng() * 12) + 4; // 4..15 m/s
         const d = t * v;
         const ans = `${v} m/s`;
         const traps = seededShuffle(
            [v + t, Math.max(1, v - 2), v * 2, Math.max(1, Math.round(v / 2)), d + t, v + 3],
            rng,
         )
            .filter((n) => n > 0 && n !== v)
            .map((n) => `${n} m/s`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A sprinter covers ${d} m in ${t} s at constant speed. What is their average speed?`,
            choices,
            answer: ans,
            explanation: `$v = \\frac{d}{t} = \\frac{${d}}{${t}} = ${v}\\text{ m/s}$.`,
            conceptKey: `phys_kin_v_${d}_${t}`,
         };
      }

      if (mode === 1) {
         // v = u + a t
         const u = pick([0, 2, 4, 5, 6, 10], rng);
         const a = pick([2, 3, 4, 5], rng);
         const t = pick([3, 4, 5, 6], rng);
         const v = u + a * t;
         const ans = `${v} m/s`;
         const traps = seededShuffle(
            [a * t, u + a + t, u + a * t * 2, v + a, Math.max(1, v - a), u * t],
            rng,
         )
            .filter((n) => n > 0 && n !== v)
            .map((n) => `${n} m/s`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A car moving at ${u} m/s accelerates uniformly at $${a}\\text{ m/s}^2$ for ${t} s. What is its final velocity?`,
            choices,
            answer: ans,
            explanation: `$v = u + at = ${u} + (${a})(${t}) = ${v}\\text{ m/s}$.`,
            conceptKey: `phys_kin_vuat_${u}_${a}_${t}`,
         };
      }

      if (mode === 2) {
         // s = (1/2) a t^2 from rest (classic forgetting-1/2 trap!)
         const a = pick([2, 4, 6, 8, 10], rng);
         const t = pick([2, 3, 4, 5], rng);
         const s = (a * t * t) / 2;
         const forgotHalf = a * t * t;
         const forgotSquare = (a * t) / 2;
         const ans = `${s} m`;
         const traps = seededShuffle([forgotHalf, forgotSquare, a * t, s + a, Math.max(2, s - t)], rng)
            .filter((n) => n > 0 && n !== s)
            .map((n) => `${n} m`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Starting from rest, an object accelerates at $${a}\\text{ m/s}^2$ for ${t} s. How far does it travel?`,
            choices,
            answer: ans,
            explanation: `$s = \\frac{1}{2}at^2 = \\frac{1}{2}(${a})(${t}^2) = ${s}\\text{ m}$.`,
            conceptKey: `phys_kin_s_${a}_${t}`,
         };
      }

      if (mode === 3) {
         // Free fall with g = 10 m/s^2
         const t = pick([2, 3, 4, 5], rng);
         if (rng() < 0.5) {
            const h = 5 * t * t;
            const ans = `${h} m`;
            const choices = finalizeChoices(
               ans,
               [`${10 * t * t} m`, `${10 * t} m`, `${5 * t} m`, `${h + 10} m`],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `A stone is dropped from rest (ignore air resistance, $g = 10\\text{ m/s}^2$). How far does it fall in ${t} s?`,
               choices,
               answer: ans,
               explanation: `$h = \\frac{1}{2}gt^2 = \\frac{1}{2}(10)(${t}^2) = ${h}\\text{ m}$.`,
               conceptKey: `phys_kin_fall_h_${t}`,
            };
         }
         const v = 10 * t;
         const ans = `${v} m/s`;
         const choices = finalizeChoices(
            ans,
            [`${5 * t * t} m/s`, `${5 * t} m/s`, `${v + 10} m/s`, `${Math.max(5, v - 10)} m/s`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A ball is dropped from rest ($g = 10\\text{ m/s}^2$). What is its speed after ${t} s?`,
            choices,
            answer: ans,
            explanation: `$v = gt = 10 × ${t} = ${v}\\text{ m/s}$.`,
            conceptKey: `phys_kin_fall_v_${t}`,
         };
      }

      // Stopping distance / projectile conceptual scaling
      const kinFacts = [
         {
            prompt: "If a car's speed doubles (same braking deceleration), its braking stopping distance becomes:",
            answer: "4 times as long",
            distractors: ["2 times as long", "8 times as long", "The same length"],
            explanation: "From $v^2 = 2as$, stopping distance $s \\propto v^2$: doubling $v$ quadruples $s$.",
            key: "phys_kin_stop_dist",
         },
         {
            prompt: "At the very top of a ball's vertical throw, what are its velocity and acceleration ($g$)?",
            answer: "Velocity = 0, acceleration = $g$ downward",
            distractors: [
               "Both velocity and acceleration = 0",
               "Velocity = $g$, acceleration = 0",
               "Velocity = 0, acceleration = $g$ upward",
            ],
            explanation: "Velocity momentarily pauses at 0, while gravity still pulls downward at $g$ throughout the flight.",
            key: "phys_kin_apex_trap",
         },
         {
            prompt: "What does the area under a velocity–time ($v$–$t$) graph represent?",
            answer: "Displacement",
            distractors: ["Acceleration", "Net force", "Jerk"],
            explanation: "The slope of a $v$–$t$ graph is acceleration; the area beneath it is displacement ($\\int v\\,dt$).",
            key: "phys_kin_vt_area",
         },
         {
            prompt: "Ignoring air resistance, which launch angle gives maximum horizontal range on level ground?",
            answer: "45°",
            distractors: ["30°", "60°", "90°"],
            explanation: "Range $R = \\frac{v^2 \\sin(2\\theta)}{g}$ peaks when $\\sin(2\\theta) = 1$, i.e. $\\theta = 45°$.",
            key: "phys_kin_range_45",
         },
      ];
      const item = pick(kinFacts, rng);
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

// ── 2. phys_forces_newton ────────────────────────────────────
export const physForcesNewtonSpec: ArchetypeSpec<"phys_forces_newton"> = {
   id: "phys_forces_newton",
   weight: 1.0,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Net force with opposing friction subtraction trap!
         const m = pick([2, 3, 4, 5, 6, 8], rng);
         const a = pick([2, 3, 4, 5], rng);
         const friction = tier <= 1 ? 0 : pick([4, 6, 8, 10, 12], rng);
         const applied = m * a + friction;
         if (friction === 0) {
            const ans = `${a} m/s²`;
            const choices = finalizeChoices(
               ans,
               [`${applied * m} m/s²`, `${a * 2} m/s²`, `${a + m} m/s²`, `${Math.max(1, a - 1)} m/s²`],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `A net horizontal force of ${applied} N acts on a ${m} kg crate on a frictionless floor. What is its acceleration?`,
               choices,
               answer: ans,
               explanation: `$a = \\frac{F_{\\text{net}}}{m} = \\frac{${applied}}{${m}} = ${a}\\text{ m/s}^2$.`,
               conceptKey: `phys_f_ma_${applied}_${m}`,
            };
         }
         const ans = `${a} m/s²`;
         const wrongNoSub = Math.round((applied / m) * 10) / 10;
         const wrongAdd = Math.round(((applied + friction) / m) * 10) / 10;
         const choices = finalizeChoices(
            ans,
            [`${wrongNoSub} m/s²`, `${wrongAdd} m/s²`, `${a + 2} m/s²`, `${Math.max(1, a - 1)} m/s²`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A ${applied} N push acts on a ${m} kg box while ${friction} N of friction opposes motion. What is the box's acceleration?`,
            choices,
            answer: ans,
            explanation: `$F_{\\text{net}} = ${applied} - ${friction} = ${m * a}\\text{ N}$, so $a = \\frac{${m * a}}{${m}} = ${a}\\text{ m/s}^2$.`,
            conceptKey: `phys_f_net_${applied}_${friction}_${m}`,
         };
      }

      if (mode === 1) {
         // Hooke's Law F = k x
         const k = pick([50, 100, 150, 200, 250, 400], rng);
         const xCm = pick([2, 4, 5, 10, 20], rng);
         const f = (k * xCm) / 100;
         const ans = `${f} N`;
         const traps = seededShuffle([k * xCm, f * 2, f / 2, f * 10, f + 5], rng)
            .map((v) => Math.round(v * 100) / 100)
            .filter((v) => v > 0 && v !== f)
            .map((v) => `${v} N`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A spring with constant $k = ${k}\\text{ N/m}$ is stretched by ${xCm} cm. What restoring force does it exert?`,
            choices,
            answer: ans,
            explanation: `Convert ${xCm} cm = ${xCm / 100} m. Hooke's Law: $F = kx = ${k} × ${xCm / 100} = ${f}\\text{ N}$.`,
            conceptKey: `phys_hooke_${k}_${xCm}`,
         };
      }

      if (mode === 2) {
         // Kinetic friction f = mu * N (g = 10)
         const m = pick([4, 5, 6, 8, 10], rng);
         const mu = pick([0.2, 0.25, 0.3, 0.4, 0.5], rng);
         const nForce = m * 10;
         const f = Math.round(mu * nForce * 10) / 10;
         const ans = `${f} N`;
         const traps = seededShuffle([m * mu, nForce, f * 2, f / 2, f + 10], rng)
            .map((v) => Math.round(v * 10) / 10)
            .filter((v) => v > 0 && v !== f)
            .map((v) => `${v} N`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A ${m} kg block slides across a flat surface with $\\mu_k = ${mu}$ ($g = 10\\text{ m/s}^2$). What is the kinetic friction force?`,
            choices,
            answer: ans,
            explanation: `Normal force $N = mg = ${nForce}\\text{ N}$, so $f_k = \\mu_k N = ${mu} × ${nForce} = ${f}\\text{ N}$.`,
            conceptKey: `phys_fric_${m}_${mu}`,
         };
      }

      // Mass vs weight & Newton's Laws conceptual traps
      const forceFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "An astronaut has a mass of 60 kg on Earth. On the Moon (gravity ~1/6 of Earth's), what is their mass?",
            answer: "60 kg",
            distractors: ["10 kg", "360 kg", "0 kg"],
            explanation: "Mass measures matter and stays 60 kg everywhere; only weight (in Newtons) drops to 1/6.",
            key: "phys_mass_vs_weight_moon",
         },
         {
            tier: 1,
            prompt: "A heavy truck collides head-on with a tiny fly. How does the force the truck exerts on the fly compare to the force the fly exerts on the truck?",
            answer: "They are exactly equal in magnitude",
            distractors: [
               "The truck exerts a much larger force",
               "The fly exerts zero force",
               "The truck exerts double the force",
            ],
            explanation: "Newton's Third Law: interaction forces are always equal in magnitude and opposite in direction.",
            key: "phys_newton3_truck_fly",
         },
         {
            tier: 2,
            prompt: "An elevator moves upward at a CONSTANT velocity of 4 m/s. How does cable tension $T$ compare to its weight $mg$?",
            answer: "$T = mg$ (equal)",
            distractors: ["$T > mg$", "$T < mg$", "$T = 0$"],
            explanation: "Constant velocity means $a = 0$, so net force is zero and tension exactly balances weight.",
            key: "phys_elevator_const_v",
         },
         {
            tier: 3,
            prompt: "An object of mass $m$ slides down a frictionless ramp inclined at angle $\\theta$. What component of gravity accelerates it along the slope?",
            answer: "$mg \\sin\\theta$",
            distractors: ["$mg \\cos\\theta$", "$mg \\tan\\theta$", "$mg$"],
            explanation: "Parallel to the incline is $mg\\sin\\theta$; perpendicular (normal) is $mg\\cos\\theta$.",
            key: "phys_incline_sin",
         },
      ];
      const item = pick(forceFacts, rng);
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

// ── 3. phys_energy_momentum ──────────────────────────────────
export const physEnergyMomentumSpec: ArchetypeSpec<"phys_energy_momentum"> = {
   id: "phys_energy_momentum",
   weight: 1.0,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 5);

      if (mode === 0) {
         // KE = 1/2 m v^2
         const m = pick([2, 4, 6, 8, 10], rng);
         const v = pick([3, 4, 5, 6, 8, 10], rng);
         const ke = (m * v * v) / 2;
         const ans = `${ke} J`;
         const traps = seededShuffle([m * v * v, m * v, (m * v) / 2, ke * 2, Math.max(2, ke - m)], rng)
            .filter((n) => n > 0 && n !== ke)
            .map((n) => `${n} J`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `What is the kinetic energy of a ${m} kg object moving at ${v} m/s?`,
            choices,
            answer: ans,
            explanation: `$KE = \\frac{1}{2}mv^2 = \\frac{1}{2}(${m})(${v}^2) = ${ke}\\text{ J}$.`,
            conceptKey: `phys_ke_${m}_${v}`,
         };
      }

      if (mode === 1) {
         // Power P = W / t or P = F v
         const f = pick([20, 30, 40, 50, 60, 80], rng);
         const d = pick([4, 5, 6, 8, 10], rng);
         const t = pick([2, 4, 5, 10], rng);
         const w = f * d;
         if (w % t === 0) {
            const p = w / t;
            const ans = `${p} W`;
            const traps = seededShuffle([w, w * t, p * 2, Math.max(2, Math.round(p / 2)), f + d], rng)
               .filter((n) => n > 0 && n !== p)
               .map((n) => `${n} W`);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `A motor applies a ${f} N force to move a load ${d} m in ${t} s. What average power does it deliver?`,
               choices,
               answer: ans,
               explanation: `Work $W = Fd = ${w}\\text{ J}$, so Power $P = \\frac{W}{t} = \\frac{${w}}{${t}} = ${p}\\text{ W}$.`,
               conceptKey: `phys_pow_${f}_${d}_${t}`,
            };
         }
         const v = pick([3, 4, 5, 6], rng);
         const p = f * v;
         const ans = `${p} W`;
         const choices = finalizeChoices(
            ans,
            [`${p * 2} W`, `${Math.round(p / 2)} W`, `${f + v} W`, `${p + f} W`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A cyclist pushes with ${f} N of force while cruising at a steady ${v} m/s. What power is delivered?`,
            choices,
            answer: ans,
            explanation: `Instantaneous power $P = Fv = ${f} × ${v} = ${p}\\text{ W}$.`,
            conceptKey: `phys_pfv_${f}_${v}`,
         };
      }

      if (mode === 2) {
         // Gravitational PE = m g h (g = 10)
         const m = pick([2, 3, 4, 5, 6, 8], rng);
         const h = pick([3, 4, 5, 6, 8, 10], rng);
         const pe = m * 10 * h;
         const ans = `${pe} J`;
         const choices = finalizeChoices(
            ans,
            [`${m * h} J`, `${pe / 2} J`, `${pe * 2} J`, `${(m + h) * 10} J`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A ${m} kg weight is lifted ${h} m above the floor ($g = 10\\text{ m/s}^2$). How much gravitational potential energy does it gain?`,
            choices,
            answer: ans,
            explanation: `$PE = mgh = ${m} × 10 × ${h} = ${pe}\\text{ J}$.`,
            conceptKey: `phys_pe_${m}_${h}`,
         };
      }

      if (mode === 3 && tier >= 2) {
         // Completely inelastic collision conservation of momentum (clean integer final v)
         const m1 = pick([2, 3, 4, 6], rng);
         const m2 = m1; // equal masses -> final v is clean half of v1!
         const v1 = pick([4, 6, 8, 10, 12], rng);
         const vf = v1 / 2;
         const ans = `${vf} m/s`;
         const choices = finalizeChoices(
            ans,
            [`${v1} m/s`, `${v1 * 2} m/s`, `${vf / 2} m/s`, `${vf + 2} m/s`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A ${m1} kg cart moving at ${v1} m/s collides and sticks to an identical ${m2} kg cart at rest. What is their combined speed after impact?`,
            choices,
            answer: ans,
            explanation: `Momentum conservation: $(${m1})(${v1}) = (${m1 + m2})v_f \\Rightarrow v_f = ${vf}\\text{ m/s}$.`,
            conceptKey: `phys_col_${m1}_${v1}`,
         };
      }

      // Conceptual Energy / Momentum scaling
      const energyFacts = [
         {
            prompt: "If an object's speed doubles while its mass stays constant, what happens to its kinetic energy?",
            answer: "It quadruples (4×)",
            distractors: ["It doubles (2×)", "It increases 8×", "It stays the same"],
            explanation: "$KE = \\frac{1}{2}mv^2$, so doubling $v$ multiplies kinetic energy by $2^2 = 4$.",
            key: "phys_ke_double_v",
         },
         {
            prompt: "In an INELASTIC collision between two isolated carts, which quantity is ALWAYS conserved?",
            answer: "Total linear momentum",
            distractors: [
               "Total kinetic energy",
               "Speed of each cart",
               "Neither momentum nor energy",
            ],
            explanation: "In an isolated system, total momentum is conserved in ALL collisions; KE is partly converted to heat/sound in inelastic ones.",
            key: "phys_inelastic_cons",
         },
         {
            prompt: "Why do car airbags and crumple zones reduce injury during a crash?",
            answer: "They increase impact duration, lowering peak force for the same impulse",
            distractors: [
               "They reduce the total change in momentum",
               "They eliminate gravity during impact",
               "They increase the stopping force",
            ],
            explanation: "Impulse $J = F\\Delta t = \\Delta p$ is fixed; extending $\\Delta t$ directly cuts average force $F$.",
            key: "phys_impulse_airbag",
         },
      ];
      const item = pick(energyFacts, rng);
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
