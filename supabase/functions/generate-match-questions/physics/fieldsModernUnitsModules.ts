// Physics Pillar 4: E&M Fields, SI Units/Dimensions & Modern/Quantum Physics
// - phys_em_fields
// - phys_units_dimensions
// - phys_modern_quantum

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 10. phys_em_fields ───────────────────────────────────────
export const physEmFieldsSpec: ArchetypeSpec<"phys_em_fields"> = {
   id: "phys_em_fields",
   weight: 0.9,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 3);

      if (mode === 0) {
         // Capacitor combinations (killer trap: OPPOSITE rules from resistors!)
         const pairs: Array<[number, number, number]> = [
            [6, 3, 2],
            [12, 4, 3],
            [12, 6, 4],
            [10, 10, 5],
            [6, 6, 3],
         ];
         const [c1, c2, cSeries] = pick(pairs, rng);
         const askSeries = tier >= 2 ? rng() < 0.65 : rng() < 0.4;
         if (askSeries) {
            const ans = `${cSeries} µF`;
            const choices = finalizeChoices(
               ans,
               [`${c1 + c2} µF`, `${cSeries * 2} µF`, `${Math.abs(c1 - c2) || c1} µF`, `${c1 * c2} µF`],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `A ${c1} µF capacitor and a ${c2} µF capacitor are wired in SERIES. What is their equivalent capacitance?`,
               choices,
               answer: ans,
               explanation: `Capacitors in series combine reciprocally: $C_{\\text{eq}} = \\frac{${c1} × ${c2}}{${c1 + c2}} = ${cSeries}\\,\\mu\\text{F}$.`,
               conceptKey: `phys_cap_ser_${c1}_${c2}`,
            };
         }
         const cPar = c1 + c2;
         const ans = `${cPar} µF`;
         const choices = finalizeChoices(
            ans,
            [`${cSeries} µF`, `${cPar * 2} µF`, `${Math.abs(c1 - c2) || c1} µF`, `${Math.round(cPar / 2)} µF`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A ${c1} µF capacitor and a ${c2} µF capacitor are connected in PARALLEL. What is their equivalent capacitance?`,
            choices,
            answer: ans,
            explanation: `Capacitors in parallel simply add: $C_{\\text{eq}} = ${c1} + ${c2} = ${cPar}\\,\\mu\\text{F}$.`,
            conceptKey: `phys_cap_par_${c1}_${c2}`,
         };
      }

      if (mode === 1) {
         // Stored charge Q = C V
         const c = pick([2, 3, 4, 5, 6, 10], rng);
         const v = pick([5, 6, 8, 10, 12], rng);
         const q = c * v;
         const ans = `${q} µC`;
         const choices = finalizeChoices(
            ans,
            [`${q * 2} µC`, `${Math.round(q / 2)} µC`, `${c + v} µC`, `${q + v} µC`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `A ${c} µF capacitor is charged to ${v} V. How much charge is stored on its plates?`,
            choices,
            answer: ans,
            explanation: `$Q = CV = ${c}\\,\\mu\\text{F} × ${v}\\text{ V} = ${q}\\,\\mu\\text{C}$.`,
            conceptKey: `phys_qcv_${c}_${v}`,
         };
      }

      const emFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "According to Coulomb's Law, if the distance between two point charges is halved, the electric force between them:",
            answer: "Quadruples (4×)",
            distractors: ["Doubles (2×)", "Halves (1/2×)", "Drops to 1/4"],
            explanation: "$F \\propto 1/r^2$: cutting $r$ in half multiplies force by $1/(1/2)^2 = 4$.",
            key: "phys_coulomb_half_r",
         },
         {
            tier: 2,
            prompt: "A proton moves PARALLEL to a uniform magnetic field $\\mathbf{B}$. What magnetic Lorentz force acts on it?",
            answer: "Zero (0 N)",
            distractors: ["Maximum ($qvB$)", "Half maximum ($0.5qvB$)", "Equal to its weight"],
            explanation: "$F = qvB\\sin\\theta$; when $\\mathbf{v}$ is parallel to $\\mathbf{B}$, $\\theta = 0°$ and $\\sin 0° = 0$.",
            key: "phys_lorentz_parallel",
         },
         {
            tier: 2,
            prompt: "Whose law states that an induced current always flows in a direction opposing the change in magnetic flux that created it?",
            answer: "Lenz's Law",
            distractors: ["Ohm's Law", "Gauss's Law", "Ampère's Law"],
            explanation: "Lenz's Law supplies the minus sign in Faraday's Law ($\\varepsilon = -\\frac{d\\Phi_B}{dt}$), enforcing energy conservation.",
            key: "phys_lenz_law",
         },
         {
            tier: 3,
            prompt: "Why does a magnetic force NEVER change the speed (kinetic energy) of a moving charged particle?",
            answer: "The force is always perpendicular to the particle's velocity",
            distractors: [
               "Magnetic fields carry zero energy",
               "Charged particles have zero mass",
               "Magnetic forces act only on stationary charges",
            ],
            explanation: "$\\mathbf{F} = q(\\mathbf{v} × \\mathbf{B}) \\perp \\mathbf{v}$, so magnetic work $W = \\mathbf{F}\\cdot\\mathbf{v}\\,dt = 0$; it only curves the path.",
            key: "phys_mag_no_work",
         },
         {
            tier: 4,
            prompt: "Inside a hollow conducting metal shell at electrostatic equilibrium, the electric field is:",
            answer: "Zero everywhere inside",
            distractors: [
               "Maximum at the center",
               "Uniform and pointing outward",
               "Infinite at the inner wall",
            ],
            explanation: "Free charges migrate to the outer surface, creating a Faraday cage with $\\mathbf{E} = 0$ inside.",
            key: "phys_faraday_cage",
         },
      ];
      const eligible = emFacts.filter((e) => e.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : emFacts, rng);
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

// ── 11. phys_units_dimensions ────────────────────────────────
const SI_UNITS_BANK: Array<{
   quantity: string;
   unit: string;
   base: string;
   unitTraps: string[];
   baseTraps: string[];
   tier: ProceduralTier;
}> = [
   { quantity: "Force", unit: "Newton (N)", base: "$\\text{kg·m/s}^2$", unitTraps: ["Joule (J)", "Pascal (Pa)", "Watt (W)"], baseTraps: ["$\\text{kg·m}^2/\\text{s}^2$", "$\\text{kg·m/s}$", "$\\text{kg}/(\\text{m·s}^2)$"], tier: 1 },
   { quantity: "Energy / Work", unit: "Joule (J)", base: "$\\text{kg·m}^2/\\text{s}^2$", unitTraps: ["Watt (W)", "Newton (N)", "Pascal (Pa)"], baseTraps: ["$\\text{kg·m/s}^2$", "$\\text{kg·m}^2/\\text{s}^3$", "$\\text{kg·m/s}$"], tier: 1 },
   { quantity: "Power", unit: "Watt (W)", base: "$\\text{J/s}$", unitTraps: ["Joule (J)", "Volt (V)", "Newton (N)"], baseTraps: ["$\\text{J·s}$", "$\\text{N·m}$", "$\\text{C/s}$"], tier: 1 },
   { quantity: "Pressure", unit: "Pascal (Pa)", base: "$\\text{N/m}^2$", unitTraps: ["Newton (N)", "Joule (J)", "Tesla (T)"], baseTraps: ["$\\text{N·m}^2$", "$\\text{N/m}$", "$\\text{J/m}$"], tier: 1 },
   { quantity: "Frequency", unit: "Hertz (Hz)", base: "$\\text{s}^{-1}$", unitTraps: ["Second (s)", "Watt (W)", "Ohm (Ω)"], baseTraps: ["$\\text{m/s}$", "$\\text{s}^2$", "$\\text{rad·s}$"], tier: 1 },
   { quantity: "Electric Charge", unit: "Coulomb (C)", base: "$\\text{A·s}$", unitTraps: ["Ampere (A)", "Volt (V)", "Farad (F)"], baseTraps: ["$\\text{A/s}$", "$\\text{V/A}$", "$\\text{J/s}$"], tier: 2 },
   { quantity: "Electrical Resistance", unit: "Ohm (Ω)", base: "$\\text{V/A}$", unitTraps: ["Farad (F)", "Henry (H)", "Siemens (S)"], baseTraps: ["$\\text{A/V}$", "$\\text{V·A}$", "$\\text{C/V}$"], tier: 2 },
   { quantity: "Capacitance", unit: "Farad (F)", base: "$\\text{C/V}$", unitTraps: ["Henry (H)", "Tesla (T)", "Coulomb (C)"], baseTraps: ["$\\text{V/C}$", "$\\text{C·V}$", "$\\text{V/A}$"], tier: 3 },
   { quantity: "Magnetic Field Strength (B)", unit: "Tesla (T)", base: "$\\text{N}/(\\text{A·m})$", unitTraps: ["Weber (Wb)", "Henry (H)", "Farad (F)"], baseTraps: ["$\\text{N·m/A}$", "$\\text{V/m}$", "$\\text{J/C}$"], tier: 3 },
   { quantity: "Inductance", unit: "Henry (H)", base: "$\\text{V·s/A}$", unitTraps: ["Farad (F)", "Tesla (T)", "Weber (Wb)"], baseTraps: ["$\\text{A/V}$", "$\\text{C/V}$", "$\\text{J/s}$"], tier: 4 },
   { quantity: "Magnetic Flux", unit: "Weber (Wb)", base: "$\\text{T·m}^2$", unitTraps: ["Tesla (T)", "Henry (H)", "Becquerel (Bq)"], baseTraps: ["$\\text{T/m}^2$", "$\\text{N/C}$", "$\\text{V/m}$"], tier: 4 },
   { quantity: "Radioactive Activity", unit: "Becquerel (Bq)", base: "$\\text{1 decay/s}$", unitTraps: ["Sievert (Sv)", "Gray (Gy)", "Lux (lx)"], baseTraps: ["$\\text{J/kg}$", "$\\text{C/kg}$", "$\\text{W/m}^2$"], tier: 5 },
];

const SI_PREFIXES: Array<{ name: string; symbol: string; pow: string; traps: string[] }> = [
   { name: "nano-", symbol: "n", pow: "$10^{-9}$", traps: ["$10^{-6}$", "$10^{-12}$", "$10^{-3}$"] },
   { name: "micro-", symbol: "µ", pow: "$10^{-6}$", traps: ["$10^{-3}$", "$10^{-9}$", "$10^{-2}$"] },
   { name: "milli-", symbol: "m", pow: "$10^{-3}$", traps: ["$10^{-6}$", "$10^{-2}$", "$10^{3}$"] },
   { name: "pico-", symbol: "p", pow: "$10^{-12}$", traps: ["$10^{-9}$", "$10^{-15}$", "$10^{-6}$"] },
   { name: "mega-", symbol: "M", pow: "$10^{6}$", traps: ["$10^{3}$", "$10^{9}$", "$10^{-6}$"] },
   { name: "giga-", symbol: "G", pow: "$10^{9}$", traps: ["$10^{6}$", "$10^{12}$", "$10^{3}$"] },
   { name: "tera-", symbol: "T", pow: "$10^{12}$", traps: ["$10^{9}$", "$10^{15}$", "$10^{6}$"] },
];

export const physUnitsDimensionsSpec: ArchetypeSpec<"phys_units_dimensions"> = {
   id: "phys_units_dimensions",
   weight: 0.9,
   generate(tier, rng) {
      const roll = rng();

      if (roll < 0.42) {
         const eligible = SI_UNITS_BANK.filter((u) => u.tier <= tier + 1);
         const item = pick(eligible.length ? eligible : SI_UNITS_BANK, rng);
         const choices = finalizeChoices(item.unit, item.unitTraps, rng);
         if (!choices) return null;
         return {
            prompt: `What is the standard SI unit of ${item.quantity}?`,
            choices,
            answer: item.unit,
            explanation: `${item.quantity} is measured in ${item.unit}, equivalent to ${item.base}.`,
            conceptKey: `phys_si_unit_${item.quantity}`,
         };
      }

      if (roll < 0.72) {
         const eligible = SI_UNITS_BANK.filter((u) => u.tier <= tier + 1);
         const item = pick(eligible.length ? eligible : SI_UNITS_BANK, rng);
         const choices = finalizeChoices(item.base, item.baseTraps, rng);
         if (!choices) return null;
         return {
            prompt: `In SI base/component units, 1 ${item.unit} is equivalent to:`,
            choices,
            answer: item.base,
            explanation: `1 ${item.unit} (${item.quantity}) = ${item.base}.`,
            conceptKey: `phys_si_base_${item.quantity}`,
         };
      }

      if (roll < 0.88) {
         const pref = pick(SI_PREFIXES, rng);
         const choices = finalizeChoices(pref.pow, pref.traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which power of 10 corresponds to the SI metric prefix "${pref.name}" (${pref.symbol})?`,
            choices,
            answer: pref.pow,
            explanation: `The metric prefix ${pref.name} (${pref.symbol}) represents a factor of ${pref.pow}.`,
            conceptKey: `phys_prefix_${pref.name}`,
         };
      }

      // Scalar vs Vector trap!
      const askVector = rng() < 0.5;
      const vectors = ["Velocity", "Acceleration", "Momentum", "Force", "Displacement", "Impulse", "Torque"];
      const scalars = ["Speed", "Mass", "Energy", "Temperature", "Work", "Distance", "Power", "Pressure"];
      if (askVector) {
         const ans = pick(vectors, rng);
         const choices = finalizeChoices(ans, seededShuffle(scalars, rng), rng);
         if (!choices) return null;
         return {
            prompt: "Which of the following physical quantities is a VECTOR (has both magnitude and direction)?",
            choices,
            answer: ans,
            explanation: `${ans} requires a direction; the other three options are scalar quantities.`,
            conceptKey: `phys_vec_${ans}`,
         };
      }
      const ans = pick(scalars, rng);
      const choices = finalizeChoices(ans, seededShuffle(vectors, rng), rng);
      if (!choices) return null;
      return {
         prompt: "Which of the following physical quantities is a SCALAR (magnitude only, no direction)?",
         choices,
         answer: ans,
         explanation: `${ans} is a scalar quantity; the other three options are vectors with direction.`,
         conceptKey: `phys_scal_${ans}`,
      };
   },
};

