// Pure-TS 5-Archetype Procedural Emoji Blitz Visual Match Director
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
   buildEmojiToken,
   EMOJI_PUZZLES,
   type EmojiCategory,
   type EmojiPuzzleEntry,
} from "./emojiBlitzCatalog.ts";

export type EmojiBlitzArchetype =
   | "emoji_movie"
   | "emoji_place"
   | "emoji_compound"
   | "emoji_phrase_job"
   | "emoji_reverse_grid";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function poolFor(
   tier: ProceduralTier,
   categories: readonly EmojiCategory[],
): EmojiPuzzleEntry[] {
   const base = EMOJI_PUZZLES.filter((e) => categories.includes(e.category));
   const maxT = Math.min(5, tier + 1);
   const narrowed = base.filter((e) => e.tier <= maxT);
   return narrowed.length >= 4 ? narrowed : base;
}

function pickRivals(target: EmojiPuzzleEntry, rng: () => number): EmojiPuzzleEntry[] {
   const sameCat = seededShuffle(
      EMOJI_PUZZLES.filter(
         (e) => e.category === target.category && e.id !== target.id && e.answer !== target.answer,
      ),
      rng,
   );
   return sameCat.slice(0, 3);
}

const emojiMovieSpec: ArchetypeSpec<"emoji_movie"> = {
   id: "emoji_movie",
   weight: 2.6,
   generate(tier, rng) {
      const pool = poolFor(tier, ["movie"]);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivals(target, rng);
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.answer, rivals.map((r) => r.answer), rng);
      if (!choices) return null;
      return {
         prompt: "Guess the movie or series:",
         choices,
         answer: target.answer,
         imageUrl: buildEmojiToken(target.id),
         explanation: target.explanation,
         conceptKey: `emoji:mv:${target.id}`,
      };
   },
};

const emojiPlaceSpec: ArchetypeSpec<"emoji_place"> = {
   id: "emoji_place",
   weight: 2.3,
   generate(tier, rng) {
      const pool = poolFor(tier, ["place"]);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivals(target, rng);
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.answer, rivals.map((r) => r.answer), rng);
      if (!choices) return null;
      return {
         prompt: "Which country or city is this?",
         choices,
         answer: target.answer,
         imageUrl: buildEmojiToken(target.id),
         explanation: target.explanation,
         conceptKey: `emoji:pl:${target.id}`,
      };
   },
};

const emojiCompoundSpec: ArchetypeSpec<"emoji_compound"> = {
   id: "emoji_compound",
   weight: 2.4,
   generate(tier, rng) {
      const pool = poolFor(tier, ["compound"]);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivals(target, rng);
      if (rivals.length < 3) return null;
      const choices = finalizeChoices(target.answer, rivals.map((r) => r.answer), rng);
      if (!choices) return null;
      return {
         prompt: "Combine the emojis to name the word:",
         choices,
         answer: target.answer,
         imageUrl: buildEmojiToken(target.id),
         explanation: target.explanation,
         conceptKey: `emoji:cp:${target.id}`,
      };
   },
};

const emojiPhraseJobSpec: ArchetypeSpec<"emoji_phrase_job"> = {
   id: "emoji_phrase_job",
   weight: 2.1,
   generate(tier, rng) {
      const pool = poolFor(tier, ["phrase", "job"]);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivals(target, rng);
      if (rivals.length < 3) return null;
      const prompt = target.category === "job"
         ? "Which profession matches these emojis?"
         : "Decode this famous phrase:";
      const choices = finalizeChoices(target.answer, rivals.map((r) => r.answer), rng);
      if (!choices) return null;
      return {
         prompt,
         choices,
         answer: target.answer,
         imageUrl: buildEmojiToken(target.id),
         explanation: target.explanation,
         conceptKey: `emoji:pj:${target.id}`,
      };
   },
};

const emojiReverseGridSpec: ArchetypeSpec<"emoji_reverse_grid"> = {
   id: "emoji_reverse_grid",
   weight: 2.6,
   generate(tier, rng) {
      const pool = poolFor(tier, ["movie", "place", "compound", "phrase", "job"]);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivals(target, rng);
      if (rivals.length < 3) return null;
      const candidates = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: `Which emoji combo represents "${target.answer}"?`,
         choices: candidates.map((c) => c.answer),
         imageUrls: candidates.map((c) => buildEmojiToken(c.id)),
         answer: target.answer,
         explanation: target.explanation,
         conceptKey: `emoji:grid:${target.id}`,
      };
   },
};

export const EMOJI_BLITZ_ARCHETYPES: readonly ArchetypeSpec<EmojiBlitzArchetype>[] = [
   emojiMovieSpec,
   emojiPlaceSpec,
   emojiCompoundSpec,
   emojiPhraseJobSpec,
   emojiReverseGridSpec,
];

export function generateEmojiBlitzRound(
   rng: () => number,
   ctx: ProceduralMatchContext = {},
): ProceduralQuestion<EmojiBlitzArchetype> {
   return runMatchDirectorRound(EMOJI_BLITZ_ARCHETYPES, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateEmojiBlitzMatch(
   seed: string,
   count = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): ProceduralQuestion<EmojiBlitzArchetype>[] {
   return runMatchDirectorMatch(seed, count, EMOJI_BLITZ_ARCHETYPES, ctx, {
      defaultPreserveCase: true,
   });
}
