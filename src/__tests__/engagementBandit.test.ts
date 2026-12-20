import { describe, it, expect } from "vitest";
import { computeArchetypeProfile } from "../lib/engagement/profiler";
import { rankRecommendations } from "../lib/engagement/bandit";
import { createEmptyProfile } from "../lib/engagement/engine";
import type { GlobalArmPrior, LiveEngagementContext } from "../lib/engagement/types";

function makeBaseContext(overrides: Partial<LiveEngagementContext> = {}): LiveEngagementContext {
  return {
    isAuthenticated: true,
    isDailyCompleted: true,
    isDailyWon: true,
    dailyAttempts: 3,
    todayDate: "2026-12-20",
    pendingWordGridTurns: [],
    pendingWordUpTurns: [],
    pendingChallenges: [],
    activeMarathon: null,
    recommendedWordUpTopic: {
      categoryId: "geography",
      categoryName: "Geography",
      reason: "comfort",
    },
    suggestedArchiveDate: "2026-12-19",
    suggestedArchiveLabel: "Yesterday's Missed Word",
    leaderboardProximity: null,
    opensAfterCompletionToday: 0,
    ...overrides,
  };
}

function deterministicRng(): () => number {
  let s = 424242;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe("Variant Pulse Profiler & Self-Evolving Contextual Bandit", () => {
  it("detects Play-and-Go Sprinter vs WordGrid Strategist vs Competitive Duelist archetypes", () => {
    const sprinterProf = createEmptyProfile();
    sprinterProf.modeCounts = { main_daily: 6 };
    sprinterProf.postGameExitSecSamples = [8, 12, 15, 10];
    sprinterProf.activeDays = ["2026-12-15", "2026-12-16", "2026-12-17"];
    expect(computeArchetypeProfile(sprinterProf).primary).toBe("sprinter");

    const strategistProf = createEmptyProfile();
    strategistProf.modeCounts = { main_daily: 5, wordgrid: 9, archive: 4 };
    strategistProf.modeDwellSec = { wordgrid: 900 };
    strategistProf.postGameExitSecSamples = [120, 95];
    expect(computeArchetypeProfile(strategistProf).primary).toBe("strategist");

    const duelistProf = createEmptyProfile();
    duelistProf.modeCounts = { main_daily: 5, challenge: 8, wordup: 10 };
    duelistProf.modeDwellSec = { challenge: 700, wordup: 800 };
    duelistProf.postGameExitSecSamples = [110];
    expect(computeArchetypeProfile(duelistProf).primary).toBe("duelist");
  });

  it("feeds new users what works globally via Empirical Bayes priors", () => {
    const freshUser = createEmptyProfile();
    const globalPriors: GlobalArmPrior[] = [
      {
        arm_id: "wordgrid_quick_match",
        surface: "gameover",
        cohort_bucket: "global",
        alpha_sum: 95,
        beta_sum: 10,
        impressions: 120,
        clicks: 90,
        completions: 80,
        dismissals: 4,
        d1_returns: 30,
      },
      {
        arm_id: "wordup_topic_blitz",
        surface: "gameover",
        cohort_bucket: "global",
        alpha_sum: 10,
        beta_sum: 90,
        impressions: 120,
        clicks: 12,
        completions: 5,
        dismissals: 40,
        d1_returns: 1,
      },
    ];

    // Average over 20 draws to verify WordGrid strongly outranks WordUp for a cold-start user
    let wgWins = 0;
    const rng = deterministicRng();
    for (let i = 0; i < 20; i++) {
      const ranked = rankRecommendations({
        profile: freshUser,
        globalPriors,
        liveContext: makeBaseContext(),
        surface: "gameover",
        rng,
      });
      const wgIdx = ranked.findIndex((r) => r.armId === "wordgrid_quick_match");
      const wuIdx = ranked.findIndex((r) => r.armId === "wordup_topic_blitz");
      if (wgIdx < wuIdx) wgWins++;
    }
    expect(wgWins).toBeGreaterThanOrEqual(15);
  });

  it("pivots away from dismissed/ignored modes and keeps trying until something clicks", () => {
    const now = Date.now();
    const prof = createEmptyProfile();
    prof.modeCounts = { main_daily: 4 };
    prof.arms.wordup_topic_blitz = {
      alpha: 0,
      beta: 4,
      impressions: 5,
      clicks: 0,
      completions: 0,
      dismissals: 2,
      unclickedStreak: 5,
      lastShownAt: now - 1000,
      lastClickedAt: 0,
      lastCompletedAt: 0,
      cooldownUntil: now + 24 * 60 * 60 * 1000,
      dismissCount: 2,
    };

    const popupRanked = rankRecommendations({
      profile: prof,
      globalPriors: [],
      liveContext: makeBaseContext(),
      surface: "active_popup",
      now,
      strictCooldown: true,
      rng: deterministicRng(),
    });

    // Dismissed arm is completely filtered out of active_popup while in cooldown
    expect(popupRanked.some((r) => r.armId === "wordup_topic_blitz")).toBe(false);
    // Untried modes like WordGrid or Daily Archive step up to try to click!
    expect(popupRanked.length).toBeGreaterThan(0);
  });

  it("elevates live pending WordGrid turns to top priority and excludes Guest Game for signed-in users", () => {
    const prof = createEmptyProfile();
    const ctx = makeBaseContext({
      pendingWordGridTurns: [
        {
          matchId: "wg-1",
          opponentName: "Maya",
          gridSize: 7,
          isBotMatch: false,
          myScore: 42,
          opponentScore: 39,
        },
      ],
    });

    const ranked = rankRecommendations({
      profile: prof,
      globalPriors: [],
      liveContext: ctx,
      surface: "gameover",
      rng: deterministicRng(),
    });

    expect(ranked[0].armId).toBe("pending_wordgrid_turn");
    expect(ranked[0].title).toContain("Maya");
    expect(ranked.some((r) => r.armId === "practice_unlimited")).toBe(false);
  });
});
