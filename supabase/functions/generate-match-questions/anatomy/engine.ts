// Pure-TS 12-Archetype Procedural Human Body & Anatomy Match Director
// Shared between Supabase Edge Functions and client offline fallback.

import {
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
} from "../shared/matchDirector.ts";
import {
   anatMusclesMovementSpec,
   anatRegionsPlanesSpec,
   anatSkeletalBonesSpec,
} from "./structureModules.ts";
import {
   anatCardiovascularSpec,
   anatNervousBrainSpec,
   anatRespiratoryDigestiveSpec,
} from "./vitalSystemsModules.ts";
import {
   anatBloodImmunitySpec,
   anatEndocrineHormonesSpec,
   anatSensoryOrgansSpec,
} from "./bloodHormonesSensesModules.ts";
import {
   anatBodyNumbersSpec,
   anatConditionsReflexesSpec,
   anatMedicalRootsSpec,
} from "./clinicalPhysiologyModules.ts";

export type AnatomyArchetype =
   | "anat_skeletal_bones"
   | "anat_muscles_movement"
   | "anat_regions_planes"
   | "anat_cardiovascular"
   | "anat_respiratory_digestive"
   | "anat_nervous_brain"
   | "anat_endocrine_hormones"
   | "anat_blood_immunity"
   | "anat_sensory_organs"
   | "anat_body_numbers"
   | "anat_medical_roots"
   | "anat_conditions_reflexes";

export const ANATOMY_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<AnatomyArchetype>> = [
   anatSkeletalBonesSpec,
   anatMusclesMovementSpec,
   anatRegionsPlanesSpec,
   anatCardiovascularSpec,
   anatRespiratoryDigestiveSpec,
   anatNervousBrainSpec,
   anatEndocrineHormonesSpec,
   anatBloodImmunitySpec,
   anatSensoryOrgansSpec,
   anatBodyNumbersSpec,
   anatMedicalRootsSpec,
   anatConditionsReflexesSpec,
];

export type AnatomyQuestion = ProceduralQuestion<AnatomyArchetype>;

export function generateProceduralAnatomyRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): AnatomyQuestion {
   return runMatchDirectorRound(ANATOMY_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateAnatomyMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): AnatomyQuestion[] {
   return runMatchDirectorMatch(seed, count, ANATOMY_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
   });
}
