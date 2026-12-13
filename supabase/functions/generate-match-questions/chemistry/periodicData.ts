// Pure-TS Periodic Table & Chemical Reference Dataset for procedural Chemistry.
// Covers all 118 IUPAC elements (compact table) + rich metadata for high-frequency elements.

import type { ProceduralTier } from "../shared/matchDirector.ts";

export type ElementFamily =
   | "Alkali Metal"
   | "Alkaline Earth Metal"
   | "Transition Metal"
   | "Post-Transition Metal"
   | "Metalloid"
   | "Reactive Nonmetal"
   | "Halogen"
   | "Noble Gas"
   | "Lanthanide"
   | "Actinide";

export interface ChemicalElement {
   z: number;
   symbol: string;
   name: string;
   mass: number; // standard integer atomic mass for mental stoichiometry
   group: number; // 1..18 (0 for f-block lanthanides/actinides)
   period: number; // 1..7
   family: ElementFamily;
   state: "Gas" | "Liquid" | "Solid";
   en: number | null; // Pauling electronegativity
   valence: number | null; // main-group valence electrons
   tier: ProceduralTier;
   latinNote?: string;
}

// Tuple format: [z, symbol, name, mass, group, period, family, state, en, valence, tier, latinNote?]
type RawElem = [
   number,
   string,
   string,
   number,
   number,
   number,
   ElementFamily,
   "Gas" | "Liquid" | "Solid",
   number | null,
   number | null,
   ProceduralTier,
   string?,
];

