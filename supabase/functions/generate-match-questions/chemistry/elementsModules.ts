// Chemistry Pillar 1: Elements & Periodic Table (3 procedural archetypes)
// - chem_symbol_element
// - chem_atomic_structure
// - chem_periodic_trends

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";
import {
   ELEMENTS,
   ELEMENT_BY_SYMBOL,
   SYMBOL_TRAP_GROUPS,
   type ChemicalElement,
   type ElementFamily,
} from "./periodicData.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function elementsForTier(tier: ProceduralTier): ChemicalElement[] {
   const minT = tier <= 2 ? 1 : tier - 2;
   const maxT = tier;
   const pool = ELEMENTS.filter((e) => e.tier >= minT && e.tier <= maxT);
   return pool.length >= 6 ? pool : ELEMENTS;
}

// ── 1. chem_symbol_element ───────────────────────────────────
export const chemSymbolElementSpec: ArchetypeSpec<"chem_symbol_element"> = {
   id: "chem_symbol_element",
   weight: 1.15,
   generate(tier, rng) {
      const pool = elementsForTier(tier);
      const elem = pick(pool, rng);
      const roll = rng();

      if (roll < 0.42) {
         // Symbol -> Element name
         const trapSymbols = SYMBOL_TRAP_GROUPS[elem.symbol] || [];
         const trapNames = trapSymbols
            .map((sym) => ELEMENT_BY_SYMBOL[sym]?.name)
            .filter((n): n is string => Boolean(n && n !== elem.name));
         const peerNames: string[] = [];
         for (let k = 0; k < 10; k++) {
            const c = ELEMENTS[Math.floor(rng() * ELEMENTS.length)];
            if (c.name !== elem.name) peerNames.push(c.name);
         }
         const choices = finalizeChoices(elem.name, [...trapNames, ...peerNames], rng);
         if (!choices) return null;
         const note = elem.latinNote ? ` (${elem.latinNote})` : "";
         return {
            prompt: `Which chemical element has the symbol ${elem.symbol}?`,
            choices,
            answer: elem.name,
            explanation: `${elem.symbol} stands for ${elem.name}${note}, atomic number ${elem.z}.`,
            conceptKey: `chem_sym_to_name_${elem.symbol}`,
         };
      }

      if (roll < 0.78) {
         // Element name -> Symbol
         const trapSyms = (SYMBOL_TRAP_GROUPS[elem.symbol] || []).filter(
            (s) => s !== elem.symbol && Boolean(ELEMENT_BY_SYMBOL[s]),
         );
         const peerSyms: string[] = [];
         for (let k = 0; k < 10; k++) {
            const c = ELEMENTS[Math.floor(rng() * ELEMENTS.length)];
            if (c.symbol !== elem.symbol) peerSyms.push(c.symbol);
         }
         const choices = finalizeChoices(elem.symbol, [...trapSyms, ...peerSyms], rng);
         if (!choices) return null;
         const note = elem.latinNote ? ` — from ${elem.latinNote}` : "";
         return {
            prompt: `What is the chemical symbol for ${elem.name}?`,
            choices,
            answer: elem.symbol,
            explanation: `${elem.name} has symbol ${elem.symbol}${note} (Z = ${elem.z}).`,
            conceptKey: `chem_name_to_sym_${elem.symbol}`,
         };
      }

      // Atomic number Z -> Element (or Element -> Z)
      const zPool = ELEMENTS.filter((e) =>
         tier <= 2 ? e.z <= 20 : tier === 3 ? e.z <= 36 || [47, 79, 80, 82, 92].includes(e.z) : true,
      );
      const target = pick(zPool, rng);
      if (rng() < 0.5) {
         const nearby = ELEMENTS.filter(
            (e) => e.z !== target.z && Math.abs(e.z - target.z) <= 6,
         ).map((e) => e.name);
         const choices = finalizeChoices(
            target.name,
            [...seededShuffle(nearby, rng), ...ELEMENTS.map((e) => e.name)],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `Which element has atomic number ${target.z}?`,
            choices,
            answer: target.name,
            explanation: `${target.name} (${target.symbol}) has atomic number Z = ${target.z} (${target.z} protons).`,
            conceptKey: `chem_z_to_elem_${target.z}`,
         };
      }

      const dOffsets = seededShuffle([-2, -1, 1, 2, 3, -3], rng);
      const numDistractors = dOffsets
         .map((off) => target.z + off)
         .filter((v) => v >= 1 && v <= 118 && v !== target.z)
         .map(String);
      const choices = finalizeChoices(String(target.z), numDistractors, rng);
      if (!choices) return null;
      return {
         prompt: `What is the atomic number (Z) of ${target.name} (${target.symbol})?`,
         choices,
         answer: String(target.z),
         explanation: `${target.name} (${target.symbol}) sits at atomic number ${target.z} in Period ${target.period}.`,
         conceptKey: `chem_elem_to_z_${target.z}`,
      };
   },
};

