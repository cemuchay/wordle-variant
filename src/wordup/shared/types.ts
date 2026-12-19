export interface ProfileStats {
   /** Hidden matchmaking skill MMR (clamped 600–2000). Not displayed as leaderboard score. */
   rating: number;
   /** Cumulative all-time XP (overall or per-topic depending on context). */
   xp: number;
   /** Current QuizUp level derived from XP (topic level or summed total level). */
   level?: number;
   /** Sum of levels across all played topics (on overall profile). */
   total_level?: number;
   /** XP earned during the current WAT calendar month. */
   monthly_xp?: number;
   /** Current WAT monthly leaderboard rank (1-indexed), null if unranked this month. */
   monthly_rank?: number | null;
   /** All-time leaderboard rank (1-indexed), null if unranked. */
   all_time_rank?: number | null;
   /** Player's strongest topic category slug (used on overall summary/leaderboard). */
   top_topic?: string | null;
   /** Level in player's strongest topic. */
   top_topic_level?: number;
   /** Thematic QuizUp title for this topic/profile. */
   title?: string;
   games_played: number;
   games_won: number;
   games_lost: number;
   games_tied: number;
   rank_name: string;
   current_win_streak?: number;
   max_win_streak?: number;
   updated_at?: string;
   username?: string;
   avatar_url?: string | null;
   id?: string;
   is_bot?: boolean;
   country_code?: string;
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   bot_personality?: any;
}

export interface TopicRecentMatch {
   id: string;
   ts: number;
   totalQ: number;
   correctQ: number;
   avgCorrectTimeSec: number | null;
   outcome: "win" | "loss" | "tie";
   perfect: boolean;
}

export interface NudgeFeedbackState {
   last_shown_at?: number;
   last_accepted_at?: number;
   last_dismissed_at?: number;
   last_category?: string;
   total_shown?: number;
   total_accepted?: number;
   total_dismissed?: number;
   cooldown_by_category?: Record<string, number>;
}

export interface PlayHabitsState {
   recent_sequence: string[];
   nudge_state: NudgeFeedbackState;
}

export interface TopicCategoryProgress {
   category: string;
   xp: number;
   level: number;
   monthly_xp: number;
   monthly_rank: number | null;
   games_played: number;
   games_won: number;
   games_lost: number;
   games_tied: number;
   current_win_streak: number;
   max_win_streak: number;
   rating: number;
   total_questions?: number;
   correct_questions?: number;
   total_correct_time_ms?: number;
   recent_matches?: TopicRecentMatch[];
   last_played_at?: string | null;
}

export type LeaderboardTimeframe = "monthly" | "all_time";
export type LeaderboardScope = "global" | "country";

export interface TopicLeaderboardEntry {
   rank_position: number;
   user_id: string;
   username: string;
   avatar_url: string | null;
   country_code: string | null;
   is_bot: boolean;
   xp: number;
   all_time_xp: number;
   level: number;
   games_played: number;
   games_won: number;
   games_lost: number;
   games_tied: number;
   top_topic?: string | null;
   top_topic_level?: number | null;
   xp_to_next_rank?: number | null;
}

export interface MonthlyChampionSummary {
   period_month: string;
   user_id: string;
   username: string;
   avatar_url: string | null;
   country_code: string | null;
   monthly_xp: number;
   level: number;
   games_won: number;
}

export interface TopicLeaderboardResponse {
   category: string;
   timeframe: LeaderboardTimeframe;
   period_month: string;
   previous_month: string;
   resets_at: string;
   total_players: number;
   entries: TopicLeaderboardEntry[];
   my_entry: TopicLeaderboardEntry | null;
   last_month_champion: MonthlyChampionSummary | null;
}

export interface RecordedMatchReward {
   alreadyClaimed: boolean;
   category: string;
   periodMonth: string;
   totalXpEarned: number;
   matchScoreXp: number;
   finishBonusXp: number;
   outcomeBonusXp: number;
   perfectBonusXp: number;
   streakBonusXp: number;
   oldTopicXp: number;
   newTopicXp: number;
   oldLevel: number;
   newLevel: number;
   leveledUp: boolean;
   monthlyXp: number;
   monthlyRank: number | null;
   allTimeRank: number | null;
   newTopicStreak: number;
   newHiddenMmr: number;
}

export type WordUpGameState =
   | "menu"
   | "matchmaking"
   | "countdown"
   | "battle"
   | "gameover";

export interface MatchSubmission {
   question_idx: number;
   correct: boolean;
   time_taken: number;
   points: number;
}
