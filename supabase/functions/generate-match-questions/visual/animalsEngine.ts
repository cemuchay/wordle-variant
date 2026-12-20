// Pure-TS 6-Archetype Procedural Animals & Wildlife Visual Match Director
// Shared between Supabase Edge Functions and client offline fallback.

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";
import {
   ANIMAL_PATTERNS,
   ANIMALS_CATALOG,
   buildAnimalPatternToken,
   buildAnimalToken,
   type AnimalEntry,
   type AnimalGroup,
} from "./animalsCatalog.ts";

export type AnimalArchetype =
   | "animal_coat_pattern"
   | "animal_pattern_grid"
   | "animal_silhouette"
   | "animal_reverse_grid"
   | "animal_baby_collective"
   | "animal_group_habitat";

const ALL_GROUPS: readonly AnimalGroup[] = ["Mammal", "Bird", "Marine", "Reptile", "Insect"];

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function animalsForTier(
   tier: ProceduralTier,
   predicate?: (a: AnimalEntry) => boolean,
): readonly AnimalEntry[] {
   const base = predicate ? ANIMALS_CATALOG.filter(predicate) : ANIMALS_CATALOG;
   const maxT = Math.min(5, tier + 1);
   const narrowed = base.filter((a) => a.tier <= maxT);
   return narrowed.length >= 6 ? narrowed : base;
}

function pickRivalAnimals(target: AnimalEntry, rng: () => number): AnimalEntry[] {
   const sameGroup = seededShuffle(
      ANIMALS_CATALOG.filter((a) => a.group === target.group && a.id !== target.id && a.name !== target.name),
      rng,
   );
   const chosen = sameGroup.slice(0, 3);
   if (chosen.length < 3) {
      const rest = seededShuffle(
         ANIMALS_CATALOG.filter((a) => a.id !== target.id && !chosen.includes(a)),
         rng,
      );
      while (chosen.length < 3 && rest.length > 0) {
         chosen.push(rest.pop()!);
      }
   }
   return chosen;
}

// ── 1. animal_coat_pattern (Procedural SVG wildlife coat/shell zoom!) ─
const animalCoatPatternSpec: ArchetypeSpec<"animal_coat_pattern"> = {
   id: "animal_coat_pattern",
   weight: 3.0,
   generate(tier, rng) {
      const pool = ANIMAL_PATTERNS.filter((p) => p.tier <= Math.max(2, tier));
      const target = pick(pool.length >= 4 ? pool : ANIMAL_PATTERNS, rng);
      const rivals = seededShuffle(
         ANIMAL_PATTERNS.filter((p) => p.id !== target.id),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.animal, rivals.map((r) => r.animal), rng);
      if (!choices) return null;
      return {
         prompt: "Pattern Zoom! Which animal has this coat or texture?",
         choices,
         answer: target.animal,
         imageUrl: buildAnimalPatternToken(target.id),
         explanation: `${target.animal} — ${target.explanation}`,
         conceptKey: `ani:pat:${target.id}`,
      };
   },
};

// ── 2. animal_pattern_grid (Animal name → 2×2 coat pattern zoom grid!) ─
const animalPatternGridSpec: ArchetypeSpec<"animal_pattern_grid"> = {
   id: "animal_pattern_grid",
   weight: 2.5,
   generate(tier, rng) {
      const pool = ANIMAL_PATTERNS.filter((p) => p.tier <= Math.max(2, tier));
      const target = pick(pool.length >= 4 ? pool : ANIMAL_PATTERNS, rng);
      const rivals = seededShuffle(
         ANIMAL_PATTERNS.filter((p) => p.id !== target.id),
         rng,
      ).slice(0, 3);
      const candidates = seededShuffle([target, ...rivals], rng);
      return {
         prompt: `Tap the coat pattern of the ${target.animal}:`,
         choices: candidates.map((c) => c.animal),
         imageUrls: candidates.map((c) => buildAnimalPatternToken(c.id)),
         answer: target.animal,
         explanation: `${target.animal} — ${target.explanation}`,
         conceptKey: `ani:pgrid:${target.id}`,
      };
   },
};

