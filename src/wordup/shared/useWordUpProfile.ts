import { useState, useCallback, useEffect } from "react";
import { supabase } from "../../lib/supabaseClient";
import { fetchWithRetry } from "../../utils/fetchWithRetry";
import {
   type PlayHabitsState,
   type ProfileStats,
   type RecordedMatchReward,
   type TopicCategoryProgress,
} from "./types";
import { syncAffinityFromCloud } from "./topicAffinityService";
import { HIDDEN_MMR, RANKS } from "../../constants/wordup";
import { computeNextWinStreak, type MatchOutcome } from "./streakUtils";
import {
   calculateHiddenMmrDelta,
   calculateQuizUpSubGamesXp,
   clampHiddenMmr,
   getCurrentRankingMonthWat,
   getLevelFromXp,
   getLevelTierClasses,
   type SubGameXpInput,
} from "./quizupRanking";

const isMissingColumnError = (err: unknown): boolean => {
   if (!err || typeof err !== "object") return false;
   const code = (err as { code?: string }).code;
   const msg = String((err as { message?: string }).message || "");
   return code === "42703" || code === "PGRST204" || /column .* does not exist/i.test(msg);
};

const isMissingRpcError = (err: unknown): boolean => {
   if (!err || typeof err !== "object") return false;
   const code = (err as { code?: string }).code;
   const msg = String((err as { message?: string }).message || "");
   return code === "42883" || code === "PGRST202" || /could not find the function/i.test(msg);
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function normalizeUuidOrNull(raw: string | null | undefined): string | null {
   if (!raw) return null;
   const cleaned = raw.replace(/^bot-(?:match|marathon)-/, "").trim();
   return UUID_REGEX.test(cleaned) ? cleaned : null;
}

export interface RecordMatchResultParams {
   matchId?: string | null;
   category: string;
   source: "live" | "async" | "bot";
   subGames: SubGameXpInput[];
   oppRating?: number;
}

export const useWordUpProfile = (user: { id: string } | null) => {
   const [userStats, setUserStats] = useState<ProfileStats | null>(null);
   const [topicProgressMap, setTopicProgressMap] = useState<Record<string, TopicCategoryProgress>>({});
   const [playHabits, setPlayHabits] = useState<PlayHabitsState>({
      recent_sequence: [],
      nudge_state: {},
   });
   const [monthlyTotalXp, setMonthlyTotalXp] = useState<number>(0);

   const fetchTopicProgress = useCallback(async (userId: string) => {
      try {
         const { data, error } = await supabase.rpc("get_wordup_user_topic_progress", {
            p_user_id: userId,
         });
         if (!error && data) {
            const parsed = typeof data === "string" ? JSON.parse(data) : data;
            const map: Record<string, TopicCategoryProgress> = {};
            const list: TopicCategoryProgress[] = Array.isArray(parsed?.topics) ? parsed.topics : [];
            for (const row of list) {
               if (!row?.category) continue;
               const xp = Number(row.xp) || 0;
               map[row.category] = {
                  category: row.category,
                  xp,
                  level: Number(row.level) || getLevelFromXp(xp),
                  monthly_xp: Number(row.monthly_xp) || 0,
                  monthly_rank: row.monthly_rank ?? null,
                  games_played: Number(row.games_played) || 0,
                  games_won: Number(row.games_won) || 0,
                  games_lost: Number(row.games_lost) || 0,
                  games_tied: Number(row.games_tied) || 0,
                  current_win_streak: Number(row.current_win_streak) || 0,
                  max_win_streak: Number(row.max_win_streak) || 0,
                  rating: clampHiddenMmr(row.rating),
                  total_questions: Number(row.total_questions) || 0,
                  correct_questions: Number(row.correct_questions) || 0,
                  total_correct_time_ms: Number(row.total_correct_time_ms) || 0,
                  recent_matches: Array.isArray(row.recent_matches) ? row.recent_matches : [],
                  last_played_at: row.last_played_at ?? null,
               };
            }
            const parsedHabits: PlayHabitsState = {
               recent_sequence: Array.isArray(parsed?.play_habits?.recent_sequence)
                  ? parsed.play_habits.recent_sequence
                  : [],
               nudge_state:
                  parsed?.play_habits?.nudge_state && typeof parsed.play_habits.nudge_state === "object"
                     ? parsed.play_habits.nudge_state
                     : {},
            };
            const synced = syncAffinityFromCloud(map, parsedHabits);
            setTopicProgressMap(map);
            setPlayHabits(synced.playHabits);
            setMonthlyTotalXp(Number(parsed?.total_monthly_xp) || 0);
            return { map, totalMonthlyXp: Number(parsed?.total_monthly_xp) || 0 };
         }

         // Fallback when RPC migration is not yet applied
         const { data: rows } = await supabase
            .from("wordup_category_profiles")
            .select("*")
            .eq("user_id", userId)
            .gt("games_played", 0);

         const map: Record<string, TopicCategoryProgress> = {};
         for (const row of rows || []) {
            const xp = Number(row.xp) || 0;
            map[row.category] = {
               category: row.category,
               xp,
               level: Number(row.level) || getLevelFromXp(xp),
               monthly_xp: 0,
               monthly_rank: null,
               games_played: Number(row.games_played) || 0,
               games_won: Number(row.games_won) || 0,
               games_lost: Number(row.games_lost) || 0,
               games_tied: Number(row.games_tied) || 0,
               current_win_streak: Number(row.current_win_streak) || 0,
               max_win_streak: Number(row.max_win_streak) || 0,
               rating: clampHiddenMmr(row.rating),
               total_questions: Number(row.total_questions) || 0,
               correct_questions: Number(row.correct_questions) || 0,
               total_correct_time_ms: Number(row.total_correct_time_ms) || 0,
               recent_matches: Array.isArray(row.recent_matches) ? row.recent_matches : [],
               last_played_at: row.last_played_at ?? null,
            };
         }
         const synced = syncAffinityFromCloud(map);
         setTopicProgressMap(map);
         setPlayHabits(synced.playHabits);
         return { map, totalMonthlyXp: 0 };
      } catch (err) {
         console.warn("fetchTopicProgress failed:", err);
         return { map: {}, totalMonthlyXp: 0 };
      }
   }, []);

   const fetchUserProfile = useCallback(async () => {
      if (!user) return;
      try {
         const [profileData, topicBundle] = await Promise.all([
            fetchWithRetry(async () => {
               const { data, error } = await supabase
                  .from("wordup_profiles")
                  .select("*")
                  .eq("id", user.id)
                  .maybeSingle();
               if (error) throw error;

               if (data) {
                  return data;
               }
               const defaultProfile = {
                  id: user.id,
                  rating: HIDDEN_MMR.DEFAULT,
                  xp: 0,
                  total_level: 1,
                  games_played: 0,
                  games_won: 0,
                  games_lost: 0,
                  games_tied: 0,
                  current_win_streak: 0,
                  max_win_streak: 0,
                  rank_name: RANKS.BRONZE.NAME as string,
               };
               const { error: insertError } = await supabase
                  .from("wordup_profiles")
                  .insert(defaultProfile);
               if (insertError) {
                  if (isMissingColumnError(insertError)) {
                     const legacyProfile = {
                        id: user.id,
                        rating: HIDDEN_MMR.DEFAULT,
                        xp: 0,
                        games_played: 0,
                        games_won: 0,
                        games_lost: 0,
                        games_tied: 0,
                        rank_name: RANKS.BRONZE.NAME as string,
                     };
                     const { error: legacyErr } = await supabase
                        .from("wordup_profiles")
                        .insert(legacyProfile);
                     if (legacyErr) throw legacyErr;
                     return defaultProfile;
                  }
                  throw insertError;
               }
               return defaultProfile;
            }, 3, 1500),
            fetchTopicProgress(user.id),
         ]);

         if (profileData) {
            const topicList = Object.values(topicBundle.map);
            const summedLevels = topicList.length > 0
               ? topicList.reduce((acc, t) => acc + t.level, 0)
               : Math.max(1, Number(profileData.total_level) || getLevelFromXp(profileData.xp || 0));
            const strongest = topicList.length > 0
               ? topicList.reduce((best, cur) => (cur.xp > best.xp ? cur : best), topicList[0])
               : null;

            setUserStats({
               ...profileData,
               rating: clampHiddenMmr(profileData.rating),
               xp: Number(profileData.xp) || 0,
               total_level: Math.max(1, Number(profileData.total_level) || summedLevels),
               level: Math.max(1, Number(profileData.total_level) || summedLevels),
               monthly_xp: topicBundle.totalMonthlyXp,
               top_topic: strongest?.category ?? null,
               top_topic_level: strongest?.level ?? 1,
            });
         }
      } catch (err) {
         console.error("fetchUserProfile failed:", err);
      }
   }, [user, fetchTopicProgress]);

   useEffect(() => {
      let active = true;
      const timer = setTimeout(() => {
         if (active) {
            void fetchUserProfile();
         }
      }, 0);
      return () => {
         active = false;
         clearTimeout(timer);
      };
   }, [fetchUserProfile]);

   const getRankColor = useCallback((rankOrLevel: string | number) => {
      if (typeof rankOrLevel === "number") {
         return getLevelTierClasses(rankOrLevel);
      }
      const levelMatch = /^Lv\.?\s*(\d+)/i.exec(rankOrLevel);
      if (levelMatch) {
         return getLevelTierClasses(Number(levelMatch[1]));
      }
      switch (rankOrLevel) {
         case RANKS.MASTER.NAME: return "text-amber-300 border-amber-400/35 bg-amber-500/15";
         case RANKS.DIAMOND.NAME: return "text-purple-300 border-purple-400/35 bg-purple-500/15";
         case RANKS.GOLD.NAME: return "text-cyan-300 border-cyan-400/35 bg-cyan-500/15";
         case RANKS.SILVER.NAME: return "text-emerald-300 border-emerald-400/35 bg-emerald-500/15";
         default: return "text-white/80 border-white/15 bg-white/5";
      }
   }, []);

   /**
    * Records a completed match via the atomic, idempotent `record_wordup_match_result` RPC.
    * Falls back cleanly to legacy table upserts if the SQL migration has not yet been applied.
    */
   const recordMatchResult = useCallback(async (
      params: RecordMatchResultParams,
   ): Promise<RecordedMatchReward | null> => {
      if (!user) return null;
      const category = (params.category || "mixed").trim() || "mixed";
      const safeMatchId = normalizeUuidOrNull(params.matchId);
      const safeOppMmr = clampHiddenMmr(params.oppRating);
      const safeSubGames = params.subGames.length > 0
         ? params.subGames
         : [{ myScore: 0, oppScore: 0, correctCount: 0, totalRounds: 7 }];

      try {
         const { data, error } = await fetchWithRetry(async () => {
            const res = await supabase.rpc("record_wordup_match_result", {
               p_match_id: safeMatchId,
               p_user_id: user.id,
               p_category: category,
               p_source: params.source,
               p_sub_games: safeSubGames,
               p_opp_rating: safeOppMmr,
               p_is_bot_update: false,
            });
            if (res.error && !isMissingRpcError(res.error)) {
               throw res.error;
            }
            return res;
         }, 3, 1000);

         if (!error && data) {
            const parsed = typeof data === "string" ? JSON.parse(data) : data;
            const reward: RecordedMatchReward = {
               alreadyClaimed: Boolean(parsed.already_claimed),
               category: parsed.category || category,
               periodMonth: parsed.period_month || getCurrentRankingMonthWat(),
               totalXpEarned: Number(parsed.total_xp_earned) || 0,
               matchScoreXp: Number(parsed.match_score_xp) || 0,
               finishBonusXp: Number(parsed.finish_bonus_xp) || 0,
               outcomeBonusXp: Number(parsed.outcome_bonus_xp) || 0,
               perfectBonusXp: Number(parsed.perfect_bonus_xp) || 0,
               streakBonusXp: Number(parsed.streak_bonus_xp) || 0,
               oldTopicXp: Number(parsed.old_topic_xp) || 0,
               newTopicXp: Number(parsed.new_topic_xp) || 0,
               oldLevel: Number(parsed.old_level) || 1,
               newLevel: Number(parsed.new_level) || 1,
               leveledUp: Boolean(parsed.leveled_up),
               monthlyXp: Number(parsed.monthly_xp) || 0,
               monthlyRank: parsed.monthly_rank ?? null,
               allTimeRank: parsed.all_time_rank ?? null,
               newTopicStreak: Number(parsed.new_topic_streak) || 0,
               newHiddenMmr: clampHiddenMmr(parsed.new_hidden_mmr),
            };
            void fetchUserProfile();
            return reward;
         }

         // Legacy fallback if SQL migration hasn't been deployed yet
         const existingTopic = topicProgressMap[category];
         const startStreak = existingTopic?.current_win_streak ?? 0;
         const summary = calculateQuizUpSubGamesXp(safeSubGames, startStreak);

         let mmr = clampHiddenMmr(existingTopic?.rating ?? userStats?.rating);
         for (const sg of summary.subGames) {
            mmr = clampHiddenMmr(mmr + calculateHiddenMmrDelta(mmr, safeOppMmr, sg.outcome));
         }

         const oldTopicXp = existingTopic?.xp ?? 0;
         const newTopicXp = oldTopicXp + summary.totalXpEarned;
         const oldLevel = getLevelFromXp(oldTopicXp);
         const newLevel = getLevelFromXp(newTopicXp);
         const playedInc = summary.winsCount + summary.lossesCount + summary.drawsCount;

         const { data: currentProf } = await supabase
            .from("wordup_profiles")
            .select("*")
            .eq("id", user.id)
            .maybeSingle();

         if (currentProf) {
            const nextGlobalStreak = computeNextWinStreak(
               currentProf.current_win_streak,
               currentProf.max_win_streak,
               summary.outcomes,
            );
            const globalBase = {
               rating: mmr,
               xp: (Number(currentProf.xp) || 0) + summary.totalXpEarned,
               games_played: (Number(currentProf.games_played) || 0) + playedInc,
               games_won: (Number(currentProf.games_won) || 0) + summary.winsCount,
               games_lost: (Number(currentProf.games_lost) || 0) + summary.lossesCount,
               games_tied: (Number(currentProf.games_tied) || 0) + summary.drawsCount,
               updated_at: new Date().toISOString(),
            };
            const { error: updErr } = await supabase
               .from("wordup_profiles")
               .update({
                  ...globalBase,
                  current_win_streak: nextGlobalStreak.currentWinStreak,
                  max_win_streak: nextGlobalStreak.maxWinStreak,
               })
               .eq("id", user.id);
            if (updErr && isMissingColumnError(updErr)) {
               await supabase.from("wordup_profiles").update(globalBase).eq("id", user.id);
            }

            const { data: topicProf } = await supabase
               .from("wordup_category_profiles")
               .select("*")
               .eq("user_id", user.id)
               .eq("category", category)
               .maybeSingle();

            const nextTopicStreak = computeNextWinStreak(
               topicProf?.current_win_streak,
               topicProf?.max_win_streak,
               summary.outcomes,
            );
            const topicBase = {
               user_id: user.id,
               category,
               rating: mmr,
               xp: (Number(topicProf?.xp) || 0) + summary.totalXpEarned,
               games_played: (Number(topicProf?.games_played) || 0) + playedInc,
               games_won: (Number(topicProf?.games_won) || 0) + summary.winsCount,
               games_lost: (Number(topicProf?.games_lost) || 0) + summary.lossesCount,
               games_tied: (Number(topicProf?.games_tied) || 0) + summary.drawsCount,
               rank_name: newLevel >= 50 ? "Master" : newLevel >= 25 ? "Diamond" : newLevel >= 15 ? "Gold" : newLevel >= 5 ? "Silver" : "Bronze",
               updated_at: new Date().toISOString(),
            };
            const { error: topicErr } = await supabase
               .from("wordup_category_profiles")
               .upsert(
                  {
                     ...topicBase,
                     current_win_streak: nextTopicStreak.currentWinStreak,
                     max_win_streak: nextTopicStreak.maxWinStreak,
                  },
                  { onConflict: "user_id,category" },
               );
            if (topicErr && isMissingColumnError(topicErr)) {
               await supabase
                  .from("wordup_category_profiles")
                  .upsert(topicBase, { onConflict: "user_id,category" });
            }

            void fetchUserProfile();
         }

         return {
            alreadyClaimed: false,
            category,
            periodMonth: getCurrentRankingMonthWat(),
            totalXpEarned: summary.totalXpEarned,
            matchScoreXp: summary.matchScoreXp,
            finishBonusXp: summary.finishBonusXp,
            outcomeBonusXp: summary.outcomeBonusXp,
            perfectBonusXp: summary.perfectBonusXp,
            streakBonusXp: summary.streakBonusXp,
            oldTopicXp,
            newTopicXp,
            oldLevel,
            newLevel,
            leveledUp: newLevel > oldLevel,
            monthlyXp: (existingTopic?.monthly_xp ?? 0) + summary.totalXpEarned,
            monthlyRank: existingTopic?.monthly_rank ?? null,
            allTimeRank: null,
            newTopicStreak: summary.streakAfter,
            newHiddenMmr: mmr,
         };
      } catch (err) {
         console.error("recordMatchResult failed:", err);
         throw err;
      }
   }, [user, topicProgressMap, userStats, fetchUserProfile]);

   /**
    * Backwards-compatible wrapper retained for any legacy caller.
    */
   const updateStats = useCallback(async (
      _eloGain: number,
      _xpReward: number,
      won: boolean,
      tied: boolean,
      category?: string | null,
      marathonGamesCounts?: { gamesWon: number; gamesLost: number; gamesTied: number; outcomes?: MatchOutcome[] },
   ) => {
      const outcomes: MatchOutcome[] = marathonGamesCounts?.outcomes?.length
         ? marathonGamesCounts.outcomes
         : [won ? "win" : tied ? "tie" : "loss"];
      const subGames: SubGameXpInput[] = outcomes.map((o) => ({
         myScore: o === "win" ? 120 : o === "tie" ? 90 : 70,
         oppScore: o === "win" ? 90 : o === "tie" ? 90 : 120,
         correctCount: o === "win" ? 6 : 4,
         totalRounds: 7,
      }));
      await recordMatchResult({
         category: category || "mixed",
         source: "live",
         subGames,
      });
   }, [recordMatchResult]);

   return {
      userStats,
      topicProgressMap,
      playHabits,
      monthlyTotalXp,
      getRankColor,
      recordMatchResult,
      updateStats,
      fetchUserProfile,
   };
};
