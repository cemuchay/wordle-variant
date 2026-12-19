import { describe, it, expect } from "vitest";
import { CATEGORIES } from "../wordup/shared/constants";
import {
   calculateHiddenMmrDelta,
   calculateQuizUpSubGamesXp,
   clampHiddenMmr,
   cumulativeXpForLevel,
   extractSubGameInputsFromMatch,
   formatRankingMonthLabel,
   getCurrentRankingMonthWat,
   getLevelFromXp,
   getLevelProgressFromXp,
   getMonthResetDateWat,
   getNextMonthlyResetCountdownWat,
   getNextTopicTitleUnlock,
   getPreviousRankingMonthWat,
   getQuizUpTopicTitle,
   xpRequiredForNextLevel,
} from "../wordup/shared/quizupRanking";
import { calculateMatchRewards } from "../wordup/shared/xpCalculator";
import { generateSyntheticBotIdentity } from "../wordup/shared/botIdentityGenerator";

describe("WordUp QuizUp Ranking Engine", () => {
   describe("WAT (Africa/Lagos) Monthly Calendar & Auto-Reset", () => {
      it("rolls over to the new month at exactly 00:00 WAT (23:00 UTC on the last day)", () => {
         // 2026-12-31 22:59:59 UTC = 2026-12-31 23:59:59 WAT -> still 2026-12
         const beforeMidnightWat = new Date("2026-12-31T22:59:59Z");
         expect(getCurrentRankingMonthWat(beforeMidnightWat)).toBe("2026-12");
         expect(getPreviousRankingMonthWat(beforeMidnightWat)).toBe("2026-11");

         // 2026-12-31 23:00:00 UTC = 2027-01-01 00:00:00 WAT -> rolled over to 2027-01!
         const atMidnightWat = new Date("2026-12-31T23:00:00Z");
         expect(getCurrentRankingMonthWat(atMidnightWat)).toBe("2027-01");
         expect(getPreviousRankingMonthWat(atMidnightWat)).toBe("2026-12");
      });

      it("computes the exact next WAT month reset timestamp and countdown", () => {
         const resetDate = getMonthResetDateWat("2026-12");
         expect(resetDate.toISOString()).toBe("2026-12-31T23:00:00.000Z");

         // 2 days, 3 hours before reset
         const sampleNow = new Date("2026-12-29T20:00:00Z");
         const cd = getNextMonthlyResetCountdownWat(sampleNow);
         expect(cd.periodMonth).toBe("2026-12");
         expect(cd.previousMonth).toBe("2026-11");
         expect(cd.monthLabel).toBe("December 2026");
         expect(cd.shortMonthLabel).toBe("Dec 2026");
         expect(cd.days).toBe(2);
         expect(cd.hours).toBe(3);
         expect(cd.shortLabel).toBe("2d 3h");
         expect(formatRankingMonthLabel("2027-01")).toBe("January 2027");
      });
   });

   describe("Per-Topic Level Curve (Parity With SQL wordup_level_from_xp)", () => {
      it("matches exact cumulative thresholds and caps step size at 1,500 XP after Lv 15", () => {
         expect(xpRequiredForNextLevel(1)).toBe(100);
         expect(xpRequiredForNextLevel(10)).toBe(1000);
         expect(xpRequiredForNextLevel(15)).toBe(1500);
         expect(xpRequiredForNextLevel(50)).toBe(1500);

         expect(cumulativeXpForLevel(1)).toBe(0);
         expect(cumulativeXpForLevel(2)).toBe(100);
         expect(cumulativeXpForLevel(5)).toBe(1000);
         expect(cumulativeXpForLevel(10)).toBe(4500);
         expect(cumulativeXpForLevel(15)).toBe(10500);
         expect(cumulativeXpForLevel(16)).toBe(12000);
         expect(cumulativeXpForLevel(20)).toBe(18000);
         expect(cumulativeXpForLevel(50)).toBe(63000);

         // Boundary checks around every transition
         expect(getLevelFromXp(0)).toBe(1);
         expect(getLevelFromXp(99)).toBe(1);
         expect(getLevelFromXp(100)).toBe(2);
         expect(getLevelFromXp(299)).toBe(2);
         expect(getLevelFromXp(300)).toBe(3);
         expect(getLevelFromXp(4499)).toBe(9);
         expect(getLevelFromXp(4500)).toBe(10);
         expect(getLevelFromXp(10499)).toBe(14);
         expect(getLevelFromXp(10500)).toBe(15);
         expect(getLevelFromXp(11999)).toBe(15);
         expect(getLevelFromXp(12000)).toBe(16);
         expect(getLevelFromXp(63000)).toBe(50);
      });

      it("computes accurate progress bar percentages", () => {
         const progress = getLevelProgressFromXp(4950);
         expect(progress.level).toBe(10);
         expect(progress.xpIntoLevel).toBe(450);
         expect(progress.xpNeededForNextLevel).toBe(1000);
         expect(progress.xpRemainingToNextLevel).toBe(550);
         expect(progress.progressPct).toBe(45);
      });
   });

   describe("QuizUp Match XP Calculation", () => {
      it("awards Score + Finish + Outcome + Perfect + Streak XP on wins and still rewards losses", () => {
         // Loss: 92 pts, 5/7 correct
         const loss = calculateQuizUpSubGamesXp([{ myScore: 92, oppScore: 118, correctCount: 5, totalRounds: 7 }], 3);
         expect(loss.matchScoreXp).toBe(92);
         expect(loss.finishBonusXp).toBe(40);
         expect(loss.outcomeBonusXp).toBe(0);
         expect(loss.perfectBonusXp).toBe(0);
         expect(loss.streakBonusXp).toBe(0);
         expect(loss.totalXpEarned).toBe(132);
         expect(loss.streakAfter).toBe(0);

         // Draw: 110 pts
         const draw = calculateQuizUpSubGamesXp([{ myScore: 110, oppScore: 110, correctCount: 6, totalRounds: 7 }], 2);
         expect(draw.outcomeBonusXp).toBe(50);
         expect(draw.totalXpEarned).toBe(200);
         expect(draw.streakAfter).toBe(2);

         // Perfect win on a 4-win streak (becomes 5-win streak -> +40 streak bonus)
         const win = calculateQuizUpSubGamesXp([{ myScore: 152, oppScore: 120, correctCount: 7, totalRounds: 7 }], 4);
         expect(win.matchScoreXp).toBe(152);
         expect(win.finishBonusXp).toBe(40);
         expect(win.outcomeBonusXp).toBe(100);
         expect(win.perfectBonusXp).toBe(40);
         expect(win.streakBonusXp).toBe(40);
         expect(win.totalXpEarned).toBe(372);
         expect(win.streakAfter).toBe(5);
      });

      it("caps streak bonus at +50 XP and handles Marathon 7-round splits cleanly", () => {
         const marathon = calculateQuizUpSubGamesXp(
            [
               { myScore: 130, oppScore: 100, correctCount: 6, totalRounds: 7 }, // win -> streak 6 -> +50 cap
               { myScore: 90, oppScore: 120, correctCount: 4, totalRounds: 7 },  // loss -> streak 0
               { myScore: 140, oppScore: 110, correctCount: 7, totalRounds: 7 }, // win -> streak 1 -> +0 streak, +40 perfect
            ],
            5,
         );
         expect(marathon.subGameCount).toBe(3);
         expect(marathon.winsCount).toBe(2);
         expect(marathon.lossesCount).toBe(1);
         expect(marathon.subGames[0].streakBonusXp).toBe(50);
         expect(marathon.subGames[1].totalXp).toBe(90 + 40);
         expect(marathon.subGames[2].perfectBonusXp).toBe(40);
         expect(marathon.totalXpEarned).toBe((130 + 40 + 100 + 50) + (90 + 40) + (140 + 40 + 100 + 40));
      });

      it("extracts match rewards consistently with xpCalculator", () => {
         const sampleMatch = {
            p1_score: 136,
            p2_score: 112,
            total_rounds: 7,
            p1_answers: Array.from({ length: 7 }, (_, idx) => ({ question_idx: idx, correct: true, points: idx === 6 ? 36 : 16.6 })),
            p2_answers: [],
         };
         const inputs = extractSubGameInputsFromMatch(sampleMatch, "player1", 7);
         expect(inputs).toEqual([{ myScore: 136, oppScore: 112, correctCount: 7, totalRounds: 7 }]);

         const reward = calculateMatchRewards(sampleMatch, "player1", 7);
         expect(reward.totalXpEarned).toBe(136 + 40 + 100 + 40);
      });
   });

   describe("Per-Topic Thematic Titles", () => {
      it("provides thematic title ladders for every active topic in CATEGORIES", () => {
         for (const cat of CATEGORIES) {
            const lv1 = getQuizUpTopicTitle(cat.id, 1);
            const lv10 = getQuizUpTopicTitle(cat.id, 10);
            const lv50 = getQuizUpTopicTitle(cat.id, 50);
            expect(lv1.length).toBeGreaterThan(2);
            expect(lv10.length).toBeGreaterThan(2);
            expect(lv50.length).toBeGreaterThan(2);
            expect(lv50).not.toBe(lv1);
         }

         expect(getQuizUpTopicTitle("physics", 1)).toBe("Observer");
         expect(getQuizUpTopicTitle("physics", 50)).toBe("Nobel Physicist");
         expect(getQuizUpTopicTitle("mixed", 10)).toBe("Wordsmith");
         expect(getNextTopicTitleUnlock("physics", 1)).toEqual({ minLevel: 5, title: "Newtonian" });
         expect(getNextTopicTitleUnlock("physics", 50)).toBeNull();
      });
   });

   describe("Fixed Symmetric Hidden MMR & Fair Synthetic Bot Caps", () => {
      it("properly deducts symmetric MMR on losses (fixes the historical -2 loss clamp bug)", () => {
         // Equal MMR loss MUST lose -16, NOT -2!
         expect(calculateHiddenMmrDelta(1200, 1200, "loss")).toBe(-16);
         expect(calculateHiddenMmrDelta(1200, 1200, "win")).toBe(16);
         expect(calculateHiddenMmrDelta(1200, 1200, "draw")).toBe(0);

         // Huge underdog losing still loses at least -2 (not 0)
         expect(calculateHiddenMmrDelta(600, 1900, "loss")).toBe(-2);
         // Heavy favorite losing drops significantly (up to -32)
         expect(calculateHiddenMmrDelta(1900, 600, "loss")).toBeLessThanOrEqual(-30);
         // Heavy favorite winning gains minimum +2
         expect(calculateHiddenMmrDelta(1900, 600, "win")).toBe(2);
         expect(clampHiddenMmr(16937)).toBe(2000);
      });

      it("prevents newly spawned synthetic bots from cloning corrupted 16,900+ ratings or inflated XP", () => {
         for (let i = 0; i < 30; i++) {
            const bot = generateSyntheticBotIdentity(16919, "NG");
            expect(bot.rating).toBeGreaterThanOrEqual(600);
            expect(bot.rating).toBeLessThanOrEqual(1950);
            expect(bot.xp).toBeGreaterThanOrEqual(150);
            expect(bot.xp).toBeLessThanOrEqual(4500);
            expect(bot.level).toBeLessThanOrEqual(10);
         }
      });
   });
});
