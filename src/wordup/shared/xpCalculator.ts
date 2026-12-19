/* eslint-disable @typescript-eslint/no-explicit-any */
import {
   calculateQuizUpSubGamesXp,
   extractSubGameInputsFromMatch,
   type SubGameXpResult,
} from "./quizupRanking";

export type SubGameResult = SubGameXpResult;

export interface MatchRewardResult {
   totalQuestions: number;
   subGameCount: number;
   subGames: SubGameResult[];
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
   overallWinner: boolean;
   overallDraw: boolean;
}

/**
 * Calculates QuizUp-style match XP rewards (Match Score + Finish + Outcome + Perfect + Streak)
 * directly from match data. Matches the server RPC formula 1:1.
 */
export function calculateMatchRewards(
   matchData: any,
   role: "player1" | "player2" | null,
   questionsCount?: number,
   startingTopicWinStreak = 0,
): MatchRewardResult {
   const inputs = extractSubGameInputsFromMatch(matchData, role, questionsCount);
   const summary = calculateQuizUpSubGamesXp(inputs, startingTopicWinStreak);

   return {
      totalQuestions: summary.totalQuestions,
      subGameCount: summary.subGameCount,
      subGames: summary.subGames,
      matchScoreXp: summary.matchScoreXp,
      finishBonusXp: summary.finishBonusXp,
      outcomeBonusXp: summary.outcomeBonusXp,
      perfectBonusXp: summary.perfectBonusXp,
      streakBonusXp: summary.streakBonusXp,
      totalXpEarned: summary.totalXpEarned,
      totalCorrectAnswers: summary.totalCorrectAnswers,
      winsCount: summary.winsCount,
      drawsCount: summary.drawsCount,
      lossesCount: summary.lossesCount,
      overallWinner: summary.overallWinner,
      overallDraw: summary.overallDraw,
   };
}
