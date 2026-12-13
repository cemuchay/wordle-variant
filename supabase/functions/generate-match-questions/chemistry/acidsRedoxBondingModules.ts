// Chemistry Pillar 3: Acids/Bases/pH, Redox/Oxidation States & Bonding/VSEPR
// - chem_ph_acids
// - chem_oxidation_redox
// - chem_bonding_geometry

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 7. chem_ph_acids ─────────────────────────────────────────
const CONJUGATE_PAIRS: Array<{
   acid: string;
   base: string;
   acidName: string;
   trapsAcid: string[];
   trapsBase: string[];
   tier: ProceduralTier;
}> = [
   { acid: "HCl", base: "Cl-", acidName: "hydrochloric acid", trapsAcid: ["H2Cl+", "Cl2", "HClO"], trapsBase: ["H2Cl+", "ClO-", "OH-"], tier: 1 },
   { acid: "NH4+", base: "NH3", acidName: "ammonium ion", trapsAcid: ["NH2-", "N2H4", "NO3-"], trapsBase: ["NH2-", "N2", "H3O+"], tier: 2 },
   { acid: "H2O", base: "OH-", acidName: "water", trapsAcid: ["H3O+", "O2-", "H2O2"], trapsBase: ["H3O+", "O2-", "H2O2"], tier: 1 },
   { acid: "H3O+", base: "H2O", acidName: "hydronium ion", trapsAcid: ["H2O2", "OH-", "H+"], trapsBase: ["OH-", "O2-", "H2O2"], tier: 2 },
   { acid: "H2SO4", base: "HSO4-", acidName: "sulfuric acid", trapsAcid: ["SO4^2-", "H2SO3", "H3SO4+"], trapsBase: ["SO4^2-", "SO3^2-", "H2SO3"], tier: 3 },
   { acid: "HSO4-", base: "SO4^2-", acidName: "hydrogen sulfate ion", trapsAcid: ["H2SO4", "HSO3-", "SO3^2-"], trapsBase: ["H2SO4", "SO3^2-", "HSO3-"], tier: 3 },
   { acid: "H2CO3", base: "HCO3-", acidName: "carbonic acid", trapsAcid: ["CO3^2-", "CO2", "HCO2-"], trapsBase: ["CO3^2-", "CO2", "OH-"], tier: 3 },
   { acid: "HCO3-", base: "CO3^2-", acidName: "bicarbonate ion", trapsAcid: ["H2CO3", "CO2", "H2O"], trapsBase: ["H2CO3", "CO2", "OH-"], tier: 3 },
   { acid: "CH3COOH", base: "CH3COO-", acidName: "acetic acid", trapsAcid: ["CH3CO+", "CH3OH", "HCOOH"], trapsBase: ["CH3OH", "CH3COOH2+", "HCOO-"], tier: 4 },
   { acid: "H2PO4-", base: "HPO4^2-", acidName: "dihydrogen phosphate", trapsAcid: ["H3PO4", "PO4^3-", "HPO3^2-"], trapsBase: ["PO4^3-", "H3PO4", "H3PO3"], tier: 5 },
];