// ── 2. chem_atomic_structure ─────────────────────────────────
interface ElectronConfigItem {
   symbol: string;
   name: string;
   z: number;
   config: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}

const ELECTRON_CONFIGS: ElectronConfigItem[] = [
   { symbol: "C", name: "Carbon", z: 6, config: "$1s^2 2s^2 2p^2$", traps: ["$1s^2 2s^2 2p^4$", "$1s^2 2s^2 2p^3$", "$1s^2 2s^1 2p^3$"], tier: 2, note: "Carbon (Z=6) fills 1s² (2), 2s² (2), and 2p² (2)." },
   { symbol: "O", name: "Oxygen", z: 8, config: "$1s^2 2s^2 2p^4$", traps: ["$1s^2 2s^2 2p^6$", "$1s^2 2s^2 2p^2$", "$1s^2 2s^2 2p^3$"], tier: 2, note: "Oxygen (Z=8) has 6 valence electrons: 2s² 2p⁴." },
   { symbol: "Ne", name: "Neon", z: 10, config: "$1s^2 2s^2 2p^6$", traps: ["$1s^2 2s^2 2p^4$", "$1s^2 2s^2 2p^5$", "$1s^2 2s^2 2p^6 3s^1$"], tier: 2, note: "Neon (Z=10) has a full second shell: 1s² 2s² 2p⁶." },
   { symbol: "Na", name: "Sodium", z: 11, config: "$[\\text{Ne}]\\,3s^1$", traps: ["$[\\text{Ne}]\\,3s^2$", "$[\\text{Ar}]\\,4s^1$", "$[\\text{Ne}]\\,3p^1$"], tier: 3, note: "Sodium (Z=11) has 1 valence electron beyond Neon: [Ne] 3s¹." },
   { symbol: "Cl", name: "Chlorine", z: 17, config: "$[\\text{Ne}]\\,3s^2 3p^5$", traps: ["$[\\text{Ne}]\\,3s^2 3p^6$", "$[\\text{Ne}]\\,3s^2 3p^4$", "$[\\text{Ar}]\\,3p^5$"], tier: 3, note: "Chlorine (Z=17) is one electron short of Argon: [Ne] 3s² 3p⁵." },
   { symbol: "Ca", name: "Calcium", z: 20, config: "$[\\text{Ar}]\\,4s^2$", traps: ["$[\\text{Ar}]\\,3d^2$", "$[\\text{Ne}]\\,3s^2$", "$[\\text{Ar}]\\,4s^1$"], tier: 3, note: "Calcium (Z=20) fills 4s before 3d: [Ar] 4s²." },
   { symbol: "Fe", name: "Iron", z: 26, config: "$[\\text{Ar}]\\,3d^6 4s^2$", traps: ["$[\\text{Ar}]\\,3d^8$", "$[\\text{Ar}]\\,3d^5 4s^2$", "$[\\text{Ar}]\\,3d^7 4s^1$"], tier: 4, note: "Iron (Z=26) places 2 electrons in 4s and 6 in 3d: [Ar] 3d⁶ 4s²." },
   { symbol: "Cr", name: "Chromium", z: 24, config: "$[\\text{Ar}]\\,3d^5 4s^1$", traps: ["$[\\text{Ar}]\\,3d^4 4s^2$", "$[\\text{Ar}]\\,3d^6$", "$[\\text{Ar}]\\,3d^5 4s^2$"], tier: 5, note: "Chromium is an Aufbau exception: a half-filled 3d⁵ subshell gives extra stability." },
   { symbol: "Cu", name: "Copper", z: 29, config: "$[\\text{Ar}]\\,3d^{10} 4s^1$", traps: ["$[\\text{Ar}]\\,3d^9 4s^2$", "$[\\text{Ar}]\\,3d^{10} 4s^2$", "$[\\text{Ar}]\\,3d^8 4s^2$"], tier: 5, note: "Copper is an Aufbau exception: promoting one 4s electron completes a stable 3d¹⁰ subshell." },
];

interface IonSample {
   symbol: string;
   name: string;
   z: number;
   mass: number;
   charge: number; // +2, -1, etc.
   chargeText: string;
   tier: ProceduralTier;
}

