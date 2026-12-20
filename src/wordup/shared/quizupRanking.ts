import { HIDDEN_MMR, MONTHLY_RANKING, QUIZUP_XP } from "../../constants/wordup";
import type { MatchOutcome } from "./streakUtils";

// ── WAT (Africa/Lagos, UTC+1, no DST) Monthly Calendar Helpers ─────────────

const WAT_OFFSET_MS = MONTHLY_RANKING.UTC_OFFSET_MINUTES * 60 * 1000;

const MONTH_SHORT_NAMES = [
   "Jan", "Feb", "Mar", "Apr", "May", "Jun",
   "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
] as const;

const MONTH_LONG_NAMES = [
   "January", "February", "March", "April", "May", "June",
   "July", "August", "September", "October", "November", "December",
] as const;

function toWatShiftedDate(now: Date | number = Date.now()): Date {
   const ms = typeof now === "number" ? now : now.getTime();
   return new Date(ms + WAT_OFFSET_MS);
}

/**
 * Returns the active monthly ranking period key (`YYYY-MM`) in West Africa Time (`Africa/Lagos`, UTC+1).
 */
export function getCurrentRankingMonthWat(now: Date | number = Date.now()): string {
   const shifted = toWatShiftedDate(now);
   const year = shifted.getUTCFullYear();
   const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
   return `${year}-${month}`;
}

/**
 * Returns the previous calendar month key (`YYYY-MM`) in WAT.
 */
export function getPreviousRankingMonthWat(now: Date | number = Date.now()): string {
   const shifted = toWatShiftedDate(now);
   let year = shifted.getUTCFullYear();
   let monthIndex = shifted.getUTCMonth() - 1;
   if (monthIndex < 0) {
      monthIndex = 11;
      year -= 1;
   }
   return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

/**
 * Parses `YYYY-MM` and returns the exact UTC Date representing the next month's
 * reset boundary (`00:00:00 WAT` on the 1st of the next month).
 */
export function getMonthResetDateWat(periodMonth?: string, now: Date | number = Date.now()): Date {
   const key = periodMonth || getCurrentRankingMonthWat(now);
   const [yearStr, monthStr] = key.split("-");
   const year = Number(yearStr);
   const month = Number(monthStr); // 1..12
   if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
      const shifted = toWatShiftedDate(now);
      const nextMonthUtcMs = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth() + 1, 1, 0, 0, 0) - WAT_OFFSET_MS;
      return new Date(nextMonthUtcMs);
   }
   const nextYear = month === 12 ? year + 1 : year;
   const nextMonthIndex = month === 12 ? 0 : month;
   const resetUtcMs = Date.UTC(nextYear, nextMonthIndex, 1, 0, 0, 0) - WAT_OFFSET_MS;
   return new Date(resetUtcMs);
}

export interface MonthlyResetCountdown {
   periodMonth: string;
   previousMonth: string;
   monthLabel: string;
   shortMonthLabel: string;
   resetsAtIso: string;
   days: number;
   hours: number;
   minutes: number;
   shortLabel: string;
}

/**
 * Formats a `YYYY-MM` period key into a human label like `"December 2026"` or `"Dec 2026"`.
 */
export function formatRankingMonthLabel(periodMonth: string, short = false): string {
   const [yearStr, monthStr] = periodMonth.split("-");
   const monthIdx = Number(monthStr) - 1;
   if (!yearStr || !Number.isFinite(monthIdx) || monthIdx < 0 || monthIdx > 11) {
      return periodMonth;
   }
   const name = short ? MONTH_SHORT_NAMES[monthIdx] : MONTH_LONG_NAMES[monthIdx];
   return `${name} ${yearStr}`;
}

/**
 * Computes the live monthly reset countdown aligned to WAT (`Africa/Lagos`, UTC+1).
 */
export function getNextMonthlyResetCountdownWat(now: Date | number = Date.now()): MonthlyResetCountdown {
   const nowMs = typeof now === "number" ? now : now.getTime();
   const periodMonth = getCurrentRankingMonthWat(nowMs);
   const previousMonth = getPreviousRankingMonthWat(nowMs);
   const resetDate = getMonthResetDateWat(periodMonth, nowMs);
   const diffMs = Math.max(0, resetDate.getTime() - nowMs);

   const totalMinutes = Math.floor(diffMs / (60 * 1000));
   const days = Math.floor(totalMinutes / (60 * 24));
   const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
   const minutes = totalMinutes % 60;

   let shortLabel: string;
   if (days >= 1) {
      shortLabel = `${days}d ${hours}h`;
   } else if (hours >= 1) {
      shortLabel = `${hours}h ${minutes}m`;
   } else {
      shortLabel = `${Math.max(1, minutes)}m`;
   }

   return {
      periodMonth,
      previousMonth,
      monthLabel: formatRankingMonthLabel(periodMonth, false),
      shortMonthLabel: formatRankingMonthLabel(periodMonth, true),
      resetsAtIso: resetDate.toISOString(),
      days,
      hours,
      minutes,
      shortLabel,
   };
}

