import { describe, it, expect, beforeEach } from "vitest";
import {
   computePlayHabitProfile,
   computeTopicStrengthScores,
   hydrateAffinityFromHistory,
   loadLocalTopicAffinityStore,
   pickGameOverNudge,
   pickLobbyNudge,
   pickTopicDetailsNudge,
   recordNudgeFeedback,
   recordTopicMatchAffinity,
   syncAffinityFromCloud,
} from "../wordup/shared/topicAffinityService";
import type { PlayHabitsState, TopicCategoryProgress } from "../wordup/shared/types";

function makeProgress(overrides: Partial<TopicCategoryProgress> = {}): TopicCategoryProgress {
   return {
      category: "flag_bearer",
      xp: 1200,
      level: 5,
      monthly_xp: 400,
      monthly_rank: null,
      games_played: 10,
      games_won: 8,
      games_lost: 2,
      games_tied: 0,
      current_win_streak: 2,
      max_win_streak: 4,
      rating: 1250,
      total_questions: 70,
      correct_questions: 61,
      total_correct_time_ms: 61 * 2100,
      recent_matches: [],
      last_played_at: new Date().toISOString(),
      ...overrides,
   };
}

beforeEach(() => {
   localStorage.clear();
});

describe("topicAffinityService", () => {
   describe("Bayesian strength & adjacent inference", () => {
      it("ranks consistent high-accuracy mastery above tiny-sample flukes and low-accuracy topics", () => {
         const progressMap: Record<string, TopicCategoryProgress> = {
            flag_bearer: makeProgress({
               category: "flag_bearer",
               games_played: 12,
               games_won: 10,
               games_lost: 2,
               total_questions: 84,
               correct_questions: 75, // 89%
               total_correct_time_ms: 75 * 1900,
               rating: 1380,
               current_win_streak: 3,
            }),
            history: makeProgress({
               category: "history",
               games_played: 1,
               games_won: 1,
               games_lost: 0,
               total_questions: 2,
               correct_questions: 2, // 100% tiny fluke
               total_correct_time_ms: 2 * 3000,
               rating: 1015,
               current_win_streak: 1,
            }),
            chemistry: makeProgress({
               category: "chemistry",
               games_played: 10,
               games_won: 2,
               games_lost: 8,
               total_questions: 70,
               correct_questions: 26, // 37%
               total_correct_time_ms: 26 * 5200,
               rating: 820,
               current_win_streak: 0,
            }),
         };

         const scores = computeTopicStrengthScores(progressMap);
         expect(scores.flag_bearer.qualified).toBe(true);
         expect(scores.flag_bearer.score).toBeGreaterThan(scores.history.score);
         expect(scores.flag_bearer.score).toBeGreaterThan(scores.chemistry.score);
         expect(scores.chemistry.qualified).toBe(false);
      });

      it("infers adjacent unplayed topics from proven strengths", () => {
         const progressMap: Record<string, TopicCategoryProgress> = {
            flag_bearer: makeProgress({
               category: "flag_bearer",
               games_played: 12,
               games_won: 10,
               total_questions: 84,
               correct_questions: 74,
               total_correct_time_ms: 74 * 2000,
               rating: 1350,
            }),
         };

         const scores = computeTopicStrengthScores(progressMap);
         expect(scores.geography.isAdjacent).toBe(true);
         expect(scores.geography.inferredScore).toBeGreaterThan(55);
         expect(scores.logos.isAdjacent).toBe(true);
         // Unrelated topic should not be marked adjacent
         expect(scores.anatomy.isAdjacent).toBe(false);
      });
   });

   describe("Play habit psychology profiler", () => {
      it("classifies single-topic grinders as specialists", () => {
         const seq = Array(14).fill("logos").concat(["flag_bearer", "logos"]);
         const habit = computePlayHabitProfile(seq);
         expect(habit.archetype).toBe("specialist");
         expect(habit.explorationIndex).toBeLessThan(0.35);
         expect(habit.dominantCategories[0]).toBe("logos");
      });

      it("classifies multi-topic hoppers as explorers", () => {
         const seq = [
            "logos",
            "flag_bearer",
            "geography",
            "history",
            "bible",
            "football",
            "maths",
            "chemistry",
            "mythology",
            "computers",
         ];
         const habit = computePlayHabitProfile(seq);
         expect(habit.archetype).toBe("explorer");
         expect(habit.explorationIndex).toBeGreaterThan(0.68);
      });

      it("classifies 3-topic rotators as balanced", () => {
         const seq = [
            "logos",
            "logos",
            "logos",
            "flag_bearer",
            "flag_bearer",
            "flag_bearer",
            "football",
            "football",
            "logos",
            "logos",
            "flag_bearer",
            "flag_bearer",
         ];
         const habit = computePlayHabitProfile(seq);
         expect(habit.archetype).toBe("balanced");
         expect(habit.explorationIndex).toBeGreaterThanOrEqual(0.35);
         expect(habit.explorationIndex).toBeLessThanOrEqual(0.68);
      });
   });

   describe("Subtle hidden nudges & zero-explanation rule", () => {
      it("returns null on cold start when user has no played signal", () => {
         const nudge = pickLobbyNudge({ topicProgressMap: {} });
         expect(nudge).toBeNull();
      });

      it("never exposes accuracy, win rate, or 'why' rationale in prompt text", () => {
         const progressMap: Record<string, TopicCategoryProgress> = {
            flag_bearer: makeProgress({ category: "flag_bearer" }),
            logos: makeProgress({ category: "logos", games_won: 9 }),
         };
         const lobbyNudge = pickLobbyNudge({ topicProgressMap: progressMap, ignoreCooldown: true });
         const goNudge = pickGameOverNudge({
            currentCategory: "chemistry",
            outcome: "loss",
            topicProgressMap: progressMap,
         });
         const detailsNudge = pickTopicDetailsNudge({
            currentCategory: "flag_bearer",
            topicProgressMap: progressMap,
         });

         for (const n of [lobbyNudge, goNudge, detailsNudge]) {
            expect(n).not.toBeNull();
            expect(n!.promptText).not.toMatch(/%|accuracy|win rate|because|recommend|good at|crush/i);
         }
      });

      it("respects specialist psychology on wins (no distraction) and nudges after 2 losses", () => {
         const specialistHabits: PlayHabitsState = {
            recent_sequence: Array(12).fill("logos"),
            nudge_state: {},
         };
         const progressMap: Record<string, TopicCategoryProgress> = {
            logos: makeProgress({ category: "logos" }),
            flag_bearer: makeProgress({ category: "flag_bearer" }),
         };

         // On a win, specialist is left in flow
         const onWin = pickGameOverNudge({
            currentCategory: "logos",
            outcome: "win",
            topicProgressMap: progressMap,
            playHabits: specialistHabits,
            sessionRhythm: {
               consecutiveLosses: 0,
               lastCategory: "logos",
               sameTopicRunCount: 2,
               updatedAt: Date.now(),
            },
         });
         expect(onWin).toBeNull();

         // After 2 consecutive losses, offers subtle switch to another strong topic
         const onTwoLosses = pickGameOverNudge({
            currentCategory: "logos",
            outcome: "loss",
            scoreDiff: -18,
            topicProgressMap: progressMap,
            playHabits: specialistHabits,
            sessionRhythm: {
               consecutiveLosses: 2,
               lastCategory: "logos",
               sameTopicRunCount: 2,
               updatedAt: Date.now(),
            },
         });
         expect(onTwoLosses).not.toBeNull();
         expect(onTwoLosses!.categoryId).toBe("flag_bearer");
      });

      it("favors fresh high-affinity adjacent arenas for explorers", () => {
         const explorerHabits: PlayHabitsState = {
            recent_sequence: [
               "flag_bearer",
               "logos",
               "football",
               "history",
               "bible",
               "maths",
               "chemistry",
               "computers",
               "flag_bearer",
            ],
            nudge_state: {},
         };
         const progressMap: Record<string, TopicCategoryProgress> = {
            flag_bearer: makeProgress({
               category: "flag_bearer",
               games_played: 10,
               games_won: 9,
               total_questions: 70,
               correct_questions: 64,
               total_correct_time_ms: 64 * 1800,
               rating: 1420,
            }),
         };

         const nudge = pickLobbyNudge({
            topicProgressMap: progressMap,
            playHabits: explorerHabits,
            ignoreCooldown: true,
         });
         expect(nudge).not.toBeNull();
         // Should suggest unplayed high-affinity neighbor (geography) for an explorer
         expect(nudge!.categoryId).toBe("geography");
      });

      it("enforces dismiss cooldowns and backs off globally after dismiss", () => {
         const now = 1_700_000_000_000;
         const progressMap: Record<string, TopicCategoryProgress> = {
            flag_bearer: makeProgress({ category: "flag_bearer" }),
         };

         const first = pickLobbyNudge({ topicProgressMap: progressMap, now });
         expect(first).not.toBeNull();

         recordNudgeFeedback(first!.categoryId, "shown", null, now);
         recordNudgeFeedback(first!.categoryId, "dismissed", null, now + 1000);

         // Within 12m dismiss cooldown -> suppressed
         const tooSoon = pickLobbyNudge({
            topicProgressMap: progressMap,
            now: now + 5 * 60 * 1000,
         });
         expect(tooSoon).toBeNull();

         // After 15m, dismissed category itself is still on 24h cooldown so a different adjacent pick is chosen
         const later = pickLobbyNudge({
            topicProgressMap: progressMap,
            now: now + 15 * 60 * 1000,
         });
         expect(later?.categoryId).not.toBe(first!.categoryId);
      });
   });

   describe("Local recording, history hydration & cloud merge", () => {
      it("records match affinity idempotently and merges with cloud data", () => {
         const answers = Array.from({ length: 7 }, (_, i) => ({
            correct: i < 6,
            time_taken: 2.0,
         }));

         recordTopicMatchAffinity({
            userId: null,
            matchId: "m-101",
            category: "logos",
            answers,
            outcome: "win",
            now: 1_700_000_000_000,
         });
         // Duplicate call with same matchId is ignored
         recordTopicMatchAffinity({
            userId: null,
            matchId: "m-101",
            category: "logos",
            answers,
            outcome: "win",
            now: 1_700_000_000_500,
         });

         let store = loadLocalTopicAffinityStore();
         expect(store.topics.logos.totalQuestions).toBe(7);
         expect(store.topics.logos.correctQuestions).toBe(6);
         expect(store.playHabits.recent_sequence).toEqual(["logos"]);

         // Cloud sync reconciles higher cloud totals and sequence cleanly
         store = syncAffinityFromCloud(
            {
               logos: makeProgress({
                  category: "logos",
                  total_questions: 35,
                  correct_questions: 30,
                  total_correct_time_ms: 60000,
               }),
            },
            {
               recent_sequence: ["flag_bearer", "logos", "logos"],
               nudge_state: { total_shown: 2, total_accepted: 1 },
            },
         );

         expect(store.topics.logos.totalQuestions).toBe(35);
         expect(store.playHabits.recent_sequence).toEqual(["flag_bearer", "logos", "logos"]);
         expect(store.playHabits.nudge_state.total_accepted).toBe(1);
      });

      it("hydrates per-question accuracy from server match history rows", () => {
         const store = hydrateAffinityFromHistory(
            [
               {
                  id: "hist-1",
                  category: "football",
                  player1_id: "user-1",
                  player2_id: "bot-1",
                  p1_score: 130,
                  p2_score: 95,
                  completed_at: "2026-12-19T12:00:00Z",
                  p1_answers: [
                     { correct: true, time_taken: 1.8 },
                     { correct: true, time_taken: 2.1 },
                     { correct: true, time_taken: 2.0 },
                     { correct: true, time_taken: 2.4 },
                     { correct: true, time_taken: 1.9 },
                     { correct: true, time_taken: 2.2 },
                     { correct: false, time_taken: 3.5 },
                  ],
               },
            ],
            "user-1",
         );

         expect(store.topics.football.totalQuestions).toBe(7);
         expect(store.topics.football.correctQuestions).toBe(6);
      });
   });
});
