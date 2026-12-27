/* eslint-disable @typescript-eslint/no-explicit-any */
import { Suspense, useCallback, useEffect, useMemo, useState, useRef } from "react";
import AppLayout from "./components/layout/AppLayout";
import { ChatSkeleton } from "./components/common/Skeletons";
import { GlobalAudioPlayer } from "./components/GlobalAudioPlayer";
import { LandscapeBlocker } from "./components/LandscapeBlocker";
import { GameArea } from "./components/layout/GameArea";
import { ModalsManager } from "./components/layout/ModalsManager";
import { AppSidebar } from "./components/layout/AppSidebar";
import { ImageModal } from "./components/common/ImageModal";
import { TransitionLoader } from "./components/layout/TransitionLoader";
import PWAInstallBanner from "./components/PWAInstallBanner";
import NotificationPermissionPrompt from "./components/NotificationPermissionPrompt";
import FloatingChatBubble from "./components/chat/FloatingChatBubble";
import { NotificationsManager } from "./components/notifications/NotificationsManager";
import { Bell, Swords, } from "lucide-react";
import { useLiveStore } from "./wordup/live/store/useLiveStore";
import { useAsyncStore } from "./wordup/async/store/useAsyncStore";
import { subscribeToPush } from "./lib/pushService";
import { GuestBanner } from "./components/GuestBanner";
import { useApp } from "./context/AppContext";
import { useDiscoverChallenges, useMyChallenges, useBulkChallengeParticipants } from "./hooks/queries/useChallengeQueries";
import { useAuth } from "./hooks/useAuth";
import { useGameEngine } from "./hooks/useGameEngine";
import { useKeyboard } from "./hooks/useKeyboard";
import { useWordleStats } from "./hooks/useStats";
import { usePageTitleBadge } from "./hooks/usePageTitleBadge";
import { useIsTabVisible } from "./hooks/useIsTabVisible";
import { useIsResponsive } from "./hooks/useResponsive";
import { supabase } from "./lib/supabaseClient";
import { MAX_ATTEMPTS, DEFAULT_WORD_LENGTH } from "./constants/game";
import { TOAST_DURATION } from "./constants/ui";
import { wordupNetworkGate } from "./wordup/shared/wordupNetworkGate";
import { type AppUser, type Challenge } from "./types/game";
import { useChallengeStore } from "./store/useChallengeStore";
import { useAppStore } from "./store/useAppStore";
import { safeLazy } from "./utils/safeLazy";
import { LazyErrorBoundary } from "./components/common/LazyErrorBoundary";
import { safeLocalStorage, safeSessionStorage } from "./utils/storage";
import { saveTrustedDeviceStamp } from "./utils/trustedDevice";
import formatUsername from './utils/formatUsername';
import { TIMEOUT } from './constants/game';
import { motion, AnimatePresence } from "framer-motion";
import AppLoadingSkeleton from "./components/app/AppLoadingSkeleton";
import DisconnectedUI from "./components/app/DisconnectedUI";
import { initTelemetry, syncTelemetryUser } from "./lib/telemetry";
import { engagementEngine } from "./lib/engagement/engine";
import { useLiveEngagementContext } from "./hooks/useLiveEngagementContext";
import type { RankedRecommendation, EngagementSurface } from "./lib/engagement/types";
import { flushNotificationQueue } from "./lib/clientPush";
import { useWordGridStore } from "./store/useWordGridStore";
import { generateShareText } from "./lib/share";
import { autoCreateWeeklyBotChallenge } from "./services/dailyBotChallengeService";
import { prefetchPreviousWords } from "./services/previousWordsService";

const TutorialModal = safeLazy(() => import("./components/TutorialModal").then(m => ({ default: m.TutorialModal })));
const WordupTutorialModal = safeLazy(() => import("./wordup/components/WordupTutorialModal").then(m => ({ default: m.WordupTutorialModal })));
const FreePlayModal = safeLazy(() => import("./components/freeplay/FreePlayModal").then(m => ({ default: m.FreePlayModal })));
const MoreGamesList = safeLazy(() => import("./components/MoreGamesList"));
const VictorySplashOverlay = safeLazy(() => import("./components/victory/VictorySplashOverlay").then(m => ({ default: m.VictorySplashOverlay })));

const StatsModal = safeLazy(() => import("./components/social-leaderboard").then(m => ({ default: m.SocialStatsModal })));
const ChallengeModal = safeLazy(() => import("./components/ChallengeModal").then(m => ({ default: m.ChallengeModal })));
const WordUpContainer = safeLazy(() => import("./wordup/WordUpContainer").then(m => ({ default: m.WordUpContainer })));
const WordGridContainer = safeLazy(() => import("./wordgrid/WordGridContainer").then(m => ({ default: m.WordGridContainer })));
const ExternalGameEmbed = safeLazy(() => import("./components/common/ExternalGameEmbed").then(m => ({ default: m.ExternalGameEmbed })));
const AdminPage = safeLazy(() => import("./components/admin/AdminPage").then(m => ({ default: m.AdminPage })));
const UnsubscribePage = safeLazy(() => import("./components/UnsubscribePage").then(m => ({ default: m.UnsubscribePage })));
const WeeklyWrappedModal = safeLazy(() => import("./components/WeeklyWrappedModal").then(m => ({ default: m.WeeklyWrappedModal })));
const WordFinderPage = safeLazy(() => import("./components/dev/WordFinderPage").then(m => ({ default: m.WordFinderPage })));

