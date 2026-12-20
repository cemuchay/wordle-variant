import { useCallback, useEffect, useRef, useState } from "react";
import { engagementEngine } from "../lib/engagement/engine";
import type {
  EngagementArmId,
  LiveEngagementContext,
  RankedRecommendation,
} from "../lib/engagement/types";

interface UseEngagementNudgeParams {
  liveContext: LiveEngagementContext | null;
  activeNavigationItem?: string;
  isTypingDaily: boolean;
  isVictorySplashOpen: boolean;
  isAnyBlockingModalOpen: boolean;
  isPlayingSubgame: boolean;
}

export interface UseEngagementNudgeResult {
  nudge: RankedRecommendation | null;
  dismissNudge: () => void;
  acceptNudge: (rec: RankedRecommendation) => void;
}

/**
 * Moment-aware, anti-fatigue active popup orchestrator for Variant Pulse.
 *
 * Trigger windows:
 *  - Post-Game Idle: 4.5s after Daily finishes (once VictorySplash closes)
 *  - Post-Completion Return: 3.5s when returning later the same day after finishing Daily
 *  - Pre-Play Gentle Linger: 10s if idle on Play tab without typing
 *
 * Strict suppression:
 *  - Never fires during typing, open modals, VictorySplashOverlay, or live subgame play.
 *  - Enforces global cooldowns & adaptive dismiss backoff via engagementEngine.
 */
export function useEngagementNudge({
  liveContext,
  activeNavigationItem = "play",
  isTypingDaily,
  isVictorySplashOpen,
  isAnyBlockingModalOpen,
  isPlayingSubgame,
}: UseEngagementNudgeParams): UseEngagementNudgeResult {
  const [activeNudge, setActiveNudge] = useState<RankedRecommendation | null>(null);
  const [dismissedSessionArms, setDismissedSessionArms] = useState<EngagementArmId[]>([]);
  const shownThisTransitionRef = useRef(false);
  const lastModeKeyRef = useRef<string>("");

  const isSuppressed =
    !liveContext ||
    activeNavigationItem !== "play" ||
    isTypingDaily ||
    isVictorySplashOpen ||
    isAnyBlockingModalOpen ||
    isPlayingSubgame;

  // Reset per-transition guard when moving between pre-play and post-game
  const transitionKey = `${liveContext?.todayDate || ""}:${liveContext?.isDailyCompleted ? "done" : "play"}:${activeNavigationItem}`;

  useEffect(() => {
    if (lastModeKeyRef.current !== transitionKey) {
      lastModeKeyRef.current = transitionKey;
      shownThisTransitionRef.current = false;
    }
  }, [transitionKey]);

  useEffect(() => {
    if (isSuppressed || !liveContext || activeNudge || shownThisTransitionRef.current) {
      return;
    }

    if (!engagementEngine.canShowActivePopupNow()) {
      return;
    }

    // Pre-play only surfaces urgent live pending turns or active Marathon;
    // Post-game surfaces the full self-evolving Bandit (pending + discovery trials).
    const delayMs = liveContext.isDailyCompleted
      ? liveContext.opensAfterCompletionToday >= 1
        ? 3500
        : 4500
      : 10000;

    const timer = window.setTimeout(() => {
      if (shownThisTransitionRef.current) return;
      if (!engagementEngine.canShowActivePopupNow()) return;

      const ranked = engagementEngine.getRecommendations({
        liveContext,
        surface: "active_popup",
        excludeArms: dismissedSessionArms,
        strictCooldown: true,
      });

      const candidate = liveContext.isDailyCompleted
        ? ranked[0] || null
        : ranked.find((r) => r.isPendingUrgent || r.armId === "marathon_next_game") || null;

      if (!candidate) return;

      shownThisTransitionRef.current = true;
      engagementEngine.recordArmImpression(candidate.armId, "active_popup");
      setActiveNudge(candidate);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isSuppressed, liveContext, activeNudge, dismissedSessionArms]);

  const dismissNudge = useCallback(() => {
    if (activeNudge) {
      engagementEngine.recordArmDismiss(activeNudge.armId, "active_popup");
      setDismissedSessionArms((prev) =>
        prev.includes(activeNudge.armId) ? prev : [...prev, activeNudge.armId],
      );
    }
    setActiveNudge(null);
  }, [activeNudge]);

  const acceptNudge = useCallback((rec: RankedRecommendation) => {
    engagementEngine.recordArmClick(rec.armId, rec.mode, "active_popup");
    setActiveNudge(null);
  }, []);

  // Derive visible nudge synchronously so typing or opening any modal hides it on frame 1
  const visibleNudge = isSuppressed ? null : activeNudge;

  return {
    nudge: visibleNudge,
    dismissNudge,
    acceptNudge,
  };
}
