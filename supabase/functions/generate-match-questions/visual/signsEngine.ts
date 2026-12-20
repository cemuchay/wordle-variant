// Pure-TS 6-Archetype Procedural Signs & Symbols Visual Match Director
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
   buildSignToken,
   SIGNS_CATALOG,
   type RoadCategoryLabel,
   type SignEntry,
} from "./signsCatalog.ts";

export type SignArchetype =
   | "sign_identify"
   | "sign_reverse_grid"
   | "sign_silhouette"
   | "sign_road_category"
   | "sign_currency"
   | "sign_context";

const ROAD_CATEGORIES: readonly RoadCategoryLabel[] = [
   "Warning",
   "Prohibition",
   "Mandatory",
   "Information",
];

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function signsForTier(
   tier: ProceduralTier,
   predicate?: (s: SignEntry) => boolean,
): readonly SignEntry[] {
   const base = predicate ? SIGNS_CATALOG.filter(predicate) : SIGNS_CATALOG;
   const minT = tier <= 2 ? 1 : tier - 2;
   const maxT = tier;
   const narrowed = base.filter((s) => s.tier >= minT && s.tier <= maxT);
   return narrowed.length >= 6 ? narrowed : base;
}

function pickRivalSigns(
   target: SignEntry,
   rng: () => number,
   predicate?: (s: SignEntry) => boolean,
): SignEntry[] {
   const chosen: SignEntry[] = [];
   const usedIds = new Set<string>([target.id]);
   const usedNames = new Set<string>([target.name.toLowerCase()]);

   const tryAdd = (s: SignEntry) => {
      if (usedIds.has(s.id) || usedNames.has(s.name.toLowerCase())) return;
      if (predicate && !predicate(s)) return;
      usedIds.add(s.id);
      usedNames.add(s.name.toLowerCase());
      chosen.push(s);
   };

   // Prefer same family first (e.g., warning signs with warning signs, currencies with currencies)
   const sameFamily = seededShuffle(
      SIGNS_CATALOG.filter((s) => s.family === target.family && s.id !== target.id),
      rng,
   );
   for (const s of sameFamily) {
      if (chosen.length >= 3) break;
      tryAdd(s);
   }

   // Same broad category (road signs with road signs)
   if (chosen.length < 3 && target.family.startsWith("road_")) {
      const anyRoad = seededShuffle(
         SIGNS_CATALOG.filter((s) => s.family.startsWith("road_") && s.id !== target.id),
         rng,
      );
      for (const s of anyRoad) {
         if (chosen.length >= 3) break;
         tryAdd(s);
      }
   }

   if (chosen.length < 3) {
      const anySign = seededShuffle(
         SIGNS_CATALOG.filter((s) => s.id !== target.id),
         rng,
      );
      for (const s of anySign) {
         if (chosen.length >= 3) break;
         tryAdd(s);
      }
   }

   return chosen;
}

// ── 1. sign_identify (Full-color sign/symbol → 4 meanings) ───
const signIdentifySpec: ArchetypeSpec<"sign_identify"> = {
   id: "sign_identify",
   weight: 3.0,
   generate(tier, rng) {
      const pool = signsForTier(tier, (s) => s.family !== "currency");
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalSigns(target, rng, (s) => s.family !== "currency");
      if (rivals.length < 3) return null;
      const prompt = target.family.startsWith("road_")
         ? "What does this road sign mean?"
         : target.family === "hazard_safety"
           ? "What does this safety symbol indicate?"
           : "Identify this everyday symbol:";
      const choices = finalizeChoices(target.name, rivals.map((r) => r.name), rng);
      if (!choices) return null;
      return {
         prompt,
         choices,
         answer: target.name,
         imageUrl: buildSignToken(target.id, "normal"),
         explanation: `${target.name} — ${target.explanation}`,
         conceptKey: `sign:id:${target.id}`,
      };
   },
};

// ── 2. sign_reverse_grid (Meaning → 2×2 visual sign grid) ────
const signReverseGridSpec: ArchetypeSpec<"sign_reverse_grid"> = {
   id: "sign_reverse_grid",
   weight: 2.6,
   generate(tier, rng) {
      const pool = signsForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalSigns(target, rng);
      if (rivals.length < 3) return null;
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      const prompt = target.family.startsWith("road_")
         ? `Tap the "${target.name}" road sign:`
         : target.family === "currency"
           ? `Which symbol represents the ${target.name}?`
           : `Spot the symbol for ${target.name}:`;
      return {
         prompt,
         choices: candidates.map((c) => c.name),
         imageUrls: candidates.map((c) => buildSignToken(c.id, "normal")),
         answer: target.name,
         explanation: `${target.name} — ${target.explanation}`,
         conceptKey: `sign:grid:${target.id}`,
      };
   },
};

