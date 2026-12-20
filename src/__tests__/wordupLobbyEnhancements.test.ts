import { describe, expect, it } from "vitest";
import {
   computeNextWinStreak,
   formatRelativeMatchTime,
   isMyTurnInPendingMatch,
   partitionPendingMatches,
   sortPendingMatches,
} from "../wordup/shared/streakUtils";

describe("WordUp win streak calculations", () => {
   it("increments current and max streak on wins", () => {
      expect(computeNextWinStreak(0, 0, "win")).toEqual({
         currentWinStreak: 1,
         maxWinStreak: 1,
      });
      expect(computeNextWinStreak(3, 5, "win")).toEqual({
         currentWinStreak: 4,
         maxWinStreak: 5,
      });
      expect(computeNextWinStreak(5, 5, "win")).toEqual({
         currentWinStreak: 6,
         maxWinStreak: 6,
      });
   });

   it("keeps win streak unchanged on a draw (neither increments nor resets)", () => {
      expect(computeNextWinStreak(6, 6, "tie")).toEqual({
         currentWinStreak: 6,
         maxWinStreak: 6,
      });
      expect(computeNextWinStreak(6, 8, ["tie", "win"])).toEqual({
         currentWinStreak: 7,
         maxWinStreak: 8,
      });
      expect(computeNextWinStreak(0, 4, "tie")).toEqual({
         currentWinStreak: 0,
         maxWinStreak: 4,
      });
   });

   it("resets current streak to 0 on loss while preserving max streak", () => {
      expect(computeNextWinStreak(6, 6, "loss")).toEqual({
         currentWinStreak: 0,
         maxWinStreak: 6,
      });
      expect(computeNextWinStreak(2, 9, "loss")).toEqual({
         currentWinStreak: 0,
         maxWinStreak: 9,
      });
   });

   it("applies ordered Marathon chunk outcomes accurately", () => {
      expect(computeNextWinStreak(2, 4, ["win", "win", "win"])).toEqual({
         currentWinStreak: 5,
         maxWinStreak: 5,
      });
      expect(computeNextWinStreak(4, 4, ["win", "tie", "loss", "win"])).toEqual({
         currentWinStreak: 1,
         maxWinStreak: 5,
      });
   });

   it("handles null/undefined/stale inputs safely", () => {
      expect(computeNextWinStreak(undefined, null, "win")).toEqual({
         currentWinStreak: 1,
         maxWinStreak: 1,
      });
      expect(computeNextWinStreak(4, 2, "tie")).toEqual({
         currentWinStreak: 4,
         maxWinStreak: 4,
      });
   });
});

describe("WordUp pending games sorting", () => {
   const userId = "user-1";

   it("identifies whose turn it is for both player1 and player2 roles", () => {
      expect(
         isMyTurnInPendingMatch(
            { id: "m1", player1_id: userId, player2_id: "opp", p1_answered: false, p2_answered: false },
            userId,
         ),
      ).toBe(true);
      expect(
         isMyTurnInPendingMatch(
            { id: "m2", player1_id: userId, player2_id: "opp", p1_answered: true, p2_answered: false },
            userId,
         ),
      ).toBe(false);
      expect(
         isMyTurnInPendingMatch(
            { id: "m3", player1_id: "opp", player2_id: userId, p1_answered: true, p2_answered: false },
            userId,
         ),
      ).toBe(true);
      expect(
         isMyTurnInPendingMatch(
            { id: "m4", player1_id: "opp", player2_id: userId, p1_answered: false, p2_answered: true },
            userId,
         ),
      ).toBe(false);
   });

   it("pins Your Turn matches above Waiting matches and sorts newest-first within each group", () => {
      const matches = [
         {
            id: "waiting-newest",
            player1_id: userId,
            player2_id: "opp-a",
            p1_answered: true,
            p2_answered: false,
            created_at: "2026-12-14T09:50:00Z",
         },
         {
            id: "turn-older",
            player1_id: "opp-b",
            player2_id: userId,
            p1_answered: true,
            p2_answered: false,
            created_at: "2026-12-14T08:00:00Z",
         },
         {
            id: "waiting-older",
            player1_id: "opp-c",
            player2_id: userId,
            p1_answered: false,
            p2_answered: true,
            created_at: "2026-12-14T07:00:00Z",
         },
         {
            id: "turn-newer",
            player1_id: userId,
            player2_id: "opp-d",
            p1_answered: false,
            p2_answered: false,
            created_at: "2026-12-14T09:00:00Z",
         },
      ];

      const sorted = sortPendingMatches(matches, userId);
      expect(sorted.map((m) => m.id)).toEqual([
         "turn-newer",
         "turn-older",
         "waiting-newest",
         "waiting-older",
      ]);
   });

   it("partitions pending matches into actionable (Your Turn) and waiting (opponent turn) lists", () => {
      const allWaiting = [
         {
            id: "w1",
            player1_id: userId,
            player2_id: "opp-a",
            p1_answered: true,
            p2_answered: false,
            created_at: "2026-12-14T08:00:00Z",
         },
         {
            id: "w2",
            player1_id: "opp-b",
            player2_id: userId,
            p1_answered: false,
            p2_answered: true,
            created_at: "2026-12-14T09:00:00Z",
         },
      ];
      const allWaitingRes = partitionPendingMatches(allWaiting, userId);
      expect(allWaitingRes.actionable).toEqual([]);
      expect(allWaitingRes.waiting.map((m) => m.id)).toEqual(["w2", "w1"]);

      const mixed = [
         ...allWaiting,
         {
            id: "act-older",
            player1_id: "opp-c",
            player2_id: userId,
            p1_answered: true,
            p2_answered: false,
            created_at: "2026-12-14T07:00:00Z",
         },
         {
            id: "act-newer",
            player1_id: userId,
            player2_id: "opp-d",
            p1_answered: false,
            p2_answered: false,
            created_at: "2026-12-14T10:00:00Z",
         },
      ];
      const mixedRes = partitionPendingMatches(mixed, userId);
      expect(mixedRes.actionable.map((m) => m.id)).toEqual(["act-newer", "act-older"]);
      expect(mixedRes.waiting.map((m) => m.id)).toEqual(["w2", "w1"]);
   });

   it("formats relative timestamps concisely", () => {
      const now = new Date("2026-12-14T10:00:00Z").getTime();
      expect(formatRelativeMatchTime("2026-12-14T09:59:45Z", now)).toBe("Just now");
      expect(formatRelativeMatchTime("2026-12-14T09:42:00Z", now)).toBe("18m ago");
      expect(formatRelativeMatchTime("2026-12-14T07:00:00Z", now)).toBe("3h ago");
      expect(formatRelativeMatchTime("2026-12-12T10:00:00Z", now)).toBe("2d ago");
   });
});
