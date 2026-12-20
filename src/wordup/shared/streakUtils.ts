export type MatchOutcome = "win" | "loss" | "tie";

export interface WinStreakState {
   currentWinStreak: number;
   maxWinStreak: number;
}

/**
 * Computes the next current & max win streak after one or more ordered match outcomes.
 *
 * Rules:
 * - "win":  increments currentWinStreak by 1 and updates maxWinStreak if exceeded.
 * - "tie":  leaves currentWinStreak and maxWinStreak unchanged (a draw is not a win,
 *           and does not break an active win streak).
 * - "loss": resets currentWinStreak to 0; maxWinStreak is preserved.
 */
export function computeNextWinStreak(
   currentWinStreak: number | null | undefined,
   maxWinStreak: number | null | undefined,
   outcomes: MatchOutcome | MatchOutcome[],
): WinStreakState {
   let current = Math.max(0, Math.floor(currentWinStreak ?? 0));
   let max = Math.max(current, Math.max(0, Math.floor(maxWinStreak ?? 0)));

   const list = Array.isArray(outcomes) ? outcomes : [outcomes];
   for (const outcome of list) {
      if (outcome === "win") {
         current += 1;
         if (current > max) {
            max = current;
         }
      } else if (outcome === "loss") {
         current = 0;
      }
      // "tie" intentionally leaves current & max unchanged
   }

   return {
      currentWinStreak: current,
      maxWinStreak: max,
   };
}

export interface PendingMatchLike {
   id: string;
   player1_id?: string | null;
   player2_id?: string | null;
   p1_answered?: boolean | null;
   p2_answered?: boolean | null;
   created_at?: string | null;
   updated_at?: string | null;
}

export function isMyTurnInPendingMatch(
   match: PendingMatchLike,
   currentUserId?: string | null,
): boolean {
   if (!currentUserId) return false;
   const isP1 = match.player1_id === currentUserId;
   const hasPlayed = isP1 ? !!match.p1_answered : !!match.p2_answered;
   return !hasPlayed;
}

/**
 * Sorts pending async matches so actionable "Your Turn" games always appear first,
 * followed by "Waiting" games, each ordered newest-first.
 */
export function sortPendingMatches<T extends PendingMatchLike>(
   matches: T[],
   currentUserId?: string | null,
): T[] {
   return [...matches].sort((a, b) => {
      const aMyTurn = isMyTurnInPendingMatch(a, currentUserId) ? 1 : 0;
      const bMyTurn = isMyTurnInPendingMatch(b, currentUserId) ? 1 : 0;
      if (aMyTurn !== bMyTurn) return bMyTurn - aMyTurn;

      const aTime = new Date(a.updated_at || a.created_at || 0).getTime();
      const bTime = new Date(b.updated_at || b.created_at || 0).getTime();
      return bTime - aTime;
   });
}

export interface PartitionedPendingMatches<T extends PendingMatchLike> {
   actionable: T[];
   waiting: T[];
}

/**
 * Splits pending async matches into actionable ("Your Turn") games for the top of
 * the lobby and non-actionable ("Waiting on Opponent") games placed below Topics,
 * with each list sorted newest-first.
 */
export function partitionPendingMatches<T extends PendingMatchLike>(
   matches: T[],
   currentUserId?: string | null,
): PartitionedPendingMatches<T> {
   const actionable: T[] = [];
   const waiting: T[] = [];

   for (const match of matches || []) {
      if (isMyTurnInPendingMatch(match, currentUserId)) {
         actionable.push(match);
      } else {
         waiting.push(match);
      }
   }

   const byNewest = (a: T, b: T) => {
      const aTime = new Date(a.updated_at || a.created_at || 0).getTime();
      const bTime = new Date(b.updated_at || b.created_at || 0).getTime();
      return bTime - aTime;
   };

   actionable.sort(byNewest);
   waiting.sort(byNewest);

   return { actionable, waiting };
}

export function formatRelativeMatchTime(isoDate?: string | null, nowMs = Date.now()): string {
   if (!isoDate) return "";
   const ts = new Date(isoDate).getTime();
   if (Number.isNaN(ts)) return "";
   const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
   if (diffSec < 60) return "Just now";
   const diffMin = Math.floor(diffSec / 60);
   if (diffMin < 60) return `${diffMin}m ago`;
   const diffHr = Math.floor(diffMin / 60);
   if (diffHr < 24) return `${diffHr}h ago`;
   const diffDay = Math.floor(diffHr / 24);
   if (diffDay < 7) return `${diffDay}d ago`;
   return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
