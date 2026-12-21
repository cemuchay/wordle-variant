/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { Bell, X } from "lucide-react";
import type { GuessResult } from "../../types/game";
import { useApp } from "../../context/AppContext";
import { subscribeToPush } from "../../lib/pushService";
import { safeLocalStorage } from "../../utils/storage";
import { engagementEngine } from "../../lib/engagement/engine";
import type {
  LiveEngagementContext,
  RankedRecommendation,
} from "../../lib/engagement/types";
import { WordTriviaCard } from "./WordTriviaCard";
import { ShareCard } from "./ShareCard";
import { NextActionCard } from "./NextActionCard";
import { AdaptiveNextSection } from "./AdaptiveNextSection";
import { StreakMilestoneCard } from "./StreakMilestoneCard";
import { MiniLeaderboardSnapshot } from "./MiniLeaderboardSnapshot";

interface PostGameHubProps {
  word: string;
  guesses: GuessResult[][];
  maxAttempts: number;
  isWon: boolean;
  usedHint: boolean;
  gameMessage?: string;
  date: string;
  hintRecord?: { index: number; letter: string; row?: number } | null;
  onNavigate: (item: "play" | "chat" | "leaderboard" | "challenges" | "wordup") => void;
  onOpenFreePlay?: (mode: "guest" | "archive") => void;
  gameplayType?: "regular" | "challenge" | "archive" | "guest";
  onClose?: () => void;
  activeDailyMarathons?: any[];
  isMarathonLoading?: boolean;
  isMarathonError?: boolean;
  setSelectedChallengeId?: (id: string | null) => void;
  setIsChallengeOpen?: (open: boolean) => void;
  hideShareCard?: boolean;
  liveEngagementContext?: LiveEngagementContext | null;
  onLaunchRecommendation?: (rec: RankedRecommendation) => void;
  onLaunchMarathonGame?: (challenge: any, participation: any, gameIndex: number) => void;
}

