// Pure-TS 5-Archetype Procedural Iconic Football Kits Visual Match Director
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
   buildKitToken,
   FOOTBALL_KITS,
   type FootballKitEntry,
} from "./footballKitsCatalog.ts";

export type FootballKitArchetype =
   | "kit_identify"
   | "kit_reverse_grid"
   | "kit_pattern_zoom"
   | "kit_league_region"
   | "kit_nickname";

const PATTERN_DISTINCT_TYPES = new Set([
   "vstripes",
   "hhoops",
   "sash",
   "center_band",
   "chest_band",
   "raglan",
   "checks",
   "halves",
   "zigzag",
   "chevron",
]);

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function kitsForTier(
   tier: ProceduralTier,
   predicate?: (k: FootballKitEntry) => boolean,
): readonly FootballKitEntry[] {
   const base = predicate ? FOOTBALL_KITS.filter(predicate) : FOOTBALL_KITS;
   const maxT = Math.min(5, tier + 1);
   const narrowed = base.filter((k) => k.tier <= maxT);
   return narrowed.length >= 6 ? narrowed : base;
}

/** Pick 3 rivals of the same kind (club vs club, nation vs nation) with distinct visual colors/patterns! */
function pickRivalKits(
   target: FootballKitEntry,
   rng: () => number,
   distinctLook = false,
): FootballKitEntry[] {
   const sameKind = seededShuffle(
      FOOTBALL_KITS.filter((k) => k.kind === target.kind && k.id !== target.id),
      rng,
   );
   const chosen: FootballKitEntry[] = [];
   const usedNames = new Set<string>([target.team.toLowerCase()]);
   const usedVisualSig = new Set<string>([`${target.pattern}:${target.baseHex}:${target.secondaryHex}`]);

   for (const k of sameKind) {
      if (chosen.length >= 3) break;
      if (usedNames.has(k.team.toLowerCase())) continue;
      const sig = `${k.pattern}:${k.baseHex}:${k.secondaryHex}`;
      if (distinctLook && usedVisualSig.has(sig)) continue;
      usedNames.add(k.team.toLowerCase());
      usedVisualSig.add(sig);
      chosen.push(k);
   }
   return chosen;
}

const kitIdentifySpec: ArchetypeSpec<"kit_identify"> = {
   id: "kit_identify",
   weight: 3.0,
   generate(tier, rng) {
      const pool = kitsForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalKits(target, rng, true);
      if (rivals.length < 3) return null;
      const prompt = target.kind === "national"
         ? "Which national team wears this home kit?"
         : "Which football club wears this iconic jersey?";
      const choices = finalizeChoices(target.team, rivals.map((r) => r.team), rng);
      if (!choices) return null;
      return {
         prompt,
         choices,
         answer: target.team,
         imageUrl: buildKitToken(target.id, "normal"),
         explanation: `${target.team} (${target.nickname}) — ${target.clue}`,
         conceptKey: `kit:id:${target.id}`,
      };
   },
};

const kitReverseGridSpec: ArchetypeSpec<"kit_reverse_grid"> = {
   id: "kit_reverse_grid",
   weight: 2.8,
   generate(tier, rng) {
      const pool = kitsForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalKits(target, rng, true);
      if (rivals.length < 3) return null;
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: `Spot the home jersey of ${target.team}:`,
         choices: candidates.map((c) => c.team),
         imageUrls: candidates.map((c) => buildKitToken(c.id, "normal")),
         answer: target.team,
         explanation: `${target.team} (${target.nickname}) — ${target.clue}`,
         conceptKey: `kit:grid:${target.id}`,
      };
   },
};

const kitPatternZoomSpec: ArchetypeSpec<"kit_pattern_zoom"> = {
   id: "kit_pattern_zoom",
   weight: 1.6,
   minTier: 2,
   generate(tier, rng) {
      const pool = kitsForTier(tier, (k) => PATTERN_DISTINCT_TYPES.has(k.pattern));
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalKits(target, rng, true);
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.team, rivals.map((r) => r.team), rng);
      if (!choices) return null;
      return {
         prompt: "Pattern Zoom! Which team wears this jersey design?",
         choices,
         answer: target.team,
         imageUrl: buildKitToken(target.id, "zoom"),
         explanation: `${target.team} — ${target.clue}`,
         conceptKey: `kit:zoom:${target.id}`,
      };
   },
};

const kitNicknameSpec: ArchetypeSpec<"kit_nickname"> = {
   id: "kit_nickname",
   weight: 1.4,
   generate(tier, rng) {
      const pool = kitsForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalKits(target, rng, false).filter(
         (r) => r.nickname !== target.nickname,
      );
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.nickname, rivals.slice(0, 3).map((r) => r.nickname), rng);
      if (!choices) return null;
      return {
         prompt: "What is this team's famous nickname?",
         choices,
         answer: target.nickname,
         imageUrl: buildKitToken(target.id, "normal"),
         explanation: `${target.team} are famously known as "${target.nickname}".`,
         conceptKey: `kit:nick:${target.id}`,
      };
   },
};

const kitLeagueRegionSpec: ArchetypeSpec<"kit_league_region"> = {
   id: "kit_league_region",
   weight: 1.0,
   generate(tier, rng) {
      const pool = kitsForTier(tier);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const allGroups = Array.from(
         new Set(FOOTBALL_KITS.filter((k) => k.kind === target.kind).map((k) => k.group)),
      ).filter((g) => g !== target.group);
      const distractors = seededShuffle(allGroups, rng).slice(0, 3);
      if (distractors.length < 3) return null;
      const prompt = target.kind === "national"
         ? "Which confederation does this national team belong to?"
         : "Which competition does this club compete in?";
      const choices = finalizeChoices(target.group, distractors, rng);
      if (!choices) return null;
      return {
         prompt,
         choices,
         answer: target.group,
         imageUrl: buildKitToken(target.id, "normal"),
         explanation: `${target.team} represents ${target.group}.`,
         conceptKey: `kit:grp:${target.id}`,
      };
   },
};

export const FOOTBALL_KIT_ARCHETYPES: readonly ArchetypeSpec<FootballKitArchetype>[] = [
   kitIdentifySpec,
   kitReverseGridSpec,
   kitPatternZoomSpec,
   kitNicknameSpec,
   kitLeagueRegionSpec,
];

export function generateFootballKitRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<FootballKitArchetype> {
   return runMatchDirectorRound(FOOTBALL_KIT_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateFootballKitMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<FootballKitArchetype>[] {
   return runMatchDirectorMatch(seed, count, FOOTBALL_KIT_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