function MainApp() {
  const { user, loading: isAuthLoading, isTrustedBoot } = useAuth();
  const { isSuperTiny } = useIsResponsive();

  useEffect(() => {
    const runDeferredBootTasks = () => {
      void initTelemetry(user?.id ?? null);
      // Silently check if Sunday auto-generation of weekly Daily Bot Challenge is needed
      autoCreateWeeklyBotChallenge().catch(() => {});
    };
    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(runDeferredBootTasks, { timeout: 4000 });
    } else {
      const t = setTimeout(runDeferredBootTasks, 2500);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync encrypted cross-device engagement profile whenever auth user resolves or signs in
  useEffect(() => {
    if (!isAuthLoading) {
      syncTelemetryUser(user?.id ?? null);
    }
  }, [user?.id, isAuthLoading]);

  const [guestBannerLastDismissed, setGuestBannerLastDismissed] = useState(() =>
    safeLocalStorage.getItem('wordle_guest_banner_last_dismissed') ?? '',
  );

  // Land first-time guests straight on the playable daily board (no blocking WelcomeScreen gate)
  useEffect(() => {
    if (!isAuthLoading && !user && safeLocalStorage.getItem('wordle_guest_opted_in') !== 'true') {
      safeLocalStorage.setItem('wordle_guest_opted_in', 'true');
      saveTrustedDeviceStamp({ guestOptedIn: true, isAuthenticated: false, user: null });
    }
  }, [isAuthLoading, user]);

  const [hasSeenTutorial, setHasSeenTutorial] = useState(() =>
    safeLocalStorage.getItem('wordle_tutorial_completed') === 'true'
    || safeLocalStorage.getItem('wordle_last_hydrated_timestamp') !== null,
  );
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  const [hasSeenWordupTutorial, setHasSeenWordupTutorial] = useState(() =>
    safeLocalStorage.getItem('wordup_tutorial_completed') === 'true',
  );
  const [isWordupTutorialOpen, setIsWordupTutorialOpen] = useState(false);

  const isPlayingChallenge = useChallengeStore((s) => s.isPlaying);
  const selectedChallenge = useChallengeStore((s) => s.selectedChallenge);
  const isBattlePlayingLive = useLiveStore((s) => s.isBattlePlaying);
  const isBattlePlayingAsync = useAsyncStore((s) => s.isBattlePlaying);
  const isBattlePlaying = isBattlePlayingLive || isBattlePlayingAsync;
  const {
    preferences,
    allProfiles,
    triggerToast,
    date,
    isLoadingDate,
    unreadCount,
    isChallengeOpen,
    setIsChallengeOpen,
    isChatOpen,
    isChatConversationOpen,
    setIsChatOpen,
    isNotificationsOpen,
    setIsNotificationsOpen,
    setChallengeUnreadCount,
    challengeUnreadCount,
    realtimeStatus,
    incomingWordUpInvite,
    setIncomingWordUpInvite,
    incomingAsyncInvite,
    setIncomingAsyncInvite
  } = useApp();

  // Core Game Engine
  const { state, actions, config, isHydrated, isRevalidating } = useGameEngine(date as string, user, isAuthLoading);

  // Stabilize UI state to wait for reveal animations
  const [stableGuessesCount, setStableGuessesCount] = useState(state.guesses.length);
  const [stableIsHintDisabled, setStableIsHintDisabled] = useState(state.isHintDisabled);

  useEffect(() => {
    if (!state.isRevealing) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStableGuessesCount(state.guesses.length);
      setStableIsHintDisabled(state.isHintDisabled);
    }
  }, [state.guesses.length, state.isRevealing, state.isHintDisabled]);

  // WordUp & WordGrid Async Unread Counts
  const [wordupUnreadCount, setWordupUnreadCount] = useState(0);
  const [wordgridUnreadCount, setWordgridUnreadCount] = useState(0);
  const moreGamesUnreadCount = wordupUnreadCount + wordgridUnreadCount;
  const isTabVisible = useIsTabVisible();

  usePageTitleBadge(moreGamesUnreadCount);

  const fetchWordupUnreadCount = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("wordup_async_matches")
        .select("id, player1_id, player2_id, p1_answered, p2_answered")
        .in("status", ["pending", "active", "turn_submitted"])
        .or(`player1_id.eq.${userId},player2_id.eq.${userId}`);
      if (error) throw error;
      if (!data) { setWordupUnreadCount(0); return; }
      const count = data.filter((m) => {
        if (m.player1_id === userId && !m.p1_answered) return true;
        if (m.player2_id === userId && !m.p2_answered) return true;
        return false;
      }).length;
      setWordupUnreadCount(count);
    } catch (e) {
      console.error("Failed to fetch wordup unread count:", e);
    }
  }, []);

  const fetchWordgridUnreadCount = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("wordgrid_matches")
        .select("id, current_turn, status, is_bot_match")
        .eq("status", "active")
        .eq("current_turn", userId);
      if (error) throw error;
      setWordgridUnreadCount(data?.length || 0);
    } catch (e) {
      console.error("Failed to fetch wordgrid unread count:", e);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!user?.id) {
      setWordupUnreadCount(0);
      setWordgridUnreadCount(0);
      return;
    }
    if (!isTabVisible) return;
    fetchWordupUnreadCount(user.id);
    fetchWordgridUnreadCount(user.id);
  }, [user?.id, isTabVisible, fetchWordupUnreadCount, fetchWordgridUnreadCount]);

  useEffect(() => {
    if (!user?.id || !isTabVisible) return;
    const channel = supabase
      .channel(`async_games_unread_${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "wordup_async_matches", filter: `player1_id=eq.${user.id}` }, () => fetchWordupUnreadCount(user.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "wordup_async_matches", filter: `player2_id=eq.${user.id}` }, () => fetchWordupUnreadCount(user.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "wordgrid_matches", filter: `player1_id=eq.${user.id}` }, () => fetchWordgridUnreadCount(user.id))
      .on("postgres_changes", { event: "*", schema: "public", table: "wordgrid_matches", filter: `player2_id=eq.${user.id}` }, () => fetchWordgridUnreadCount(user.id))
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, isTabVisible, fetchWordupUnreadCount, fetchWordgridUnreadCount]);

  // Initial Challenges Fetch using TanStack Query
  const { data: myChallenges } = useMyChallenges(user?.id);
  const { data: discoverChallenges, isLoading: isMarathonLoading, isError: isMarathonError } = useDiscoverChallenges();

  const botMarathonIds = useMemo(() =>
    (discoverChallenges || [])
      .filter((c: any) => c.is_bot_marathon)
      .map((c: any) => c.id),
    [discoverChallenges]);

  const { data: botMarathonParticipants } = useBulkChallengeParticipants(botMarathonIds);

  const activeDailyMarathons = useMemo(() => {
    if (!discoverChallenges) return [];
    const botMarathons = discoverChallenges
      .filter((c: any) => c.is_bot_marathon && new Date(c.expires_at) > new Date())
      .sort((a, b) => new Date(a.expires_at).getTime() - new Date(b.expires_at).getTime())
      .slice(0, 2);
    return botMarathons.map((c: any) => ({
      id: `open-${c.id}`,
      challenge_id: c.id,
      challenge: { ...c, participants: botMarathonParticipants?.[c.id] || [] },
      status: 'open',
      score: 0,
      attempts: 0,
      guesses: [],
    }));
  }, [discoverChallenges, botMarathonParticipants]);

  const isMonday = useMemo(() => {
    if (!date) return false;
    const parts = (date as string).split("-").map(Number);
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.getDay() === 1;
  }, [date]);

  const [selectedChallengeId, setSelectedChallengeId] = useState<string | null>(null);

  useEffect(() => {
    if (myChallenges) {
      const count = myChallenges.filter(
        (c: Challenge) =>
          (c.status === "pending" || c.status === "playing") &&
          new Date(c.challenge.expires_at) > new Date(),
      ).length;
      setChallengeUnreadCount(count);
    }
  }, [myChallenges, setChallengeUnreadCount]);

  // UI State from Global Persisted Store
  const isStatsOpen = useAppStore(s => s.isStatsOpen);
  const setIsStatsOpen = useAppStore(s => s.setStatsOpen);
  const statsActiveTab = useAppStore(s => s.statsActiveTab);
  const setStatsActiveTab = useAppStore(s => s.setStatsActiveTab);

  const isSettingsOpen = useAppStore(s => s.isSettingsOpen);
  const setIsSettingsOpen = useAppStore(s => s.setSettingsOpen);

  const isInfoOpen = useAppStore(s => s.isInfoOpen);
  const setIsInfoOpen = useAppStore(s => s.setInfoOpen);

  const isWordUpOpen = useAppStore(s => s.isWordUpOpen);
  const setIsWordUpOpen = useAppStore(s => s.setWordUpOpen);
  const wordupMode = useAppStore(s => s.wordupMode);
  const setWordupMode = useAppStore(s => s.setWordupMode);

  const isWeeklyWrappedOpen = useAppStore(s => s.isWeeklyWrappedOpen);
  const setIsWeeklyWrappedOpen = useAppStore(s => s.setWeeklyWrappedOpen);

  const showNotifications = useAppStore(s => s.showNotifications);
  const setShowNotifications = useAppStore(s => s.setShowNotifications);

  const isSidebarOpen = useAppStore(s => s.isSidebarOpen);
  const setIsSidebarOpen = useAppStore(s => s.setSidebarOpen);
  const isPreviousWordsOpen = useAppStore(s => s.isPreviousWordsOpen);
  const setIsPreviousWordsOpen = useAppStore(s => s.setPreviousWordsOpen);
  const isWordLookupOpen = useAppStore(s => s.isWordLookupOpen);
  const setIsWordLookupOpen = useAppStore(s => s.setWordLookupOpen);

  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [moreGameMode, setMoreGameMode] = useState<'select' | 'wordup' | 'wordgrid' | 'upscramble' | 'wordscramble'>('select');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [viewedProfileId, setViewedProfileId] = useState<string | null>(null);
  const [isFreePlayOpen, setIsFreePlayOpen] = useState(false);
  const [freePlayMode, setFreePlayMode] = useState<'guest' | 'archive'>('archive');

  const isAlreadyPlayedTodayOnLoad = useMemo(() => {
    if (!date) return false;
    const saved = safeLocalStorage.getItem(`wordle-${date}`);
    if (!saved) return false;
    try {
      const payload = JSON.parse(saved);
      if (!isAuthLoading && Boolean(payload.isGuest) !== !user) return false;
      const isFinished = payload.status === "won" || payload.status === "lost" || (payload.guesses && payload.guesses.length >= (payload.config?.maxAttempts ?? MAX_ATTEMPTS));
      return !!isFinished;
    } catch {
      return false;
    }
  }, [date, user, isAuthLoading]);

  // Victory Splash Fireworks & Animation State
  const [showVictorySplash, setShowVictorySplash] = useState(false);
  const [victoryScore, setVictoryScore] = useState<number>(1);
  const hasShownVictorySplashRef = useRef(false);

  useEffect(() => {
    const isGameWon =
      state.status === "won" ||
      (state.isGameOver &&
        state.guesses.some(
          (g) =>
            g.length === (config?.length ?? DEFAULT_WORD_LENGTH) &&
            g.every((r) => r.status === "correct")
        ));

    if (
      isGameWon &&
      !state.isRevealing &&
      isHydrated &&
      !isAlreadyPlayedTodayOnLoad &&
      !hasShownVictorySplashRef.current
    ) {
      hasShownVictorySplashRef.current = true;
      const score = state.guesses.length || 1;
      const maxAtt = config?.maxAttempts ?? MAX_ATTEMPTS;
      const timer = setTimeout(() => {
        setVictoryScore(score);
        if (score >= 1 && score <= maxAtt) {
          setShowVictorySplash(true);
        }
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [
    state.status,
    state.isGameOver,
    state.isRevealing,
    state.guesses,
    isHydrated,
    isAlreadyPlayedTodayOnLoad,
    config?.length,
    config?.maxAttempts,
  ]);

  const handleDismissVictorySplash = useCallback(() => {
    setShowVictorySplash(false);
  }, []);

  const isDailyWonNow = useMemo(
    () =>
      state.status === "won" ||
      state.guesses.some(
        (g) =>
          g.length === (config?.length ?? DEFAULT_WORD_LENGTH) &&
          g.every((r) => r.status === "correct"),
      ),
    [state.status, state.guesses, config?.length],
  );

  // Unified Live Engagement Context across WordGrid, WordUp, Challenges, Marathons, Archive & Leaderboard
  const liveEngagementContext = useLiveEngagementContext({
    userId: user?.id,
    isAuthenticated: Boolean(user),
    isDailyCompleted: Boolean(state.isGameOver || isAlreadyPlayedTodayOnLoad),
    isDailyWon: isDailyWonNow,
    dailyAttempts: state.guesses.length,
    todayDate: (date as string) || new Date().toISOString().split("T")[0],
    myChallenges: myChallenges || [],
    activeDailyMarathons,
    allProfiles: allProfiles || [],
    isTabVisible,
  });

  const pendingArchiveDate = useAppStore((s) => s.pendingArchiveDate);
  const setPendingArchiveDate = useAppStore((s) => s.setPendingArchiveDate);

  // Top #1 recommendation for the peak-dopamine VictorySplashOverlay 1-tap CTA
  const victoryNextRecommendation = useMemo(() => {
    if (!showVictorySplash) return null;
    const ranked = engagementEngine.getRecommendations({
      liveContext: liveEngagementContext,
      surface: "victory_cta",
    });
    return ranked[0] || null;
  }, [showVictorySplash, liveEngagementContext]);

  const isFastPacePlayer = useMemo(() => {
    if (!showVictorySplash) return false;
    return engagementEngine.getArchetypeProfile().primary === "sprinter";
  }, [showVictorySplash]);

  const activeNavigationItem = isChatOpen
    ? "chat"
    : isStatsOpen
      ? "leaderboard"
      : isMoreOpen
        ? "more"
        : isWordUpOpen
          ? "wordup"
          : isChallengeOpen
            ? "challenges"
            : "play";

  const tabRestoredRef = useRef(false);

  useEffect(() => {
    if (!isHydrated || !date || tabRestoredRef.current) return;

    const initialPath = typeof window !== "undefined" ? window.location.pathname.toLowerCase().replace(/\/$/, "") : "";
    const isWordUpHost = typeof window !== "undefined" && window.location.hostname.startsWith("wordup.");
    if (initialPath === "/word-grid" || initialPath === "/wordgrid") {
      tabRestoredRef.current = true;
      setIsMoreOpen(true);
      setMoreGameMode("wordgrid");
      return;
    }
    if (isWordUpHost || initialPath === "/wordup" || initialPath === "/challenges" || initialPath === "/chat" || initialPath === "/leaderboard") {
      tabRestoredRef.current = true;
      return;
    }

    const initialParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    if (initialParams && (initialParams.get("open") === "play" || initialParams.has("starter"))) {
      tabRestoredRef.current = true;
      setIsChatOpen(false);
      setIsChallengeOpen(false);
      setIsStatsOpen(false);
      setIsWordUpOpen(false);
      setIsMoreOpen(false);
      setWordupMode(null);
      return;
    }

    let stored = safeSessionStorage.getItem("wordle_last_viewed_tab");
    let isFromSession = true;

    if (!stored) {
      stored = safeLocalStorage.getItem("wordle_last_viewed_tab");
      isFromSession = false;
    }

    if (stored) {
      try {
        const { tab, date: savedDate } = JSON.parse(stored);
        if (savedDate === date) {
          // Cross-session recovery only restores WordUp if today's daily game is already finished;
          // on a fresh/unfinished day, always land straight on Play.
          if (isFromSession || (tab === "wordup" && isAlreadyPlayedTodayOnLoad)) {
            tabRestoredRef.current = true;
            setIsChatOpen(tab === "chat");
            setIsChallengeOpen(tab === "challenges");
            setIsStatsOpen(tab === "leaderboard");
            setIsWordUpOpen(tab === "wordup");
            setIsMoreOpen(tab === "more" || tab === "wordup");
            if (tab !== "wordup" && tab !== "more") {
              setWordupMode(null);
            }
            if (tab === "leaderboard") {
              setStatsActiveTab("leaderboard");
            }
          }
        } else {
          safeLocalStorage.removeItem("wordle_last_viewed_tab");
          safeSessionStorage.removeItem("wordle_last_viewed_tab");
        }
      } catch (e) {
        console.error("Failed to restore last active tab", e);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, date, isAlreadyPlayedTodayOnLoad]);

  const [navLoading] = useState<{ active: boolean; message: string }>({
    active: false,
    message: "",
  });

  // User-gesture push prompt bar (deferred until user has at least 1 win)
  const [showNotificationBar, setShowNotificationBar] = useState(false);

  const handleEnablePush = async () => {
    try {
      const sub = await subscribeToPush();
      if (sub) {
        setShowNotificationBar(false);
      }
    } catch (e) {
      console.warn("Header push enable failed:", e);
    }
  };

  const handleDismissNotificationBar = () => {
    safeLocalStorage.setItem('header_notification_dismissed', 'true');
    setShowNotificationBar(false);
  };

  const handleDismissGuestBanner = () => {
    if (date) {
      safeLocalStorage.setItem('wordle_guest_banner_last_dismissed', date as string);
      setGuestBannerLastDismissed(date as string);
    }
  };

  // Trigger tutorial for new users
  const showTutorial =
    !isAuthLoading &&
    isHydrated &&
    !isLoadingDate &&
    !isTutorialOpen &&
    !hasSeenTutorial;

  useEffect(() => {
    if (showTutorial) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsTutorialOpen(true);
    }
  }, [showTutorial]);

  // Trigger Wordup tutorial for first-time Wordup visitors (only in lobby, never over an instant live/async match)
  const showWordupTutorial =
    isWordUpOpen &&
    wordupMode === null &&
    !isWordupTutorialOpen &&
    !hasSeenWordupTutorial &&
    !isTutorialOpen;

  useEffect(() => {
    if (showWordupTutorial) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsWordupTutorialOpen(true);
    }
  }, [showWordupTutorial]);

  // Preload ChatRoom and other lazy chunks in the background when the app is idle
  useEffect(() => {
    const preloadLazyComponents = () => {
      WordUpContainer.preload?.();
      StatsModal.preload?.();
      ChallengeModal.preload?.();
    };

    if ("requestIdleCallback" in window) {
      (window as any).requestIdleCallback(preloadLazyComponents);
    } else {
      const timer = setTimeout(preloadLazyComponents, TIMEOUT.PRELOAD);
      return () => clearTimeout(timer);
    }
  }, []);

  // Reset view settings on mount if rememberLastView is false
  useEffect(() => {
    const appState = useAppStore.getState();
    const remember = appState.preferences?.rememberLastView;
    if (!remember) {
      const params = new URLSearchParams(window.location.search);
      const hasChallengeParam = params.has("challenge");
      const hasOpenParam = params.has("open") || params.has("group_id") || params.has("dm_user_id");
      const openVal = params.get("open");

      if (!hasChallengeParam) appState.setChallengeOpen(false);
      appState.setNotificationsOpen(openVal === "notifications");
      appState.setChatOpen(hasOpenParam && (openVal === "chat" || !!params.get("group_id") || !!params.get("dm_user_id")));
      appState.setChatConversationOpen(false);
      appState.setStatsOpen(openVal === "leaderboard");
      appState.setSettingsOpen(false);
      appState.setInfoOpen(false);
      appState.setWordUpOpen(false);
      appState.setWeeklyWrappedOpen(false);
      appState.setShowNotifications(false);
      appState.setPendingDMUserId(null);
      appState.setPendingChatGroupId(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsMoreOpen(false);
    }
  }, []);



  // Auto-trigger weekly wrapped on Monday logins
  useEffect(() => {
    if (!user || !date) return;

    // Use universal app/server time
    const parts = (date as string).split("-").map(Number);
    const now = new Date(parts[0], parts[1] - 1, parts[2]);

    const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday

    if (currentDay === 1) {
      const mondayStr = date as string;
      const seenKey = `wrapped-seen-${mondayStr}-${user.id}`;

      // Cleanup keys for previous weeks
      try {
        const keys = Object.keys(localStorage);
        keys.forEach(k => {
          if (k.startsWith('wrapped-seen-')) {
            const match = k.match(/^wrapped-seen-(\d{4}-\d{2}-\d{2})-(.+)$/);
            if (match) {
              const keyDateStr = match[1];
              if (keyDateStr !== mondayStr) {
                safeLocalStorage.removeItem(k);
              }
            }
          }
        });
      } catch (e) {
        console.error("Error clearing old wrapped keys:", e);
      }

      const alreadySeen = safeLocalStorage.getItem(seenKey);

      if (!alreadySeen) {
        const timer = setTimeout(() => {
          setIsWeeklyWrappedOpen(true);
        }, TIMEOUT.PRELOAD); // delay to ensure app is ready
        return () => clearTimeout(timer);
      }
    }
  }, [user, date, setIsWeeklyWrappedOpen]);

  // Mascot Greeting on app open
  useEffect(() => {
    if (!date || isLoadingDate || !isHydrated) return;

    const now = new Date();
    const hour = now.getHours();
    let greeting = "Hello!";
    let expression: import('./wordup/shared/WordUpMascot').MascotExpression = 'idle';

    if (hour >= 5 && hour < 12) {
      greeting = "Good morning! ☀️";
    } else if (hour >= 12 && hour < 17) {
      greeting = "Good afternoon! 🌤️";
    } else if (hour >= 17 && hour < 21) {
      greeting = "Good evening! 🌙";
    } else {
      greeting = "Good night! ✨";
      expression = 'happy';
    }

    const timer = setTimeout(() => {
      window.dispatchEvent(new CustomEvent('mascot-changed', {
        detail: {
          expression,
          label: greeting
        }
      }));
    }, 2000);

    return () => clearTimeout(timer);
  }, [date, isLoadingDate, isHydrated]);

  const [statsCommentTarget, setStatsCommentTarget] = useState<any | null>(null);

  // Listen to custom event to open stats modal at a specific tab
  useEffect(() => {
    const handleOpenStats = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.tab) {
        setStatsActiveTab(detail.tab);
      } else {
        setStatsActiveTab("leaderboard");
      }
      if (detail?.commentTarget) {
        setStatsCommentTarget(detail.commentTarget);
      } else {
        setStatsCommentTarget(null);
      }
      setIsStatsOpen(true);
    };
    window.addEventListener("open-stats-modal", handleOpenStats);
    return () =>
      window.removeEventListener("open-stats-modal", handleOpenStats);
  }, [setStatsActiveTab, setIsStatsOpen]);

  // Listen to custom event to open WordGrid match directly
  useEffect(() => {
    const handleOpenWordGrid = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      setIsMoreOpen(true);
      setMoreGameMode("wordgrid");
      if (detail?.matchId && user?.id) {
        useWordGridStore.getState().loadMatch(detail.matchId, user.id);
      }
    };
    window.addEventListener("open-wordgrid-match", handleOpenWordGrid);
    return () =>
      window.removeEventListener("open-wordgrid-match", handleOpenWordGrid);
  }, [user]);

  // Listen to custom event to open auth modal
  useEffect(() => {
    flushNotificationQueue();
    const handleOpenAuth = () => setIsAuthOpen(true);
    window.addEventListener("open-auth-modal", handleOpenAuth);
    return () => window.removeEventListener("open-auth-modal", handleOpenAuth);
  }, []);

  // Handle URL query parameters for notifications routing
  useEffect(() => {
    const parseUrlParams = () => {
      const params = new URLSearchParams(window.location.search);
      const hasChallenge = params.has("challenge");
      const hasOpen = params.has("open") || params.has("starter") || params.has("group_id") || params.has("dm_user_id");

      const isWordUpHost = window.location.hostname.startsWith("wordup.");
      const path = window.location.pathname.toLowerCase().replace(/\/$/, "");
      const isPathEntry = isWordUpHost || path === "/wordup" || path === "/wordgrid" || path === "/word-grid" || path === "/challenges" || path === "/chat" || path === "/leaderboard";

      if (hasChallenge || hasOpen || isPathEntry) {
        // Clear all other view states to let the notification click override persistence
        const appState = useAppStore.getState();
        appState.setChallengeOpen(false);
        appState.setNotificationsOpen(false);
        appState.setChatOpen(false);
        appState.setChatConversationOpen(false);
        appState.setStatsOpen(false);
        appState.setSettingsOpen(false);
        appState.setInfoOpen(false);
        appState.setWordUpOpen(false);
        appState.setWeeklyWrappedOpen(false);
        appState.setShowNotifications(false);
        setIsMoreOpen(false);
      }

      if (isWordUpHost || path === "/wordup") {
        setIsWordUpOpen(true);
      } else if (path === "/wordgrid" || path === "/word-grid") {
        setIsMoreOpen(true);
        setMoreGameMode("wordgrid");
      } else if (path === "/challenges") {
        setIsChallengeOpen(true);
      } else if (path === "/chat") {
        setIsChatOpen(true);
      } else if (path === "/leaderboard") {
        setStatsActiveTab("leaderboard");
        setIsStatsOpen(true);
      }

      const challengeId = params.get("challenge");
      if (challengeId) {
        setIsChallengeOpen(true);
        setSelectedChallengeId(challengeId);
      }

      const open = params.get("open");
      const groupId = params.get("group_id");
      const dmUserId = params.get("dm_user_id");

      if (open === "chat" || groupId || dmUserId) {
        setIsChatOpen(true);
        if (groupId) {
          useAppStore.getState().setPendingChatGroupId(groupId);
        }
        if (dmUserId) {
          useAppStore.getState().setPendingDMUserId(dmUserId);
        }
      } else if (open === "leaderboard" && !isPathEntry) {
        setStatsActiveTab("leaderboard");
        setIsStatsOpen(true);
      } else if (open === "notifications") {
        setIsNotificationsOpen(true);
      } else if (open === "profile") {
        const targetUserId = params.get("user_id");
        if (targetUserId) {
          setViewedProfileId(targetUserId);
        }
      }
    };

    // Run on initial mount
    parseUrlParams();

    // Listen to browser navigation changes
    window.addEventListener("popstate", parseUrlParams);
    return () => {
      window.removeEventListener("popstate", parseUrlParams);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setIsChallengeOpen, setIsChatOpen, setIsNotificationsOpen, setIsStatsOpen, setStatsActiveTab]);

  // Re-open challenge modal after successful login/signup if initiated from the challenge screen
  useEffect(() => {
    if (user) {
      const redirectTarget = safeSessionStorage.getItem("auth_redirect_target");
      if (redirectTarget === "challenge") {
        safeSessionStorage.removeItem("auth_redirect_target");
        setIsChallengeOpen(true);
      }
    }
  }, [user, setIsChallengeOpen]);

  // Listen to custom event to open user profile modal
  useEffect(() => {
    const handleOpenProfile = (e: Event) => {
      if (!user) {
        triggerToast("Please log in to view user profiles.", TOAST_DURATION.LONG);
        setIsAuthOpen(true);
        return;
      }
      const detail = (e as CustomEvent)?.detail;
      if (detail?.userId) {
        setViewedProfileId(detail.userId);
      }
    };
    window.addEventListener("open-user-profile", handleOpenProfile);
    return () =>
      window.removeEventListener("open-user-profile", handleOpenProfile);
  }, [user, triggerToast]);

  // Intercept notifications open
  useEffect(() => {
    setShowNotifications(isNotificationsOpen);
  }, [isNotificationsOpen, setShowNotifications]);

  // Stats Logic
  const { stats } = useWordleStats(user, isStatsOpen, date as string);

  // Only show header push bar after user has won at least 1 game (peak-investment timing)
  useEffect(() => {
    const supported = 'Notification' in window;
    const notGranted = supported && Notification.permission !== 'granted';
    const dismissed = safeLocalStorage.getItem('header_notification_dismissed') === 'true';
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShowNotificationBar(!!user && (stats?.gamesWon ?? 0) >= 1 && notGranted && !dismissed);
  }, [user, stats?.gamesWon]);

  // Silently sync user's local IANA timezone once per session for accurate local-time reminders
  useEffect(() => {
    if (!user?.id) return;
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!tz) return;
      const cacheKey = `variant_synced_tz_${user.id}`;
      if (safeSessionStorage.getItem(cacheKey) === tz) return;
      safeSessionStorage.setItem(cacheKey, tz);
      supabase
        .from('profiles')
        .update({ timezone: tz })
        .eq('id', user.id)
        .then(() => {});
    } catch {
      // Ignore timezone detection issues
    }
  }, [user?.id]);

  // 1-tap starter deep link (/?open=play&starter=SLATE) from emails/pushes
  const appliedStarterLinkRef = useRef(false);
  useEffect(() => {
    if (appliedStarterLinkRef.current || !isHydrated || !config?.length || state.isGameOver) return;
    const params = new URLSearchParams(window.location.search);
    const rawStarter = params.get('starter')?.trim().toUpperCase();
    if (!rawStarter) return;

    appliedStarterLinkRef.current = true;
    if (state.guesses.length === 0 && rawStarter.length === config.length && /^[A-Z]+$/.test(rawStarter)) {
      import('./data/words').then(({ loadWordLists }) =>
        loadWordLists(config.length, false).then(({ valid }) => {
          if (valid.has(rawStarter)) {
            actions.onSetGuess(rawStarter);
          }
        }),
      ).catch(() => {});
    }

    params.delete('starter');
    params.delete('open');
    const cleanSearch = params.toString();
    const cleanUrl = `${window.location.pathname}${cleanSearch ? `?${cleanSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
  }, [isHydrated, config?.length, state.isGameOver, state.guesses.length, actions]);

  // Keyboard Input
  useKeyboard(
    actions,
    isChatOpen ||
    !isHydrated ||
    isChallengeOpen ||
    isStatsOpen ||
    isSettingsOpen ||
    isInfoOpen ||
    isSidebarOpen ||
    isPreviousWordsOpen ||
    isWordLookupOpen ||
    isWordUpOpen ||
    isNotificationsOpen ||
    isAuthOpen ||
    !!viewedProfileId,
  );

  const handleChallengeCreated = () => {
    triggerToast(`Challenge created successfully`, TOAST_DURATION.DEFAULT);
  };

  // Delayed realtime disconnected warning & reconnect feedback
  const [showDisconnectedUI, setShowDisconnectedUI] = useState(false);
  const [reconnectStatus, setReconnectStatus] = useState<"idle" | "attempting" | "failed">("idle");

  useEffect(() => {
    if (realtimeStatus === "connected") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowDisconnectedUI(false);
      setReconnectStatus("idle");
      return;
    }

    let warningTimerId: number;

    const handleAttemptReconnect = () => {
      // Background reconnection attempt
      supabase.realtime.connect();

      // Start/restart grace period timer
      if (warningTimerId) clearTimeout(warningTimerId);
      warningTimerId = setTimeout(() => {
        if (realtimeStatus === "disconnected") {
          setShowDisconnectedUI(true);
        }
      }, TIMEOUT.RECONNECT_GRACE); // grace period
    };

    // Trigger attempt on mount/status change to disconnected
    handleAttemptReconnect();

    // Re-attempt on window focus
    const handleFocus = () => {
      handleAttemptReconnect();
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      clearTimeout(warningTimerId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [realtimeStatus]);

  const handleManualReconnect = () => {
    setReconnectStatus("attempting");
    supabase.realtime.connect();

    setTimeout(() => {
      if (realtimeStatus === "disconnected") {
        setReconnectStatus("failed");
      } else {
        setReconnectStatus("idle");
      }
    }, TIMEOUT.RECONNECT_CHECK);
  };

  const [incomingInviteTimeLeft, setIncomingInviteTimeLeft] = useState(15);
  const [opponentLaterInvite, setOpponentLaterInvite] = useState<{ matchId: string; opponentName: string } | null>(null);

  const handleIncomingInviteLater = async () => {
    const invite = incomingWordUpInvite;
    if (!invite) return;
    setIncomingWordUpInvite(null);
    try {
      // Create match in status "waiting"
      const matches = await wordupNetworkGate.enqueue(
        'post',
        'create pending async match',
        {
          table: 'wordup_matches',
          action: 'insert',
          payload: {
            category: invite.category,
            player1_id: invite.senderId,
            player2_id: user?.id,
            status: "waiting",
            game_type: "async",
            p1_answered: false,
            p2_answered: false
          }
        }
      );

      const newMatch = matches?.[0];
      if (!newMatch) throw new Error("Failed to create match");

      // Generate questions (edge function for procedural, local for legacy)
      const { generateMatchQuestions } = await import("./services/wordup/questionService");
      generateMatchQuestions(newMatch.id, invite.category).catch((e) =>
        console.error("Failed to generate questions for invite:", e)
      );

      // App notification for B (the current user)
      await wordupNetworkGate.enqueue(
        'post',
        'create challenge notification',
        {
          table: 'notifications',
          action: 'insert',
          payload: {
            user_id: user?.id,
            type: "CHALLENGE_INVITE",
            title: "Pending WordUp Battle",
            message: `${invite.senderName} challenged you to a WordUp Battle!`,
            data: { mode: "wordup", matchId: newMatch.id },
            is_read: false
          }
        }
      );

      // Broadcast to player 1 (A)
      const laterChannel = supabase.channel(`user_signals_${invite.senderId}`);
      laterChannel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          laterChannel.send({
            type: 'broadcast',
            event: 'wordup_invite_later',
            payload: { matchId: newMatch.id, senderName: formatUsername(user?.user_metadata?.username) || user?.email?.split('@')[0] || "Opponent" }
          });
          setTimeout(() => supabase.removeChannel(laterChannel), TIMEOUT.CHANNEL_CLEANUP);
        }
      });
      triggerToast("Challenge saved as pending.", TOAST_DURATION.DEFAULT);
    } catch (e) {
      console.error("Failed to save challenge as pending:", e);
    }
  };

  useEffect(() => {
    if (!incomingWordUpInvite) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIncomingInviteTimeLeft(15);
    const interval = setInterval(() => {
      setIncomingInviteTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleIncomingInviteLater();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingWordUpInvite]);

  useEffect(() => {
    const handleInviteLater = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail) {
        setOpponentLaterInvite({
          matchId: detail.matchId,
          opponentName: detail.senderName
        });
      }
    };
    window.addEventListener("wordup-invite-later", handleInviteLater);
    return () => window.removeEventListener("wordup-invite-later", handleInviteLater);
  }, []);

  // Dynamic theme-color meta tag for PWA status bar & viewport uniformity
  useEffect(() => {
    let color = "#121213"; // default dark
    if (isChallengeOpen || activeNavigationItem === "challenges" || isPlayingChallenge) {
      color = "#111827"; // gray-900 for Challenge Lobby & Gameplay
    } else if (activeNavigationItem === "wordup" || isWordUpOpen) {
      color = "#18181b"; // zinc-900 for WordUp
    } else if (moreGameMode === "wordgrid") {
      color = "#0f172a"; // slate-900 for WordGrid
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", color);
    }
  }, [isChallengeOpen, activeNavigationItem, isPlayingChallenge, isWordUpOpen, moreGameMode]);


  const [hasVisitedLeaderboard, setHasVisitedLeaderboard] = useState(false);
  const [hasVisitedChallenges, setHasVisitedChallenges] = useState(false);
  const leaderboardPrefetchInFlightRef = useRef(false);

  const handlePrefetchTab = useCallback(
    (item: "play" | "chat" | "leaderboard" | "challenges" | "wordup" | "more") => {
      if (item === "leaderboard") {
        StatsModal.preload?.();
        if (date && !leaderboardPrefetchInFlightRef.current) {
          const cacheKey = `wordle_global_leaderboard_today_${date}`;
          if (!safeSessionStorage.getItem(cacheKey)) {
            leaderboardPrefetchInFlightRef.current = true;
            supabase.functions
              .invoke("redis-cache", {
                body: { action: "get-leaderboard", timeframe: "today", date, ignoreCache: false },
              })
              .then(({ data: edgeRes }) => {
                if (edgeRes?.data) {
                  try {
                    const serialized = JSON.stringify(edgeRes.data);
                    safeSessionStorage.setItem(cacheKey, serialized);
                    safeLocalStorage.setItem(cacheKey, serialized);
                  } catch {
                    // Ignore quota error
                  }
                }
              })
              .catch(() => {})
              .finally(() => {
                leaderboardPrefetchInFlightRef.current = false;
              });
          }
        }
      } else if (item === "challenges") {
        ChallengeModal.preload?.();
      } else if (item === "wordup" || item === "more") {
        WordUpContainer.preload?.();
        MoreGamesList.preload?.();
      }
    },
    [date],
  );

  const handleNavigation = (
    item: "play" | "chat" | "leaderboard" | "challenges" | "wordup" | "more",
  ) => {
    if (item === activeNavigationItem) {
      if (item === "challenges" && selectedChallenge && !isPlayingChallenge) {
        useChallengeStore.getState().returnToHomeLobby();
        setSelectedChallengeId(null);
      }
      return;
    }

    if (item === "chat" && !user) {
      window.dispatchEvent(new CustomEvent("open-auth-modal"));
      return;
    }

    // Leaving Challenges always resets to the Challenges Home Lobby (preserving lastVisitedChallengeId & caches)
    if (activeNavigationItem === "challenges" && item !== "challenges") {
      useChallengeStore.getState().returnToHomeLobby();
      setSelectedChallengeId(null);
    }

    if (item === "leaderboard") {
      setHasVisitedLeaderboard(true);
    }
    if (item === "challenges") {
      setHasVisitedChallenges(true);
    }

    setIsChatOpen(item === "chat");
    setIsChallengeOpen(item === "challenges");
    setIsStatsOpen(item === "leaderboard");
    setIsWordUpOpen(item === "wordup" || item === "more");
    setIsMoreOpen(item === "more");
    if (item === "more") {
      setMoreGameMode("select");
    } else if (item === "wordup") {
      setMoreGameMode("wordup");
    }
    if (item !== "wordup" && item !== "more") {
      setWordupMode(null);
    }
    setIsInfoOpen(false);
    if (item === "leaderboard") {
      setStatsActiveTab("leaderboard");
    }

    if (date) {
      // Always save to session storage for same-session recovery
      safeSessionStorage.setItem(
        "wordle_last_viewed_tab",
        JSON.stringify({ tab: item, date })
      );

      // Only save to local storage (cross-session recovery) if it is wordup or more
      if (item === "wordup" || item === "more") {
        safeLocalStorage.setItem(
          "wordle_last_viewed_tab",
          JSON.stringify({ tab: item, date })
        );
      } else {
        safeLocalStorage.removeItem("wordle_last_viewed_tab");
      }
    }
  };

  // Listen to custom events for opening archive / free play and daily events (challenges)
  useEffect(() => {
    const handleOpenFreePlay = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      setFreePlayMode(detail?.mode || "archive");
      setIsFreePlayOpen(true);
    };
    const handleOpenChallenges = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const marathonItem = activeDailyMarathons && activeDailyMarathons.length > 0 ? activeDailyMarathons[0] : null;
      const marathonId = detail?.challengeId || (marathonItem ? (marathonItem.challenge_id || marathonItem.challenge?.id || marathonItem.id) : null);
      if (marathonId) {
        setSelectedChallengeId(marathonId);
      }
      handleNavigation("challenges");
    };
    window.addEventListener("open-free-play", handleOpenFreePlay);
    window.addEventListener("open-challenges", handleOpenChallenges);
    return () => {
      window.removeEventListener("open-free-play", handleOpenFreePlay);
      window.removeEventListener("open-challenges", handleOpenChallenges);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDailyMarathons]);


  const handleCloseSidebar = useCallback(() => setIsSidebarOpen(false), [setIsSidebarOpen]);
  const handleOpenPreviousWords = useCallback(() => setIsPreviousWordsOpen(true), [setIsPreviousWordsOpen]);
  const handlePrefetchPreviousWords = useCallback(() => {
    void import("./components/tools/PreviousWordsModal");
    prefetchPreviousWords(!!user, date);
  }, [user, date]);
  const handlePrefetchWordUp = useCallback(() => {
    handlePrefetchTab("wordup");
  }, [handlePrefetchTab]);
  const handleNavigateWordUp = useCallback(() => {
    handleNavigation("wordup");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNavigationItem, user, date]);

  // Direct 1-tap launch handler shared by VictorySplashOverlay, PostGameHub & EngagementNudgeHost
  const handleLaunchMarathonGameDirect = useCallback(
    (challengeObj: any, participationObj: any, gameIndex: number) => {
      const rawChallenge = challengeObj?.challenge || challengeObj;
      if (rawChallenge && participationObj) {
        useChallengeStore.getState().launchMarathonGame({
          challenge: rawChallenge,
          participation: participationObj,
          gameIndex,
        });
        setSelectedChallengeId(rawChallenge.id);
      }
      setIsChallengeOpen(true);
    },
    [setIsChallengeOpen],
  );

  const handleLaunchRecommendation = useCallback(
    (rec: RankedRecommendation, surface: EngagementSurface = "gameover") => {
      if (surface !== "active_popup") {
        engagementEngine.recordArmClick(rec.armId, rec.mode, surface);
      }

      switch (rec.armId) {
        case "marathon_next_game": {
          const m = liveEngagementContext.activeMarathon;
          if (m?.hasJoined && m.participation && m.nextGameIndex !== null) {
            handleLaunchMarathonGameDirect(m.rawChallenge, m.participation, m.nextGameIndex);
          } else if (rec.payload?.challengeId) {
            setSelectedChallengeId(rec.payload.challengeId);
            handleNavigation("challenges");
          } else {
            handleNavigation("challenges");
          }
          break;
        }
        case "pending_challenge":
        case "challenge_a_friend": {
          if (rec.payload?.challengeId) {
            setSelectedChallengeId(rec.payload.challengeId);
          }
          handleNavigation("challenges");
          break;
        }
        case "pending_wordup_turn": {
          if (rec.payload?.matchId) {
            useAsyncStore.getState().resetGame();
            useAsyncStore.getState().setMatchId(rec.payload.matchId);
            useAsyncStore.getState().setRole(rec.payload.wordupRole || "player2");
            useAsyncStore.getState().setCategory(rec.payload.wordupCategory || "mixed");
            useAsyncStore.getState().setView("loading");
            handleNavigation("wordup");
            setWordupMode("async");
          } else {
            handleNavigation("wordup");
          }
          break;
        }
        case "wordup_topic_blitz": {
          const targetCat = rec.payload?.wordupCategory || "general_knowledge";
          safeLocalStorage.setItem("wordup_last_category", targetCat);
          const hasWordUpIdentity = Boolean(user?.id || safeLocalStorage.getItem("wordle_anon_id"));
          if (hasWordUpIdentity) {
            const liveStore = useLiveStore.getState();
            liveStore.resetGame();
            liveStore.setCategory(targetCat);
            liveStore.setView("connecting");
            liveStore.setAutoStartMatchmaking(true);
            liveStore.setVsBotOnly(false);
            useAppStore.getState().setPendingWordUpCategory(null);
            handleNavigation("wordup");
            setWordupMode("live");
          } else {
            // Unauthenticated first-time guest: open directly into the topic lobby
            handleNavigation("wordup");
            setWordupMode(null);
          }
          break;
        }
        case "pending_wordgrid_turn": {
          if (rec.payload?.matchId && user?.id) {
            void useWordGridStore.getState().loadMatch(rec.payload.matchId, user.id);
          }
          setIsChatOpen(false);
          setIsChallengeOpen(false);
          setIsStatsOpen(false);
          setIsWordUpOpen(true);
          setIsMoreOpen(true);
          setMoreGameMode("wordgrid");
          break;
        }
        case "wordgrid_quick_match": {
          if (user?.id && rec.payload?.startBotWordGrid) {
            void useWordGridStore.getState().startBotMatch(user.id, "normal", 7, triggerToast);
          }
          setIsChatOpen(false);
          setIsChallengeOpen(false);
          setIsStatsOpen(false);
          setIsWordUpOpen(true);
          setIsMoreOpen(true);
          setMoreGameMode("wordgrid");
          break;
        }
        case "daily_archive_pick": {
          setPendingArchiveDate(rec.payload?.archiveDate || null);
          setFreePlayMode("archive");
          setIsFreePlayOpen(true);
          break;
        }
        case "upscramble_discover": {
          setIsChatOpen(false);
          setIsChallengeOpen(false);
          setIsStatsOpen(false);
          setIsWordUpOpen(true);
          setIsMoreOpen(true);
          setMoreGameMode("upscramble");
          break;
        }
        case "leaderboard_chase": {
          handleNavigation("leaderboard");
          break;
        }
        case "practice_unlimited": {
          setFreePlayMode("guest");
          setIsFreePlayOpen(true);
          break;
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [liveEngagementContext.activeMarathon, user?.id, handleLaunchMarathonGameDirect, triggerToast, setPendingArchiveDate],
  );

  if (!isTrustedBoot && (!isHydrated || isLoadingDate || isAuthLoading)) {
    return (
      <AppLoadingSkeleton />
    );
  }

  const isChallengeContextActive = activeNavigationItem === "challenges" || isChallengeOpen;

  const currentTheme = (isChallengeContextActive && (selectedChallenge || isPlayingChallenge)) || isChallengeOpen || isStatsOpen || activeNavigationItem === "challenges" || activeNavigationItem === "leaderboard"
    ? "#111827"
    : activeNavigationItem === "wordup" || isWordUpOpen
      ? "#18181b"
      : activeNavigationItem === "more" && moreGameMode === "wordgrid"
        ? "#0f172a"
        : "#121213";

  const hideHeader = (isChallengeContextActive && (isPlayingChallenge || !!selectedChallenge)) || isBattlePlaying || isChatConversationOpen || activeNavigationItem === "leaderboard" || isTutorialOpen || isWordupTutorialOpen || (activeNavigationItem === "more" && (moreGameMode === "wordgrid" || moreGameMode === "wordscramble"));

  return (
    <AppLayout
      theme={currentTheme}
      hideHeader={hideHeader}
      hideNavigation={(isChallengeContextActive && isPlayingChallenge) || isBattlePlaying || isFreePlayOpen || (activeNavigationItem === "more" && (moreGameMode === "wordscramble" || moreGameMode === "wordgrid"))}
      headerProps={{
        hideGameplayActions: activeNavigationItem !== "play",
        onOpenSidebar: () => setIsSidebarOpen(true),
        onOpenSettings: () => setIsSettingsOpen(true),
        onOpenSearch: () => setIsSettingsOpen(true),
        onOpenInfo: () => setIsInfoOpen(true),
        onOpenWeeklyWrapped: () => setIsWeeklyWrappedOpen(true),
        onOpenMoreGames: () => handleNavigation("more"),
        moreGamesUnreadCount: moreGamesUnreadCount,
        onHint: actions.handleHint,
        onReset: () => window.location.reload(),
        onShare: async () => {
          if (!date || !state.guesses || state.guesses.length === 0) return;
          const shareText = generateShareText({
            date,
            guesses: state.guesses,
            maxAttempts: config?.maxAttempts || 6,
            won: state.guesses[state.guesses.length - 1]?.every((r) => r.status === "correct") ?? false,
            usedHint: state.usedHint,
            hintRecord: state.hintRecord,
            gameMessage: state.gameMessage,
            wordLength: config?.length || 5,
            isAuthenticated: !!user,
          });

          if (navigator.share) {
            try {
              await navigator.share({ title: `Variant - ${date}`, text: shareText });
              triggerToast("Result shared successfully!", TOAST_DURATION.DEFAULT);
              return;
            } catch (err: any) {
              if (err.name === "AbortError") return;
            }
          }

          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(shareText);
            } else {
              const textArea = document.createElement("textarea");
              textArea.value = shareText;
              document.body.appendChild(textArea);
              textArea.select();
              document.execCommand("copy");
              document.body.removeChild(textArea);
            }
            triggerToast("Result copied to clipboard! 📋", TOAST_DURATION.DEFAULT);
          } catch {
            triggerToast("Failed to copy results", TOAST_DURATION.DEFAULT);
          }
        },
        onRetrySync: actions.retrySync,
        isGameOver: state.isGameOver,
        isRevealing: state.isRevealing,
        usedHint: state.usedHint,
        canShowHint: stableGuessesCount >= 2,
        isHintLocked:
          isRevalidating ||
          (!state.usedHint &&
            (stableGuessesCount < 2 ||
              (stableGuessesCount !== (config?.maxAttempts ?? MAX_ATTEMPTS) - 1 &&
                stableIsHintDisabled))),
        syncStatus: isRevalidating && state.syncStatus === "idle" ? "syncing" : state.syncStatus,
        isMonday: isMonday
      }}
      navigationProps={{
        activeItem: activeNavigationItem,
        onNavigate: handleNavigation,
        onPrefetch: handlePrefetchTab,
        challengeUnreadCount: challengeUnreadCount,
        chatUnreadCount: unreadCount,
        wordupUnreadCount: moreGamesUnreadCount,
        userId: user?.id
      }}
    >
      <LandscapeBlocker />
      <GlobalAudioPlayer />
      <NotificationsManager />
      {user && !isChatOpen && <FloatingChatBubble mode="bubble" />}
      {user && showDisconnectedUI && (
        <DisconnectedUI reconnectStatus={reconnectStatus} handleManualReconnect={handleManualReconnect} />
      )}

      {!user && date && guestBannerLastDismissed !== date && (
        <GuestBanner
          onSignIn={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
          onDismiss={handleDismissGuestBanner}
        />
      )}

      {showNotificationBar && !hideHeader && (
        <div className="w-full px-4 pt-1 pb-1 shrink-0 z-10 animate-in slide-in-from-top-2 duration-300">
          <div className="bg-slate-900/80 border border-slate-800/60 backdrop-blur-md px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2 min-w-0">
              <Bell size={13} className="text-indigo-400 shrink-0" />
              <p className="text-[10px] font-bold tracking-wide text-gray-200 truncate">
                Enable Push Notifications to receive real-time updates.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleEnablePush}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-colors cursor-pointer"
              >
                Enable
              </button>
              <button
                onClick={handleDismissNotificationBar}
                className="text-gray-500 hover:text-gray-300 px-2 py-1 text-[9px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 min-h-0 relative overflow-hidden">
        <div className="h-full w-full">
          {/* Keep-Alive Play Tab: stays mounted for 0ms return */}
          <main
            className={
              activeNavigationItem === "play"
                ? `h-full flex flex-col bg-dark text-white sm:p-4 lg:p-0 ${isSuperTiny ? "px-1 py-0.5" : "p-2"}`
                : "hidden"
            }
          >
            <div className="h-full flex flex-col relative min-h-0 w-full">
              <GameArea
                wordLength={config?.length ?? DEFAULT_WORD_LENGTH}
                maxAttempts={config?.maxAttempts ?? MAX_ATTEMPTS}
                guesses={state.guesses}
                currentGuess={state.currentGuess}
                cursorIndex={state.cursorIndex}
                editIndex={state.editIndex}
                letterStatuses={state.letterStatuses}
                hintRecord={state.hintRecord}
                isGameOver={state.isGameOver}
                isRevealing={state.isRevealing}
                isShake={state.isShake}
                isSaving={isRevalidating || state.syncStatus === "syncing"}
                onChar={actions.onChar}
                onDelete={actions.onDelete}
                onClearRow={actions.onClearRow}
                onSetGuess={actions.onSetGuess}
                onEnter={actions.onEnter}
                onSetCursor={actions.onSetCursor}
                onSetEditIndex={actions.onSetEditIndex}
                isAlreadyPlayed={isAlreadyPlayedTodayOnLoad}
                onHint={actions.handleHint}
                usedHint={state.usedHint}
                canShowHint={!preferences.disableHints}
                isHintLocked={
                  isRevalidating ||
                  (!state.usedHint &&
                    (stableGuessesCount < 2 ||
                      (stableGuessesCount !== (config?.maxAttempts ?? MAX_ATTEMPTS) - 1 &&
                        stableIsHintDisabled)))
                }
                gameMessage={state.gameMessage}
                targetWord={config?.word || ""}
                onNavigate={handleNavigation}
                onOpenFreePlay={(selectedMode) => {
                  setFreePlayMode(selectedMode);
                  setIsFreePlayOpen(true);
                }}
                activeDailyMarathons={activeDailyMarathons}
                isMarathonLoading={isMarathonLoading}
                isMarathonError={isMarathonError}
                setSelectedChallengeId={setSelectedChallengeId}
                setIsChallengeOpen={setIsChallengeOpen}
                liveEngagementContext={liveEngagementContext}
                onLaunchRecommendation={(rec) => handleLaunchRecommendation(rec, "gameover")}
                onLaunchMarathonGame={handleLaunchMarathonGameDirect}
              />
            </div>
          </main>

          {activeNavigationItem === "chat" && (
            <div className="h-full w-full flex flex-col p-0 sm:p-2 lg:p-4 bg-dark">
              <Suspense fallback={<ChatSkeleton />}>
                <FloatingChatBubble mode="full" onCloseFull={() => setIsChatOpen(false)} />
              </Suspense>
            </div>
          )}

          {/* Keep-Alive Leaderboard Tab: stays mounted once visited for 0ms switches */}
          {(activeNavigationItem === "leaderboard" || hasVisitedLeaderboard) && (
            <div
              className={
                activeNavigationItem === "leaderboard"
                  ? "h-full w-full flex flex-col items-center justify-center p-0 sm:p-2 lg:p-4 bg-gray-900"
                  : "hidden"
              }
            >
              <Suspense fallback={null}>
                <StatsModal
                  isOpen={activeNavigationItem === "leaderboard"}
                  inline={true}
                  stats={stats}
                  onClose={() => setIsStatsOpen(false)}
                  user={user as AppUser}
                  isGameOver={state.isGameOver}
                  initialTab={statsActiveTab}
                  initialCommentTarget={statsCommentTarget}
                />
              </Suspense>
            </div>
          )}

          {/* Keep-Alive Challenges Tab: stays mounted once visited so an open challenge never shows a loading screen */}
          {(activeNavigationItem === "challenges" || hasVisitedChallenges) && (
            <div
              className={
                activeNavigationItem === "challenges"
                  ? "h-full flex flex-col items-center justify-center p-0 sm:p-2 bg-gray-900"
                  : "hidden"
              }
            >
              <Suspense fallback={null}>
                <ChallengeModal
                  isOpen={activeNavigationItem === "challenges"}
                  inline={true}
                  onClose={() => {
                    setIsChallengeOpen(false);
                    setSelectedChallengeId(null);
                    useChallengeStore.getState().returnToHomeLobby();
                  }}
                  user={user as AppUser}
                  onChallengeCreated={handleChallengeCreated}
                  initialChallengeId={selectedChallengeId || new URLSearchParams(window.location.search).get('challenge')}
                />
              </Suspense>
            </div>
          )}

          {(activeNavigationItem === "wordup" || activeNavigationItem === "more") && (
            <div className={`h-full flex flex-col items-center p-0 sm:p-2 bg-dark w-full min-w-0 overflow-hidden ${(moreGameMode === "upscramble" || moreGameMode === "wordscramble") ? "justify-start" : "justify-center"}`}>
              {activeNavigationItem === "more" && moreGameMode === "select" ? (
                <Suspense fallback={null}>
                  <MoreGamesList
                    setMoreGameMode={setMoreGameMode}
                    handleNavigation={handleNavigation}
                    wordupUnreadCount={wordupUnreadCount}
                    wordgridUnreadCount={wordgridUnreadCount}
                  />
                </Suspense>
              ) : (moreGameMode === "upscramble" || moreGameMode === "wordscramble") ? (
                <Suspense fallback={<div className="text-xs text-pink-400 animate-pulse font-bold">Loading UpScramble...</div>}>
                  <ExternalGameEmbed
                    title="UpScramble"
                    url="https://upscramble.vercel.app/"
                    badge="Standalone"
                    gradientClass="from-pink-400 via-amber-300 to-cyan-300"
                    onBack={() => setMoreGameMode("select")}
                  />
                </Suspense>
              ) : moreGameMode === "wordgrid" ? (
                <Suspense fallback={<div className="text-xs text-gray-400 animate-pulse font-bold">Loading WordGrid...</div>}>
                  <WordGridContainer onBackToClassic={() => setMoreGameMode("select")} />
                </Suspense>
              ) : (
                <>
                  <Suspense fallback={null}>
                    <WordUpContainer
                      wordupMode={wordupMode}
                      setWordupMode={setWordupMode}
                      onTutorial={() => setIsWordupTutorialOpen(true)}
                      onBack={() => {
                        if (activeNavigationItem === "more") {
                          setMoreGameMode("select");
                        } else {
                          setIsWordUpOpen(false);
                          setIsMoreOpen(false);
                        }
                      }}
                      onBackToClassic={() => {
                        setMoreGameMode("select");
                        handleNavigation('play');
                      }}
                    />
                  </Suspense>

                  {isWordupTutorialOpen && (
                    <Suspense fallback={null}>
                      <WordupTutorialModal
                        onComplete={() => {
                          safeLocalStorage.setItem('wordup_tutorial_completed', 'true');
                          setHasSeenWordupTutorial(true);
                          setIsWordupTutorialOpen(false);
                        }}
                        onSkip={() => {
                          safeLocalStorage.setItem('wordup_tutorial_completed', 'true');
                          setHasSeenWordupTutorial(true);
                          setIsWordupTutorialOpen(false);
                        }}
                      />
                    </Suspense>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <AppSidebar
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
        onNavigateWordUp={handleNavigateWordUp}
        onOpenPreviousWords={handleOpenPreviousWords}
        onPrefetchPreviousWords={handlePrefetchPreviousWords}
        onPrefetchWordUp={handlePrefetchWordUp}
        wordupUnreadCount={wordupUnreadCount}
        isAuthenticated={!!user}
      />

      <ModalsManager
        modals={{
          isSettingsOpen,
          isInfoOpen,
          isStatsOpen: isStatsOpen && activeNavigationItem !== "leaderboard",
          isChallengeOpen,
          isNotificationsOpen: showNotifications,
          isAuthOpen,
          isPreviousWordsOpen,
          isWordLookupOpen,
        }}
        actions={{
          setSettingsOpen: setIsSettingsOpen,
          setInfoOpen: setIsInfoOpen,
          setStatsOpen: setIsStatsOpen,
          setChallengeOpen: (open) => {
            setIsChallengeOpen(open);
            if (!open) {
              setSelectedChallengeId(null);
              useChallengeStore.getState().returnToHomeLobby();
            }
          },
          setNotificationsOpen: setIsNotificationsOpen,
          setAuthOpen: setIsAuthOpen,
          setPreviousWordsOpen: setIsPreviousWordsOpen,
          setWordLookupOpen: setIsWordLookupOpen,
          onSelectLookupWord: actions.onSetGuess,
          setSelectedChallengeId,
        }}
        gameContext={{
          user: user as AppUser,
          date: date as string,
          guesses: state.guesses,
          currentGuess: state.currentGuess,
          config,
          usedHint: state.usedHint,
          hintRecord: state.hintRecord,
          gameMessage: state.gameMessage,
          stats,
          isGameOver: state.isGameOver,
        }}
        statsActiveTab={statsActiveTab}
        initialCommentTarget={statsCommentTarget}
        onChallengeCreated={handleChallengeCreated}
        viewedProfileId={viewedProfileId}
        setViewedProfileId={setViewedProfileId}
        initialChallengeId={selectedChallengeId}
        activeNavigationItem={activeNavigationItem}
        moreGameMode={moreGameMode}
        liveEngagementContext={liveEngagementContext}
        isVictorySplashOpen={showVictorySplash}
        isPlayingSubgame={isPlayingChallenge || isBattlePlaying || isFreePlayOpen}
        onLaunchRecommendation={handleLaunchRecommendation}
      />



      {navLoading.active && <TransitionLoader message={navLoading.message} />}

      {isWeeklyWrappedOpen && user && (
        <LazyErrorBoundary name="WeeklyWrappedModal" silent resetKey={isWeeklyWrappedOpen}>
          <Suspense fallback={null}>
            <WeeklyWrappedModal
              isOpen={isWeeklyWrappedOpen}
              onClose={() => {
                setIsWeeklyWrappedOpen(false);
                if (date) {
                  const parts = (date as string).split("-").map(Number);
                  const now = new Date(parts[0], parts[1] - 1, parts[2]);
                  const currentDay = now.getDay();
                  if (currentDay === 1) {
                    const mondayStr = date as string;
                    safeLocalStorage.setItem(`wrapped-seen-${mondayStr}-${user.id}`, "true");
                  }
                }
              }}
              userId={user.id}
              isEasterEgg={false}
              gameDate={date as string}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}

      {isTutorialOpen && (
        <LazyErrorBoundary name="TutorialModal" silent resetKey={isTutorialOpen}>
          <Suspense fallback={null}>
            <TutorialModal
              onComplete={() => {
                safeLocalStorage.setItem('wordle_tutorial_completed', 'true');
                setHasSeenTutorial(true);
                setIsTutorialOpen(false);
              }}
              onSkip={() => {
                safeLocalStorage.setItem('wordle_tutorial_completed', 'true');
                setHasSeenTutorial(true);
                setIsTutorialOpen(false);
              }}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}

      <div className="fixed bottom-2 left-2 hidden sm:flex lg:hidden items-center gap-2 text-[10px] text-gray-600 z-40">
        <a href="/privacy" className="hover:underline">
          Privacy Policy
        </a>
        <span>•</span>
        <a href="/tos" className="hover:underline">
          Terms of Service
        </a>
        <span>•</span>
        <a href="/deletion" className="hover:underline">
          User Data Deletion
        </a>
      </div>

      {incomingWordUpInvite && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-100 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-4"
          >
            <div className="inline-flex p-3 bg-correct/10 rounded-2xl border border-correct/20 text-correct mx-auto">
              <Swords size={24} />
            </div>
            <h3 className="text-lg font-black uppercase tracking-wider text-white">WordUp Battle Challenge</h3>
            <p className="text-xs text-gray-400">
              <strong className="text-white">{incomingWordUpInvite.senderName}</strong> has challenged you to a rapid match in category <strong className="text-correct">{incomingWordUpInvite.category.replace('_', ' ')}</strong>!
            </p>
            <p className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">
              Auto-pending in {incomingInviteTimeLeft} seconds...
            </p>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                onClick={async () => {
                  const invite = incomingWordUpInvite;
                  setIncomingWordUpInvite(null);
                  try {
                    // Insert match as LIVE (both users online)
                    const { data: newMatch, error } = await supabase
                      .from("wordup_matches")
                      .insert({
                        category: invite.category,
                        player1_id: invite.senderId,
                        player2_id: user?.id,
                        status: "countdown",
                        game_type: "live",
                        p1_answered: false,
                        p2_answered: false,
                        question_started_at: new Date(Date.now() + 4500).toISOString()
                      })
                      .select()
                      .single();

                    if (error || !newMatch) throw error || new Error("Failed to create match");

                    // Generate questions (edge function for procedural, local for legacy)
                    const { generateMatchQuestions } = await import("./services/wordup/questionService");
                    await generateMatchQuestions(newMatch.id, invite.category);

                    // Send accepted broadcast to challenger
                    const acceptChannel = supabase.channel(`user_signals_${invite.senderId}`);
                    acceptChannel.subscribe((status: string) => {
                      if (status === 'SUBSCRIBED') {
                        acceptChannel.send({
                          type: 'broadcast',
                          event: 'wordup_invite_accepted',
                          payload: { matchId: newMatch.id, senderName: formatUsername(user?.user_metadata?.username) || user?.email?.split('@')[0] || "Opponent" }
                        }).then(() => {
                          // Show connecting screen, then navigate
                          useLiveStore.getState().setMatchId(newMatch.id);
                          useLiveStore.getState().setRole("player2");
                          useLiveStore.getState().setView("connecting");
                          handleNavigation("wordup");
                        });
                        setTimeout(() => supabase.removeChannel(acceptChannel), TIMEOUT.CHANNEL_CLEANUP);
                      }
                    });
                  } catch (e) {
                    console.error("Failed to accept invite:", e);
                    triggerToast("Failed to start match.", TOAST_DURATION.LONG);
                  }
                }}
                className="bg-correct hover:bg-correct/90 text-black text-[10px] font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Accept
              </button>
              <button
                onClick={handleIncomingInviteLater}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Later
              </button>
              <button
                onClick={() => {
                  const invite = incomingWordUpInvite;
                  setIncomingWordUpInvite(null);

                  // Broadcast rejected
                  const rejectChannel = supabase.channel(`user_signals_${invite.senderId}`);
                  rejectChannel.subscribe((status) => {
                    if (status === 'SUBSCRIBED') {
                      rejectChannel.send({
                        type: 'broadcast',
                        event: 'wordup_invite_rejected',
                        payload: { senderName: user?.user_metadata?.username || user?.email?.split('@')[0] || "Opponent" }
                      });
                      setTimeout(() => supabase.removeChannel(rejectChannel), TIMEOUT.CHANNEL_CLEANUP);
                    }
                  });
                }}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Decline
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {incomingAsyncInvite && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-100 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-4"
          >
            <div className="inline-flex p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400 mx-auto">
              <Swords size={24} />
            </div>
            <h3 className="text-lg font-black uppercase tracking-wider text-white">WordUp Async Battle</h3>
            <p className="text-xs text-gray-400">
              <strong className="text-white">{incomingAsyncInvite.senderName}</strong> has challenged you to an async match in category <strong className="text-correct">{incomingAsyncInvite.category.replace('_', ' ')}</strong>!
            </p>
            <div className="grid grid-cols-3 gap-2 pt-2">
              <button
                onClick={async () => {
                  const invite = incomingAsyncInvite;
                  setIncomingAsyncInvite(null);
                  try {
                    useAsyncStore.getState().setMatchId(invite.matchId);
                    useAsyncStore.getState().setRole("player2");
                    useAsyncStore.getState().setView("loading");
                    handleNavigation("wordup");
                    setWordupMode("async");

                    const acceptChannel = supabase.channel(`wordup_async_match_signals_${invite.matchId}`);
                    acceptChannel.subscribe((status) => {
                      if (status === 'SUBSCRIBED') {
                        acceptChannel.send({
                          type: 'broadcast',
                          event: 'wordup_async_invite_accepted',
                          payload: { matchId: invite.matchId, senderName: user?.user_metadata?.username || user?.email?.split('@')[0] || "Opponent" }
                        });
                        setTimeout(() => supabase.removeChannel(acceptChannel), TIMEOUT.CHANNEL_CLEANUP);
                      }
                    });
                  } catch (e) {
                    console.error("Failed to accept async invite:", e);
                  }
                }}
                className="bg-correct hover:bg-correct/90 text-black text-[10px] font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Accept
              </button>
              <button
                onClick={() => {
                  const invite = incomingAsyncInvite;
                  setIncomingAsyncInvite(null);
                  const laterChannel = supabase.channel(`wordup_async_match_signals_${invite.matchId}`);
                  laterChannel.subscribe((status) => {
                    if (status === 'SUBSCRIBED') {
                      laterChannel.send({
                        type: 'broadcast',
                        event: 'wordup_async_invite_later',
                        payload: { matchId: invite.matchId }
                      });
                      setTimeout(() => supabase.removeChannel(laterChannel), TIMEOUT.CHANNEL_CLEANUP);
                    }
                  });
                  triggerToast("Challenge saved as pending. Play when ready!", TOAST_DURATION.DEFAULT);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Later
              </button>
              <button
                onClick={async () => {
                  const invite = incomingAsyncInvite;
                  setIncomingAsyncInvite(null);
                  const declineChannel = supabase.channel(`wordup_async_match_signals_${invite.matchId}`);
                  declineChannel.subscribe((status) => {
                    if (status === 'SUBSCRIBED') {
                      declineChannel.send({
                        type: 'broadcast',
                        event: 'wordup_async_invite_declined',
                        payload: { matchId: invite.matchId }
                      });
                      setTimeout(() => supabase.removeChannel(declineChannel), TIMEOUT.CHANNEL_CLEANUP);
                    }
                  });
                  await supabase.from("wordup_async_matches").update({ status: "declined" }).eq("id", invite.matchId);
                }}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[10px] font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Decline
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {opponentLaterInvite && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-100 flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center space-y-4"
          >
            <div className="inline-flex p-3 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400 mx-auto">
              <Swords size={24} />
            </div>
            <h3 className="text-lg font-black uppercase tracking-wider text-white">Play Later</h3>
            <p className="text-xs text-gray-400">
              <strong className="text-white">{opponentLaterInvite.opponentName}</strong> wants to play later. The match is saved under your pending queue!
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  const matchId = opponentLaterInvite.matchId;
                  setOpponentLaterInvite(null);
                  useLiveStore.getState().setMatchId(matchId);
                  useLiveStore.getState().setRole("player2");
                  handleNavigation("wordup");
                }}
                className="bg-correct hover:bg-correct/90 text-black text-xs font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Play Mine Now
              </button>
              <button
                onClick={() => setOpponentLaterInvite(null)}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-black uppercase py-3 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                Wait
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <ImageModal />
      <PWAInstallBanner />
      <NotificationPermissionPrompt />
      {isFreePlayOpen && (
        <LazyErrorBoundary
          name="FreePlayModal"
          resetKey={isFreePlayOpen}
          onDismiss={() => {
            setIsFreePlayOpen(false);
            setPendingArchiveDate(null);
          }}
        >
          <Suspense fallback={null}>
            <FreePlayModal
              isOpen={isFreePlayOpen}
              initialMode={freePlayMode}
              initialDate={freePlayMode === "archive" ? pendingArchiveDate : null}
              onClose={() => {
                setIsFreePlayOpen(false);
                setPendingArchiveDate(null);
              }}
            />
          </Suspense>
        </LazyErrorBoundary>
      )}

      <AnimatePresence>
        {showVictorySplash && (
          <LazyErrorBoundary name="VictorySplashOverlay" silent resetKey={showVictorySplash}>
            <Suspense fallback={null}>
              <VictorySplashOverlay
                score={victoryScore}
                maxAttempts={config?.maxAttempts ?? MAX_ATTEMPTS}
                targetWord={config?.word}
                onDismiss={handleDismissVictorySplash}
                nextRecommendation={victoryNextRecommendation}
                onLaunchRecommendation={(rec: RankedRecommendation) =>
                  handleLaunchRecommendation(rec, "victory_cta")
                }
                isFastPace={isFastPacePlayer}
              />
            </Suspense>
          </LazyErrorBoundary>
        )}
      </AnimatePresence>
    </AppLayout>
  );
}

export default function App() {
  const path = typeof window !== "undefined" ? window.location.pathname.toLowerCase().replace(/\/$/, "") : "";
  const isPageWordFinder = path === "/word-finder-xyz";
  const isPageAdmin = path === "/admin";
  const isPageUnsubscribe = path === "/unsubscribe";

  if (isPageWordFinder) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-slate-950 text-amber-400 font-bold p-8 flex items-center justify-center">Loading Word Finder...</div>}>
        <WordFinderPage />
      </Suspense>
    );
  }

  if (isPageAdmin) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-gray-900 text-white font-bold p-8 flex items-center justify-center">Loading Admin...</div>}>
        <AdminPage />
      </Suspense>
    );
  }

  if (isPageUnsubscribe) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-gray-900 text-white font-bold p-8 flex items-center justify-center">Loading...</div>}>
        <UnsubscribePage />
      </Suspense>
    );
  }

  return <MainApp />;
}