// ── QuizUp Per-Topic Level Curve (100% Parity With SQL wordup_level_from_xp) ─

/**
 * XP required to advance from `level` to `level + 1`.
 * Level 1->2 = 100, Level 2->3 = 200, ..., Level 15->16 = 1500, and capped at 1500 thereafter.
 */
export function xpRequiredForNextLevel(level: number): number {
   const safeLevel = Math.max(1, Math.floor(level));
   return Math.min(QUIZUP_XP.LEVEL_STEP_CAP, safeLevel * QUIZUP_XP.LEVEL_STEP_UNIT);
}

/**
 * Total cumulative XP required to reach `level` (Level 1 = 0 XP, Level 10 = 4,500 XP, Level 15 = 10,500 XP).
 */
export function cumulativeXpForLevel(level: number): number {
   const safeLevel = Math.max(1, Math.floor(level));
   if (safeLevel <= 15) {
      return 50 * (safeLevel - 1) * safeLevel;
   }
   return 10500 + (safeLevel - 15) * QUIZUP_XP.LEVEL_STEP_CAP;
}

/**
 * Computes exact QuizUp Level from cumulative XP (unlimited levels).
 */
export function getLevelFromXp(xp: number): number {
   const safeXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
   if (safeXp === 0) return 1;
   if (safeXp >= 10500) {
      return 15 + Math.floor((safeXp - 10500) / QUIZUP_XP.LEVEL_STEP_CAP);
   }
   let level = Math.floor((1 + Math.sqrt(1 + 0.08 * safeXp)) / 2);
   while (cumulativeXpForLevel(level + 1) <= safeXp) level += 1;
   while (level > 1 && cumulativeXpForLevel(level) > safeXp) level -= 1;
   return Math.max(1, level);
}

export interface TopicLevelProgress {
   level: number;
   totalXp: number;
   currentLevelFloorXp: number;
   nextLevelThresholdXp: number;
   xpIntoLevel: number;
   xpNeededForNextLevel: number;
   xpRemainingToNextLevel: number;
   progressPct: number;
}

/**
 * Computes full progress-bar breakdown for a topic's cumulative XP.
 */
export function getLevelProgressFromXp(xp: number): TopicLevelProgress {
   const totalXp = Math.max(0, Math.floor(Number.isFinite(xp) ? xp : 0));
   const level = getLevelFromXp(totalXp);
   const currentLevelFloorXp = cumulativeXpForLevel(level);
   const xpNeededForNextLevel = xpRequiredForNextLevel(level);
   const nextLevelThresholdXp = currentLevelFloorXp + xpNeededForNextLevel;
   const xpIntoLevel = Math.max(0, totalXp - currentLevelFloorXp);
   const xpRemainingToNextLevel = Math.max(0, nextLevelThresholdXp - totalXp);
   const progressPct = Math.min(
      100,
      Math.max(0, Math.round((xpIntoLevel / Math.max(1, xpNeededForNextLevel)) * 100)),
   );

   return {
      level,
      totalXp,
      currentLevelFloorXp,
      nextLevelThresholdXp,
      xpIntoLevel,
      xpNeededForNextLevel,
      xpRemainingToNextLevel,
      progressPct,
   };
}

// ── QuizUp Match XP Formula (Single Match & Marathon Chunks) ───────────────

export interface SubGameXpInput {
   myScore: number;
   oppScore: number;
   correctCount: number;
   totalRounds?: number;
}

export interface SubGameXpResult {
   gameIndex: number;
   roundRange: [number, number];
   myScore: number;
   oppScore: number;
   correctCount: number;
   outcome: "win" | "draw" | "loss";
   matchScoreXp: number;
   finishBonusXp: number;
   outcomeBonusXp: number;
   perfectBonusXp: number;
   streakBonusXp: number;
   totalXp: number;
   streakAfter: number;
}

export interface QuizUpMatchXpSummary {
   totalQuestions: number;
   subGameCount: number;
   subGames: SubGameXpResult[];
   matchScoreXp: number;
   finishBonusXp: number;
   outcomeBonusXp: number;
   perfectBonusXp: number;
   streakBonusXp: number;
   totalXpEarned: number;
   totalCorrectAnswers: number;
   winsCount: number;
   drawsCount: number;
   lossesCount: number;
   outcomes: MatchOutcome[];
   overallWinner: boolean;
   overallDraw: boolean;
   streakAfter: number;
}

