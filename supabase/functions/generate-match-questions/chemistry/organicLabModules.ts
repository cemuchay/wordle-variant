// Chemistry Pillar 4: Polyatomic Formulas, Organic Groups & Reactions/Lab Craft
// - chem_polyatomic_formulas
// - chem_organic_groups
// - chem_reactions_lab

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 10. chem_polyatomic_formulas ─────────────────────────────
interface FormulaItem {
   formula: string;
   name: string;
   formulaTraps: string[];
   nameTraps: string[];
   tier: ProceduralTier;
   note: string;
}

const FORMULA_ITEMS: FormulaItem[] = [
   { formula: "NaCl", name: "Sodium chloride", formulaTraps: ["NaCl2", "Na2Cl", "NaClO"], nameTraps: ["Sodium chlorate", "Sodium chlorite", "Sodium hypochlorite"], tier: 1, note: "Na⁺ (+1) and Cl⁻ (−1) combine 1:1 to give NaCl." },
   { formula: "CaCO3", name: "Calcium carbonate", formulaTraps: ["Ca2CO3", "Ca(CO3)2", "CaCO2"], nameTraps: ["Calcium carbide", "Calcium bicarbonate", "Calcium oxalate"], tier: 1, note: "Ca²⁺ and CO₃²⁻ balance 1:1 in chalk/limestone (CaCO₃)." },
   { formula: "NaHCO3", name: "Sodium bicarbonate", formulaTraps: ["Na2CO3", "NaCO3", "Na(HCO3)2"], nameTraps: ["Sodium carbonate", "Sodium hydroxide", "Sodium formate"], tier: 1, note: "Baking soda is Na⁺ + HCO₃⁻ → NaHCO₃ (sodium hydrogen carbonate)." },
   { formula: "SO4^2-", name: "Sulfate ion", formulaTraps: ["SO3^2-", "S2-", "HSO4-"], nameTraps: ["Sulfite ion", "Sulfide ion", "Thiosulfate ion"], tier: 1, note: "Sulfate is SO₄²⁻ (4 oxygens); sulfite is SO₃²⁻ (3 oxygens)." },
   { formula: "NO3-", name: "Nitrate ion", formulaTraps: ["NO2-", "N3-", "NH4+"], nameTraps: ["Nitrite ion", "Nitride ion", "Ammonium ion"], tier: 1, note: "Nitrate is NO₃⁻; nitrite has one fewer oxygen (NO₂⁻)." },
   { formula: "NH4+", name: "Ammonium ion", formulaTraps: ["NH3", "NH2-", "NO3-"], nameTraps: ["Ammonia", "Amide ion", "Nitrate ion"], tier: 1, note: "Ammonium is the positively charged NH₄⁺ cation; NH₃ is neutral ammonia." },
   { formula: "Ca(OH)2", name: "Calcium hydroxide", formulaTraps: ["CaOH", "Ca2OH", "CaO2H"], nameTraps: ["Calcium oxide", "Calcium hydride", "Calcium peroxide"], tier: 2, note: "Ca²⁺ requires two OH⁻ ions → Ca(OH)₂ (slaked lime)." },
   { formula: "Na2SO4", name: "Sodium sulfate", formulaTraps: ["NaSO4", "Na2SO3", "Na(SO4)2"], nameTraps: ["Sodium sulfite", "Sodium sulfide", "Sodium bisulfate"], tier: 2, note: "Two Na⁺ ions balance one SO₄²⁻ ion → Na₂SO₄." },
   { formula: "PO4^3-", name: "Phosphate ion", formulaTraps: ["PO3^3-", "PO4^2-", "P3-"], nameTraps: ["Phosphite ion", "Phosphide ion", "Pyrophosphate ion"], tier: 2, note: "Phosphate carries a 3− charge: PO₄³⁻." },
   { formula: "Fe(NO3)3", name: "Iron(III) nitrate", formulaTraps: ["FeNO3", "Fe3NO3", "Fe(NO2)3"], nameTraps: ["Iron(II) nitrate", "Iron(III) nitrite", "Iron(III) nitride"], tier: 3, note: "Fe³⁺ balances three NO₃⁻ ions → Fe(NO₃)₃." },
   { formula: "Al2(SO4)3", name: "Aluminium sulfate", formulaTraps: ["AlSO4", "Al3(SO4)2", "Al2SO4"], nameTraps: ["Aluminium sulfite", "Aluminium sulfide", "Alum hydrate"], tier: 3, note: "Cross-over charges of Al³⁺ and SO₄²⁻ → Al₂(SO₄)₃." },
   { formula: "(NH4)2CO3", name: "Ammonium carbonate", formulaTraps: ["NH4CO3", "NH4(CO3)2", "(NH3)2CO3"], nameTraps: ["Ammonium bicarbonate", "Ammonium carbamate", "Ammonia carbonate"], tier: 3, note: "Two NH₄⁺ cations balance one CO₃²⁻ anion → (NH₄)₂CO₃." },
   { formula: "MnO4-", name: "Permanganate ion", formulaTraps: ["MnO4^2-", "MnO2", "Mn2O7"], nameTraps: ["Manganate ion", "Manganese(IV) oxide", "Chromate ion"], tier: 3, note: "Permanganate is the deep purple MnO₄⁻ ion (Mn in +7 state)." },
   { formula: "Cr2O7^2-", name: "Dichromate ion", formulaTraps: ["CrO4^2-", "Cr2O3", "CrO7^2-"], nameTraps: ["Chromate ion", "Chromium(III) oxide", "Perchromate ion"], tier: 4, note: "Dichromate is bright orange Cr₂O₇²⁻; chromate is yellow CrO₄²⁻." },
   { formula: "Mg3N2", name: "Magnesium nitride", formulaTraps: ["MgN", "Mg2N3", "Mg(NO3)2"], nameTraps: ["Magnesium nitrate", "Magnesium nitrite", "Magnesium azide"], tier: 4, note: "Mg²⁺ and N³⁻ balance in a 3:2 ratio → Mg₃N₂." },
   { formula: "NaClO", name: "Sodium hypochlorite", formulaTraps: ["NaClO3", "NaClO4", "NaCl"], nameTraps: ["Sodium chlorate", "Sodium perchlorate", "Sodium chlorite"], tier: 4, note: "Household bleach contains NaClO (hypochlorite, ClO⁻)." },
   { formula: "Ca3(PO4)2", name: "Calcium phosphate", formulaTraps: ["CaPO4", "Ca2(PO4)3", "Ca3P2"], nameTraps: ["Calcium phosphide", "Calcium phosphite", "Calcium pyrophosphate"], tier: 5, note: "Three Ca²⁺ (+6) balance two PO₄³⁻ (−6) → Ca₃(PO₄)₂." },
   { formula: "S2O3^2-", name: "Thiosulfate ion", formulaTraps: ["SO4^2-", "SO3^2-", "S2O7^2-"], nameTraps: ["Sulfate ion", "Persulfate ion", "Disulfide ion"], tier: 5, note: "Thiosulfate replaces one O of sulfate with S: S₂O₃²⁻." },
];

