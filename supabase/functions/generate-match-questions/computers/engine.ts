// Pure-TS 12-Archetype Procedural Computer Science Match Director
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

export type ComputerScienceArchetype =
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
   });
}

export function generateComputerScienceMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ComputerScienceQuestion[] {
   return runMatchDirectorMatch(seed, count, COMPUTER_SCIENCE_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
   });
}
