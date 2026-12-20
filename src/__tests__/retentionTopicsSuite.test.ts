import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
   RETENTION_SUITE_SLUGS,
   generateRetentionSuiteMatch,
   isRetentionSuiteCategory,
} from "../../supabase/functions/generate-match-questions/retentionSuite.ts";
import { isValidProceduralQuestion } from "../../supabase/functions/generate-match-questions/shared/matchDirector.ts";
import { isLocalVisualToken } from "../../supabase/functions/generate-match-questions/shared/visualTokens.ts";
import { QuestionMediaTile } from "../wordup/shared/QuestionMediaTile";
import { CATEGORIES } from "../wordup/shared/constants";
import { CATEGORY_STYLE_MAP } from "../wordup/shared/categorySelectConstants";
import { TOPIC_TITLE_LADDERS } from "../wordup/shared/quizupRanking";
import { TOPIC_AFFINITY_MAP } from "../wordup/shared/topicAffinityService";
import { formatQuestionTypeBadge, supportsPostRoundInsight } from "../wordup/shared/questionDisplay";
import { QUESTION_DURATION } from "../constants/wordup";

describe("Kid-Friendly & Adult-Friendly 13-Topic Retention Suite", () => {
   it("wires all 13 topics across CATEGORIES, styles, title ladders, and affinity map", () => {
      const catIds = new Set(CATEGORIES.map((c) => c.id));
      for (const slug of RETENTION_SUITE_SLUGS) {
         expect(isRetentionSuiteCategory(slug)).toBe(true);
         expect(catIds.has(slug), `Missing in CATEGORIES: ${slug}`).toBe(true);
         expect(CATEGORY_STYLE_MAP[slug], `Missing style: ${slug}`).toBeDefined();
         expect(CATEGORY_STYLE_MAP[slug].svg, `Missing SVG icon: ${slug}`).toBeTruthy();
         expect(TOPIC_TITLE_LADDERS[slug], `Missing title ladder: ${slug}`).toBeDefined();
         expect(TOPIC_AFFINITY_MAP[slug], `Missing affinity map: ${slug}`).toBeDefined();
         expect(supportsPostRoundInsight(null, slug)).toBe(true);
      }
   });

   it("fuzz-generates 3,640 valid questions across all 13 topics (tiers 1-5) with 10s timers and badges", () => {
      let total = 0;
      for (const slug of RETENTION_SUITE_SLUGS) {
         for (let tier = 1; tier <= 5; tier++) {
            for (let m = 0; m < 8; m++) {
               const match = generateRetentionSuiteMatch(slug, `ret-${slug}-t${tier}-m${m}`, 7, {
                  targetDifficulty: tier,
               });
               expect(match).toHaveLength(7);

               for (let i = 1; i < match.length; i++) {
                  expect(match[i].type).not.toBe(match[i - 1].type);
               }

               for (const q of match) {
                  total++;
                  expect(isValidProceduralQuestion(q)).toBe(true);
                  expect(QUESTION_DURATION[q.type], `Missing 10s duration for ${q.type}`).toBe(10);
                  expect(formatQuestionTypeBadge(q.type)).not.toBe("DEFINITION");
                  if (q.imageUrl) {
                     expect(isLocalVisualToken(q.imageUrl), `Non-local token ${q.imageUrl}`).toBe(true);
                  }
                  if (q.imageUrls) {
                     expect(q.imageUrls).toHaveLength(4);
                     for (const u of q.imageUrls) {
                        expect(isLocalVisualToken(u), `Non-local grid token ${u}`).toBe(true);
                     }
                  }
               }
            }
         }
      }
      expect(total).toBe(13 * 5 * 8 * 7);
   }, 25_000);

   it("renders all 6 new 0ms visual SVG token modes cleanly via QuestionMediaTile SSR", () => {
      const sampleTokens = [
         "space:planet:saturn",
         "space:planet:jupiter",
         "space:moon:waxing_crescent",
         "space:const:orion",
         "dino:trex",
         "dino:stegosaurus:sil",
         "play:clock:3:45",
         "play:shape:hexagon",
         "play:shape:cube",
         "play:compass:NE",
         "hero:spiderman",
         "hero:batman",
         "hero:black_panther",
         "car:badge:mercedes",
         "car:badge:audi:mono",
         "car:badge:ferrari",
         "car:dash:check_engine",
         "car:dash:oil_pressure",
         "card:9A3412:451A03:🦁👑🌅",
         "card:991B1B:450A0A:🍛🍅🌶️",
      ];

      for (const token of sampleTokens) {
         expect(isLocalVisualToken(token)).toBe(true);
         const html = renderToStaticMarkup(
            React.createElement(QuestionMediaTile, { media: token, variant: "clue" }),
         );
         expect(html.length, `Empty SSR output for ${token}`).toBeGreaterThan(40);
         expect(html).not.toContain("<img");
      }
   });

   it("keeps 168_add_kid_and_adult_retention_topics.sql byte-identical to its migration with 130 valid unique rows", () => {
      const root = resolve(__dirname, "../..");
      const sqlScript = readFileSync(
         resolve(root, "sql_scripts/168_add_kid_and_adult_retention_topics.sql"),
         "utf8",
      );
      const migration = readFileSync(
         resolve(root, "supabase/migrations/20261225100000_add_kid_and_adult_retention_topics.sql"),
         "utf8",
      );
      expect(sqlScript).toBe(migration);

      const lines = sqlScript
         .split(/\r?\n/)
         .filter((l) => /^\('[a-z0-9_]+',\s*'/.test(l) && l.includes("ARRAY["));
      expect(lines.length).toBe(130);

      const seenPrompts = new Set<string>();
      const countByCat = new Map<string, number>();

      for (const line of lines) {
         const m = line.match(
            /^\('([a-z0-9_]+)',\s*'((?:''|[^'])*)',\s*ARRAY\[(.*?)\],\s*'((?:''|[^'])*)',\s*'((?:''|[^'])*)',\s*(\d),\s*'([^']+)'\),?$/,
         );
         expect(m, `SQL row parse failed: ${line.slice(0, 120)}`).not.toBeNull();
         if (!m) continue;
         const [, cat, prompt, arrRaw, answer] = m;
         expect(isRetentionSuiteCategory(cat)).toBe(true);
         const pKey = prompt.toLowerCase();
         expect(seenPrompts.has(pKey), `Duplicate prompt: ${prompt}`).toBe(false);
         seenPrompts.add(pKey);

         const choices = [...arrRaw.matchAll(/'((?:''|[^'])*)'/g)].map((x) => x[1]);
         expect(choices).toHaveLength(4);
         expect(choices).toContain(answer);
         countByCat.set(cat, (countByCat.get(cat) || 0) + 1);
      }

      for (const slug of RETENTION_SUITE_SLUGS) {
         expect(countByCat.get(slug), `Expected 10 showcase rows for ${slug}`).toBe(10);
      }
   });

   it("renders taller unobstructed topic cards in UnifiedLobby without filter pills", () => {
      const root = resolve(__dirname, "../..");
      const lobbySrc = readFileSync(
         resolve(root, "src/wordup/unified/UnifiedLobby.tsx"),
         "utf8",
      );
      expect(lobbySrc).toContain("min-h-[112px]");
      expect(lobbySrc).toContain("line-clamp-2");
      expect(lobbySrc).toContain('data-testid={`lobby-topic-card-${cat.id}`}');
   });
});
