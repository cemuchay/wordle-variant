// Physics Pillar 3: Waves/Sound, Optics/Light & Circuits/Ohm's Law
// - phys_waves_sound
// - phys_optics_light
// - phys_circuits_ohm

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 7. phys_waves_sound ──────────────────────────────────────
export const physWavesSoundSpec: ArchetypeSpec<"phys_waves_sound"> = {
   id: "phys_waves_sound",
   weight: 0.95,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Wave equation v = f * lambda
         const f = pick([2, 4, 5, 10, 20, 50, 100], rng);
         const lam = pick([2, 3, 4, 5, 6, 8], rng);
         const v = f * lam;
         if (rng() < 0.5) {
            const ans = `${v} m/s`;
            const traps = seededShuffle([Math.round(f / lam) || 1, v * 2, v / 2, f + lam, v + f], rng)
               .filter((n) => n > 0 && n !== v)
               .map((n) => `${n} m/s`);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `A wave has frequency ${f} Hz and wavelength ${lam} m. What is its wave speed?`,
               choices,
               answer: ans,
               explanation: `$v = f\\lambda = ${f} × ${lam} = ${v}\\text{ m/s}$.`,
               conceptKey: `phys_wave_v_${f}_${lam}`,
            };
         }
         const ans = `${lam} m`;
         const traps = seededShuffle([v * f, lam * 2, Math.max(1, lam - 1), lam + 2, f], rng)
            .filter((n) => n > 0 && n !== lam)
            .map((n) => `${n} m`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A wave travels at ${v} m/s with frequency ${f} Hz. What is its wavelength $\\lambda$?`,
            choices,
            answer: ans,
            explanation: `$\\lambda = \\frac{v}{f} = \\frac{${v}}{${f}} = ${lam}\\text{ m}$.`,
            conceptKey: `phys_wave_lam_${v}_${f}`,
         };
      }

      if (mode === 1) {
         // Echo / sonar round-trip trap (forgetting ÷ 2!)
         const t = pick([2, 4, 6], rng);
         const speed = pick([340, 1500], rng);
         const dist = (speed * t) / 2;
         const forgotHalf = speed * t;
         const ans = `${dist} m`;
         const medium = speed === 340 ? "air (340 m/s)" : "seawater (1500 m/s)";
         const choices = finalizeChoices(
            ans,
            [`${forgotHalf} m`, `${dist / 2} m`, `${dist + speed} m`, `${speed} m`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A sonar pulse in ${medium} returns as an echo after ${t} s. How far away is the reflecting surface?`,
            choices,
            answer: ans,
            explanation: `Sound travels there and back, so $d = \\frac{vt}{2} = \\frac{${speed} × ${t}}{2} = ${dist}\\text{ m}$.`,
            conceptKey: `phys_echo_${speed}_${t}`,
         };
      }

      if (mode === 2) {
         // Frequency & Period T = 1/f
         const pairs: Array<[number, string, string[]]> = [
            [2, "0.5 s", ["2 s", "0.2 s", "0.25 s"]],
            [4, "0.25 s", ["4 s", "0.4 s", "0.5 s"]],
            [5, "0.2 s", ["5 s", "0.5 s", "0.02 s"]],
            [10, "0.1 s", ["10 s", "0.01 s", "1 s"]],
            [50, "0.02 s", ["50 s", "0.2 s", "0.05 s"]],
            [100, "0.01 s", ["100 s", "0.1 s", "0.001 s"]],
         ];
         const [freq, period, traps] = pick(pairs, rng);
         const choices = finalizeChoices(period, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A pendulum or wave oscillates at a frequency of ${freq} Hz. What is its period $T$?`,
            choices,
            answer: period,
            explanation: `$T = \\frac{1}{f} = \\frac{1}{${freq}} = ${period}$.`,
            conceptKey: `phys_period_${freq}`,
         };
      }

      const waveFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "As an ambulance siren speeds TOWARD you, the Doppler Effect makes the sound you hear have a:",
            answer: "Higher pitch (higher frequency, shorter wavelength)",
            distractors: [
               "Lower pitch (lower frequency)",
               "Identical pitch, only louder",
               "Longer wavelength",
            ],
            explanation: "Approaching motion compresses wave crests together, raising observed frequency (pitch).",
            key: "phys_doppler_approach",
         },
         {
            tier: 1,
            prompt: "Sound waves in air are classified as which type of wave?",
            answer: "Longitudinal (compressional) waves",
            distractors: ["Transverse waves", "Electromagnetic waves", "Torsional waves"],
            explanation: "Air molecules vibrate back and forth parallel to the direction sound travels → longitudinal.",
            key: "phys_sound_longitudinal",
         },
         {
            tier: 2,
            prompt: "Which property of a sound wave determines its LOUDNESS?",
            answer: "Amplitude",
            distractors: ["Frequency", "Wavelength", "Wave speed"],
            explanation: "Amplitude controls intensity/loudness; frequency controls pitch.",
            key: "phys_sound_amplitude",
         },
         {
            tier: 3,
            prompt: "Why can light waves be polarized while sound waves in air CANNOT?",
            answer: "Light is a transverse wave; sound in air is longitudinal",
            distractors: [
               "Light travels faster than sound",
               "Sound has a lower frequency",
               "Light has no wavelength",
            ],
            explanation: "Polarization restricts transverse oscillations to one plane; longitudinal waves vibrate only along propagation.",
            key: "phys_polarize_transverse",
         },
      ];
      const eligible = waveFacts.filter((w) => w.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : waveFacts, rng);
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

// ── 8. phys_optics_light ─────────────────────────────────────
// Exact harmonic integer triples (u, v, f) satisfying 1/u + 1/v = 1/f
const LENS_TRIPLES: Array<[number, number, number]> = [
   [6, 3, 2],
   [12, 6, 4],
   [12, 4, 3],
   [15, 10, 6],
   [20, 5, 4],
   [24, 12, 8],
   [30, 15, 10],
   [30, 6, 5],
];

export const physOpticsLightSpec: ArchetypeSpec<"phys_optics_light"> = {
   id: "phys_optics_light",
   weight: 0.95,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0 && tier >= 2) {
         // Thin lens equation 1/f = 1/u + 1/v (clean integers!)
         const [u, v, f] = pick(LENS_TRIPLES, rng);
         const ans = `${f} cm`;
         const choices = finalizeChoices(
            ans,
            [`${u + v} cm`, `${Math.abs(u - v)} cm`, `${f * 2} cm`, `${Math.round((u + v) / 2)} cm`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `An object sits ${u} cm from a converging lens and forms a real image ${v} cm on the other side. What is the lens's focal length $f$?`,
            choices,
            answer: ans,
            explanation: `$\\frac{1}{f} = \\frac{1}{${u}} + \\frac{1}{${v}} = \\frac{1}{${f}} \\Rightarrow f = ${f}\\text{ cm}$.`,
            conceptKey: `phys_lens_${u}_${v}_${f}`,
         };
      }

      if (mode === 1) {
         // Refractive index n = c / v (clean speeds with c = 3.0 × 10^8 m/s)
         const media: Array<{ name: string; n: string; v: string; traps: string[] }> = [
            { name: "glass", n: "1.5", v: "$2.0 × 10^8\\text{ m/s}$", traps: ["$4.5 × 10^8\\text{ m/s}$", "$1.5 × 10^8\\text{ m/s}$", "$3.0 × 10^8\\text{ m/s}$"] },
            { name: "a dense crystal", n: "2.0", v: "$1.5 × 10^8\\text{ m/s}$", traps: ["$6.0 × 10^8\\text{ m/s}$", "$2.0 × 10^8\\text{ m/s}$", "$1.0 × 10^8\\text{ m/s}$"] },
            { name: "a synthetic ruby", n: "1.2", v: "$2.5 × 10^8\\text{ m/s}$", traps: ["$3.6 × 10^8\\text{ m/s}$", "$1.2 × 10^8\\text{ m/s}$", "$2.0 × 10^8\\text{ m/s}$"] },
            { name: "silicon", n: "3.0", v: "$1.0 × 10^8\\text{ m/s}$", traps: ["$9.0 × 10^8\\text{ m/s}$", "$1.5 × 10^8\\text{ m/s}$", "$0.5 × 10^8\\text{ m/s}$"] },
         ];
         const med = pick(media, rng);
         const choices = finalizeChoices(med.v, med.traps, rng);
         if (!choices) return null;
         return {
            prompt: `Light enters ${med.name} with refractive index $n = ${med.n}$ ($c = 3.0 × 10^8\\text{ m/s}$). What is its speed inside the medium?`,
            choices,
            answer: med.v,
            explanation: `$v = \\frac{c}{n} = \\frac{3.0 × 10^8}{${med.n}} = ${med.v.replace(/\$/g, "")}$.`,
            conceptKey: `phys_refract_${med.n}`,
         };
      }

      if (mode === 2) {
         // Mirror focal length f = R/2 or optical power P = 1/f (diopters)
         if (rng() < 0.5) {
            const dPairs: Array<[number, string, string[]]> = [
               [0.5, "+2 D", ["+0.5 D", "+5 D", "+20 D"]],
               [0.25, "+4 D", ["+0.25 D", "+2.5 D", "+40 D"]],
               [0.2, "+5 D", ["+0.2 D", "+2 D", "+50 D"]],
               [0.1, "+10 D", ["+0.1 D", "+1 D", "+100 D"]],
            ];
            const [fM, power, traps] = pick(dPairs, rng);
            const choices = finalizeChoices(power, traps, rng);
            if (!choices) return null;
            return {
               prompt: `A converging lens has a focal length of ${fM * 100} cm (${fM} m). What is its optical power in diopters?`,
               choices,
               answer: power,
               explanation: `Optical power $P = \\frac{1}{f(\\text{in m})} = \\frac{1}{${fM}} = ${power}$.`,
               conceptKey: `phys_diopter_${fM}`,
            };
         }
         const r = pick([12, 16, 20, 24, 30, 36], rng);
         const f = r / 2;
         const ans = `${f} cm`;
         const choices = finalizeChoices(ans, [`${r} cm`, `${r * 2} cm`, `${f / 2} cm`, `${f + 4} cm`], rng);
         if (!choices) return null;
         return {
            prompt: `A concave spherical mirror has a radius of curvature of ${r} cm. What is its focal length?`,
            choices,
            answer: ans,
            explanation: `For a spherical mirror, $f = \\frac{R}{2} = \\frac{${r}}{2} = ${f}\\text{ cm}$.`,
            conceptKey: `phys_mirror_f_${r}`,
         };
      }

      // EM spectrum & Total internal reflection
      const opticsFacts = [
         {
            prompt: "Which region of the electromagnetic spectrum has the SHORTEST wavelength and HIGHEST photon energy?",
            answer: "Gamma rays",
            distractors: ["Radio waves", "Ultraviolet rays", "X-rays"],
            explanation: "EM order from longest to shortest wavelength: Radio → Microwave → IR → Visible → UV → X-ray → Gamma.",
            key: "phys_em_gamma",
         },
         {
            prompt: "Optical fibers guide laser pulses over hundreds of kilometers using which phenomenon?",
            answer: "Total internal reflection",
            distractors: ["Diffraction grating", "Photoelectric emission", "Compton scattering"],
            explanation: "Light hitting the core–cladding boundary above the critical angle reflects 100% internally.",
            key: "phys_optics_tir",
         },
         {
            prompt: "When light passes from air into glass (higher refractive index), it bends:",
            answer: "Toward the normal and slows down",
            distractors: [
               "Away from the normal and speeds up",
               "Toward the normal and speeds up",
               "Straight through with no speed change",
            ],
            explanation: "Higher $n$ means lower speed ($v = c/n$), bending the ray closer to the normal line.",
            key: "phys_optics_snell_bend",
         },
      ];
      const item = pick(opticsFacts, rng);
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

