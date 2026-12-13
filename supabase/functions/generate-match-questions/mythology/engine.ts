// Pure-TS 12-Archetype Procedural World Mythology Match Director
// Shared between Supabase Edge Functions and client offline fallback.

import {
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
} from "../shared/matchDirector.ts";
import {
   mythHeroesQuestsSpec,
   mythOlympianDomainSpec,
   mythRomanCounterpartSpec,
} from "./classicalModules.ts";
import {
   mythEgyptianPantheonSpec,
   mythNorseCosmosSpec,
} from "./norseEgyptianModules.ts";
import {
   mythAfricanFolkloreSpec,
   mythWorldPantheonsSpec,
} from "./africanWorldModules.ts";
import {
   mythEtymologyEchoesSpec,
   mythMonstersBeastsSpec,
   mythParentageLineageSpec,
   mythSymbolsWeaponsSpec,
   mythUnderworldAfterlifeSpec,
} from "./beastsRelicsLoreModules.ts";

export type MythologyArchetype =
   | "myth_olympian_domain"
   | "myth_roman_counterpart"
   | "myth_heroes_quests"
   | "myth_norse_cosmos"
   | "myth_egyptian_pantheon"
   | "myth_african_folklore"
   | "myth_world_pantheons"
   | "myth_monsters_beasts"
   | "myth_symbols_weapons"
   | "myth_parentage_lineage"
   | "myth_underworld_afterlife"
   | "myth_etymology_echoes";

export const MYTHOLOGY_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<MythologyArchetype>> = [
   mythOlympianDomainSpec,
   mythRomanCounterpartSpec,
   mythHeroesQuestsSpec,
   mythNorseCosmosSpec,
   mythEgyptianPantheonSpec,
   mythAfricanFolkloreSpec,
   mythWorldPantheonsSpec,
   mythMonstersBeastsSpec,
   mythSymbolsWeaponsSpec,
   mythParentageLineageSpec,
   mythUnderworldAfterlifeSpec,
   mythEtymologyEchoesSpec,
];

export type MythologyQuestion = ProceduralQuestion<MythologyArchetype>;

export function generateProceduralMythologyRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): MythologyQuestion {
   return runMatchDirectorRound(MYTHOLOGY_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: false,
   });
}

export function generateMythologyMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): MythologyQuestion[] {
   return runMatchDirectorMatch(seed, count, MYTHOLOGY_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: false,
   });
}