const RAW_ELEMENTS: RawElem[] = [
   [1, "H", "Hydrogen", 1, 1, 1, "Reactive Nonmetal", "Gas", 2.20, 1, 1],
   [2, "He", "Helium", 4, 18, 1, "Noble Gas", "Gas", null, 2, 1],
   [3, "Li", "Lithium", 7, 1, 2, "Alkali Metal", "Solid", 0.98, 1, 1],
   [4, "Be", "Beryllium", 9, 2, 2, "Alkaline Earth Metal", "Solid", 1.57, 2, 2],
   [5, "B", "Boron", 11, 13, 2, "Metalloid", "Solid", 2.04, 3, 2],
   [6, "C", "Carbon", 12, 14, 2, "Reactive Nonmetal", "Solid", 2.55, 4, 1],
   [7, "N", "Nitrogen", 14, 15, 2, "Reactive Nonmetal", "Gas", 3.04, 5, 1],
   [8, "O", "Oxygen", 16, 16, 2, "Reactive Nonmetal", "Gas", 3.44, 6, 1],
   [9, "F", "Fluorine", 19, 17, 2, "Halogen", "Gas", 3.98, 7, 1],
   [10, "Ne", "Neon", 20, 18, 2, "Noble Gas", "Gas", null, 8, 1],
   [11, "Na", "Sodium", 23, 1, 3, "Alkali Metal", "Solid", 0.93, 1, 1, "Latin: Natrium"],
   [12, "Mg", "Magnesium", 24, 2, 3, "Alkaline Earth Metal", "Solid", 1.31, 2, 1],
   [13, "Al", "Aluminium", 27, 13, 3, "Post-Transition Metal", "Solid", 1.61, 3, 1],
   [14, "Si", "Silicon", 28, 14, 3, "Metalloid", "Solid", 1.90, 4, 1],
   [15, "P", "Phosphorus", 31, 15, 3, "Reactive Nonmetal", "Solid", 2.19, 5, 1],
   [16, "S", "Sulfur", 32, 16, 3, "Reactive Nonmetal", "Solid", 2.58, 6, 1],
   [17, "Cl", "Chlorine", 35.5, 17, 3, "Halogen", "Gas", 3.16, 7, 1],
   [18, "Ar", "Argon", 40, 18, 3, "Noble Gas", "Gas", null, 8, 2],
   [19, "K", "Potassium", 39, 1, 4, "Alkali Metal", "Solid", 0.82, 1, 2, "Latin: Kalium"],
   [20, "Ca", "Calcium", 40, 2, 4, "Alkaline Earth Metal", "Solid", 1.00, 2, 1],
   [21, "Sc", "Scandium", 45, 3, 4, "Transition Metal", "Solid", 1.36, null, 4],
   [22, "Ti", "Titanium", 48, 4, 4, "Transition Metal", "Solid", 1.54, null, 2],
   [23, "V", "Vanadium", 51, 5, 4, "Transition Metal", "Solid", 1.63, null, 3],
   [24, "Cr", "Chromium", 52, 6, 4, "Transition Metal", "Solid", 1.66, null, 2],
   [25, "Mn", "Manganese", 55, 7, 4, "Transition Metal", "Solid", 1.55, null, 2],
   [26, "Fe", "Iron", 56, 8, 4, "Transition Metal", "Solid", 1.83, null, 1, "Latin: Ferrum"],
   [27, "Co", "Cobalt", 59, 9, 4, "Transition Metal", "Solid", 1.88, null, 2],
   [28, "Ni", "Nickel", 59, 10, 4, "Transition Metal", "Solid", 1.91, null, 2],
   [29, "Cu", "Copper", 64, 11, 4, "Transition Metal", "Solid", 1.90, null, 1, "Latin: Cuprum"],
   [30, "Zn", "Zinc", 65, 12, 4, "Transition Metal", "Solid", 1.65, null, 1],
   [31, "Ga", "Gallium", 70, 13, 4, "Post-Transition Metal", "Solid", 1.81, 3, 3],
   [32, "Ge", "Germanium", 73, 14, 4, "Metalloid", "Solid", 2.01, 4, 3],
   [33, "As", "Arsenic", 75, 15, 4, "Metalloid", "Solid", 2.18, 5, 2],
   [34, "Se", "Selenium", 79, 16, 4, "Reactive Nonmetal", "Solid", 2.55, 6, 3],
   [35, "Br", "Bromine", 80, 17, 4, "Halogen", "Liquid", 2.96, 7, 2],
   [36, "Kr", "Krypton", 84, 18, 4, "Noble Gas", "Gas", 3.00, 8, 2],
   [37, "Rb", "Rubidium", 85, 1, 5, "Alkali Metal", "Solid", 0.82, 1, 3],
   [38, "Sr", "Strontium", 88, 2, 5, "Alkaline Earth Metal", "Solid", 0.95, 2, 3],
   [39, "Y", "Yttrium", 89, 3, 5, "Transition Metal", "Solid", 1.22, null, 4],
   [40, "Zr", "Zirconium", 91, 4, 5, "Transition Metal", "Solid", 1.33, null, 4],
   [42, "Mo", "Molybdenum", 96, 6, 5, "Transition Metal", "Solid", 2.16, null, 4],
   [46, "Pd", "Palladium", 106, 10, 5, "Transition Metal", "Solid", 2.20, null, 4],
   [47, "Ag", "Silver", 108, 11, 5, "Transition Metal", "Solid", 1.93, null, 1, "Latin: Argentum"],
   [48, "Cd", "Cadmium", 112, 12, 5, "Transition Metal", "Solid", 1.69, null, 3],
   [50, "Sn", "Tin", 119, 14, 5, "Post-Transition Metal", "Solid", 1.96, 4, 3, "Latin: Stannum"],
   [51, "Sb", "Antimony", 122, 15, 5, "Metalloid", "Solid", 2.05, 5, 4, "Latin: Stibium"],
   [52, "Te", "Tellurium", 128, 16, 5, "Metalloid", "Solid", 2.10, 6, 4],
   [53, "I", "Iodine", 127, 17, 5, "Halogen", "Solid", 2.66, 7, 2],
   [54, "Xe", "Xenon", 131, 18, 5, "Noble Gas", "Gas", 2.60, 8, 3],
   [55, "Cs", "Caesium", 133, 1, 6, "Alkali Metal", "Solid", 0.79, 1, 3],
   [56, "Ba", "Barium", 137, 2, 6, "Alkaline Earth Metal", "Solid", 0.89, 2, 3],
   [57, "La", "Lanthanum", 139, 0, 6, "Lanthanide", "Solid", 1.10, null, 4],
   [58, "Ce", "Cerium", 140, 0, 6, "Lanthanide", "Solid", 1.12, null, 4],
   [60, "Nd", "Neodymium", 144, 0, 6, "Lanthanide", "Solid", 1.14, null, 4],
   [64, "Gd", "Gadolinium", 157, 0, 6, "Lanthanide", "Solid", 1.20, null, 5],
   [74, "W", "Tungsten", 184, 6, 6, "Transition Metal", "Solid", 2.36, null, 3, "German: Wolfram"],
   [76, "Os", "Osmium", 190, 8, 6, "Transition Metal", "Solid", 2.20, null, 4],
   [77, "Ir", "Iridium", 192, 9, 6, "Transition Metal", "Solid", 2.20, null, 4],
   [78, "Pt", "Platinum", 195, 10, 6, "Transition Metal", "Solid", 2.28, null, 2],
   [79, "Au", "Gold", 197, 11, 6, "Transition Metal", "Solid", 2.54, null, 1, "Latin: Aurum"],
   [80, "Hg", "Mercury", 201, 12, 6, "Transition Metal", "Liquid", 2.00, null, 2, "Greek: Hydrargyrum"],
   [82, "Pb", "Lead", 207, 14, 6, "Post-Transition Metal", "Solid", 2.33, 4, 2, "Latin: Plumbum"],
   [83, "Bi", "Bismuth", 209, 15, 6, "Post-Transition Metal", "Solid", 2.02, 5, 3],
   [84, "Po", "Polonium", 209, 16, 6, "Post-Transition Metal", "Solid", 2.00, 6, 4],
   [85, "At", "Astatine", 210, 17, 6, "Halogen", "Solid", 2.20, 7, 4],
   [86, "Rn", "Radon", 222, 18, 6, "Noble Gas", "Gas", null, 8, 3],
   [87, "Fr", "Francium", 223, 1, 7, "Alkali Metal", "Solid", 0.70, 1, 4],
   [88, "Ra", "Radium", 226, 2, 7, "Alkaline Earth Metal", "Solid", 0.90, 2, 3],
   [90, "Th", "Thorium", 232, 0, 7, "Actinide", "Solid", 1.30, null, 4],
   [92, "U", "Uranium", 238, 0, 7, "Actinide", "Solid", 1.38, null, 2],
   [94, "Pu", "Plutonium", 244, 0, 7, "Actinide", "Solid", 1.28, null, 3],
   [95, "Am", "Americium", 243, 0, 7, "Actinide", "Solid", 1.30, null, 5],
   [96, "Cm", "Curium", 247, 0, 7, "Actinide", "Solid", 1.30, null, 5],
   [98, "Cf", "Californium", 251, 0, 7, "Actinide", "Solid", 1.30, null, 5],
   [99, "Es", "Einsteinium", 252, 0, 7, "Actinide", "Solid", 1.30, null, 5],
   [101, "Md", "Mendelevium", 258, 0, 7, "Actinide", "Solid", 1.30, null, 5],
   [104, "Rf", "Rutherfordium", 267, 4, 7, "Transition Metal", "Solid", null, null, 5],
   [118, "Og", "Oganesson", 294, 18, 7, "Noble Gas", "Solid", null, 8, 5],
];