const ION_SAMPLES: IonSample[] = [
   { symbol: "Na", name: "Sodium", z: 11, mass: 23, charge: 1, chargeText: "+", tier: 1 },
   { symbol: "Mg", name: "Magnesium", z: 12, mass: 24, charge: 2, chargeText: "2+", tier: 1 },
   { symbol: "Al", name: "Aluminium", z: 13, mass: 27, charge: 3, chargeText: "3+", tier: 2 },
   { symbol: "O", name: "Oxide", z: 8, mass: 16, charge: -2, chargeText: "2-", tier: 1 },
   { symbol: "Cl", name: "Chloride", z: 17, mass: 35, charge: -1, chargeText: "-", tier: 1 },
   { symbol: "Ca", name: "Calcium", z: 20, mass: 40, charge: 2, chargeText: "2+", tier: 2 },
   { symbol: "N", name: "Nitride", z: 7, mass: 14, charge: -3, chargeText: "3-", tier: 3 },
   { symbol: "Fe", name: "Iron(III)", z: 26, mass: 56, charge: 3, chargeText: "3+", tier: 3 },
   { symbol: "Cu", name: "Copper(II)", z: 29, mass: 63, charge: 2, chargeText: "2+", tier: 4 },
   { symbol: "S", name: "Sulfide", z: 16, mass: 32, charge: -2, chargeText: "2-", tier: 2 },
   { symbol: "P", name: "Phosphide", z: 15, mass: 31, charge: -3, chargeText: "3-", tier: 3 },
   { symbol: "Br", name: "Bromide", z: 35, mass: 80, charge: -1, chargeText: "-", tier: 4 },
];

export const chemAtomicStructureSpec: ArchetypeSpec<"chem_atomic_structure"> = {
   id: "chem_atomic_structure",
   weight: 1.0,
   generate(tier, rng) {
      const roll = rng();

      if (roll < 0.36) {
         // Electrons in a charged ion (sign-inversion cognitive trap!)
         const eligible = ION_SAMPLES.filter((s) => s.tier <= tier + 1);
         const ion = pick(eligible.length ? eligible : ION_SAMPLES, rng);
         const electrons = ion.z - ion.charge;
         const wrongSign = ion.z + ion.charge;
         const choices = finalizeChoices(
            String(electrons),
            [String(ion.z), String(wrongSign), String(electrons + 1), String(Math.max(1, electrons - 1)), String(ion.mass - ion.z)],
            rng,
         );
         if (!choices) return null;
         const action = ion.charge > 0 ? `lost ${ion.charge}` : `gained ${Math.abs(ion.charge)}`;
         return {
            prompt: `How many electrons are in a single ${ion.symbol}^${ion.chargeText} ion (Z = ${ion.z})?`,
            choices,
            answer: String(electrons),
            explanation: `A neutral ${ion.symbol} atom has ${ion.z} electrons; charge ${ion.chargeText} means it ${action}, leaving ${electrons}.`,
            conceptKey: `chem_ion_e_${ion.symbol}_${ion.charge}`,
         };
      }

      if (roll < 0.68) {
         // Neutrons in an isotope
         const isoPool = [
            { sym: "C", name: "Carbon-14", z: 6, a: 14, t: 1 },
            { sym: "C", name: "Carbon-13", z: 6, a: 13, t: 1 },
            { sym: "O", name: "Oxygen-18", z: 8, a: 18, t: 1 },
            { sym: "Na", name: "Sodium-23", z: 11, a: 23, t: 1 },
            { sym: "Cl", name: "Chlorine-37", z: 17, a: 37, t: 2 },
            { sym: "K", name: "Potassium-40", z: 19, a: 40, t: 2 },
            { sym: "Fe", name: "Iron-56", z: 26, a: 56, t: 2 },
            { sym: "Co", name: "Cobalt-60", z: 27, a: 60, t: 3 },
            { sym: "I", name: "Iodine-131", z: 53, a: 131, t: 4 },
            { sym: "U", name: "Uranium-235", z: 92, a: 235, t: 3 },
            { sym: "U", name: "Uranium-238", z: 92, a: 238, t: 4 },
            { sym: "Pu", name: "Plutonium-239", z: 94, a: 239, t: 5 },
         ];
         const iso = pick(isoPool.filter((i) => i.t <= tier + 1), rng);
         const neutrons = iso.a - iso.z;
         const choices = finalizeChoices(
            String(neutrons),
            [String(iso.z), String(iso.a), String(neutrons + 2), String(neutrons - 1), String(iso.a + iso.z)],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `How many neutrons are in the nucleus of ${iso.name} (atomic number ${iso.z})?`,
            choices,
            answer: String(neutrons),
            explanation: `Neutrons = Mass number − Atomic number = ${iso.a} − ${iso.z} = ${neutrons}.`,
            conceptKey: `chem_iso_n_${iso.sym}_${iso.a}`,
         };
      }

      if (tier >= 2 && rng() < 0.6) {
         // Electron configuration
         const eligible = ELECTRON_CONFIGS.filter((c) => c.tier <= tier + 1 && c.tier >= Math.max(2, tier - 2));
         const item = pick(eligible.length ? eligible : ELECTRON_CONFIGS, rng);
         const choices = finalizeChoices(item.config, item.traps, rng);
         if (!choices) return null;
         return {
            prompt: `What is the ground-state electron configuration of ${item.name} (Z = ${item.z})?`,
            choices,
            answer: item.config,
            explanation: item.note,
            conceptKey: `chem_econfig_${item.symbol}`,
         };
      }

      // Valence electrons of a main-group element
      const mainGroup = ELEMENTS.filter((e) => e.valence !== null && e.z >= 3 && e.z <= 54 && e.tier <= tier + 1);
      const elem = pick(mainGroup, rng);
      const val = elem.valence!;
      const candidates = [1, 2, 3, 4, 5, 6, 7, 8].filter((v) => v !== val).map(String);
      const choices = finalizeChoices(String(val), seededShuffle(candidates, rng), rng);
      if (!choices) return null;
      return {
         prompt: `How many valence electrons does a neutral ${elem.name} (${elem.symbol}) atom have?`,
         choices,
         answer: String(val),
         explanation: `${elem.name} is in Group ${elem.group}, giving it ${val} outermost valence electron${val === 1 ? "" : "s"}.`,
         conceptKey: `chem_valence_${elem.symbol}`,
      };
   },
};