export const PostGameHub: React.FC<PostGameHubProps> = ({
  word,
  guesses,
  maxAttempts,
  isWon,
  usedHint,
  gameMessage,
  date,
  hintRecord,
  onNavigate,
  onOpenFreePlay,
  gameplayType = "regular",
  onClose,
  activeDailyMarathons = [],
  isMarathonLoading = false,
  isMarathonError = false,
  setSelectedChallengeId,
  setIsChallengeOpen,
  hideShareCard = false,
  liveEngagementContext = null,
  onLaunchRecommendation,
  onLaunchMarathonGame,
}) => {
  const { stats, profile, triggerToast } = useApp();
  const isGuestMode = gameplayType === "guest";
  const effectiveWordLength = word ? word.length : guesses[0]?.length || 5;
  const [pushDismissed, setPushDismissed] = useState(
    () => safeLocalStorage.getItem("postgame_push_prompt_dismissed") === "true",
  );
  const [pushEnabled, setPushEnabled] = useState(false);

  const engineVersion = useSyncExternalStore(
    engagementEngine.subscribe,
    engagementEngine.getSnapshotVersion,
  );
  void engineVersion;
  const archetype = engagementEngine.getArchetypeProfile();

  // Measure post-game dwell vs fast exit so the engine learns Play & Go Sprinter patterns
  useEffect(() => {
    if (gameplayType === "regular") {
      engagementEngine.markPostGameEntered();
    }
  }, [gameplayType]);

  const canOfferPostWinPush =
    !isGuestMode &&
    Boolean(profile) &&
    isWon &&
    !pushDismissed &&
    !pushEnabled &&
    typeof window !== "undefined" &&
    "Notification" in window &&
    Notification.permission === "default";

  const handleEnablePostWinPush = async () => {
    try {
      const sub = await subscribeToPush();
      if (sub) {
        setPushEnabled(true);
        triggerToast?.("Daily reminders enabled.");
      } else {
        setPushDismissed(true);
      }
    } catch {
      setPushDismissed(true);
    }
  };

  const handleDismissPostWinPush = () => {
    safeLocalStorage.setItem("postgame_push_prompt_dismissed", "true");
    setPushDismissed(true);
  };

  const handleReturnHome = () => {
    if (onClose) {
      onClose();
    } else {
      onNavigate("play");
    }
  };

  const handleOpenMarathonLobby = (challengeId: string) => {
    if (setSelectedChallengeId && setIsChallengeOpen) {
      setSelectedChallengeId(challengeId);
      setIsChallengeOpen(true);
    } else {
      onNavigate("challenges");
    }
  };

  // Competitive & streak-driven players see Leaderboard + Streak right after Continuation;
  // Strategists, Sprinters & Explorers see compact Word Trivia right after Continuation.
  const prioritizeCompetitionRow =
    archetype.primary === "duelist" ||
    archetype.primary === "grinder" ||
    archetype.primary === "socializer";

  const triviaAndShareRow = (
    <div
      className={`grid gap-3 items-stretch min-w-0 w-full ${
        isGuestMode || hideShareCard
          ? "grid-cols-1 max-w-xl mx-auto w-full"
          : "grid-cols-1 md:grid-cols-2"
      }`}
    >
      {!hideShareCard && (
        <ShareCard
          date={date}
          guesses={guesses}
          maxAttempts={maxAttempts}
          won={isWon}
          usedHint={usedHint}
          gameMessage={gameMessage}
          wordLength={effectiveWordLength}
          hintRecord={hintRecord}
          isAuthenticated={isGuestMode ? false : !!profile}
          showGrid={false}
        />
      )}

      {!isGuestMode && (
        <WordTriviaCard
          word={word}
          isWon={isWon}
          attemptsCount={guesses.length}
          maxAttempts={maxAttempts}
          date={date}
        />
      )}
    </div>
  );

  const statsAndLeaderboardRow = !isGuestMode ? (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-start min-w-0 w-full">
      <StreakMilestoneCard stats={stats} guesses={guesses} isWon={isWon} />
      <MiniLeaderboardSnapshot onOpenLeaderboard={() => onNavigate("leaderboard")} />
    </div>
  ) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="w-full max-w-full min-w-0 overflow-x-hidden mx-auto flex flex-col space-y-3 pb-10 md:pb-2 pt-1 px-1 text-white"
    >
      {/* Adaptive Continuation Hub (Top Priority on both Mobile & Desktop) */}
      <div className="w-full min-w-0">
        {liveEngagementContext && onLaunchRecommendation ? (
          <AdaptiveNextSection
            liveContext={liveEngagementContext}
            isGuestGame={isGuestMode}
            onLaunchRecommendation={onLaunchRecommendation}
            onLaunchMarathonGame={onLaunchMarathonGame}
            onOpenMarathonLobby={handleOpenMarathonLobby}
            onReturnHome={handleReturnHome}
          />
        ) : (
          <NextActionCard
            onOpenArchive={() => onOpenFreePlay?.("archive")}
            onOpenGuestGame={() => onOpenFreePlay?.("guest")}
            onNavigateWordUp={() => onNavigate("wordup")}
            onNavigateChallenges={() => onNavigate("challenges")}
            isGuestGame={isGuestMode}
            onReturnHome={handleReturnHome}
            activeDailyMarathons={activeDailyMarathons}
            isMarathonLoading={isMarathonLoading}
            isMarathonError={isMarathonError}
            setSelectedChallengeId={setSelectedChallengeId}
            setIsChallengeOpen={setIsChallengeOpen}
          />
        )}
      </div>

      {/* Peak-Joy Streak Reminder Opt-In (Post-Win Only) */}
      {canOfferPostWinPush && (
        <div className="w-full rounded-2xl bg-white/[0.045] border border-white/[0.09] px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-400/25 text-amber-300 flex items-center justify-center shrink-0">
              <Bell size={15} />
            </div>
            <p className="text-xs text-white/80 font-medium leading-snug truncate">
              Get a gentle daily reminder to protect your streak?
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleEnablePostWinPush}
              className="px-3 py-1.5 rounded-xl bg-white text-black text-[11px] font-semibold hover:bg-white/90 active:scale-95 transition-all cursor-pointer"
            >
              Enable
            </button>
            <button
              type="button"
              onClick={handleDismissPostWinPush}
              aria-label="Dismiss reminder prompt"
              className="w-7 h-7 rounded-xl text-white/45 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Archetype-Ordered Secondary Modules */}
      {prioritizeCompetitionRow ? (
        <>
          {statsAndLeaderboardRow}
          {triviaAndShareRow}
        </>
      ) : (
        <>
          {triviaAndShareRow}
          {statsAndLeaderboardRow}
        </>
      )}
    </motion.div>
  );
};
