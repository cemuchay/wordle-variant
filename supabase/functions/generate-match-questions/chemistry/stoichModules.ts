// Chemistry Pillar 2: Stoichiometry, Balancing & Gas/Mole Laws (3 procedural archetypes)
// - chem_molar_mass
// - chem_balancing
// - chem_gas_mole_laws

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 4. chem_molar_mass ───────────────────────────────────────
interface MolarCompound {
   formula: string;
   name: string;
   mass: number;
   trapSubscript: number; // forgetting a subscript multiplier
   hint: string;
   tier: ProceduralTier;
   pctElem?: { name: string; pct: number };
}

const MOLAR_COMPOUNDS: MolarCompound[] = [
   { formula: "H2O", name: "water", mass: 18, trapSubscript: 17, hint: "2(1) + 16 = 18 g/mol", tier: 1 },
   { formula: "CO2", name: "carbon dioxide", mass: 44, trapSubscript: 28, hint: "12 + 2(16) = 44 g/mol", tier: 1 },
   { formula: "CH4", name: "methane", mass: 16, trapSubscript: 13, hint: "12 + 4(1) = 16 g/mol", tier: 1, pctElem: { name: "Carbon", pct: 75 } },
   { formula: "NH3", name: "ammonia", mass: 17, trapSubscript: 15, hint: "14 + 3(1) = 17 g/mol", tier: 1 },
   { formula: "NaOH", name: "sodium hydroxide", mass: 40, trapSubscript: 39, hint: "23 + 16 + 1 = 40 g/mol", tier: 1, pctElem: { name: "Oxygen", pct: 40 } },
   { formula: "O2", name: "oxygen gas", mass: 32, trapSubscript: 16, hint: "2 × 16 = 32 g/mol", tier: 1 },
   { formula: "CO", name: "carbon monoxide", mass: 28, trapSubscript: 44, hint: "12 + 16 = 28 g/mol", tier: 1 },
   { formula: "H2O2", name: "hydrogen peroxide", mass: 34, trapSubscript: 18, hint: "2(1) + 2(16) = 34 g/mol", tier: 2 },
   { formula: "SO2", name: "sulfur dioxide", mass: 64, trapSubscript: 48, hint: "32 + 2(16) = 64 g/mol", tier: 2, pctElem: { name: "Sulfur", pct: 50 } },
   { formula: "SO3", name: "sulfur trioxide", mass: 80, trapSubscript: 48, hint: "32 + 3(16) = 80 g/mol", tier: 2, pctElem: { name: "Sulfur", pct: 40 } },
   { formula: "CaCO3", name: "calcium carbonate", mass: 100, trapSubscript: 68, hint: "40 + 12 + 3(16) = 100 g/mol", tier: 2, pctElem: { name: "Calcium", pct: 40 } },
   { formula: "H2SO4", name: "sulfuric acid", mass: 98, trapSubscript: 50, hint: "2(1) + 32 + 4(16) = 98 g/mol", tier: 2 },
   { formula: "MgO", name: "magnesium oxide", mass: 40, trapSubscript: 32, hint: "24 + 16 = 40 g/mol", tier: 2, pctElem: { name: "Magnesium", pct: 60 } },
   { formula: "HNO3", name: "nitric acid", mass: 63, trapSubscript: 31, hint: "1 + 14 + 3(16) = 63 g/mol", tier: 3 },
   { formula: "Ca(OH)2", name: "calcium hydroxide", mass: 74, trapSubscript: 57, hint: "40 + 2(16 + 1) = 74 g/mol", tier: 3 },
   { formula: "Na2CO3", name: "sodium carbonate", mass: 106, trapSubscript: 83, hint: "2(23) + 12 + 3(16) = 106 g/mol", tier: 3 },
   { formula: "C2H5OH", name: "ethanol", mass: 46, trapSubscript: 41, hint: "2(12) + 6(1) + 16 = 46 g/mol", tier: 3 },
   { formula: "CH3COOH", name: "acetic acid", mass: 60, trapSubscript: 44, hint: "2(12) + 4(1) + 2(16) = 60 g/mol", tier: 3, pctElem: { name: "Carbon", pct: 40 } },
   { formula: "NaHCO3", name: "sodium bicarbonate", mass: 84, trapSubscript: 52, hint: "23 + 1 + 12 + 3(16) = 84 g/mol", tier: 4 },
   { formula: "Fe2O3", name: "iron(III) oxide", mass: 160, trapSubscript: 72, hint: "2(56) + 3(16) = 160 g/mol", tier: 4, pctElem: { name: "Iron", pct: 70 } },
   { formula: "C6H12O6", name: "glucose", mass: 180, trapSubscript: 168, hint: "6(12) + 12(1) + 6(16) = 180 g/mol", tier: 4, pctElem: { name: "Carbon", pct: 40 } },
   { formula: "Na2SO4", name: "sodium sulfate", mass: 142, trapSubscript: 119, hint: "2(23) + 32 + 4(16) = 142 g/mol", tier: 4 },
   { formula: "Al2O3", name: "aluminium oxide", mass: 102, trapSubscript: 43, hint: "2(27) + 3(16) = 102 g/mol", tier: 4 },
   { formula: "MgSO4", name: "magnesium sulfate", mass: 120, trapSubscript: 72, hint: "24 + 32 + 4(16) = 120 g/mol", tier: 5 },
   { formula: "KMnO4", name: "potassium permanganate", mass: 158, trapSubscript: 110, hint: "39 + 55 + 4(16) = 158 g/mol", tier: 5 },
];