// ── 3. sign_silhouette (Monochrome hard mode) ────────────────
const signSilhouetteSpec: ArchetypeSpec<"sign_silhouette"> = {
   id: "sign_silhouette",
   weight: 1.4,
   minTier: 2,
   generate(tier, rng) {
      const pool = signsForTier(tier, (s) => Boolean(s.monoSafe));
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalSigns(target, rng, (s) => Boolean(s.monoSafe));
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.name, rivals.map((r) => r.name), rng);
      if (!choices) return null;
      return {
         prompt: "Name this monochrome symbol:",
         choices,
         answer: target.name,
         imageUrl: buildSignToken(target.id, "mono"),
         explanation: `${target.name} — ${target.explanation}`,
         conceptKey: `sign:mono:${target.id}`,
      };
   },
};

// ── 4. sign_road_category (Color & shape reflex: Warning/Prohibition/Mandatory/Info) ─
const signRoadCategorySpec: ArchetypeSpec<"sign_road_category"> = {
   id: "sign_road_category",
   weight: 1.2,
   generate(tier, rng) {
      const pool = signsForTier(tier, (s) => Boolean(s.roadCategory));
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const answer = target.roadCategory!;
      const distractors = ROAD_CATEGORIES.filter((c) => c !== answer);
      const choices = finalizeChoices(answer, distractors, rng);
      if (!choices) return null;
      return {
         prompt: "Which category of road sign is this?",
         choices,
         answer,
         imageUrl: buildSignToken(target.id, "normal"),
         explanation: `${target.name} is a ${answer} sign (Red triangle = Warning, Red circle = Prohibition, Blue circle = Mandatory, Blue square = Information).`,
         conceptKey: `sign:rcat:${target.id}`,
      };
   },
};

// ── 5. sign_currency (World currency symbol snap) ────────────
const signCurrencySpec: ArchetypeSpec<"sign_currency"> = {
   id: "sign_currency",
   weight: 1.4,
   generate(tier, rng) {
      const pool = signsForTier(tier, (s) => s.family === "currency");
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalSigns(target, rng, (s) => s.family === "currency");
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.name, rivals.map((r) => r.name), rng);
      if (!choices) return null;
      return {
         prompt: "Which currency uses this symbol?",
         choices,
         answer: target.name,
         imageUrl: buildSignToken(target.id, "normal"),
         explanation: target.explanation,
         conceptKey: `sign:cur:${target.id}`,
      };
   },
};

// ── 6. sign_context (Where do you spot this icon?) ───────────
const CONTEXT_POOL = [
   "Road intersections & highways",
   "Shipping boxes & parcels",
   "Phones, music & tech apps",
   "Medical & hazard labs",
   "Sheet music & chess boards",
   "Global finance & currencies",
] as const;

function mapContextBucket(s: SignEntry): string {
   if (s.family.startsWith("road_")) return CONTEXT_POOL[0];
   if (s.id === "s046" || s.id === "s047" || s.id === "s048") return CONTEXT_POOL[1];
   if (s.family === "tech_media") return CONTEXT_POOL[2];
   if (s.family === "hazard_safety") return CONTEXT_POOL[3];
   if (s.family === "currency") return CONTEXT_POOL[5];
   return CONTEXT_POOL[4];
}

const signContextSpec: ArchetypeSpec<"sign_context"> = {
   id: "sign_context",
   weight: 0.7,
   generate(tier, rng) {
      const pool = signsForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const answer = mapContextBucket(target);
      const distractors = seededShuffle(
         CONTEXT_POOL.filter((c) => c !== answer),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(answer, distractors, rng);
      if (!choices) return null;
      return {
         prompt: "Where would you most commonly see this icon?",
         choices,
         answer,
         imageUrl: buildSignToken(target.id, "normal"),
         explanation: `${target.name} is standard in ${target.context}.`,
         conceptKey: `sign:ctx:${target.id}`,
      };
   },
};

export const SIGN_ARCHETYPES: readonly ArchetypeSpec<SignArchetype>[] = [
   signIdentifySpec,
   signReverseGridSpec,
   signSilhouetteSpec,
   signRoadCategorySpec,
   signCurrencySpec,
   signContextSpec,
];

export function generateSignRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<SignArchetype> {
   return runMatchDirectorRound(SIGN_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateSignMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<SignArchetype>[] {
   return runMatchDirectorMatch(seed, count, SIGN_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
