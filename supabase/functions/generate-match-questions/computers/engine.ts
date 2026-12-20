// Pure-TS 14-Archetype Procedural Computer Science Match Director
// Rebalanced with "accessible" pacing + Everyday Tech & Languages/AI pillars.
// Shared between Supabase Edge Functions and client offline fallback.

import {
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
} from "../shared/matchDirector.ts";
import {
   csBigOSpec,
   csCodeTraceSpec,
   csDataStructuresSpec,
} from "./codeAlgoModules.ts";
import {
   csBitwiseLogicSpec,
   csHardwareOsSpec,
   csNumberSystemsSpec,
} from "./bitsSystemsModules.ts";
import {
   csHttpNetworkingSpec,
   csSecurityCryptoSpec,
   csSqlDatabasesSpec,
} from "./webDataSecurityModules.ts";
import {
   csGitDevopsSpec,
   csRegexStringsSpec,
   csTheoryHistorySpec,
} from "./craftTheoryModules.ts";
import {
   csLanguagesAiSpec,
   csTechEverydaySpec,
} from "./everydayTechModules.ts";

export type ComputerScienceArchetype =
   | "cs_tech_everyday"
   | "cs_languages_ai"
   | "cs_code_trace"
   | "cs_big_o"
   | "cs_data_structures"
   | "cs_number_systems"
   | "cs_bitwise_logic"
   | "cs_hardware_os"
   | "cs_http_networking"
   | "cs_sql_databases"
   | "cs_security_crypto"
   | "cs_git_devops"
   | "cs_regex_strings"
   | "cs_theory_history";

export const COMPUTER_SCIENCE_ARCHETYPE_SPECS: ReadonlyArray<
   ArchetypeSpec<ComputerScienceArchetype>
> = [
   csTechEverydaySpec,
   csLanguagesAiSpec,
   csCodeTraceSpec,
   csBigOSpec,
   csDataStructuresSpec,
   csNumberSystemsSpec,
   csBitwiseLogicSpec,
   csHardwareOsSpec,
   csHttpNetworkingSpec,
   csSqlDatabasesSpec,
   csSecurityCryptoSpec,
   csGitDevopsSpec,
   csRegexStringsSpec,
   csTheoryHistorySpec,
];

export type ComputerScienceQuestion = ProceduralQuestion<ComputerScienceArchetype>;

export function generateProceduralComputerScienceRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): ComputerScienceQuestion {
   return runMatchDirectorRound(COMPUTER_SCIENCE_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateComputerScienceMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ComputerScienceQuestion[] {
   return runMatchDirectorMatch(seed, count, COMPUTER_SCIENCE_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