export const chemMolarMassSpec: ArchetypeSpec<"chem_molar_mass"> = {
   id: "chem_molar_mass",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = MOLAR_COMPOUNDS.filter(
         (c) => c.tier <= tier + 1 && c.tier >= Math.max(1, tier - 2),
      );
      const comp = pick(eligible.length ? eligible : MOLAR_COMPOUNDS, rng);
      const roll = rng();

      if (roll < 0.48) {
         // Direct molar mass calculation
         const ans = `${comp.mass} g/mol`;
         const deltas = seededShuffle([comp.trapSubscript, comp.mass + 2, comp.mass - 2, comp.mass + 16, Math.max(4, comp.mass - 16), comp.mass + 8], rng);
         const distractors = deltas.filter((v) => v > 0 && v !== comp.mass).map((v) => `${v} g/mol`);
         const choices = finalizeChoices(ans, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `What is the molar mass of ${comp.formula} (${comp.name})?`,
            choices,
            answer: ans,
            explanation: `${comp.formula}: ${comp.hint}.`,
            conceptKey: `chem_mm_${comp.formula}`,
         };
      }

      if (roll < 0.82) {
         // Mass <-> Moles conversion with clean mental arithmetic
         const molesPool = tier <= 2 ? [2, 3, 4, 5] : [0.5, 1.5, 2, 2.5, 3, 4];
         const moles = pick(molesPool, rng);
         const grams = Math.round(moles * comp.mass * 10) / 10;
         if (rng() < 0.5) {
            // Find moles from grams
            const ans = `${moles} mol`;
            const dNums = seededShuffle(
               [moles * 2, moles / 2, moles + 1, moles + 2, Math.max(0.25, moles - 0.5)],
               rng,
            )
               .map((v) => Math.round(v * 100) / 100)
               .filter((v) => v > 0 && v !== moles)
               .map((v) => `${v} mol`);
            const choices = finalizeChoices(ans, dNums, rng);
            if (!choices) return null;
            return {
               prompt: `How many moles are in ${grams} g of ${comp.formula} (M = ${comp.mass} g/mol)?`,
               choices,
               answer: ans,
               explanation: `n = m / M = ${grams} / ${comp.mass} = ${moles} mol.`,
               conceptKey: `chem_g_to_mol_${comp.formula}_${moles}`,
            };
         }
         // Find grams from moles
         const ans = `${grams} g`;
         const dNums = seededShuffle(
            [grams + comp.mass, Math.max(2, grams - comp.mass / 2), grams * 2, Math.round(grams / 2)],
            rng,
         )
            .filter((v) => v > 0 && v !== grams)
            .map((v) => `${v} g`);
         const choices = finalizeChoices(ans, dNums, rng);
         if (!choices) return null;
         return {
            prompt: `What is the mass of ${moles} mol of ${comp.formula} (M = ${comp.mass} g/mol)?`,
            choices,
            answer: ans,
            explanation: `m = n × M = ${moles} × ${comp.mass} = ${grams} g.`,
            conceptKey: `chem_mol_to_g_${comp.formula}_${moles}`,
         };
      }

      // Percent composition by mass
      const pctPool = MOLAR_COMPOUNDS.filter((c) => c.pctElem && c.tier <= tier + 1);
      const item = pick(pctPool.length ? pctPool : MOLAR_COMPOUNDS.filter((c) => c.pctElem), rng);
      const pct = item.pctElem!.pct;
      const ans = `${pct}%`;
      const distractors = seededShuffle([100 - pct, pct + 10, pct - 10, Math.round(pct / 2), pct + 15], rng)
         .filter((v) => v > 0 && v < 100 && v !== pct)
         .map((v) => `${v}%`);
      const choices = finalizeChoices(ans, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `What is the percentage by mass of ${item.pctElem!.name} in ${item.formula} (M = ${item.mass} g/mol)?`,
         choices,
         answer: ans,
         explanation: `${item.pctElem!.name} makes up ${pct}% of the ${item.mass} g/mol total mass of ${item.formula}.`,
         conceptKey: `chem_pct_${item.formula}_${item.pctElem!.name}`,
      };
   },
};

