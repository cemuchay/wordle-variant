// Pure-TS 12-Archetype Procedural Physics Match Director
// Shared between Supabase Edge Functions and client offline fallback.

import {
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
} from "../shared/matchDirector.ts";
import {
   physEnergyMomentumSpec,
   physForcesNewtonSpec,
   physKinematicsSpec,
} from "./mechanicsModules.ts";
import {
   physFluidsDensitySpec,
   physGravityOrbitsSpec,
   physThermodynamicsSpec,
} from "./fluidsThermoGravityModules.ts";
import {
   physCircuitsOhmSpec,
   physOpticsLightSpec,
   physWavesSoundSpec,
} from "./wavesOpticsCircuitsModules.ts";
import {
   physEmFieldsSpec,
   physModernQuantumSpec,
   physUnitsDimensionsSpec,
} from "./fieldsModernUnitsModules.ts";

export type PhysicsArchetype =
   | "phys_kinematics"
   | "phys_forces_newton"
   | "phys_energy_momentum"
   | "phys_gravity_orbits"
   | "phys_fluids_density"
   | "phys_thermodynamics"
   | "phys_waves_sound"
   | "phys_optics_light"
   | "phys_circuits_ohm"
   | "phys_em_fields"
   | "phys_units_dimensions"
   | "phys_modern_quantum";

export const PHYSICS_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<PhysicsArchetype>> = [
   physKinematicsSpec,
   physForcesNewtonSpec,
   physEnergyMomentumSpec,
   physGravityOrbitsSpec,
   physFluidsDensitySpec,
   physThermodynamicsSpec,
   physWavesSoundSpec,
   physOpticsLightSpec,
   physCircuitsOhmSpec,
   physEmFieldsSpec,
   physUnitsDimensionsSpec,
   physModernQuantumSpec,
];

export type PhysicsQuestion = ProceduralQuestion<PhysicsArchetype>;

export function generateProceduralPhysicsRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): PhysicsQuestion {
   return runMatchDirectorRound(PHYSICS_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generatePhysicsMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): PhysicsQuestion[] {
   return runMatchDirectorMatch(seed, count, PHYSICS_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
   });
}