export const chemPolyatomicFormulasSpec: ArchetypeSpec<"chem_polyatomic_formulas"> = {
   id: "chem_polyatomic_formulas",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = FORMULA_ITEMS.filter(
         (f) => f.tier <= tier + 1 && f.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : FORMULA_ITEMS, rng);

      if (rng() < 0.52) {
         const choices = finalizeChoices(item.formula, item.formulaTraps, rng);
         if (!choices) return null;
         return {
            prompt: `What is the correct chemical formula for ${item.name}?`,
            choices,
            answer: item.formula,
            explanation: item.note,
            conceptKey: `chem_form_to_sym_${item.formula}`,
         };
      }

      const choices = finalizeChoices(item.name, item.nameTraps, rng);
      if (!choices) return null;
      return {
         prompt: `What is the IUPAC / standard name for ${item.formula}?`,
         choices,
         answer: item.name,
         explanation: item.note,
         conceptKey: `chem_sym_to_name_poly_${item.formula}`,
      };
   },
};

// ── 11. chem_organic_groups ──────────────────────────────────
const ALKANE_PREFIXES = [
   "",
   "Meth",
   "Eth",
   "Prop",
   "But",
   "Pent",
   "Hex",
   "Hept",
   "Oct",
   "Non",
   "Dec",
];

interface FunctionalGroupEntry {
   groupFormula: string;
   className: string;
   example: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}