// ── 5. chem_balancing ────────────────────────────────────────
interface BalancedReaction {
   id: string;
   displayMasked: string;
   targetSpecies: string;
   targetCoeff: number;
   sumCoeffs: number;
   balancedFull: string;
   tier: ProceduralTier;
   note: string;
   ratioAsk?: {
      givenMol: number;
      givenFormula: string;
      askFormula: string;
      answerMol: number;
   };
}

const BALANCED_REACTIONS: BalancedReaction[] = [
   { id: "water_syn", displayMasked: "? H2 + O2 → 2 H2O", targetSpecies: "H2", targetCoeff: 2, sumCoeffs: 5, balancedFull: "2H2 + O2 → 2H2O", tier: 1, note: "2 H₂ supplies 4 H atoms to balance 2 H₂O.", ratioAsk: { givenMol: 4, givenFormula: "H2", askFormula: "H2O", answerMol: 4 } },
   { id: "nacl_syn", displayMasked: "2 Na + Cl2 → ? NaCl", targetSpecies: "NaCl", targetCoeff: 2, sumCoeffs: 5, balancedFull: "2Na + Cl2 → 2NaCl", tier: 1, note: "Cl₂ has 2 chlorine atoms, requiring 2 NaCl and 2 Na." },
   { id: "mgo_syn", displayMasked: "? Mg + O2 → 2 MgO", targetSpecies: "Mg", targetCoeff: 2, sumCoeffs: 5, balancedFull: "2Mg + O2 → 2MgO", tier: 1, note: "O₂ balances with 2 MgO, which needs 2 Mg atoms." },
   { id: "ch4_comb", displayMasked: "CH4 + ? O2 → CO2 + 2 H2O", targetSpecies: "O2", targetCoeff: 2, sumCoeffs: 6, balancedFull: "CH4 + 2O2 → CO2 + 2H2O", tier: 1, note: "Products have 2 + 2 = 4 O atoms, so 2 O₂ are needed.", ratioAsk: { givenMol: 3, givenFormula: "CH4", askFormula: "H2O", answerMol: 6 } },
   { id: "haber", displayMasked: "N2 + ? H2 → 2 NH3", targetSpecies: "H2", targetCoeff: 3, sumCoeffs: 6, balancedFull: "N2 + 3H2 → 2NH3", tier: 2, note: "2 NH₃ contains 6 H atoms, balanced by 3 H₂.", ratioAsk: { givenMol: 6, givenFormula: "H2", askFormula: "NH3", answerMol: 4 } },
   { id: "h2o2_decomp", displayMasked: "? H2O2 → 2 H2O + O2", targetSpecies: "H2O2", targetCoeff: 2, sumCoeffs: 5, balancedFull: "2H2O2 → 2H2O + O2", tier: 2, note: "2 H₂O₂ gives 4 H and 4 O atoms, matching 2 H₂O + O₂." },
   { id: "al2o3_syn", displayMasked: "? Al + 3 O2 → 2 Al2O3", targetSpecies: "Al", targetCoeff: 4, sumCoeffs: 9, balancedFull: "4Al + 3O2 → 2Al2O3", tier: 2, note: "2 Al₂O₃ contains 4 Al atoms and 6 O atoms (3 O₂)." },
   { id: "fe_rust", displayMasked: "4 Fe + ? O2 → 2 Fe2O3", targetSpecies: "O2", targetCoeff: 3, sumCoeffs: 9, balancedFull: "4Fe + 3O2 → 2Fe2O3", tier: 2, note: "2 Fe₂O₃ needs 6 O atoms, supplied by 3 O₂." },
   { id: "kclo3_decomp", displayMasked: "2 KClO3 → 2 KCl + ? O2", targetSpecies: "O2", targetCoeff: 3, sumCoeffs: 7, balancedFull: "2KClO3 → 2KCl + 3O2", tier: 3, note: "2 KClO₃ contains 6 O atoms, releasing 3 O₂." },
   { id: "c3h8_comb", displayMasked: "C3H8 + ? O2 → 3 CO2 + 4 H2O", targetSpecies: "O2", targetCoeff: 5, sumCoeffs: 13, balancedFull: "C3H8 + 5O2 → 3CO2 + 4H2O", tier: 3, note: "3 CO₂ (6 O) + 4 H₂O (4 O) = 10 O atoms → 5 O₂.", ratioAsk: { givenMol: 2, givenFormula: "C3H8", askFormula: "CO2", answerMol: 6 } },
   { id: "fe2o3_co", displayMasked: "Fe2O3 + ? CO → 2 Fe + 3 CO2", targetSpecies: "CO", targetCoeff: 3, sumCoeffs: 9, balancedFull: "Fe2O3 + 3CO → 2Fe + 3CO2", tier: 3, note: "3 CO carries 3 C atoms to match 3 CO₂ and balances all 6 O atoms." },
   { id: "hcl_ca", displayMasked: "CaCO3 + ? HCl → CaCl2 + H2O + CO2", targetSpecies: "HCl", targetCoeff: 2, sumCoeffs: 6, balancedFull: "CaCO3 + 2HCl → CaCl2 + H2O + CO2", tier: 3, note: "CaCl₂ and H₂O require 2 Cl and 2 H atoms → 2 HCl." },
   { id: "c2h6_comb", displayMasked: "2 C2H6 + ? O2 → 4 CO2 + 6 H2O", targetSpecies: "O2", targetCoeff: 7, sumCoeffs: 19, balancedFull: "2C2H6 + 7O2 → 4CO2 + 6H2O", tier: 4, note: "4 CO₂ (8 O) + 6 H₂O (6 O) = 14 O atoms → 7 O₂." },
   { id: "nh3_o2", displayMasked: "4 NH3 + ? O2 → 4 NO + 6 H2O", targetSpecies: "O2", targetCoeff: 5, sumCoeffs: 19, balancedFull: "4NH3 + 5O2 → 4NO + 6H2O", tier: 4, note: "4 NO (4 O) + 6 H₂O (6 O) = 10 O atoms → 5 O₂." },
   { id: "c4h10_comb", displayMasked: "2 C4H10 + ? O2 → 8 CO2 + 10 H2O", targetSpecies: "O2", targetCoeff: 13, sumCoeffs: 33, balancedFull: "2C4H10 + 13O2 → 8CO2 + 10H2O", tier: 5, note: "8 CO₂ (16 O) + 10 H₂O (10 O) = 26 O atoms → 13 O₂." },
   { id: "al_hcl", displayMasked: "2 Al + ? HCl → 2 AlCl3 + 3 H2", targetSpecies: "HCl", targetCoeff: 6, sumCoeffs: 13, balancedFull: "2Al + 6HCl → 2AlCl3 + 3H2", tier: 4, note: "2 AlCl₃ needs 6 Cl and 3 H₂ needs 6 H → 6 HCl." },
   { id: "p4_o2", displayMasked: "P4 + ? O2 → P4O10", targetSpecies: "O2", targetCoeff: 5, sumCoeffs: 7, balancedFull: "P4 + 5O2 → P4O10", tier: 3, note: "P₄O₁₀ has 10 oxygen atoms, supplied by 5 O₂." },
   { id: "photo", displayMasked: "6 CO2 + ? H2O → C6H12O6 + 6 O2", targetSpecies: "H2O", targetCoeff: 6, sumCoeffs: 19, balancedFull: "6CO2 + 6H2O → C6H12O6 + 6O2", tier: 2, note: "Glucose has 12 H atoms, supplied by 6 H₂O." },
];