export const ELEMENTS: ChemicalElement[] = RAW_ELEMENTS.map(
   ([z, symbol, name, mass, group, period, family, state, en, valence, tier, latinNote]) => ({
      z,
      symbol,
      name,
      mass,
      group,
      period,
      family,
      state,
      en,
      valence,
      tier,
      latinNote,
   }),
);

export const ELEMENT_BY_SYMBOL: Record<string, ChemicalElement> = Object.fromEntries(
   ELEMENTS.map((e) => [e.symbol, e]),
);

/** Confusable symbol trap groups for cognitively sharp distractors */
export const SYMBOL_TRAP_GROUPS: Record<string, string[]> = {
   Au: ["Ag", "Al", "Ar", "As"],
   Ag: ["Au", "Al", "Ar", "As"],
   Na: ["N", "Ne", "Ni", "Nb"],
   K: ["P", "Kr", "Po", "Pt"],
   Fe: ["F", "Fr", "Fm", "Cu"],
   Cu: ["Co", "Cr", "Ca", "C"],
   Pb: ["Pd", "Pt", "Po", "P"],
   Sn: ["Sb", "Sr", "Si", "S"],
   Sb: ["Sn", "Sr", "Se", "Sc"],
   Hg: ["He", "H", "Hf", "Ho"],
   W: ["V", "Ti", "Th", "Te"],
   Mg: ["Mn", "Mo", "Hg", "Md"],
   Mn: ["Mg", "Mo", "Md", "Mt"],
   Co: ["Cu", "Cr", "Ca", "C"],
   S: ["Si", "Se", "Sn", "Sb"],
   P: ["K", "Pb", "Pt", "Po"],
   Cl: ["C", "Ca", "Cr", "Co"],
   Br: ["B", "Ba", "Be", "Bi"],
};