const FUNCTIONAL_GROUPS: FunctionalGroupEntry[] = [
   { groupFormula: "–OH", className: "Alcohol", example: "ethanol (C2H5OH)", traps: ["Aldehyde", "Carboxylic acid", "Ether"], tier: 1, note: "A hydroxyl (–OH) bonded to saturated carbon defines an alcohol." },
   { groupFormula: "–COOH", className: "Carboxylic acid", example: "ethanoic acid (CH3COOH)", traps: ["Ester", "Ketone", "Alcohol"], tier: 1, note: "Carboxylic acids contain the carboxyl group –COOH." },
   { groupFormula: "–NH2", className: "Amine", example: "methylamine (CH3NH2)", traps: ["Amide", "Nitrile", "Nitro compound"], tier: 2, note: "An amino group (–NH₂) bonded to carbon defines a primary amine." },
   { groupFormula: "–CHO", className: "Aldehyde", example: "ethanal (CH3CHO)", traps: ["Ketone", "Alcohol", "Ester"], tier: 2, note: "An aldehyde has a terminal carbonyl (C=O) bonded to at least one H: –CHO." },
   { groupFormula: "R–CO–R'", className: "Ketone", example: "propanone / acetone (CH3COCH3)", traps: ["Aldehyde", "Ether", "Ester"], tier: 2, note: "A ketone places its carbonyl (C=O) between two carbon groups." },
   { groupFormula: "R–COO–R'", className: "Ester", example: "ethyl ethanoate (fruity aroma)", traps: ["Ether", "Carboxylic acid", "Ketone"], tier: 3, note: "Esters (–COO–) form from carboxylic acid + alcohol and give fruits their scents." },
   { groupFormula: "R–O–R'", className: "Ether", example: "diethyl ether", traps: ["Ester", "Ketone", "Alcohol"], tier: 3, note: "An ether links two carbon chains through a single oxygen bridge (R–O–R')." },
   { groupFormula: "–CONH2", className: "Amide", example: "ethanamide (peptide bond family)", traps: ["Amine", "Nitrile", "Ester"], tier: 4, note: "Amides combine a carbonyl with nitrogen (–CONH₂) — the linkage in proteins." },
   { groupFormula: "–C≡N", className: "Nitrile", example: "acetonitrile (CH3CN)", traps: ["Amine", "Amide", "Alkyne"], tier: 5, note: "Nitriles feature a carbon–nitrogen triple bond (–C≡N)." },
];