export const chemBalancingSpec: ArchetypeSpec<"chem_balancing"> = {
   id: "chem_balancing",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = BALANCED_REACTIONS.filter(
         (r) => r.tier <= tier + 1 && r.tier >= Math.max(1, tier - 2),
      );
      const rxn = pick(eligible.length ? eligible : BALANCED_REACTIONS, rng);
      const roll = rng();

      if (roll < 0.65) {
         // Find missing coefficient
         const ans = String(rxn.targetCoeff);
         const dNums = seededShuffle(
            [
               rxn.targetCoeff + 1,
               rxn.targetCoeff - 1,
               rxn.targetCoeff + 2,
               rxn.targetCoeff * 2,
               Math.max(1, rxn.targetCoeff - 2),
            ],
            rng,
         )
            .filter((n) => n >= 1 && n !== rxn.targetCoeff)
            .map(String);
         const choices = finalizeChoices(ans, dNums, rng);
         if (!choices) return null;
         return {
            prompt: `Balance the equation — what coefficient replaces ?\n${rxn.displayMasked}`,
            choices,
            answer: ans,
            explanation: `${rxn.balancedFull}. ${rxn.note}`,
            conceptKey: `chem_bal_coeff_${rxn.id}`,
         };
      }

      if (rxn.ratioAsk && roll < 0.85) {
         const { givenMol, givenFormula, askFormula, answerMol } = rxn.ratioAsk;
         const ans = `${answerMol} mol`;
         const distractors = seededShuffle(
            [givenMol, answerMol * 2, Math.max(1, Math.round(answerMol / 2)), answerMol + 2, answerMol + 1],
            rng,
         )
            .filter((n) => n > 0 && n !== answerMol)
            .map((n) => `${n} mol`);
         const choices = finalizeChoices(ans, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `In ${rxn.balancedFull}, how many moles of ${askFormula} form from ${givenMol} mol of ${givenFormula} (excess other reactant)?`,
            choices,
            answer: ans,
            explanation: `Using the balanced molar ratio in ${rxn.balancedFull}, ${givenMol} mol ${givenFormula} produces ${answerMol} mol ${askFormula}.`,
            conceptKey: `chem_bal_ratio_${rxn.id}`,
         };
      }

      // Sum of smallest whole-number coefficients
      const ans = String(rxn.sumCoeffs);
      const distractors = seededShuffle(
         [rxn.sumCoeffs - 1, rxn.sumCoeffs + 1, rxn.sumCoeffs - 2, rxn.sumCoeffs + 2, rxn.sumCoeffs + 3],
         rng,
      )
         .filter((n) => n >= 3 && n !== rxn.sumCoeffs)
         .map(String);
      const choices = finalizeChoices(ans, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `When ${rxn.balancedFull.replace(/\b\d+(?=[A-Z])/g, "")} is balanced with smallest whole numbers, what is the sum of all coefficients?`,
         choices,
         answer: ans,
         explanation: `Balanced equation: ${rxn.balancedFull} (remember implied 1s). Sum = ${rxn.sumCoeffs}.`,
         conceptKey: `chem_bal_sum_${rxn.id}`,
      };
   },
};