/**
 * Calculates QuizUp XP for one or more 7-round games (single match or Marathon split).
 * Matches the SQL RPC `public.record_wordup_match_result` formula 1:1.
 */
export function calculateQuizUpSubGamesXp(
   subGameInputs: SubGameXpInput[],
   startingTopicWinStreak = 0,
): QuizUpMatchXpSummary {
   const safeInputs = subGameInputs.length > 0
      ? subGameInputs
      : [{ myScore: 0, oppScore: 0, correctCount: 0, totalRounds: 7 }];

   const subGames: SubGameXpResult[] = [];
   const outcomes: MatchOutcome[] = [];

   let streak = Math.max(0, Math.floor(startingTopicWinStreak));
   let totalMatchScoreXp = 0;
   let totalFinishBonusXp = 0;
   let totalOutcomeBonusXp = 0;
   let totalPerfectBonusXp = 0;
   let totalStreakBonusXp = 0;
   let totalCorrectAnswers = 0;
   let totalQuestions = 0;
   let winsCount = 0;
   let drawsCount = 0;
   let lossesCount = 0;
   let overallMyScore = 0;
   let overallOppScore = 0;

   for (let g = 0; g < safeInputs.length; g++) {
      const item = safeInputs[g];
      const rounds = Math.max(1, Math.floor(item.totalRounds ?? 7));
      const myScore = Math.max(0, Math.round(item.myScore || 0));
      const oppScore = Math.max(0, Math.round(item.oppScore || 0));
      const correctCount = Math.max(0, Math.min(rounds, Math.floor(item.correctCount || 0)));

      overallMyScore += myScore;
      overallOppScore += oppScore;
      totalQuestions += rounds;
      totalCorrectAnswers += correctCount;

      let outcome: "win" | "draw" | "loss";
      if (myScore > oppScore) {
         outcome = "win";
         winsCount += 1;
         outcomes.push("win");
         streak += 1;
      } else if (myScore === oppScore) {
         outcome = "draw";
         drawsCount += 1;
         outcomes.push("tie");
      } else {
         outcome = "loss";
         lossesCount += 1;
         outcomes.push("loss");
         streak = 0;
      }

      const matchScoreXp = Math.min(QUIZUP_XP.MAX_MATCH_SCORE_XP, myScore);
      const finishBonusXp = QUIZUP_XP.FINISH_BONUS;
      const outcomeBonusXp =
         outcome === "win"
            ? QUIZUP_XP.WIN_BONUS
            : outcome === "draw"
              ? QUIZUP_XP.DRAW_BONUS
              : 0;
      const perfectBonusXp = rounds >= 7 && correctCount >= rounds ? QUIZUP_XP.PERFECT_BONUS : 0;
      const streakBonusXp =
         outcome === "win" && streak >= 2
            ? Math.min(QUIZUP_XP.STREAK_MAX_STEPS, streak - 1) * QUIZUP_XP.STREAK_STEP_BONUS
            : 0;

      const totalXp =
         matchScoreXp +
         finishBonusXp +
         outcomeBonusXp +
         perfectBonusXp +
         streakBonusXp;

      totalMatchScoreXp += matchScoreXp;
      totalFinishBonusXp += finishBonusXp;
      totalOutcomeBonusXp += outcomeBonusXp;
      totalPerfectBonusXp += perfectBonusXp;
      totalStreakBonusXp += streakBonusXp;

      const startRound = g * 7 + 1;
      const endRound = startRound + rounds - 1;

      subGames.push({
         gameIndex: g,
         roundRange: [startRound, endRound],
         myScore,
         oppScore,
         correctCount,
         outcome,
         matchScoreXp,
         finishBonusXp,
         outcomeBonusXp,
         perfectBonusXp,
         streakBonusXp,
         totalXp,
         streakAfter: streak,
      });
   }

   const totalXpEarned =
      totalMatchScoreXp +
      totalFinishBonusXp +
      totalOutcomeBonusXp +
      totalPerfectBonusXp +
      totalStreakBonusXp;

   return {
      totalQuestions,
      subGameCount: subGames.length,
      subGames,
      matchScoreXp: totalMatchScoreXp,
      finishBonusXp: totalFinishBonusXp,
      outcomeBonusXp: totalOutcomeBonusXp,
      perfectBonusXp: totalPerfectBonusXp,
      streakBonusXp: totalStreakBonusXp,
      totalXpEarned,
      totalCorrectAnswers,
      winsCount,
      drawsCount,
      lossesCount,
      outcomes,
      overallWinner: overallMyScore > overallOppScore,
      overallDraw: overallMyScore === overallOppScore,
      streakAfter: streak,
   };
}

