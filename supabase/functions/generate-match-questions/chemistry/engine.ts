// Pure-TS 12-Archetype Procedural Chemistry Match Director
// Shared between Supabase Edge Functions and client offline fallback.

import {
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
} from "../shared/matchDirector.ts";
import {
   chemAtomicStructureSpec,
   chemPeriodicTrendsSpec,
   chemSymbolElementSpec,
} from "./elementsModules.ts";
import {
   chemBalancingSpec,
   chemGasMoleLawsSpec,
   chemMolarMassSpec,
} from "./stoichModules.ts";
import {
   chemBondingGeometrySpec,
   chemOxidationRedoxSpec,
   chemPhAcidsSpec,
} from "./acidsRedoxBondingModules.ts";
import {
   chemOrganicGroupsSpec,
   chemPolyatomicFormulasSpec,
   chemReactionsLabSpec,
} from "./organicLabModules.ts";

export type ChemistryArchetype =
   | "chem_symbol_element"
   | "chem_atomic_structure"
   | "chem_periodic_trends"
   | "chem_molar_mass"
   | "chem_balancing"
   | "chem_gas_mole_laws"
   | "chem_ph_acids"
   | "chem_oxidation_redox"
   | "chem_bonding_geometry"
   | "chem_polyatomic_formulas"
   | "chem_organic_groups"
   | "chem_reactions_lab";

export const CHEMISTRY_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<ChemistryArchetype>> = [
   chemSymbolElementSpec,
   chemAtomicStructureSpec,
   chemPeriodicTrendsSpec,
   chemMolarMassSpec,
   chemBalancingSpec,
   chemGasMoleLawsSpec,
   chemPhAcidsSpec,
   chemOxidationRedoxSpec,
   chemBondingGeometrySpec,
   chemPolyatomicFormulasSpec,
   chemOrganicGroupsSpec,
   chemReactionsLabSpec,
];

export type ChemistryQuestion = ProceduralQuestion<ChemistryArchetype>;

export function generateProceduralChemistryRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): ChemistryQuestion {
   return runMatchDirectorRound(CHEMISTRY_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateChemistryMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ChemistryQuestion[] {
   return runMatchDirectorMatch(seed, count, CHEMISTRY_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
   });
}