// ── 6. chem_gas_mole_laws ────────────────────────────────────
export const chemGasMoleLawsSpec: ArchetypeSpec<"chem_gas_mole_laws"> = {
   id: "chem_gas_mole_laws",
   weight: 0.9,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Boyle's Law: P1 V1 = P2 V2 (clean exact integer products)
         const p1 = pick([2, 3, 4, 6], rng);
         const v1 = pick([4, 6, 8, 10, 12], rng);
         const factor = pick([2, 3, 4], rng);
         const p2 = p1 * factor;
         const v2 = (p1 * v1) / p2;
         if (!Number.isInteger(v2)) {
            // Double v1 cleanly so division is exact
            const v1Clean = v1 * factor;
            const v2Clean = v1;
            const ans = `${v2Clean} L`;
            const choices = finalizeChoices(
               ans,
               [`${v1Clean * factor} L`, `${v2Clean * 2} L`, `${v1Clean} L`, `${v2Clean + factor} L`],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `At constant temperature, a gas occupies ${v1Clean} L at ${p1} atm. What volume does it occupy at ${p2} atm?`,
               choices,
               answer: ans,
               explanation: `Boyle's Law ($P_1 V_1 = P_2 V_2$): pressure increases ${factor}×, so volume divides by ${factor} → ${v2Clean} L.`,
               conceptKey: `chem_boyle_${p1}_${v1Clean}_${p2}`,
            };
         }
         const ans = `${v2} L`;
         const choices = finalizeChoices(
            ans,
            [`${v1 * factor} L`, `${v2 * 2} L`, `${v1} L`, `${v2 + 2} L`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `At constant temperature, a gas occupies ${v1} L at ${p1} atm. What is its volume at ${p2} atm?`,
            choices,
            answer: ans,
            explanation: `Boyle's Law ($P_1 V_1 = P_2 V_2$): $V_2 = (${p1} × ${v1}) / ${p2} = ${v2}\\text{ L}$.`,
            conceptKey: `chem_boyle_${p1}_${v1}_${p2}`,
         };
      }

      if (mode === 1) {
         // Dilution M1 V1 = M2 V2
         const m1 = pick([2, 4, 6, 8, 10], rng);
         const v1 = pick([50, 100, 200, 250], rng);
         const scale = pick([2, 4, 5], rng);
         const v2 = v1 * scale;
         const m2 = Math.round((m1 / scale) * 100) / 100;
         const ans = `${m2} M`;
         const distractors = seededShuffle([m1 * scale, m2 * 2, m1 / 2, m2 + 1, m1], rng)
            .map((v) => Math.round(v * 100) / 100)
            .filter((v) => v > 0 && v !== m2)
            .map((v) => `${v} M`);
         const choices = finalizeChoices(ans, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `If ${v1} mL of a ${m1} M solution is diluted to a total volume of ${v2} mL, what is the new molarity?`,
            choices,
            answer: ans,
            explanation: `$M_1 V_1 = M_2 V_2 \\Rightarrow M_2 = (${m1} × ${v1}) / ${v2} = ${m2}\\text{ M}$.`,
            conceptKey: `chem_dilution_${m1}_${v1}_${v2}`,
         };
      }

      if (mode === 2) {
         // Molarity M = n / V
         const vols = [0.5, 1, 2, 4, 5];
         const vol = pick(vols, rng);
         const m = pick(tier <= 2 ? [1, 2, 3, 4] : [0.5, 1.5, 2, 2.5, 3, 4], rng);
         const moles = Math.round(m * vol * 100) / 100;
         const ans = `${m} M`;
         const distractors = seededShuffle([moles * vol, m * 2, m / 2, m + 1, moles + vol], rng)
            .map((v) => Math.round(v * 100) / 100)
            .filter((v) => v > 0 && v !== m)
            .map((v) => `${v} M`);
         const choices = finalizeChoices(ans, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `What is the molarity of a solution containing ${moles} mol of solute in ${vol} L of solution?`,
            choices,
            answer: ans,
            explanation: `Molarity $M = n / V = ${moles} / ${vol} = ${m}\\text{ M}$.`,
            conceptKey: `chem_molarity_${moles}_${vol}`,
         };
      }

      // Ideal gas proportional scaling / Avogadro / STP molar volume
      const gasFacts = [
         {
            prompt: "According to Charles's Law, if the Kelvin temperature of an ideal gas doubles at constant pressure, what happens to its volume?",
            answer: "It doubles",
            distractors: ["It halves", "It quadruples", "It stays constant"],
            explanation: "Charles's Law: $V \\propto T$ (in Kelvin) at constant pressure and moles.",
            key: "chem_charles_double",
         },
         {
            prompt: "At constant volume, if both the Kelvin temperature and moles of an ideal gas double, how does pressure change?",
            answer: "It quadruples (4×)",
            distractors: ["It doubles (2×)", "It stays the same", "It halves"],
            explanation: "From $PV = nRT$, doubling both $n$ and $T$ multiplies $P$ by $2 × 2 = 4$.",
            key: "chem_ideal_nt_quad",
         },
         {
            prompt: "Approximately how many molecules are in 0.5 mol of CO2 gas?",
            answer: "$3.01 × 10^{23}$",
            distractors: ["$6.02 × 10^{23}$", "$1.20 × 10^{24}$", "$3.01 × 10^{22}$"],
            explanation: "0.5 × Avogadro's number ($6.02 × 10^{23}$) = $3.01 × 10^{23}$ molecules.",
            key: "chem_avogadro_half",
         },
         {
            prompt: "At STP (1 mol ideal gas = 22.4 L), what volume do 2.5 moles of N2 occupy?",
            answer: "56.0 L",
            distractors: ["44.8 L", "22.4 L", "67.2 L"],
            explanation: "$2.5 × 22.4\\text{ L} = 56.0\\text{ L}$.",
            key: "chem_stp_2_5mol",
         },
         {
            prompt: "At constant temperature, if the volume of a sealed gas container is tripled, its pressure becomes:",
            answer: "One-third as large",
            distractors: ["Three times as large", "One-ninth as large", "Unchanged"],
            explanation: "Boyle's Law: $P$ is inversely proportional to $V$ at constant $T$ and $n$.",
            key: "chem_boyle_triple_v",
         },
      ];
      const item = pick(gasFacts, rng);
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