/**
 * Extracts per-7-round sub-game inputs from a WordUp match record (`wordup_matches` or `wordup_async_matches`).
 */
export function extractSubGameInputsFromMatch(
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   matchData: any,
   role: "player1" | "player2" | null,
   questionsCount?: number,
): SubGameXpInput[] {
   const isP1 = role === "player1";
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   const myAnswers: any[] = (isP1 ? matchData?.p1_answers : matchData?.p2_answers) || [];
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   const oppAnswers: any[] = (isP1 ? matchData?.p2_answers : matchData?.p1_answers) || [];

   const isMarathon = !!matchData?.is_marathon || (matchData?.total_rounds && matchData.total_rounds > 7);
   const totalQuestions = questionsCount || matchData?.total_rounds || (Array.isArray(matchData?.questions) ? matchData.questions.length : 7) || 7;
   const subGameCount = isMarathon ? Math.max(1, Math.round(totalQuestions / 7)) : 1;

   if (subGameCount === 1) {
      const myScore = isP1 ? (matchData?.p1_score || 0) : (matchData?.p2_score || 0);
      const oppScore = isP1 ? (matchData?.p2_score || 0) : (matchData?.p1_score || 0);
      const correctCount = myAnswers.filter((a) => a?.correct).length;
      return [{ myScore, oppScore, correctCount, totalRounds: Math.min(7, totalQuestions) || 7 }];
   }

   const chunks: SubGameXpInput[] = [];
   for (let g = 0; g < subGameCount; g++) {
      const startIdx = g * 7;
      const endIdx = Math.min(totalQuestions, (g + 1) * 7);
      let mySubScore = 0;
      let oppSubScore = 0;
      let correctCount = 0;

      for (let idx = startIdx; idx < endIdx; idx++) {
         const myAns = myAnswers.find((a) => a?.question_idx === idx) ?? myAnswers[idx];
         const oppAns = oppAnswers.find((a) => a?.question_idx === idx) ?? oppAnswers[idx];
         mySubScore += myAns?.points || 0;
         oppSubScore += oppAns?.points || 0;
         if (myAns?.correct) correctCount += 1;
      }

      chunks.push({
         myScore: mySubScore,
         oppScore: oppSubScore,
         correctCount,
         totalRounds: Math.max(1, endIdx - startIdx),
      });
   }

   return chunks;
}

// ── Fixed Hidden Matchmaking MMR (Symmetric, Bounded 600–2000) ─────────────

/**
 * Clamps hidden matchmaking MMR strictly into `[600, 2000]`.
 */
export function clampHiddenMmr(mmr: number | null | undefined, maxCap: number = HIDDEN_MMR.CEILING): number {
   if (typeof mmr !== "number" || !Number.isFinite(mmr)) return HIDDEN_MMR.DEFAULT;
   return Math.max(HIDDEN_MMR.FLOOR, Math.min(maxCap, Math.round(mmr)));
}

/**
 * Computes symmetric hidden MMR delta for matchmaking & bot difficulty calibration.
 * Fixes the historical inverted `-2` loss clamp bug and removes non-zero-sum accuracy inflation.
 */
export function calculateHiddenMmrDelta(
   myMmr: number,
   oppMmr: number,
   outcome: "win" | "draw" | "loss",
): number {
   const me = clampHiddenMmr(myMmr);
   const opp = clampHiddenMmr(oppMmr);
   const expected = 1 / (1 + Math.pow(10, (opp - me) / HIDDEN_MMR.DIVISOR));
   const actual = outcome === "win" ? 1 : outcome === "draw" ? 0.5 : 0;
   let delta = Math.round(HIDDEN_MMR.K_FACTOR * (actual - expected));

   if (outcome === "win" && delta < HIDDEN_MMR.MIN_GAIN_ON_WIN) {
      delta = HIDDEN_MMR.MIN_GAIN_ON_WIN;
   } else if (outcome === "loss" && delta > HIDDEN_MMR.MIN_LOSS_ON_LOSS) {
      delta = HIDDEN_MMR.MIN_LOSS_ON_LOSS;
   }

   return delta;
}

// ── Per-Topic QuizUp Title Ladders (Unlocked at Level Milestones) ──────────

export interface TopicTitleMilestone {
   minLevel: number;
   title: string;
}

/**
 * QuizUp-style thematic titles unlocked by Topic Level (descending minLevel).
 * Covers every topic in `CATEGORIES` plus aliases.
 */