export const chemOrganicGroupsSpec: ArchetypeSpec<"chem_organic_groups"> = {
   id: "chem_organic_groups",
   weight: 0.95,
   generate(tier, rng) {
      const roll = rng();

      if (roll < 0.44) {
         // Procedural Alkane / Alkene / Alkyne molecular formula!
         const seriesIdx = tier === 1 ? 0 : Math.floor(rng() * 3); // 0: alkane, 1: alkene, 2: alkyne
         const minN = seriesIdx === 0 ? 1 : 2;
         const maxN = tier <= 2 ? 6 : 10;
         const n = Math.floor(rng() * (maxN - minN + 1)) + minN;
         const prefix = ALKANE_PREFIXES[n];
         const suffix = seriesIdx === 0 ? "ane" : seriesIdx === 1 ? "ene" : "yne";
         const hCount = seriesIdx === 0 ? 2 * n + 2 : seriesIdx === 1 ? 2 * n : 2 * n - 2;
         const name = `${prefix}${suffix}`;
         const formula = n === 1 ? `CH${hCount}` : `C${n}H${hCount}`;

         const trapHs = seededShuffle(
            [2 * n + 2, 2 * n, 2 * n - 2, 2 * n + 4, Math.max(2, hCount - 2), hCount + 1].filter(
               (h) => h >= 2 && h !== hCount,
            ),
            rng,
         );
         const distractors = trapHs.map((h) => (n === 1 ? `CH${h}` : `C${n}H${h}`));
         const choices = finalizeChoices(formula, distractors, rng);
         if (!choices) return null;
         const rule =
            seriesIdx === 0
               ? "Alkanes follow $C_nH_{2n+2}$"
               : seriesIdx === 1
                 ? "Alkenes follow $C_nH_{2n}$"
                 : "Alkynes follow $C_nH_{2n-2}$";
         return {
            prompt: `What is the molecular formula of ${name.toLowerCase()}?`,
            choices,
            answer: formula,
            explanation: `${prefix}- means ${n} carbon${n === 1 ? "" : "s"}. ${rule}, giving ${formula}.`,
            conceptKey: `chem_org_hc_${name.toLowerCase()}`,
         };
      }

      if (roll < 0.82) {
         const eligible = FUNCTIONAL_GROUPS.filter((g) => g.tier <= tier + 1);
         const fg = pick(eligible.length ? eligible : FUNCTIONAL_GROUPS, rng);
         const choices = finalizeChoices(fg.className, fg.traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which organic functional group is characterized by ${fg.groupFormula} (as in ${fg.example})?`,
            choices,
            answer: fg.className,
            explanation: fg.note,
            conceptKey: `chem_org_fg_${fg.className.toLowerCase()}`,
         };
      }

      // Organic concepts (benzene, isomers, polymers, bromine test)
      const orgConcepts = [
         {
            prompt: "What is the molecular formula of benzene, the classic aromatic ring?",
            answer: "C6H6",
            distractors: ["C6H12", "C6H14", "C5H5"],
            explanation: "Benzene has 6 carbons in a delocalized aromatic ring with 1 H per carbon: C₆H₆.",
            key: "chem_org_benzene",
         },
         {
            prompt: "Which reagent decolorizes rapidly from orange-brown to colorless to test for a C=C alkene double bond?",
            answer: "Bromine water (Br2(aq))",
            distractors: ["Limewater (Ca(OH)2)", "Litmus solution", "Dilute HCl"],
            explanation: "Alkenes undergo electrophilic addition across the C=C bond, rapidly decolorizing bromine water.",
            key: "chem_org_bromine_test",
         },
         {
            prompt: "Compounds with the exact same molecular formula but different structural arrangements are called:",
            answer: "Isomers",
            distractors: ["Isotopes", "Allotropes", "Polymers"],
            explanation: "Isomers share a molecular formula (e.g., butane & 2-methylpropane, both C₄H₁₀) but differ in structure.",
            key: "chem_org_isomers",
         },
         {
            prompt: "Carboxylic acid + Alcohol (with acid catalyst) reacts to form water and which organic product?",
            answer: "An ester",
            distractors: ["An alkane", "An ether", "An amine"],
            explanation: "Fischer esterification combines R–COOH + R'–OH ⇌ R–COOR' (ester) + H₂O.",
            key: "chem_org_esterification",
         },
      ];
      const item = pick(orgConcepts, rng);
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

// ── 12. chem_reactions_lab ───────────────────────────────────
export const chemReactionsLabSpec: ArchetypeSpec<"chem_reactions_lab"> = {
   id: "chem_reactions_lab",
   weight: 0.95,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "How do you classify the reaction HCl + NaOH → NaCl + H2O?",
            answer: "Neutralization",
            distractors: ["Combustion", "Decomposition", "Synthesis"],
            explanation: "An acid (HCl) plus a base (NaOH) producing a salt and water is a neutralization reaction.",
            key: "chem_rxn_neutralization",
         },
         {
            tier: 1,
            prompt: "Which gas turns clear limewater (Ca(OH)2) milky white when bubbled through it?",
            answer: "CO2 (Carbon dioxide)",
            distractors: ["O2 (Oxygen)", "H2 (Hydrogen)", "N2 (Nitrogen)"],
            explanation: "CO₂ reacts with Ca(OH)₂ to precipitate insoluble white CaCO₃.",
            key: "chem_lab_co2_limewater",
         },
         {
            tier: 1,
            prompt: "A lighted wooden splint produces a loud 'squeaky pop' in the presence of which gas?",
            answer: "H2 (Hydrogen)",
            distractors: ["O2 (Oxygen)", "CO2 (Carbon dioxide)", "Cl2 (Chlorine)"],
            explanation: "Hydrogen rapidly combusts with air when ignited, creating the classic squeaky pop.",
            key: "chem_lab_h2_pop",
         },
         {
            tier: 1,
            prompt: "Which gas relights a glowing (smoldering) wooden splint?",
            answer: "O2 (Oxygen)",
            distractors: ["H2 (Hydrogen)", "CO2 (Carbon dioxide)", "NH3 (Ammonia)"],
            explanation: "High oxygen concentration accelerates combustion, reigniting a glowing splint.",
            key: "chem_lab_o2_splint",
         },
         {
            tier: 2,
            prompt: "What characteristic flame test color is produced by Sodium ions (Na+)?",
            answer: "Bright golden-yellow",
            distractors: ["Lilac / violet", "Blue-green", "Apple-green"],
            explanation: "Sodium's iconic 589 nm emission doublet produces an intense golden-yellow flame.",
            key: "chem_flame_na",
         },
         {
            tier: 2,
            prompt: "What flame test color identifies Copper(II) ions (Cu2+)?",
            answer: "Blue-green",
            distractors: ["Golden-yellow", "Crimson red", "Lilac"],
            explanation: "Copper salts emit vibrant blue-green light in a Bunsen flame.",
            key: "chem_flame_cu",
         },
         {
            tier: 2,
            prompt: "What flame test color identifies Potassium ions (K+)?",
            answer: "Lilac / pale violet",
            distractors: ["Golden-yellow", "Brick-red", "Blue-green"],
            explanation: "Potassium salts give a distinctive lilac flame (often viewed through cobalt-blue glass).",
            key: "chem_flame_k",
         },
         {
            tier: 2,
            prompt: "A chemical reaction with $\\Delta H < 0$ is:",
            answer: "Exothermic (releases heat to surroundings)",
            distractors: [
               "Endothermic (absorbs heat from surroundings)",
               "At zero activation energy",
               "Non-spontaneous at all temperatures",
            ],
            explanation: "Negative enthalpy change ($\\Delta H < 0$) means products have lower enthalpy and heat is released.",
            key: "chem_thermo_exo",
         },
         {
            tier: 2,
            prompt: "How is Zn + CuSO4 → ZnSO4 + Cu classified?",
            answer: "Single displacement",
            distractors: ["Double displacement", "Decomposition", "Neutralization"],
            explanation: "More reactive zinc displaces copper from its aqueous sulfate salt.",
            key: "chem_rxn_single_disp",
         },
         {
            tier: 3,
            prompt: "How does adding a catalyst affect a reversible reaction already at equilibrium?",
            answer: "It speeds up forward and reverse rates equally (no shift in position)",
            distractors: [
               "It shifts equilibrium toward products",
               "It increases the equilibrium constant K",
               "It makes ΔH more negative",
            ],
            explanation: "Catalysts lower activation energy for both directions equally; equilibrium is reached faster without changing K.",
            key: "chem_cat_equil_trap",
         },
         {
            tier: 3,
            prompt: "In the Haber process N2(g) + 3H2(g) ⇌ 2NH3(g), increasing pressure shifts equilibrium:",
            answer: "Right (toward NH3, fewer gas moles)",
            distractors: [
               "Left (toward N2 and H2)",
               "No shift at all",
               "Only if temperature increases",
            ],
            explanation: "Le Chatelier's principle: higher pressure favors the side with fewer gas moles (4 mol → 2 mol).",
            key: "chem_lechat_haber_p",
         },
         {
            tier: 3,
            prompt: "Mixing aqueous AgNO3 and NaCl forms a white solid AgCl. This is a:",
            answer: "Precipitation reaction",
            distractors: ["Combustion reaction", "Decomposition reaction", "Sublimation"],
            explanation: "Two soluble ionic solutions exchange ions to form an insoluble solid precipitate (AgCl).",
            key: "chem_rxn_precip_agcl",
         },
         {
            tier: 4,
            prompt: "Which gas bleaches damp blue litmus paper white after briefly turning it red?",
            answer: "Cl2 (Chlorine)",
            distractors: ["NH3 (Ammonia)", "H2S (Hydrogen sulfide)", "CO2 (Carbon dioxide)"],
            explanation: "Chlorine dissolves to form HCl (turns litmus red) and HOCl (bleaches it white).",
            key: "chem_lab_cl2_bleach",
         },
         {
            tier: 4,
            prompt: "In the Gibbs free energy equation $\\Delta G = \\Delta H - T\\Delta S$, a reaction is spontaneous when:",
            answer: "$\\Delta G < 0$",
            distractors: ["$\\Delta G > 0$", "$\\Delta G = 0$", "$\\Delta H > 0$ always"],
            explanation: "At constant T and P, a negative Gibbs free energy change ($\\Delta G < 0$) indicates spontaneity.",
            key: "chem_gibbs_spont",
         },
         {
            tier: 5,
            prompt: "For an exothermic equilibrium ($\\Delta H < 0$), raising the temperature shifts the equilibrium:",
            answer: "Left (toward reactants) and decreases K",
            distractors: [
               "Right (toward products) and increases K",
               "Right while keeping K constant",
               "Left while keeping K constant",
            ],
            explanation: "Treating heat as a product, adding heat shifts an exothermic equilibrium left and lowers K.",
            key: "chem_lechat_exo_temp",
         },
         {
            tier: 5,
            prompt: "Which flame test color identifies Barium ions (Ba2+)?",
            answer: "Pale apple-green",
            distractors: ["Crimson red", "Lilac", "Golden-yellow"],
            explanation: "Barium salts emit a characteristic pale apple-green flame.",
            key: "chem_flame_ba",
         },
      ];
      const eligible = bank.filter(
         (b) => b.tier <= tier + 1 && b.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : bank, rng);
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
