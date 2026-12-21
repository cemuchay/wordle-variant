import { describe, expect, it } from "vitest";
import {
  filterFreshWordGridMatches,
  isChallengeExpiredOrTimedOut,
} from "../hooks/useLiveEngagementContext";
import { STALE_MATCH_MS } from "../utils/wordgrid/staleMatches";

describe("isChallengeExpiredOrTimedOut", () => {
  const NOW = Date.parse("2026-12-21T20:00:00.000Z");

  it("marks challenges with past expires_at as expired", () => {
    expect(
      isChallengeExpiredOrTimedOut(
        {
          status: "pending",
          challenge: {
            mode: "ANYTIME",
            expires_at: "2026-12-21T19:59:59.000Z",
          },
        },
        NOW,
      ),
    ).toBe(true);
  });

  it("marks LIVE challenges whose max_time has elapsed since started_at as timed out", () => {
    expect(
      isChallengeExpiredOrTimedOut(
        {
          status: "playing",
          started_at: "2026-12-21T19:50:00.000Z", // 10 min ago
          challenge: {
            mode: "LIVE",
            max_time: 5, // 5 min limit
            expires_at: "2026-12-22T20:00:00.000Z",
          },
        },
        NOW,
      ),
    ).toBe(true);
  });

  it("keeps active LIVE challenges still within max_time", () => {
    expect(
      isChallengeExpiredOrTimedOut(
        {
          status: "playing",
          started_at: "2026-12-21T19:57:00.000Z", // 3 min ago
          challenge: {
            mode: "LIVE",
            max_time: 5,
            expires_at: "2026-12-22T20:00:00.000Z",
          },
        },
        NOW,
      ),
    ).toBe(false);
  });

  it("keeps unstarted pending LIVE challenges before expires_at", () => {
    expect(
      isChallengeExpiredOrTimedOut(
        {
          status: "pending",
          started_at: null,
          challenge: {
            mode: "LIVE",
            max_time: 5,
            expires_at: "2026-12-22T20:00:00.000Z",
          },
        },
        NOW,
      ),
    ).toBe(false);
  });

  it("keeps active ANYTIME challenges before expires_at", () => {
    expect(
      isChallengeExpiredOrTimedOut(
        {
          status: "playing",
          started_at: "2026-12-20T10:00:00.000Z",
          challenge: {
            mode: "ANYTIME",
            max_time: null,
            expires_at: "2026-12-22T20:00:00.000Z",
          },
        },
        NOW,
      ),
    ).toBe(false);
  });

  it("excludes terminal statuses (timed_out, completed, declined)", () => {
    for (const status of ["timed_out", "completed", "declined"]) {
      expect(
        isChallengeExpiredOrTimedOut(
          {
            status,
            challenge: {
              mode: "ANYTIME",
              expires_at: "2026-12-25T20:00:00.000Z",
            },
          },
          NOW,
        ),
      ).toBe(true);
    }
  });
});

describe("filterFreshWordGridMatches", () => {
  const NOW = Date.parse("2026-12-21T20:00:00.000Z");

  it("excludes stale (>7 days inactive) and non-active matches and sorts newest activity first", () => {
    const staleDate = new Date(NOW - STALE_MATCH_MS - 60_000).toISOString();
    const olderFreshDate = new Date(NOW - 2 * 60 * 60 * 1000).toISOString();
    const newestFreshDate = new Date(NOW - 10 * 60 * 1000).toISOString();

    const rows = [
      {
        id: "stale-by-created",
        status: "active",
        created_at: staleDate,
        moves: [],
      },
      {
        id: "stale-by-last-move",
        status: "active",
        created_at: staleDate,
        moves: [{ created_at: staleDate }],
      },
      {
        id: "abandoned-match",
        status: "abandoned",
        created_at: newestFreshDate,
        moves: [],
      },
      {
        id: "fresh-older",
        status: "active",
        created_at: staleDate,
        moves: [{ created_at: olderFreshDate }],
      },
      {
        id: "fresh-newest",
        status: "active",
        created_at: olderFreshDate,
        moves: [{ created_at: newestFreshDate }],
      },
    ];

    const filtered = filterFreshWordGridMatches(rows, NOW);
    expect(filtered.map((m) => m.id)).toEqual(["fresh-newest", "fresh-older"]);
  });
});