// ── 12. phys_modern_quantum ──────────────────────────────────
export const physModernQuantumSpec: ArchetypeSpec<"phys_modern_quantum"> = {
   id: "phys_modern_quantum",
   weight: 0.95,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 3);

      if (mode === 0) {
         // Exact radioactive half-life halving N = N0 * (1/2)^k
         const halfLives = pick([2, 3, 4], rng);
         const hlTime = pick([2, 3, 4, 5, 6, 10], rng);
         const elapsed = halfLives * hlTime;
         const divisor = Math.pow(2, halfLives);
         const rem = pick([5, 10, 12, 15, 20], rng);
         const n0 = rem * divisor;
         const ans = `${rem} g`;
         const linearTrap = Math.round(n0 / (2 * halfLives));
         const traps = seededShuffle([rem * 2, Math.max(1, rem / 2), linearTrap, n0 / 2, rem + 5], rng)
            .map((v) => Math.round(v * 10) / 10)
            .filter((v) => v > 0 && v !== rem)
            .map((v) => `${v} g`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A ${n0} g radioactive sample has a half-life of ${hlTime} hours. How much remains undecayed after ${elapsed} hours?`,
            choices,
            answer: ans,
            explanation: `${elapsed} / ${hlTime} = ${halfLives} half-lives: $${n0} × (\\frac{1}{2})^{${halfLives}} = ${rem}\\text{ g}$.`,
            conceptKey: `phys_halflife_${n0}_${halfLives}`,
         };
      }

      if (mode === 1 && tier >= 2) {
         // Alpha / Beta-minus decay atomic number shift
         const isotopes = [
            { sym: "U", a: 238, z: 92, name: "Uranium-238" },
            { sym: "Ra", a: 226, z: 88, name: "Radium-226" },
            { sym: "Po", a: 210, z: 84, name: "Polonium-210" },
            { sym: "C", a: 14, z: 6, name: "Carbon-14" },
         ];
         const iso = pick(isotopes, rng);
         if (iso.z >= 80 && rng() < 0.65) {
            const newA = iso.a - 4;
            const newZ = iso.z - 2;
            const ans = `A = ${newA}, Z = ${newZ}`;
            const choices = finalizeChoices(
               ans,
               [
                  `A = ${iso.a - 2}, Z = ${iso.z - 4}`,
                  `A = ${iso.a}, Z = ${iso.z + 1}`,
                  `A = ${iso.a - 4}, Z = ${iso.z}`,
               ],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `When ${iso.name} ($A=${iso.a},\\,Z=${iso.z}$) undergoes alpha ($\\alpha$) decay, what are the daughter nucleus's mass number $A$ and atomic number $Z$?`,
               choices,
               answer: ans,
               explanation: "An alpha particle ($^4_2\\text{He}$) carries away 4 nucleons and 2 protons, so $A \\to A-4$ and $Z \\to Z-2$.",
               conceptKey: `phys_alpha_${iso.sym}_${iso.a}`,
            };
         }
         const ans = `A = ${iso.a}, Z = ${iso.z + 1}`;
         const choices = finalizeChoices(
            ans,
            [
               `A = ${iso.a - 1}, Z = ${iso.z + 1}`,
               `A = ${iso.a}, Z = ${iso.z - 1}`,
               `A = ${iso.a - 4}, Z = ${iso.z - 2}`,
            ],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `When ${iso.name} ($A=${iso.a},\\,Z=${iso.z}$) undergoes beta-minus ($\\beta^-$) decay, what are the daughter nucleus's $A$ and $Z$?`,
            choices,
            answer: ans,
            explanation: "In $\\beta^-$ decay, a neutron turns into a proton + electron, keeping $A$ unchanged and raising $Z$ by 1.",
            conceptKey: `phys_beta_${iso.sym}_${iso.a}`,
         };
      }

      const modernFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "In the photoelectric effect, increasing light INTENSITY while staying BELOW the metal's threshold frequency will:",
            answer: "Eject zero electrons",
            distractors: [
               "Eject electrons with higher kinetic energy",
               "Eject more electrons immediately",
               "Turn the metal radioactive",
            ],
            explanation: "Each photon must exceed the work function ($hf \\ge \\phi$); below threshold frequency, no intensity suffices.",
            key: "phys_photoelectric_thresh",
         },
         {
            tier: 2,
            prompt: "If a photon's wavelength $\\lambda$ is halved, what happens to its energy $E$?",
            answer: "It doubles (2×)",
            distractors: ["It halves (1/2×)", "It quadruples (4×)", "It stays constant"],
            explanation: "$E = \\frac{hc}{\\lambda}$: photon energy is inversely proportional to wavelength.",
            key: "phys_photon_half_lam",
         },
         {
            tier: 3,
            prompt: "According to Special Relativity, a clock moving near the speed of light relative to an observer appears to tick:",
            answer: "Slower (time dilation)",
            distractors: ["Faster", "At the exact same rate", "Backward"],
            explanation: "Time dilation ($\\Delta t = \\gamma \\Delta t_0$ with $\\gamma > 1$) makes moving clocks run slower.",
            key: "phys_rel_timedilation",
         },
         {
            tier: 4,
            prompt: "Heisenberg's Uncertainty Principle states that you cannot simultaneously know with arbitrary precision a particle's:",
            answer: "Position and momentum",
            distractors: ["Mass and electric charge", "Charge and spin", "Speed and color"],
            explanation: "$\\Delta x\\,\\Delta p \\ge \\frac{\\hbar}{2}$ fundamentally limits simultaneous knowledge of position and momentum.",
            key: "phys_heisenberg",
         },
         {
            tier: 4,
            prompt: "Which subatomic interaction binds quarks together inside protons and neutrons?",
            answer: "The strong nuclear force",
            distractors: ["The weak nuclear force", "Electromagnetism", "Gravitation"],
            explanation: "The strong force (mediated by gluons) binds quarks into hadrons and holds atomic nuclei together.",
            key: "phys_strong_force",
         },
      ];
      const eligible = modernFacts.filter((m) => m.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : modernFacts, rng);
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
