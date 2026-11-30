import { beforeEach, describe, expect, it } from "vitest";
import {
  getUserMarathonDailyStatus,
  recordMarathonGameCompletedToday,
} from "./marathon";

const makeTargetWord = (count: number) =>
  JSON.stringify(
    Array.from({ length: count }, (_, i) => ({
      length: 4 + (i % 4),
      word: `W${i}`,
    })),
  );

describe("getUserMarathonDailyStatus", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns 0/5 on day 1 when the user has not participated", () => {
    const createdToday = new Date(2026, 10, 30, 6, 0, 0).toISOString();
    const challenge = {
      challenge_id: "ch-1",
      challenge: {
        id: "ch-1",
        created_at: createdToday,
        target_word: makeTargetWord(35), // 5 games/day across 7 days
        participants: [],
      },
    };

    expect(getUserMarathonDailyStatus(challenge, "user-1", "2026-11-30")).toEqual({
      completedToday: 0,
      dailyQuota: 5,
      isCompletedToday: false,
    });
  });

  it("requires cumulative catch-up games (e.g., 10 games on day 2 of a 5-game/day marathon)", () => {
    const createdYesterday = new Date(2026, 10, 29, 6, 0, 0).toISOString();
    const today = new Date(2026, 10, 30, 10, 0, 0).toISOString();
    const challenge = {
      challenge_id: "ch-2",
      challenge: {
        id: "ch-2",
        created_at: createdYesterday,
        target_word: makeTargetWord(35), // 5 games/day
        participants: [
          {
            user_id: "user-1",
            status: "playing",
            marathon_progress: Array.from({ length: 5 }, (_, idx) => ({
              game_index: idx,
              status: "completed",
              completed_at: today,
            })),
          },
        ],
      },
    };

    // Only 5 total completed on day 2 -> needs 10 to finish for today
    expect(getUserMarathonDailyStatus(challenge, "user-1", "2026-11-30")).toEqual({
      completedToday: 5,
      dailyQuota: 10,
      isCompletedToday: false,
    });
  });

  it("marks completed on day 2 once 10 cumulative games are finished (across yesterday + today)", () => {
    const createdYesterday = new Date(2026, 10, 29, 6, 0, 0).toISOString();
    const yesterday = new Date(2026, 10, 29, 15, 0, 0).toISOString();
    const today = new Date(2026, 10, 30, 11, 0, 0).toISOString();
    const challenge = {
      challenge_id: "ch-3",
      challenge: {
        id: "ch-3",
        created_at: createdYesterday,
        target_word: makeTargetWord(35), // 5 games/day
        participants: [
          {
            user_id: "user-1",
            status: "playing",
            marathon_progress: [
              ...Array.from({ length: 5 }, (_, idx) => ({
                game_index: idx,
                status: "completed",
                completed_at: yesterday,
              })),
              ...Array.from({ length: 5 }, (_, idx) => ({
                game_index: idx + 5,
                status: idx === 4 ? "timed_out" : "completed",
                completed_at: today,
              })),
            ],
          },
        ],
      },
    };

    expect(getUserMarathonDailyStatus(challenge, "user-1", "2026-11-30")).toEqual({
      completedToday: 10,
      dailyQuota: 10,
      isCompletedToday: true,
    });
  });

  it("marks completed if the entire marathon is already finished", () => {
    const createdYesterday = new Date(2026, 10, 29, 6, 0, 0).toISOString();
    const challenge = {
      challenge_id: "ch-4",
      challenge: {
        id: "ch-4",
        created_at: createdYesterday,
        target_word: makeTargetWord(28),
        participants: [
          {
            user_id: "user-1",
            status: "completed",
            marathon_progress: [],
          },
        ],
      },
    };

    expect(getUserMarathonDailyStatus(challenge, "user-1", "2026-11-30")).toEqual({
      completedToday: 8,
      dailyQuota: 8,
      isCompletedToday: true,
    });
  });

  it("merges and deduplicates optimistic localStorage progress by gameIndex", () => {
    const createdToday = new Date(2026, 10, 30, 6, 0, 0).toISOString();
    const today = new Date(2026, 10, 30, 11, 0, 0).toISOString();
    recordMarathonGameCompletedToday("ch-5", 0, "2026-11-30");
    recordMarathonGameCompletedToday("ch-5", 0, "2026-11-30"); // duplicate
    recordMarathonGameCompletedToday("ch-5", 1, "2026-11-30");
    recordMarathonGameCompletedToday("ch-5", 2, "2026-11-30");
    recordMarathonGameCompletedToday("ch-5", 3, "2026-11-30");

    const challenge = {
      challenge_id: "ch-5",
      challenge: {
        id: "ch-5",
        created_at: createdToday,
        target_word: makeTargetWord(28), // 4 games/day
        participants: [
          {
            user_id: "user-1",
            status: "playing",
            marathon_progress: [
              { game_index: 0, status: "completed", completed_at: today },
            ],
          },
        ],
      },
    };

    expect(getUserMarathonDailyStatus(challenge, "user-1", "2026-11-30")).toEqual({
      completedToday: 4,
      dailyQuota: 4,
      isCompletedToday: true,
    });
  });
});
