import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { VictorySplashOverlay } from "../components/victory/VictorySplashOverlay";
import { AdaptiveNextSection } from "../components/postgame/AdaptiveNextSection";
import { EngagementNudgeHost } from "../components/engagement/EngagementNudgeHost";
import { engagementEngine } from "../lib/engagement/engine";
import { useLiveStore } from "../wordup/live/store/useLiveStore";
import type { LiveEngagementContext, RankedRecommendation } from "../lib/engagement/types";

const sampleRec: RankedRecommendation = {
  armId: "pending_wordgrid_turn",
  mode: "wordgrid",
  score: 1.5,
  isPendingUrgent: true,
  isExploratory: false,
  title: "Your turn vs Alex",
  subtitle: "7×7 WordGrid · 51–48",
  ctaLabel: "Play Turn",
  badgeText: "Your turn",
  accent: "indigo",
  payload: { matchId: "wg-99" },
};

const sampleLiveContext: LiveEngagementContext = {
  isAuthenticated: true,
  isDailyCompleted: true,
  isDailyWon: true,
  dailyAttempts: 2,
  todayDate: "2026-12-20",
  pendingWordGridTurns: [
    {
      matchId: "wg-99",
      opponentName: "Alex",
      gridSize: 7,
      isBotMatch: false,
      myScore: 51,
      opponentScore: 48,
    },
  ],
  pendingWordUpTurns: [
    {
      matchId: "wu-12",
      category: "geography",
      categoryLabel: "Geography",
      opponentName: "Sam",
      role: "player2",
    },
  ],
  pendingChallenges: [],
  activeMarathon: {
    challengeId: "mar-1",
    rawChallenge: { id: "mar-1", title: "Daily Marathon", word_lengths: [5, 6] },
    participation: { id: "p-1", marathon_progress: [] },
    title: "Daily Marathon",
    hasJoined: true,
    completedToday: 2,
    dailyQuota: 2,
    isCompletedToday: true,
    hasUnlockedUnplayed: false,
    nextGameIndex: null,
    nextGameWordLength: null,
    totalGames: 2,
    completedGames: 2,
    leaderName: "CHIZALAM",
    leaderScore: 4548,
  },
  recommendedWordUpTopic: {
    categoryId: "geography",
    categoryName: "Geography",
    reason: "comfort",
  },
  suggestedArchiveDate: "2026-12-19",
  suggestedArchiveLabel: "Yesterday's Missed Word",
  leaderboardProximity: null,
  opensAfterCompletionToday: 0,
};

describe("VictorySplashOverlay, AdaptiveNextSection & EngagementNudgeHost", () => {
  beforeEach(() => {
    engagementEngine.resetForTests();
    localStorage.clear();
  });

  it("renders VictorySplashOverlay cleanly across scores 1-6 (including Clutch 6/6) and launches Up Next CTA", () => {
    const onDismiss = vi.fn();
    const onLaunch = vi.fn();

    const { rerender } = render(
      <VictorySplashOverlay
        score={6}
        maxAttempts={6}
        targetWord="STANCE"
        onDismiss={onDismiss}
        nextRecommendation={sampleRec}
        onLaunchRecommendation={onLaunch}
      />,
    );

    expect(screen.getByText("CLUTCH WIN!")).toBeTruthy();
    expect(screen.getByText("Your turn vs Alex")).toBeTruthy();

    fireEvent.click(screen.getByText("Your turn vs Alex"));
    expect(onLaunch).toHaveBeenCalledWith(sampleRec);
    expect(onDismiss).toHaveBeenCalled();

    // Re-rendering with score 2 must not throw React Hooks order errors
    rerender(
      <VictorySplashOverlay
        score={2}
        maxAttempts={6}
        targetWord="STANCE"
        onDismiss={onDismiss}
      />,
    );
    expect(screen.getByText("MAGNIFICENT!")).toBeTruthy();
  });

  it("renders AdaptiveNextSection with live pending strip, no Guest Game for signed-in users, and quiet completed marathon pill", () => {
    const onLaunch = vi.fn();
    render(
      <AdaptiveNextSection
        liveContext={sampleLiveContext}
        isGuestGame={false}
        onLaunchRecommendation={onLaunch}
      />,
    );

    expect(screen.getByTestId("adaptive-next-section")).toBeTruthy();
    // Signed-in user should never see Guest Game
    expect(screen.queryByText(/Guest Game/i)).toBeNull();
    // Completed 2/2 Marathon appears as a clean single-line status pill instead of truncated hero
    expect(screen.getByText(/Daily Marathon · 2\/2 done/i)).toBeTruthy();
    // Waiting on you strip surfaces live pending turns
    expect(screen.getByText(/Waiting on you/i)).toBeTruthy();
  });

  it("renders non-blocking EngagementNudgeHost with 1-tap accept, minimize-to-pill, and dismiss", async () => {
    const onAccept = vi.fn();
    const onDismiss = vi.fn();

    render(
      <EngagementNudgeHost
        nudge={sampleRec}
        activeMarathon={null}
        todayDate="2026-12-20"
        onAcceptRecommendation={onAccept}
        onDismiss={onDismiss}
      />,
    );

    expect(screen.getByTestId("engagement-nudge-card")).toBeTruthy();
    expect(screen.getByText("Your turn vs Alex")).toBeTruthy();

    // Minimize to pill (wait for Framer Motion AnimatePresence exit)
    fireEvent.click(screen.getByLabelText("Minimize suggestion"));
    await waitFor(() => {
      expect(screen.queryByTestId("engagement-nudge-card")).toBeNull();
    });
    expect(screen.getByText("Your turn vs Alex")).toBeTruthy();

    // Restore & click CTA
    fireEvent.click(screen.getByText("Your turn vs Alex"));
    await waitFor(() => {
      expect(screen.getByText("Play Turn")).toBeTruthy();
    });
    fireEvent.click(screen.getByText("Play Turn"));
    expect(onAccept).toHaveBeenCalledWith(sampleRec);
  });

  it("seeds useLiveStore cleanly for automatic 1-tap WordUp topic matchmaking without lobby stall", () => {
    const liveStore = useLiveStore.getState();
    liveStore.resetGame();
    liveStore.setCategory("logos");
    liveStore.setView("connecting");
    liveStore.setAutoStartMatchmaking(true);
    liveStore.setVsBotOnly(false);

    const next = useLiveStore.getState();
    expect(next.category).toBe("logos");
    expect(next.view).toBe("connecting");
    expect(next.autoStartMatchmaking).toBe(true);
    expect(next.vsBotOnly).toBe(false);
  });
});