export const TOPIC_TITLE_LADDERS: Record<string, readonly TopicTitleMilestone[]> = {
   mixed: [
      { minLevel: 50, title: "Word Grandmaster" },
      { minLevel: 30, title: "Lexicon Lord" },
      { minLevel: 20, title: "Logophile" },
      { minLevel: 10, title: "Wordsmith" },
      { minLevel: 5, title: "Linguist" },
      { minLevel: 1, title: "Word Novice" },
   ],
   reverse_wordle: [
      { minLevel: 50, title: "Cipher Oracle" },
      { minLevel: 30, title: "Pattern Savant" },
      { minLevel: 20, title: "Mastermind" },
      { minLevel: 10, title: "Codebreaker" },
      { minLevel: 5, title: "Deductionist" },
      { minLevel: 1, title: "Grid Seeker" },
   ],
   english_language: [
      { minLevel: 50, title: "Lexicographer" },
      { minLevel: 30, title: "Rhetorician" },
      { minLevel: 20, title: "Grammarian" },
      { minLevel: 10, title: "Wordsmith" },
      { minLevel: 5, title: "Scribe" },
      { minLevel: 1, title: "Apprentice" },
   ],
   maths: [
      { minLevel: 50, title: "Human Computer" },
      { minLevel: 30, title: "Number Master" },
      { minLevel: 20, title: "Mathemagician" },
      { minLevel: 10, title: "Arithmetician" },
      { minLevel: 5, title: "Calculator" },
      { minLevel: 1, title: "Counter" },
   ],
   advanced_maths: [
      { minLevel: 50, title: "Fields Medalist" },
      { minLevel: 30, title: "Theorist" },
      { minLevel: 20, title: "Algebraist" },
      { minLevel: 10, title: "Geometer" },
      { minLevel: 5, title: "Analyst" },
      { minLevel: 1, title: "Initiate" },
   ],
   chemistry: [
      { minLevel: 50, title: "Nobel Chemist" },
      { minLevel: 30, title: "Elemental Sage" },
      { minLevel: 20, title: "Catalyst" },
      { minLevel: 10, title: "Mole Master" },
      { minLevel: 5, title: "Alchemist" },
      { minLevel: 1, title: "Lab Novice" },
   ],
   physics: [
      { minLevel: 50, title: "Nobel Physicist" },
      { minLevel: 30, title: "Relativist" },
      { minLevel: 20, title: "Quantum Mind" },
      { minLevel: 10, title: "Field Theorist" },
      { minLevel: 5, title: "Newtonian" },
      { minLevel: 1, title: "Observer" },
   ],
   logos: [
      { minLevel: 50, title: "Madison Ave Legend" },
      { minLevel: 30, title: "Brand Icon" },
      { minLevel: 20, title: "Creative Director" },
      { minLevel: 10, title: "Identity Pro" },
      { minLevel: 5, title: "Logo Scout" },
      { minLevel: 1, title: "Window Shopper" },
   ],
   computers: [
      { minLevel: 50, title: "Turing Laureate" },
      { minLevel: 30, title: "10x Wizard" },
      { minLevel: 20, title: "Principal Engineer" },
      { minLevel: 10, title: "Systems Architect" },
      { minLevel: 5, title: "Full Stack" },
      { minLevel: 1, title: "Hello World" },
   ],
   mythology: [
      { minLevel: 50, title: "Mythkeeper" },
      { minLevel: 30, title: "Olympian" },
      { minLevel: 20, title: "Valkyrie" },
      { minLevel: 10, title: "Demigod" },
      { minLevel: 5, title: "Oracle" },
      { minLevel: 1, title: "Mortal" },
   ],
   anatomy: [
      { minLevel: 50, title: "Hippocrates" },
      { minLevel: 30, title: "Neurologist" },
      { minLevel: 20, title: "Chief Surgeon" },
      { minLevel: 10, title: "Diagnostician" },
      { minLevel: 5, title: "Resident" },
      { minLevel: 1, title: "First Aider" },
   ],
   flag_bearer: [
      { minLevel: 50, title: "Grand Vexillologist" },
      { minLevel: 30, title: "World Envoy" },
      { minLevel: 20, title: "Cartographer" },
      { minLevel: 10, title: "Flag Bearer" },
      { minLevel: 5, title: "Voyager" },
      { minLevel: 1, title: "Wayfarer" },
   ],
   football: [
      { minLevel: 50, title: "Ballon d'Or" },
      { minLevel: 30, title: "Tactical Genius" },
      { minLevel: 20, title: "Club Captain" },
      { minLevel: 10, title: "Playmaker" },
      { minLevel: 5, title: "First Team" },
      { minLevel: 1, title: "Academy Prospect" },
   ],
   sports: [
      { minLevel: 50, title: "Hall of Famer" },
      { minLevel: 30, title: "Olympian" },
      { minLevel: 20, title: "All-Star" },
      { minLevel: 10, title: "Pro Athlete" },
      { minLevel: 5, title: "Contender" },
      { minLevel: 1, title: "Rookie" },
   ],
   geography: [
      { minLevel: 50, title: "Master Cartographer" },
      { minLevel: 30, title: "Globetrotter" },
      { minLevel: 20, title: "Atlas Keeper" },
      { minLevel: 10, title: "Navigator" },
      { minLevel: 5, title: "Explorer" },
      { minLevel: 1, title: "Scout" },
   ],
   bible: [
      { minLevel: 50, title: "Scripture Scholar" },
      { minLevel: 30, title: "Theologian" },
      { minLevel: 20, title: "Chronicler" },
      { minLevel: 10, title: "Scribe" },
      { minLevel: 5, title: "Disciple" },
      { minLevel: 1, title: "Seeker" },
   ],
   "global-politics": [
      { minLevel: 50, title: "Statesperson" },
      { minLevel: 30, title: "Ambassador" },
      { minLevel: 20, title: "Diplomat" },
      { minLevel: 10, title: "Policy Analyst" },
      { minLevel: 5, title: "Envoy" },
      { minLevel: 1, title: "Citizen" },
   ],
   history: [
      { minLevel: 50, title: "Grand Historian" },
      { minLevel: 30, title: "Timekeeper" },
      { minLevel: 20, title: "Archivist" },
      { minLevel: 10, title: "Chronicler" },
      { minLevel: 5, title: "Antiquarian" },
      { minLevel: 1, title: "Student" },
   ],
   general_knowledge: [
      { minLevel: 50, title: "Polymath" },
      { minLevel: 30, title: "Encyclopedia" },
      { minLevel: 20, title: "Trivia Maestro" },
      { minLevel: 10, title: "Quiz Whiz" },
      { minLevel: 5, title: "Curious Mind" },
      { minLevel: 1, title: "Challenger" },
   ],
   television: [
      { minLevel: 50, title: "Showrunner" },
      { minLevel: 30, title: "Prime Time Icon" },
      { minLevel: 20, title: "Series Critic" },
      { minLevel: 10, title: "Binge Master" },
      { minLevel: 5, title: "Couch Regular" },
      { minLevel: 1, title: "Pilot Viewer" },
   ],
   video_games: [
      { minLevel: 50, title: "Final Boss" },
      { minLevel: 30, title: "Speedrunner" },
      { minLevel: 20, title: "Esports Pro" },
      { minLevel: 10, title: "Completionist" },
      { minLevel: 5, title: "Button Masher" },
      { minLevel: 1, title: "Player One" },
   ],
   country_shapes: [
      { minLevel: 50, title: "Grand Cartographer" },
      { minLevel: 30, title: "Atlas Master" },
      { minLevel: 20, title: "Border Tracker" },
      { minLevel: 10, title: "Navigator" },
      { minLevel: 5, title: "Compass Scout" },
      { minLevel: 1, title: "Wayfarer" },
   ],
   signs_symbols: [
      { minLevel: 50, title: "Grand Semiotician" },
      { minLevel: 30, title: "Icon Oracle" },
      { minLevel: 20, title: "Signal Master" },
      { minLevel: 10, title: "Road Scholar" },
      { minLevel: 5, title: "Sign Spotter" },
      { minLevel: 1, title: "Pedestrian" },
   ],
   emoji_blitz: [
      { minLevel: 50, title: "Glyph Sovereign" },
      { minLevel: 30, title: "Emoji Whisperer" },
      { minLevel: 20, title: "Rebus Ace" },
      { minLevel: 10, title: "Vibe Decoder" },
      { minLevel: 5, title: "Emoji Scout" },
      { minLevel: 1, title: "Smiley Rookie" },
   ],
   color_eye: [
      { minLevel: 50, title: "Tetrachromat" },
      { minLevel: 30, title: "Prism Virtuoso" },
      { minLevel: 20, title: "Pantone Pro" },
      { minLevel: 10, title: "Hue Hunter" },
      { minLevel: 5, title: "Shade Spotter" },
      { minLevel: 1, title: "First Glance" },
   ],
   football_kits: [
      { minLevel: 50, title: "Kit Historian" },
      { minLevel: 30, title: "Ultras Legend" },
      { minLevel: 20, title: "Shirt Collector" },
      { minLevel: 10, title: "Matchday Pro" },
      { minLevel: 5, title: "Terrace Fan" },
      { minLevel: 1, title: "Sunday League" },
   ],
   landmarks: [
      { minLevel: 50, title: "World Wonderer" },
      { minLevel: 30, title: "Jetsetter" },
      { minLevel: 20, title: "Skyline Savant" },
      { minLevel: 10, title: "Monument Guide" },
      { minLevel: 5, title: "Sightseer" },
      { minLevel: 1, title: "Day Tripper" },
   ],
   animals: [
      { minLevel: 50, title: "Apex Naturalist" },
      { minLevel: 30, title: "Safari Ranger" },
      { minLevel: 20, title: "Wildlife Tracker" },
      { minLevel: 10, title: "Zoologist" },
      { minLevel: 5, title: "Trail Spotter" },
      { minLevel: 1, title: "Nature Scout" },
   ],
   space_cosmos: [
      { minLevel: 50, title: "Galactic Explorer" },
      { minLevel: 30, title: "Star Commander" },
      { minLevel: 20, title: "Astrophysicist" },
      { minLevel: 10, title: "Astronaut" },
      { minLevel: 5, title: "Rocket Cadet" },
      { minLevel: 1, title: "Stargazer" },
   ],
   dinosaurs: [
      { minLevel: 50, title: "Apex Rex" },
      { minLevel: 30, title: "Jurassic Legend" },
      { minLevel: 20, title: "Paleontologist" },
      { minLevel: 10, title: "Fossil Hunter" },
      { minLevel: 5, title: "Dino Tracker" },
      { minLevel: 1, title: "Hatchling" },
   ],
   shapes_time: [
      { minLevel: 50, title: "Grand Timekeeper" },
      { minLevel: 30, title: "Geometry Wizard" },
      { minLevel: 20, title: "Compass Ace" },
      { minLevel: 10, title: "Pattern Whiz" },
      { minLevel: 5, title: "Shape Spotter" },
      { minLevel: 1, title: "Bright Spark" },
   ],
   cartoons_animation: [
      { minLevel: 50, title: "Animation Legend" },
      { minLevel: 30, title: "Toon Master" },
      { minLevel: 20, title: "Voice Director" },
      { minLevel: 10, title: "Cartoon Ace" },
      { minLevel: 5, title: "Saturday Regular" },
      { minLevel: 1, title: "Doodler" },
   ],
   world_foods: [
      { minLevel: 50, title: "Michelin Legend" },
      { minLevel: 30, title: "Executive Chef" },
      { minLevel: 20, title: "Spice Maestro" },
      { minLevel: 10, title: "Sous Chef" },
      { minLevel: 5, title: "Foodie" },
      { minLevel: 1, title: "Taster" },
   ],
   superheroes: [
      { minLevel: 50, title: "Cosmic Guardian" },
      { minLevel: 30, title: "Avenger Prime" },
      { minLevel: 20, title: "Capes & Lore Pro" },
      { minLevel: 10, title: "Defender" },
      { minLevel: 5, title: "Vigilante" },
      { minLevel: 1, title: "Sidekick" },
   ],
   movies: [
      { minLevel: 50, title: "Oscar Auteur" },
      { minLevel: 30, title: "Cinema Legend" },
      { minLevel: 20, title: "Film Critic" },
      { minLevel: 10, title: "Cinephile" },
      { minLevel: 5, title: "Movie Buff" },
      { minLevel: 1, title: "Ticket Holder" },
   ],
   music: [
      { minLevel: 50, title: "Hall of Fame Icon" },
      { minLevel: 30, title: "Platinum Legend" },
      { minLevel: 20, title: "Maestro" },
      { minLevel: 10, title: "Hitmaker" },
      { minLevel: 5, title: "DJ" },
      { minLevel: 1, title: "Listener" },
   ],
   naija_culture: [
      { minLevel: 50, title: "Grand Odogwu" },
      { minLevel: 30, title: "Afrobeats Royalty" },
      { minLevel: 20, title: "Naija Icon" },
      { minLevel: 10, title: "Lagos Legend" },
      { minLevel: 5, title: "Gbedu Master" },
      { minLevel: 1, title: "Vibe Starter" },
   ],
   car_brands: [
      { minLevel: 50, title: "Grand Prix Legend" },
      { minLevel: 30, title: "Apex Driver" },
      { minLevel: 20, title: "Gearhead" },
      { minLevel: 10, title: "Pit Chief" },
      { minLevel: 5, title: "Road Captain" },
      { minLevel: 1, title: "Learner Permit" },
   ],
   business_finance: [
      { minLevel: 50, title: "Wall Street Titan" },
      { minLevel: 30, title: "Unicorn Founder" },
      { minLevel: 20, title: "Venture Partner" },
      { minLevel: 10, title: "Market Analyst" },
      { minLevel: 5, title: "Investor" },
      { minLevel: 1, title: "Saver" },
   ],
   psychology_mind: [
      { minLevel: 50, title: "Mind Master" },
      { minLevel: 30, title: "Cognitive Sage" },
      { minLevel: 20, title: "Behaviorist" },
      { minLevel: 10, title: "Bias Hunter" },
      { minLevel: 5, title: "Observer" },
      { minLevel: 1, title: "Curious Mind" },
   ],
   health_fitness: [
      { minLevel: 50, title: "Peak Olympian" },
      { minLevel: 30, title: "Longevity Coach" },
      { minLevel: 20, title: "Wellness Pro" },
      { minLevel: 10, title: "Athlete" },
      { minLevel: 5, title: "Gym Regular" },
      { minLevel: 1, title: "Warming Up" },
   ],
};

