export type LetterStatus = "correct" | "present" | "absent" | "empty";

export interface GameConfig {
   word: string;
   length: 3 | 4 | 5 | 6 | 7;
   maxAttempts: number;
}

export interface GameStats {
   gamesPlayed: number;
   gamesWon: number;
   currentStreak: number;
   maxStreak: number;
   isFrozen?: boolean;
   guesses: Record<string, number>;
}

export interface GuessResult {
   letter: string;
   status: LetterStatus;
   index?: number;
   timestamp?: number;
}

interface UserMetadata {
   full_name?: string;
   avatar_url?: string;
   username?: string;
}

export interface AppUser {
   id: string;
   user_metadata?: UserMetadata;
}

export interface LeaderboardEntry {
   username: string;
   avatar_url: string;
   total_score: number;
   attempts?: number | "X";
   word_length?: number;
   status?: "lost" | "won" | "playing";
   days_active: number;
   user_id?: string;
   guesses?: any[];
   hints_used?: boolean | number;
   hint_record?: { letter: string; index: number; row?: number } | null;
   game_message?: string | null;
}

export type SyncStatus = "idle" | "syncing" | "synced" | "error";

export interface Challenge {
   status: string;
   challenge: { expires_at: Date };
   notify_creator?: boolean;
}

export type MarathonGameProgress = {
   game_index: number;
   status: "playing" | "completed" | "timed_out";
};
