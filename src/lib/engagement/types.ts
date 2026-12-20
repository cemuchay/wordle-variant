export type GameModeKey =
  | "main_daily"
  | "marathon"
  | "challenge"
  | "wordup"
  | "wordgrid"
  | "archive"
  | "practice"
  | "upscramble";

export type EngagementArmId =
  | "pending_wordgrid_turn"
  | "pending_wordup_turn"
  | "pending_challenge"
  | "marathon_next_game"
  | "wordup_topic_blitz"
  | "wordgrid_quick_match"
  | "daily_archive_pick"
  | "challenge_a_friend"
  | "leaderboard_chase"
  | "upscramble_discover"
  | "practice_unlimited";

export type EngagementSurface = "gameover" | "victory_cta" | "active_popup";

export type PlayerArchetype =
  | "sprinter"
  | "grinder"
  | "duelist"
  | "strategist"
  | "socializer"
  | "explorer";

export type TimeWindow = "morning" | "midday" | "evening" | "late_night";

export interface ArmPosterior {
  alpha: number;
  beta: number;
  impressions: number;
  clicks: number;
  completions: number;
  dismissals: number;
  unclickedStreak: number;
  lastShownAt: number;
  lastClickedAt: number;
  lastCompletedAt: number;
  cooldownUntil: number;
  dismissCount: number;
}

export interface GlobalArmPrior {
  arm_id: EngagementArmId | string;
  surface: EngagementSurface | string;
  cohort_bucket: string;
  alpha_sum: number;
  beta_sum: number;
  impressions: number;
  clicks: number;
  completions: number;
  dismissals: number;
  d1_returns: number;
}

export interface PendingArmEvent {
  eventId: string;
  armId: EngagementArmId;
  surface: EngagementSurface;
  kind: "impression" | "click" | "bounce" | "engage" | "complete" | "deep_retain" | "dismiss";
  reward?: number;
  ts: number;
}

export interface PendingModeEvent {
  eventId: string;
  mode: GameModeKey | "chat" | "leaderboard";
  kind: "open" | "start" | "complete";
  won?: boolean;
  dwellSec?: number;
  hour?: number;
  dow?: number;
  ts: number;
}

export interface NudgeMetaState {
  lastPopupAt: number;
  popupsTodayDate: string;
  popupsTodayCount: number;
  consecutivePopupDismissals: number;
}

export interface StoredEngagementProfile {
  version: number;
  arms: Record<string, ArmPosterior>;
  modeCounts: Record<string, number>;
  modeDwellSec: Record<string, number>;
  hourHistogram: number[]; // 24 buckets
  dowHistogram: number[]; // 7 buckets
  activeDays: string[]; // up to last 45 YYYY-MM-DD dates
  postGameExitSecSamples: number[]; // last 20 exit latencies in seconds
  recentModes: string[]; // last 30 completed modes
  nudgeMeta: NudgeMetaState;
  processedEventIds: string[];
  totalSessions: number;
  sameDayReturns: number;
  lastActiveDate: string | null;
  updatedAt: number;
}

export interface DeviceDailySlice {
  appOpens: number;
  timeSpentSeconds: number;
  clicksPerSection: Record<string, number>;
  timeSpentPerSection: Record<string, number>;
  totalInteractions: number;
  dailyCompleted: boolean;
  opensBeforeCompletion: number;
  opensAfterCompletion: number;
  openedViaNotification: boolean;
  notificationOpensCount: number;
  gamesCompleted: Record<GameModeKey, number>;
  hourOpens: number[];
  postGameExitMs: number | null;
  nudgeImpressions: number;
  nudgeClicks: number;
  nudgeCompletions: number;
  nudgeDismissals: number;
  updatedAt: number;
}

export interface ArchetypeProfile {
  weights: Record<PlayerArchetype, number>;
  primary: PlayerArchetype;
  secondary: PlayerArchetype;
  confidence: number; // 0..1
  avgPostGameExitSec: number | null;
  peakHour: number | null;
  peakDow: number | null;
  currentTimeWindow: TimeWindow;
  explorationEntropy: number; // 0..1
  secondaryCompletions: number;
  activeDaysCount: number;
}

export interface PendingWordGridTurn {
  matchId: string;
  opponentName: string;
  opponentAvatar?: string | null;
  gridSize: number;
  isBotMatch: boolean;
  myScore: number;
  opponentScore: number;
}

export interface PendingWordUpTurn {
  matchId: string;
  category: string;
  categoryLabel: string;
  opponentName: string;
  opponentAvatar?: string | null;
  role: "player1" | "player2";
}

export interface PendingChallengeItem {
  challengeId: string;
  title: string;
  wordLength: number;
  expiresAt: string;
  status: string;
  isMarathon: boolean;
}

export interface ActiveMarathonLiveItem {
  challengeId: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rawChallenge: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  participation: any | null;
  title: string;
  hasJoined: boolean;
  completedToday: number;
  dailyQuota: number;
  isCompletedToday: boolean;
  hasUnlockedUnplayed: boolean;
  nextGameIndex: number | null;
  nextGameWordLength: number | null;
  totalGames: number;
  completedGames: number;
  leaderName?: string | null;
  leaderScore?: number;
  expiresAt?: string;
}

export interface RecommendedWordUpTopic {
  categoryId: string;
  categoryName: string;
  reason: "comfort" | "adjacent" | "trending";
}

export interface LeaderboardProximity {
  userRank: number;
  pointsBehindNext: number;
  nextPlayerName: string;
}

export interface LiveEngagementContext {
  isAuthenticated: boolean;
  isDailyCompleted: boolean;
  isDailyWon: boolean;
  dailyAttempts: number;
  todayDate: string;
  pendingWordGridTurns: PendingWordGridTurn[];
  pendingWordUpTurns: PendingWordUpTurn[];
  pendingChallenges: PendingChallengeItem[];
  activeMarathon: ActiveMarathonLiveItem | null;
  recommendedWordUpTopic: RecommendedWordUpTopic;
  suggestedArchiveDate: string | null;
  suggestedArchiveLabel: string | null;
  leaderboardProximity: LeaderboardProximity | null;
  opensAfterCompletionToday: number;
}

export type RecommendationAccent =
  | "emerald"
  | "rose"
  | "indigo"
  | "amber"
  | "cyan"
  | "pink";

export interface RankedRecommendation {
  armId: EngagementArmId;
  mode: GameModeKey | "leaderboard";
  score: number;
  isPendingUrgent: boolean;
  isExploratory: boolean;
  title: string;
  subtitle: string;
  ctaLabel: string;
  badgeText?: string;
  accent: RecommendationAccent;
  // Deep-launch payload so 1 tap lands straight into the live game/turn
  payload?: {
    matchId?: string;
    challengeId?: string;
    marathonGameIndex?: number;
    wordupCategory?: string;
    wordupRole?: "player1" | "player2";
    archiveDate?: string;
    startBotWordGrid?: boolean;
  };
}