const DEFAULT_TITLE_LADDER: readonly TopicTitleMilestone[] = [
   { minLevel: 50, title: "Topic Legend" },
   { minLevel: 30, title: "Mastermind" },
   { minLevel: 20, title: "Virtuoso" },
   { minLevel: 10, title: "Specialist" },
   { minLevel: 5, title: "Enthusiast" },
   { minLevel: 1, title: "Challenger" },
];

const CATEGORY_ALIASES: Record<string, string> = {
   english_fundamentals: "english_language",
   math_fundamentals: "maths",
   element_arena: "chemistry",
   periodic_table: "chemistry",
};

/**
 * Returns the QuizUp thematic title for a topic based on Topic Level.
 */
export function getQuizUpTopicTitle(categoryId: string | null | undefined, level: number): string {
   const normalized = (categoryId || "").toLowerCase().trim();
   const canonical = CATEGORY_ALIASES[normalized] || normalized;
   const ladder = TOPIC_TITLE_LADDERS[canonical] || DEFAULT_TITLE_LADDER;
   const safeLevel = Math.max(1, Math.floor(level));
   for (const step of ladder) {
      if (safeLevel >= step.minLevel) return step.title;
   }
   return ladder[ladder.length - 1].title;
}

/**
 * Returns the next milestone title unlock (e.g. `{ minLevel: 10, title: "Wordsmith" }`), or null if at max title tier.
 */