// ── 3. chem_periodic_trends ──────────────────────────────────
const ALL_FAMILIES: ElementFamily[] = [
   "Alkali Metal",
   "Alkaline Earth Metal",
   "Transition Metal",
   "Metalloid",
   "Halogen",
   "Noble Gas",
   "Lanthanide",
   "Actinide",
];

export const chemPeriodicTrendsSpec: ArchetypeSpec<"chem_periodic_trends"> = {
   id: "chem_periodic_trends",
   weight: 1.0,
   generate(tier, rng) {
      const roll = rng();

      if (roll < 0.38) {
         // Classify an element into its periodic family
         const famElems = ELEMENTS.filter(
            (e) => ALL_FAMILIES.includes(e.family) && e.tier <= tier + 1,
         );
         const elem = pick(famElems, rng);
         const distractors = seededShuffle(
            ALL_FAMILIES.filter((f) => f !== elem.family),
            rng,
         );
         const choices = finalizeChoices(elem.family, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `To which periodic table family does ${elem.name} (${elem.symbol}) belong?`,
            choices,
            answer: elem.family,
            explanation: `${elem.name} (${elem.symbol}, Z = ${elem.z}) is classified as a ${elem.family}.`,
            conceptKey: `chem_family_${elem.symbol}`,
         };
      }

      if (roll < 0.72) {
         // Dynamic electronegativity comparison among 4 distinct elements
         const enPool = ELEMENTS.filter(
            (e) => e.en !== null && e.z <= (tier <= 2 ? 20 : 56),
         );
         const sample = seededShuffle(enPool, rng).slice(0, 10);
         // Pick 4 with clearly distinct electronegativity (>= 0.25 gap for top)
         const picked: ChemicalElement[] = [];
         for (const e of sample) {
            if (picked.every((p) => Math.abs((p.en ?? 0) - (e.en ?? 0)) >= 0.22)) {
               picked.push(e);
            }
            if (picked.length === 4) break;
         }
         if (picked.length === 4) {
            const askHighest = rng() < 0.6;
            const sorted = [...picked].sort((a, b) => (b.en ?? 0) - (a.en ?? 0));
            const target = askHighest ? sorted[0] : sorted[3];
            const labels = picked.map((e) => `${e.name} (${e.symbol})`);
            const ans = `${target.name} (${target.symbol})`;
            const choices = finalizeChoices(ans, labels, rng);
            if (!choices) return null;
            return {
               prompt: `Which of these elements has the ${askHighest ? "highest" : "lowest"} electronegativity?`,
               choices,
               answer: ans,
               explanation: `Electronegativity increases up and right toward Fluorine (3.98). ${target.name} has Pauling EN = ${target.en}.`,
               conceptKey: `chem_en_${askHighest ? "hi" : "lo"}_${target.symbol}_${sorted[1].symbol}`,
            };
         }
      }

      // Dynamic atomic radius / room-temp state / trend facts
      const trendBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "Which metal is a liquid at standard room temperature (25°C)?",
            answer: "Mercury (Hg)",
            distractors: ["Gallium (Ga)", "Sodium (Na)", "Lead (Pb)"],
            explanation: "Mercury (mp −39°C) is the only metal liquid at 25°C; Gallium melts at 29.8°C.",
            key: "chem_state_hg",
         },
         {
            tier: 1,
            prompt: "Which nonmetal element is a reddish-brown liquid at room temperature?",
            answer: "Bromine (Br)",
            distractors: ["Chlorine (Cl)", "Iodine (I)", "Fluorine (F)"],
            explanation: "Bromine and Mercury are the only two elements liquid at standard room temperature.",
            key: "chem_state_br",
         },
         {
            tier: 1,
            prompt: "Which element has the highest electronegativity on the entire periodic table?",
            answer: "Fluorine (F)",
            distractors: ["Oxygen (O)", "Chlorine (Cl)", "Helium (He)"],
            explanation: "Fluorine tops the Pauling scale at 3.98 because of its tiny radius and 7 valence electrons.",
            key: "chem_trend_max_en",
         },
         {
            tier: 2,
            prompt: "Moving left to right across a period, how does atomic radius generally change?",
            answer: "It decreases",
            distractors: ["It increases", "It stays constant", "It doubles each group"],
            explanation: "Adding protons pulls electrons in the same shell tighter, shrinking atomic radius across a period.",
            key: "chem_trend_radius_period",
         },
         {
            tier: 2,
            prompt: "Moving down Group 1 (Alkali Metals), how does reactivity with water change?",
            answer: "It increases",
            distractors: ["It decreases", "It stays identical", "It stops below Sodium"],
            explanation: "Outer electrons lie farther from the nucleus down Group 1 and are lost much more easily.",
            key: "chem_trend_g1_reactivity",
         },
         {
            tier: 2,
            prompt: "Which element has the largest first ionization energy of all elements?",
            answer: "Helium (He)",
            distractors: ["Hydrogen (H)", "Fluorine (F)", "Neon (Ne)"],
            explanation: "Helium's two 1s electrons sit very close to a +2 nucleus with zero inner-shell shielding (2372 kJ/mol).",
            key: "chem_trend_max_ie",
         },
         {
            tier: 3,
            prompt: "Moving down Group 17 (Halogens), how does boiling point change?",
            answer: "It increases (gas → liquid → solid)",
            distractors: ["It decreases", "It stays below 0°C", "All halogens are gases"],
            explanation: "Larger electron clouds create stronger London dispersion forces: F₂/Cl₂ gases, Br₂ liquid, I₂ solid.",
            key: "chem_trend_halogen_bp",
         },
         {
            tier: 3,
            prompt: "Which element is a metalloid critical to computer microchips?",
            answer: "Silicon (Si)",
            distractors: ["Silver (Ag)", "Sulfur (S)", "Strontium (Sr)"],
            explanation: "Silicon (Group 14) is a semiconductor metalloid forming the foundation of modern integrated circuits.",
            key: "chem_metalloid_si",
         },
         {
            tier: 4,
            prompt: "Why does Oxygen have a slightly lower first ionization energy than Nitrogen?",
            answer: "Electron-electron repulsion in a paired 2p orbital",
            distractors: ["Oxygen has fewer protons", "Oxygen has an extra electron shell", "Nitrogen is a noble gas"],
            explanation: "Nitrogen has a half-filled 2p³ subshell; Oxygen's 4th 2p electron pairs up, increasing repulsion.",
            key: "chem_ie_n_vs_o",
         },
         {
            tier: 4,
            prompt: "Which alkali metal has the largest atomic radius among stable elements?",
            answer: "Caesium (Cs)",
            distractors: ["Lithium (Li)", "Potassium (K)", "Barium (Ba)"],
            explanation: "Atomic radius increases down and left; Caesium (Period 6, Group 1) is the largest stable atom.",
            key: "chem_trend_max_radius",
         },
         {
            tier: 5,
            prompt: "What causes the 'lanthanide contraction' across Period 6 transition metals?",
            answer: "Poor shielding by 4f electrons",
            distractors: ["Loss of 6s electrons", "Radioactive alpha decay", "Complete filling of 5p orbitals"],
            explanation: "Diffuse 4f orbitals shield nuclear charge poorly, shrinking radii of Hf–Au to nearly match Period 5 peers.",
            key: "chem_lanthanide_contraction",
         },
      ];
      const eligible = trendBank.filter((q) => q.tier <= tier + 1 && q.tier >= Math.max(1, tier - 2));
      const item = pick(eligible.length ? eligible : trendBank, rng);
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