export const chemPhAcidsSpec: ArchetypeSpec<"chem_ph_acids"> = {
   id: "chem_ph_acids",
   weight: 1.0,
   generate(tier, rng) {
      const roll = rng();

      if (roll < 0.34) {
         // Exact integer pH from [H+] = 10^-n
         const ph = pick(tier <= 2 ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 8, 9, 10, 11, 12], rng);
         const poh = 14 - ph;
         const ans = String(ph);
         const distractors = seededShuffle(
            [poh, ph + 1, ph - 1, ph + 2, 7, ph * 2].filter((v) => v >= 0 && v <= 14 && v !== ph),
            rng,
         ).map(String);
         const choices = finalizeChoices(ans, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `At 25°C, an aqueous solution has $[\\text{H}^+] = 10^{-${ph}}\\text{ M}$. What is its pH?`,
            choices,
            answer: ans,
            explanation: `$\\text{pH} = -\\log_{10}[\\text{H}^+] = -\\log_{10}(10^{-${ph}}) = ${ph}$.`,
            conceptKey: `chem_ph_hplus_${ph}`,
         };
      }

      if (roll < 0.62 && tier >= 2) {
         // Killer trap: pH from [OH-] = 10^-n (trap returns pOH instead of 14 - pOH!)
         const poh = pick([1, 2, 3, 4, 5, 6], rng);
         const ph = 14 - poh;
         const ans = String(ph);
         const distractors = seededShuffle(
            [poh, ph - 1, ph + 1, 7, Math.max(1, poh + 2)].filter(
               (v) => v >= 0 && v <= 14 && v !== ph,
            ),
            rng,
         ).map(String);
         const choices = finalizeChoices(ans, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `At 25°C, a basic solution has $[\\text{OH}^-] = 10^{-${poh}}\\text{ M}$. What is its pH?`,
            choices,
            answer: ans,
            explanation: `$\\text{pOH} = ${poh}$, and at 25°C $\\text{pH} + \\text{pOH} = 14$, so $\\text{pH} = 14 - ${poh} = ${ph}$.`,
            conceptKey: `chem_ph_oh_${poh}`,
         };
      }

      if (roll < 0.84) {
         // Conjugate acid-base pair
         const eligible = CONJUGATE_PAIRS.filter((p) => p.tier <= tier + 1);
         const pair = pick(eligible.length ? eligible : CONJUGATE_PAIRS, rng);
         const askBase = rng() < 0.55;
         if (askBase) {
            const choices = finalizeChoices(pair.base, pair.trapsBase, rng);
            if (!choices) return null;
            return {
               prompt: `What is the conjugate base of ${pair.acid} (${pair.acidName})?`,
               choices,
               answer: pair.base,
               explanation: `Removing one proton ($\\text{H}^+$) from ${pair.acid} yields its conjugate base ${pair.base}.`,
               conceptKey: `chem_conj_base_${pair.acid}`,
            };
         }
         const choices = finalizeChoices(pair.acid, pair.trapsAcid, rng);
         if (!choices) return null;
         return {
            prompt: `What is the conjugate acid of ${pair.base}?`,
            choices,
            answer: pair.acid,
            explanation: `Adding one proton ($\\text{H}^+$) to ${pair.base} forms its conjugate acid ${pair.acid}.`,
            conceptKey: `chem_conj_acid_${pair.base}`,
         };
      }

      // Indicators, pH log factor, and strong/weak acid classification
      const acidFacts = [
         {
            prompt: "What color does phenolphthalein indicator turn in a strongly basic (alkaline) solution?",
            answer: "Pink / Magenta",
            distractors: ["Colorless", "Yellow", "Bright Blue"],
            explanation: "Phenolphthalein is colorless in acidic/neutral solutions and turns pink/magenta above pH ~8.2.",
            key: "chem_ind_phenolphthalein",
         },
         {
            prompt: "A solution of pH 2 has how many times higher $[\\text{H}^+]$ concentration than a solution of pH 5?",
            answer: "1,000 times higher",
            distractors: ["3 times higher", "30 times higher", "100 times higher"],
            explanation: "Each pH unit is a 10× factor, so a difference of 3 units equals $10^3 = 1,000\\times$.",
            key: "chem_ph_log_1000x",
         },
         {
            prompt: "Which of the following is classified as a weak acid in water?",
            answer: "CH3COOH (Acetic acid)",
            distractors: ["HCl (Hydrochloric acid)", "HNO3 (Nitric acid)", "H2SO4 (Sulfuric acid)"],
            explanation: "Acetic acid only partially ionizes in water, whereas HCl, HNO₃, and H₂SO₄ are strong acids.",
            key: "chem_weak_acid_acetic",
         },
         {
            prompt: "What color does damp blue litmus paper turn when dipped into an acidic solution?",
            answer: "Red",
            distractors: ["Green", "Yellow", "Colorless"],
            explanation: "Acids turn blue litmus red; bases turn red litmus blue.",
            key: "chem_litmus_acid",
         },
         {
            prompt: "A substance like water (H2O) or Al(OH)3 that can act as either an acid or a base is called:",
            answer: "Amphoteric",
            distractors: ["Isotonic", "Anhydrous", "Allotropic"],
            explanation: "Amphoteric species can both donate and accept protons depending on their reaction partner.",
            key: "chem_amphoteric",
         },
         {
            prompt: "If you dilute a strong acid of pH 2 by a factor of 10 with pure water, what is the new pH?",
            answer: "3",
            distractors: ["1", "20", "0.2"],
            explanation: "Diluting $[\\text{H}^+]$ tenfold lowers it from $10^{-2}$ to $10^{-3}\\text{ M}$, raising pH from 2 to 3.",
            key: "chem_ph_dilute_10x",
         },
      ];
      const item = pick(acidFacts, rng);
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

// ── 8. chem_oxidation_redox ──────────────────────────────────
interface OxStateEntry {
   formula: string;
   targetElem: string;
   targetName: string;
   state: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}

const OXIDATION_ENTRIES: OxStateEntry[] = [
   { formula: "H2O", targetElem: "O", targetName: "oxygen", state: "-2", traps: ["+2", "-1", "0"], tier: 1, note: "Each H is +1, so 2(+1) + O = 0 ⇒ O = −2." },
   { formula: "CO2", targetElem: "C", targetName: "carbon", state: "+4", traps: ["+2", "-4", "+6"], tier: 1, note: "Two O atoms contribute −4, balancing C at +4." },
   { formula: "CH4", targetElem: "C", targetName: "carbon", state: "-4", traps: ["+4", "-2", "0"], tier: 1, note: "Four H atoms (+1 each) sum to +4, so C is −4." },
   { formula: "NH3", targetElem: "N", targetName: "nitrogen", state: "-3", traps: ["+3", "-1", "+5"], tier: 1, note: "Three H atoms (+1 each) give +3, so N is −3." },
   { formula: "SO2", targetElem: "S", targetName: "sulfur", state: "+4", traps: ["+2", "+6", "-2"], tier: 1, note: "Two O atoms (−2 each = −4) balance S at +4." },
   { formula: "Fe2O3", targetElem: "Fe", targetName: "iron", state: "+3", traps: ["+2", "+6", "-3"], tier: 2, note: "2(Fe) + 3(−2) = 0 ⇒ 2Fe = +6 ⇒ Fe = +3." },
   { formula: "H2SO4", targetElem: "S", targetName: "sulfur", state: "+6", traps: ["+4", "+8", "-2"], tier: 2, note: "2(+1) + S + 4(−2) = 0 ⇒ S = +6." },
   { formula: "HNO3", targetElem: "N", targetName: "nitrogen", state: "+5", traps: ["+3", "+6", "-3"], tier: 2, note: "(+1) + N + 3(−2) = 0 ⇒ N = +5." },
   { formula: "KMnO4", targetElem: "Mn", targetName: "manganese", state: "+7", traps: ["+4", "+6", "+8"], tier: 3, note: "K (+1) + Mn + 4(−2) = 0 ⇒ Mn = +7." },
   { formula: "Cr2O7^2-", targetElem: "Cr", targetName: "chromium", state: "+6", traps: ["+7", "+3", "+12"], tier: 3, note: "2(Cr) + 7(−2) = −2 ⇒ 2Cr = +12 ⇒ Cr = +6." },
   { formula: "NO3-", targetElem: "N", targetName: "nitrogen", state: "+5", traps: ["+6", "+3", "-3"], tier: 2, note: "N + 3(−2) = −1 ⇒ N = +5." },
   { formula: "SO4^2-", targetElem: "S", targetName: "sulfur", state: "+6", traps: ["+8", "+4", "-2"], tier: 2, note: "S + 4(−2) = −2 ⇒ S = +6." },
   { formula: "ClO4-", targetElem: "Cl", targetName: "chlorine", state: "+7", traps: ["+8", "+5", "-1"], tier: 4, note: "Cl + 4(−2) = −1 ⇒ Cl = +7." },
   { formula: "ClO-", targetElem: "Cl", targetName: "chlorine", state: "+1", traps: ["-1", "+2", "+3"], tier: 3, note: "Cl + (−2) = −1 ⇒ Cl = +1 (hypochlorite ion)." },
   { formula: "H2O2", targetElem: "O", targetName: "oxygen", state: "-1", traps: ["-2", "+1", "0"], tier: 3, note: "Peroxide exception: 2(+1) + 2(O) = 0 ⇒ O = −1." },
   { formula: "NaH", targetElem: "H", targetName: "hydrogen", state: "-1", traps: ["+1", "0", "-2"], tier: 4, note: "In metal hydrides, Group 1 Na is +1, forcing H to be −1." },
   { formula: "OF2", targetElem: "O", targetName: "oxygen", state: "+2", traps: ["-2", "-1", "+1"], tier: 5, note: "Fluorine is more electronegative than O and is always −1, so O = +2." },
   { formula: "S2O3^2-", targetElem: "S", targetName: "sulfur", state: "+2", traps: ["+4", "+6", "-2"], tier: 5, note: "Thiosulfate: 2(S) + 3(−2) = −2 ⇒ 2S = +4 ⇒ average S = +2." },
   { formula: "PO4^3-", targetElem: "P", targetName: "phosphorus", state: "+5", traps: ["+3", "+8", "-3"], tier: 3, note: "P + 4(−2) = −3 ⇒ P = +5." },
   { formula: "CO3^2-", targetElem: "C", targetName: "carbon", state: "+4", traps: ["+6", "+2", "-4"], tier: 2, note: "C + 3(−2) = −2 ⇒ C = +4." },
];

export const chemOxidationRedoxSpec: ArchetypeSpec<"chem_oxidation_redox"> = {
   id: "chem_oxidation_redox",
   weight: 0.95,
   generate(tier, rng) {
      if (rng() < 0.72) {
         const eligible = OXIDATION_ENTRIES.filter(
            (e) => e.tier <= tier + 1 && e.tier >= Math.max(1, tier - 2),
         );
         const item = pick(eligible.length ? eligible : OXIDATION_ENTRIES, rng);
         const choices = finalizeChoices(item.state, item.traps, rng);
         if (!choices) return null;
         return {
            prompt: `What is the oxidation number of ${item.targetName} (${item.targetElem}) in ${item.formula}?`,
            choices,
            answer: item.state,
            explanation: item.note,
            conceptKey: `chem_ox_${item.formula}_${item.targetElem}`,
         };
      }

      const redoxConcepts = [
         {
            prompt: "In the mnemonic OIL RIG for redox reactions, oxidation is defined as:",
            answer: "Loss of electrons (increase in oxidation number)",
            distractors: [
               "Gain of electrons (decrease in oxidation number)",
               "Gain of protons in the nucleus",
               "Loss of neutrons during decay",
            ],
            explanation: "OIL RIG: Oxidation Is Loss of electrons; Reduction Is Gain of electrons.",
            key: "chem_redox_oilrig",
         },
         {
            prompt: "In an electrochemical cell, oxidation ALWAYS takes place at which electrode?",
            answer: "The anode",
            distractors: ["The cathode", "The salt bridge", "Both electrodes equally"],
            explanation: "AN OX / RED CAT: Oxidation occurs at the anode; reduction occurs at the cathode.",
            key: "chem_redox_anode",
         },
         {
            prompt: "In the reaction Zn + Cu2+ → Zn2+ + Cu, which species acts as the reducing agent?",
            answer: "Zn",
            distractors: ["Cu2+", "Zn2+", "Cu"],
            explanation: "Zn loses 2 electrons (is oxidized) and reduces Cu²⁺ to Cu, so Zn is the reducing agent.",
            key: "chem_redox_zn_cu",
         },
         {
            prompt: "What is the oxidation number of any pure uncombined element such as O2 or Fe(s)?",
            answer: "0",
            distractors: ["+1", "-1", "Equal to its group number"],
            explanation: "Atoms in their elemental form have zero net electron transfer, so their oxidation state is 0.",
            key: "chem_redox_element_zero",
         },
         {
            prompt: "When Fe2+ becomes Fe3+, the iron ion has been:",
            answer: "Oxidized (lost 1 electron)",
            distractors: ["Reduced (gained 1 electron)", "Neutralized", "Isomerized"],
            explanation: "Increasing oxidation state from +2 to +3 means losing an electron → oxidation.",
            key: "chem_redox_fe2_fe3",
         },
      ];
      const item = pick(redoxConcepts, rng);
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

// ── 9. chem_bonding_geometry ─────────────────────────────────
interface VseprEntry {
   formula: string;
   name: string;
   shape: string;
   angle: string;
   hybrid: string;
   shapeTraps: string[];
   angleTraps: string[];
   tier: ProceduralTier;
   note: string;
}

const VSEPR_ENTRIES: VseprEntry[] = [
   { formula: "CO2", name: "carbon dioxide", shape: "Linear", angle: "180°", hybrid: "sp", shapeTraps: ["Bent", "Trigonal planar", "Tetrahedral"], angleTraps: ["120°", "109.5°", "104.5°"], tier: 1, note: "CO₂ has 2 bonding domains and 0 lone pairs on C → linear (180°, sp)." },
   { formula: "CH4", name: "methane", shape: "Tetrahedral", angle: "109.5°", hybrid: "sp³", shapeTraps: ["Square planar", "Trigonal pyramidal", "Trigonal planar"], angleTraps: ["90°", "120°", "107°"], tier: 1, note: "CH₄ has 4 equivalent C–H bonds and 0 lone pairs → tetrahedral (109.5°, sp³)." },
   { formula: "H2O", name: "water", shape: "Bent (V-shaped)", angle: "104.5°", hybrid: "sp³", shapeTraps: ["Linear", "Trigonal planar", "Tetrahedral"], angleTraps: ["180°", "109.5°", "120°"], tier: 1, note: "Two lone pairs on O compress the H–O–H bond from 109.5° down to 104.5°." },
   { formula: "NH3", name: "ammonia", shape: "Trigonal pyramidal", angle: "107°", hybrid: "sp³", shapeTraps: ["Trigonal planar", "Tetrahedral", "T-shaped"], angleTraps: ["120°", "109.5°", "90°"], tier: 2, note: "One lone pair on N pushes the three N–H bonds into a trigonal pyramid (~107°)." },
   { formula: "BF3", name: "boron trifluoride", shape: "Trigonal planar", angle: "120°", hybrid: "sp²", shapeTraps: ["Trigonal pyramidal", "Tetrahedral", "T-shaped"], angleTraps: ["109.5°", "107°", "90°"], tier: 2, note: "BF₃ has 3 bonding pairs and 0 lone pairs on B → flat trigonal planar (120°, sp²)." },
   { formula: "SF6", name: "sulfur hexafluoride", shape: "Octahedral", angle: "90°", hybrid: "sp³d²", shapeTraps: ["Hexagonal planar", "Trigonal bipyramidal", "Tetrahedral"], angleTraps: ["60°", "120°", "109.5°"], tier: 3, note: "Six bonding pairs and 0 lone pairs around S form a symmetric octahedron (90°)." },
   { formula: "PCl5", name: "phosphorus pentachloride", shape: "Trigonal bipyramidal", angle: "90° and 120°", hybrid: "sp³d", shapeTraps: ["Square pyramidal", "Octahedral", "Pentagonal planar"], angleTraps: ["109.5° only", "72° only", "180° only"], tier: 4, note: "Five bonding pairs form 3 equatorial (120°) and 2 axial (90°) bonds." },
   { formula: "XeF4", name: "xenon tetrafluoride", shape: "Square planar", angle: "90°", hybrid: "sp³d²", shapeTraps: ["Tetrahedral", "Seesaw", "Trigonal pyramidal"], angleTraps: ["109.5°", "120°", "104.5°"], tier: 5, note: "XeF₄ has 4 bonds + 2 opposite axial lone pairs on an octahedral skeleton → square planar." },
   { formula: "SF4", name: "sulfur tetrafluoride", shape: "Seesaw", angle: "<90° and <120°", hybrid: "sp³d", shapeTraps: ["Tetrahedral", "Square planar", "Trigonal pyramidal"], angleTraps: ["109.5°", "90° only", "180°"], tier: 5, note: "Four bonding pairs and 1 equatorial lone pair yield a seesaw geometry." },
];

export const chemBondingGeometrySpec: ArchetypeSpec<"chem_bonding_geometry"> = {
   id: "chem_bonding_geometry",
   weight: 1.0,
   generate(tier, rng) {
      const roll = rng();

      if (roll < 0.45) {
         const eligible = VSEPR_ENTRIES.filter((v) => v.tier <= tier + 1);
         const item = pick(eligible.length ? eligible : VSEPR_ENTRIES, rng);
         const choices = finalizeChoices(item.shape, item.shapeTraps, rng);
         if (!choices) return null;
         return {
            prompt: `According to VSEPR theory, what is the molecular geometry of ${item.formula} (${item.name})?`,
            choices,
            answer: item.shape,
            explanation: item.note,
            conceptKey: `chem_vsepr_shape_${item.formula}`,
         };
      }

      if (roll < 0.72) {
         const eligible = VSEPR_ENTRIES.filter((v) => v.tier <= Math.min(tier + 1, 3));
         const item = pick(eligible.length ? eligible : VSEPR_ENTRIES.slice(0, 6), rng);
         if (rng() < 0.55) {
            const choices = finalizeChoices(item.angle, item.angleTraps, rng);
            if (!choices) return null;
            return {
               prompt: `What is the approximate bond angle in a molecule of ${item.formula} (${item.name})?`,
               choices,
               answer: item.angle,
               explanation: item.note,
               conceptKey: `chem_vsepr_angle_${item.formula}`,
            };
         }
         const hybrids = ["sp", "sp²", "sp³", "sp³d", "sp³d²"].filter((h) => h !== item.hybrid);
         const choices = finalizeChoices(item.hybrid, seededShuffle(hybrids, rng), rng);
         if (!choices) return null;
         return {
            prompt: `What is the orbital hybridization of the central atom in ${item.formula}?`,
            choices,
            answer: item.hybrid,
            explanation: item.note,
            conceptKey: `chem_hybrid_${item.formula}`,
         };
      }

      // Bond types, sigma/pi counts, intermolecular forces
      const bondBank = [
         {
            prompt: "A carbon–carbon triple bond ($\\text{C}\\equiv\\text{C}$) consists of:",
            answer: "1 sigma (σ) bond and 2 pi (π) bonds",
            distractors: [
               "3 sigma (σ) bonds",
               "2 sigma (σ) bonds and 1 pi (π) bond",
               "3 pi (π) bonds",
            ],
            explanation: "Every covalent bond starts with 1 head-on σ bond; each extra bond in a double/triple bond is a π bond.",
            key: "chem_triple_sigma_pi",
         },
         {
            prompt: "Hydrogen bonding occurs when hydrogen is covalently bonded to which three elements?",
            answer: "N, O, or F",
            distractors: ["C, S, or Cl", "Na, K, or Li", "P, S, or Br"],
            explanation: "Only Nitrogen, Oxygen, and Fluorine are small and electronegative enough to form strong H-bonds.",
            key: "chem_hbond_nof",
         },
         {
            prompt: "Which type of chemical bond holds solid NaCl (table salt) crystals together?",
            answer: "Ionic bond",
            distractors: ["Nonpolar covalent bond", "Metallic bond", "Hydrogen bond"],
            explanation: "Na transfers an electron to Cl, forming an electrostatic lattice of Na⁺ and Cl⁻ ions.",
            key: "chem_bond_nacl",
         },
         {
            prompt: "Which intermolecular force is the ONLY attraction present between nonpolar CH4 molecules?",
            answer: "London dispersion forces",
            distractors: ["Hydrogen bonding", "Ion–dipole forces", "Permanent dipole–dipole forces"],
            explanation: "Nonpolar molecules rely on temporary induced dipoles (London dispersion forces).",
            key: "chem_imf_ch4",
         },
         {
            prompt: "Why does H2O have a much higher boiling point (100°C) than H2S (−60°C)?",
            answer: "Water forms strong intermolecular hydrogen bonds",
            distractors: [
               "Water has a higher molar mass",
               "Water is an ionic compound",
               "H2S has stronger covalent triple bonds",
            ],
            explanation: "O is highly electronegative and forms extensive H-bonds between H₂O molecules, whereas S does not.",
            key: "chem_h2o_vs_h2s_bp",
         },
         {
            prompt: "Which molecule is NONPOLAR overall despite containing polar covalent bonds?",
            answer: "CO2",
            distractors: ["H2O", "NH3", "HCl"],
            explanation: "In linear CO₂, the two opposite C=O bond dipoles cancel symmetrically to zero net dipole.",
            key: "chem_nonpolar_co2",
         },
      ];
      const item = pick(bondBank, rng);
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
