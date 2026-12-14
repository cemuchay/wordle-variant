export interface ProfileStats {
   rating: number;
   xp: number;
   games_played: number;
   games_won: number;
   games_lost: number;
   games_tied: number;
   rank_name: string;
   current_win_streak?: number;
   max_win_streak?: number;
   username?: string;
   avatar_url?: string | null;
   id?: string;
   is_bot?: boolean;
   country_code?: string;
   // eslint-disable-next-line @typescript-eslint/no-explicit-any
   bot_personality?: any;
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