// ── 3. animal_silhouette (True crisp wildlife silhouette → 4 names) ─
const animalSilhouetteSpec: ArchetypeSpec<"animal_silhouette"> = {
   id: "animal_silhouette",
   weight: 2.4,
   generate(tier, rng) {
      const pool = animalsForTier(tier, (a) => a.id !== "a026");
      const target = pick(pool, rng);
      const rivals = pickRivalAnimals(target, rng);
      const choices = finalizeChoices(target.name, rivals.map((r) => r.name), rng);
      if (!choices) return null;
      return {
         prompt: "Name this wildlife silhouette:",
         choices,
         answer: target.name,
         imageUrl: buildAnimalToken(target.id, true),
         explanation: `${target.name} (${target.habitat}) — ${target.explanation}`,
         conceptKey: `ani:sil:${target.id}`,
      };
   },
};

// ── 4. animal_reverse_grid (Animal name → 2×2 visual wildlife grid) ─
const animalReverseGridSpec: ArchetypeSpec<"animal_reverse_grid"> = {
   id: "animal_reverse_grid",
   weight: 2.2,
   generate(tier, rng) {
      const pool = animalsForTier(tier, (a) => a.id !== "a026");
      const target = pick(pool, rng);
      const rivals = pickRivalAnimals(target, rng);
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: `Spot the ${target.name}:`,
         choices: candidates.map((c) => c.name),
         imageUrls: candidates.map((c) => buildAnimalToken(c.id, tier >= 4)),
         answer: target.name,
         explanation: `${target.name} — ${target.explanation}`,
         conceptKey: `ani:grid:${target.id}`,
      };
   },
};

// ── 5. animal_baby_collective (Visual portrait + Baby name or Collective noun) ─
const animalBabyCollectiveSpec: ArchetypeSpec<"animal_baby_collective"> = {
   id: "animal_baby_collective",
   weight: 1.5,
   generate(tier, rng) {
      const askCollective = rng() < 0.55;
      const pool = animalsForTier(tier, (a) =>
         askCollective ? Boolean(a.collective) : Boolean(a.babyName),
      );
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const answer = askCollective ? target.collective! : target.babyName!;
      const allValues = Array.from(
         new Set(
            ANIMALS_CATALOG.map((a) => (askCollective ? a.collective : a.babyName)).filter(
               (v): v is string => Boolean(v) && v !== answer,
            ),
         ),
      );
      const distractors = seededShuffle(allValues, rng).slice(0, 3);
      if (distractors.length < 3) return null;
      const choices = finalizeChoices(answer, distractors, rng);
      if (!choices) return null;
      return {
         prompt: askCollective
            ? `What is a group of ${target.name}s called?`
            : `What is a baby ${target.name} called?`,
         choices,
         answer,
         imageUrl: buildAnimalToken(target.id, false),
         explanation: askCollective
            ? `A group of ${target.name}s is famously called a "${answer}"! ${target.explanation}`
            : `A young ${target.name} is called a ${answer}.`,
         conceptKey: `ani:${askCollective ? "col" : "baby"}:${target.id}`,
      };
   },
};

// ── 6. animal_group_habitat (Quick visual classification) ────
const animalGroupHabitatSpec: ArchetypeSpec<"animal_group_habitat"> = {
   id: "animal_group_habitat",
   weight: 0.9,
   generate(tier, rng) {
      const pool = animalsForTier(tier);
      const target = pick(pool, rng);
      const wrongGroups = seededShuffle(
         ALL_GROUPS.filter((g) => g !== target.group),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.group, wrongGroups, rng);
      if (!choices) return null;
      return {
         prompt: "Which wildlife group does this creature belong to?",
         choices,
         answer: target.group,
         imageUrl: buildAnimalToken(target.id, false),
         explanation: `${target.name} is classified under ${target.group} (${target.habitat}).`,
         conceptKey: `ani:grp:${target.id}`,
      };
   },
};

export const ANIMAL_ARCHETYPES: readonly ArchetypeSpec<AnimalArchetype>[] = [
   animalCoatPatternSpec,
   animalPatternGridSpec,
   animalSilhouetteSpec,
   animalReverseGridSpec,
   animalBabyCollectiveSpec,
   animalGroupHabitatSpec,
];

export function generateAnimalRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<AnimalArchetype> {
   return runMatchDirectorRound(ANIMAL_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateAnimalMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<AnimalArchetype>[] {
   return runMatchDirectorMatch(seed, count, ANIMAL_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
