// Pure-TS entry point for the Emoji Blitz (`emoji_blitz`) procedural topic.
import { type ProceduralMatchContext } from "./shared/matchDirector.ts";
import { generateEmojiBlitzMatch, generateEmojiBlitzRound } from "./visual/emojiBlitzEngine.ts";

export { generateEmojiBlitzMatch, generateEmojiBlitzRound };

export function generateEmojiBlitzQuestion(
   _seed: string,
   _entity: unknown,
   _allEntities: unknown[],
   rng: () => number,
   _variant?: number,
   _proceduralWeight?: number,
   ctx?: ProceduralMatchContext,
) {
   return generateEmojiBlitzRound(rng, ctx ?? {});
}