// ── 9. phys_circuits_ohm ─────────────────────────────────────
// Exact integer parallel resistor pairs: (R1, R2, R_parallel)
const PARALLEL_PAIRS: Array<[number, number, number]> = [
   [6, 3, 2],
   [12, 4, 3],
   [12, 6, 4],
   [15, 10, 6],
   [20, 5, 4],
   [30, 15, 10],
   [6, 6, 3],
   [10, 10, 5],
   [8, 8, 4],
];

export const physCircuitsOhmSpec: ArchetypeSpec<"phys_circuits_ohm"> = {
   id: "phys_circuits_ohm",
   weight: 1.05,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 5);

      if (mode === 0) {
         // Parallel resistors (classic cognitive trap: adding R1 + R2 directly!)
         const [r1, r2, req] = pick(PARALLEL_PAIRS, rng);
         const ans = `${req} Ω`;
         const traps = seededShuffle([r1 + r2, Math.abs(r1 - r2) || req * 2, Math.round((r1 + r2) / 2), req * 2, r1], rng)
            .filter((n) => n > 0 && n !== req)
            .map((n) => `${n} Ω`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A ${r1} Ω resistor and a ${r2} Ω resistor are connected in PARALLEL. What is their equivalent resistance?`,
            choices,
            answer: ans,
            explanation: `$R_{\\text{eq}} = \\frac{R_1 R_2}{R_1 + R_2} = \\frac{${r1} × ${r2}}{${r1 + r2}} = ${req}\\,\\Omega$.`,
            conceptKey: `phys_res_par_${r1}_${r2}`,
         };
      }

      if (mode === 1) {
         // Ohm's law V = I R (solve for I or V with same-unit distractors)
         const i = pick([2, 3, 4, 5, 6], rng);
         const r = pick([3, 4, 5, 6, 8, 10], rng);
         const v = i * r;
         if (rng() < 0.5) {
            const ans = `${i} A`;
            const choices = finalizeChoices(
               ans,
               [`${v * r} A`, `${i * 2} A`, `${r} A`, `${i + 2} A`],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `A ${v} V battery drives current through a ${r} Ω resistor. What current flows through the resistor?`,
               choices,
               answer: ans,
               explanation: `Ohm's Law: $I = \\frac{V}{R} = \\frac{${v}}{${r}} = ${i}\\text{ A}$.`,
               conceptKey: `phys_ohm_i_${v}_${r}`,
            };
         }
         const ans = `${v} V`;
         const choices = finalizeChoices(
            ans,
            [`${v * 2} V`, `${Math.max(1, Math.round(v / 2))} V`, `${i + r} V`, `${v + r} V`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A current of ${i} A flows through a ${r} Ω resistor. What voltage drops across it?`,
            choices,
            answer: ans,
            explanation: `Ohm's Law: $V = IR = ${i} × ${r} = ${v}\\text{ V}$.`,
            conceptKey: `phys_ohm_v_${i}_${r}`,
         };
      }

      if (mode === 2) {
         // Electrical Power P = I^2 R (trap: computing I * R instead of I^2 * R!)
         const i = pick([2, 3, 4, 5], rng);
         const r = pick([2, 3, 4, 5, 6, 10], rng);
         const p = i * i * r;
         const ans = `${p} W`;
         const traps = seededShuffle([i * r, i * r * r, p * 2, Math.round(p / 2), p + r], rng)
            .filter((n) => n > 0 && n !== p)
            .map((n) => `${n} W`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A current of ${i} A flows through a ${r} Ω heating element. How much electrical power is dissipated as heat?`,
            choices,
            answer: ans,
            explanation: `$P = I^2 R = (${i}^2)(${r}) = ${i * i} × ${r} = ${p}\\text{ W}$.`,
            conceptKey: `phys_pow_i2r_${i}_${r}`,
         };
      }

      if (mode === 3 && tier >= 2) {
         // Ideal transformer V_s / V_p = N_s / N_p
         const vp = pick([120, 200, 240], rng);
         const ratio = pick([2, 4, 5, 10], rng);
         const stepDown = rng() < 0.6;
         const np = stepDown ? ratio * 100 : 100;
         const ns = stepDown ? 100 : ratio * 100;
         const vs = stepDown ? vp / ratio : vp * ratio;
         const ans = `${vs} V`;
         const traps = seededShuffle([stepDown ? vp * ratio : vp / ratio, vs * 2, vs / 2, vp], rng)
            .filter((n) => n > 0 && n !== vs)
            .map((n) => `${n} V`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `An ideal transformer has ${np} primary turns and ${ns} secondary turns. If input is ${vp} V AC, what is the output voltage?`,
            choices,
            answer: ans,
            explanation: `$V_s = V_p \\frac{N_s}{N_p} = ${vp} × \\frac{${ns}}{${np}} = ${vs}\\text{ V}$.`,
            conceptKey: `phys_xfmr_${vp}_${np}_${ns}`,
         };
      }

      // Charge Q = I t
      const i = pick([2, 3, 4, 5, 6], rng);
      const t = pick([5, 10, 15, 20, 30], rng);
      const q = i * t;
      const ans = `${q} C`;
      const choices = finalizeChoices(
         ans,
         [`${q * 2} C`, `${Math.round(q / 2)} C`, `${t / i > 1 ? Math.round(t / i) : i + t} C`, `${q + i} C`],
         rng,
      );
      if (!choices) return null;
      return {
         prompt: `A steady current of ${i} A flows for ${t} s. How much electric charge passes a point in the wire?`,
         choices,
         answer: ans,
         explanation: `$Q = It = ${i} × ${t} = ${q}\\text{ C}$.`,
         conceptKey: `phys_charge_${i}_${t}`,
      };
   },
};
