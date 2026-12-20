import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { generateCountryShapeMatch } from "../../supabase/functions/generate-match-questions/visual/countryShapesEngine.ts";
import { generateSignMatch } from "../../supabase/functions/generate-match-questions/visual/signsEngine.ts";
import { generateEmojiBlitzMatch } from "../../supabase/functions/generate-match-questions/visual/emojiBlitzEngine.ts";
import { generateColorEyeMatch } from "../../supabase/functions/generate-match-questions/visual/colorEyeEngine.ts";
import { generateFootballKitMatch } from "../../supabase/functions/generate-match-questions/visual/footballKitsEngine.ts";
import { generateLandmarkMatch } from "../../supabase/functions/generate-match-questions/visual/landmarksEngine.ts";
import { generateAnimalMatch } from "../../supabase/functions/generate-match-questions/visual/animalsEngine.ts";
import { isLocalVisualToken } from "../../supabase/functions/generate-match-questions/shared/visualTokens.ts";
import { postProcessQuestions } from "../utils/wordupQuestionPostProcessor";
import { QuestionMediaTile } from "../wordup/shared/QuestionMediaTile";
import { CATEGORIES } from "../wordup/shared/constants";
import { CATEGORY_STYLE_MAP } from "../wordup/shared/categorySelectConstants";
import { getQuizUpTopicTitle } from "../wordup/shared/quizupRanking";
import { isRegisteredMasteryTopic } from "../wordup/shared/topicMasteryService";
import { TOPIC_AFFINITY_MAP } from "../wordup/shared/topicAffinityService";
import { formatQuestionTypeBadge, supportsPostRoundInsight } from "../wordup/shared/questionDisplay";

const VISUAL_TOPICS = [
   { id: "country_shapes", gen: generateCountryShapeMatch, prefix: "map_" },
   { id: "signs_symbols", gen: generateSignMatch, prefix: "sign_" },
   { id: "emoji_blitz", gen: generateEmojiBlitzMatch, prefix: "emoji_" },
   { id: "color_eye", gen: generateColorEyeMatch, prefix: "color_" },
   { id: "football_kits", gen: generateFootballKitMatch, prefix: "kit_" },
   { id: "landmarks", gen: generateLandmarkMatch, prefix: "landmark_" },
   { id: "animals", gen: generateAnimalMatch, prefix: "animal_" },
] as const;

describe("WordUp 7-topic visual-first suite", () => {
   it("registers all 7 topics across CATEGORIES, styles, QuizUp titles, Mastery, and Affinity graph", () => {
      const catIds = new Set(CATEGORIES.map((c) => c.id));
      for (const t of VISUAL_TOPICS) {
         expect(catIds.has(t.id), `${t.id} missing from CATEGORIES`).toBe(true);
         expect(CATEGORY_STYLE_MAP[t.id], `${t.id} missing from CATEGORY_STYLE_MAP`).toBeDefined();
         expect(isRegisteredMasteryTopic(t.id), `${t.id} missing from TOPIC_MASTERY_REGISTRY`).toBe(true);
         expect(TOPIC_AFFINITY_MAP[t.id], `${t.id} missing from TOPIC_AFFINITY_MAP`).toBeDefined();
         expect(getQuizUpTopicTitle(t.id, 1)).not.toBe("Challenger");
         expect(getQuizUpTopicTitle(t.id, 50)).not.toBe("Topic Legend");
         expect(supportsPostRoundInsight(null, t.id)).toBe(true);
      }
   });

   for (const topic of VISUAL_TOPICS) {
      it(`fuzzes ${topic.id} across tiers 1..5 with valid 4-choice visual questions and intact post-processing`, () => {
         const seenArchetypes = new Set<string>();
         for (let tier = 1; tier <= 5; tier++) {
            for (let m = 0; m < 25; m++) {
               const raw = topic.gen(`fuzz-${topic.id}-t${tier}-m${m}`, 7, {
                  category: topic.id,
                  targetDifficulty: tier,
               });
               expect(raw).toHaveLength(7);

               const processed = postProcessQuestions(raw, topic.id);
               expect(processed).toHaveLength(7);

               for (const q of processed) {
                  seenArchetypes.add(q.type);
                  expect(q.type.startsWith(topic.prefix)).toBe(true);
                  expect(formatQuestionTypeBadge(q.type)).not.toContain("_");
                  expect(q.choices).toHaveLength(4);
                  expect(new Set(q.choices).size).toBe(4);
                  expect(q.choices).toContain(q.answer);
                  expect(q.prompt.trim().length).toBeGreaterThan(5);

                  const hasClue = Boolean(q.imageUrl);
                  const hasGrid = Array.isArray(q.imageUrls) && q.imageUrls.length === 4;
                  expect(hasClue || hasGrid, `${topic.id}/${q.type} missing visual media`).toBe(true);

                  if (hasGrid) {
                     for (const u of q.imageUrls!) {
                        expect(u.length).toBeGreaterThan(1);
                     }
                  }
               }
            }
         }
         expect(seenArchetypes.size).toBeGreaterThanOrEqual(4);
      });
   }

   it("renders all 7 new visual media token families cleanly via QuestionMediaTile with 0ms local tokens", () => {
      const sampleTokens = [
         "map:m015",
         "map:m020:region",
         "map:m016:mono",
         "sign:s001",
         "sign:s050:mono",
         "sign:s084",
         "emoji:e001",
         "emoji:e061",
         "swatch:solid:DC143C",
         "swatch:mix:EF4444:FACC15:paint",
         "swatch:stroop:BLUE:EF4444",
         "swatch:comp:2563EB",
         "kit:k003",
         "kit:k004:zoom",
         "landmark:lm01",
         "landmark:lm27:night",
         "animal:a002:silhouette",
         "animal:pat:p01",
      ];

      for (const token of sampleTokens) {
         expect(isLocalVisualToken(token)).toBe(true);
         const html = renderToStaticMarkup(
            React.createElement(QuestionMediaTile, { media: token, variant: "clue" }),
         );
         expect(html.length, `empty render for ${token}`).toBeGreaterThan(40);
      }
   });
});