export function getNextTopicTitleUnlock(
   categoryId: string | null | undefined,
   level: number,
): TopicTitleMilestone | null {
   const normalized = (categoryId || "").toLowerCase().trim();
   const canonical = CATEGORY_ALIASES[normalized] || normalized;
   const ladder = TOPIC_TITLE_LADDERS[canonical] || DEFAULT_TITLE_LADDER;
   const safeLevel = Math.max(1, Math.floor(level));
   // Ladder is descending; walk upward to find the smallest minLevel > safeLevel
   for (let i = ladder.length - 1; i >= 0; i--) {
      if (ladder[i].minLevel > safeLevel) {
         return ladder[i];
      }
   }
   return null;
}

/**
 * Styling badge classes by QuizUp level tier (for pills, avatars, and rankings rows).
 */
export function getLevelTierClasses(level: number): string {
   if (level >= 50) return "text-amber-300 border-amber-400/40 bg-amber-500/15";
   if (level >= 30) return "text-purple-300 border-purple-400/40 bg-purple-500/15";
   if (level >= 20) return "text-cyan-300 border-cyan-400/40 bg-cyan-500/15";
   if (level >= 10) return "text-emerald-300 border-emerald-400/40 bg-emerald-500/15";
   if (level >= 5) return "text-sky-300 border-sky-400/35 bg-sky-500/10";
   return "text-white/80 border-white/15 bg-white/5";
}

export function getLevelTierTextColor(level: number): string {
   if (level >= 50) return "text-amber-300";
   if (level >= 30) return "text-purple-300";
   if (level >= 20) return "text-cyan-300";
   if (level >= 10) return "text-emerald-400";
   if (level >= 5) return "text-sky-300";
   return "text-white/60";
}

/**
 * Formats large XP numbers cleanly (e.g. `2,480 XP` or compact `12.4k`).
 */
export function formatXp(xp: number, compact = false): string {
   const val = Math.max(0, Math.round(Number.isFinite(xp) ? xp : 0));
   if (compact && val >= 10000) {
      return `${(val / 1000).toFixed(1)}k`;
   }
   return val.toLocaleString("en-US");
}
