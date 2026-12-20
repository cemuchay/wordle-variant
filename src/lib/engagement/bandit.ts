import { computeArchetypeProfile } from "./profiler";
import type {
  ArchetypeProfile,
  ArmPosterior,
  EngagementArmId,
  EngagementSurface,
  GameModeKey,
  GlobalArmPrior,
  LiveEngagementContext,
  PlayerArchetype,
  RankedRecommendation,
  StoredEngagementProfile,
  TimeWindow,
} from "./types";

const PRIOR_STRENGTH_K = 4.0;

/**
 * Day-1 cold-start defaults mirroring engagement_global_priors seed values.
 * Used instantaneously before the cloud global priors fetch resolves.
 */
export const DEFAULT_GLOBAL_PRIORS: Record<EngagementArmId, { alpha: number; beta: number }> = {
  pending_wordgrid_turn: { alpha: 6.5, beta: 2.5 },
  pending_wordup_turn: { alpha: 6.2, beta: 2.8 },
  pending_challenge: { alpha: 6.0, beta: 3.0 },
  marathon_next_game: { alpha: 5.8, beta: 3.2 },
  wordup_topic_blitz: { alpha: 4.6, beta: 4.4 },
  wordgrid_quick_match: { alpha: 4.4, beta: 4.6 },
  daily_archive_pick: { alpha: 4.1, beta: 4.9 },
  challenge_a_friend: { alpha: 3.4, beta: 5.6 },
  leaderboard_chase: { alpha: 3.3, beta: 5.7 },
  upscramble_discover: { alpha: 3.0, beta: 6.0 },
  practice_unlimited: { alpha: 1.6, beta: 7.4 },
};

const ARM_TO_MODE: Record<EngagementArmId, GameModeKey | "leaderboard"> = {
  pending_wordgrid_turn: "wordgrid",
  pending_wordup_turn: "wordup",
  pending_challenge: "challenge",
  marathon_next_game: "marathon",
  wordup_topic_blitz: "wordup",
  wordgrid_quick_match: "wordgrid",
  daily_archive_pick: "archive",
  challenge_a_friend: "challenge",
  leaderboard_chase: "leaderboard",
  upscramble_discover: "upscramble",
  practice_unlimited: "practice",
};

/**
 * Archetype affinity multipliers per arm (higher = stronger behavioral match).
 */
const ARCHETYPE_AFFINITY: Record<PlayerArchetype, Partial<Record<EngagementArmId, number>>> = {
  sprinter: {
    marathon_next_game: 1.22,
    wordup_topic_blitz: 1.18,
    daily_archive_pick: 1.12,
    pending_wordup_turn: 1.2,
    pending_wordgrid_turn: 1.12,
    wordgrid_quick_match: 1.05,
    practice_unlimited: 0.45,
  },
  grinder: {
    marathon_next_game: 1.35,
    daily_archive_pick: 1.28,
    leaderboard_chase: 1.25,
    pending_challenge: 1.12,
    practice_unlimited: 0.65,
  },
  duelist: {
    pending_challenge: 1.38,
    pending_wordup_turn: 1.35,
    wordup_topic_blitz: 1.28,
    challenge_a_friend: 1.25,
    leaderboard_chase: 1.15,
    marathon_next_game: 1.12,
  },
  strategist: {
    pending_wordgrid_turn: 1.4,
    wordgrid_quick_match: 1.35,
    daily_archive_pick: 1.22,
    marathon_next_game: 1.1,
    upscramble_discover: 1.12,
  },
  socializer: {
    challenge_a_friend: 1.35,
    pending_challenge: 1.32,
    pending_wordgrid_turn: 1.28,
    pending_wordup_turn: 1.25,
    leaderboard_chase: 1.22,
  },
  explorer: {
    wordgrid_quick_match: 1.22,
    wordup_topic_blitz: 1.2,
    upscramble_discover: 1.28,
    daily_archive_pick: 1.15,
    challenge_a_friend: 1.15,
    marathon_next_game: 1.12,
  },
};

/**
 * Circadian time-window pacing:
 * - Morning/Midday commuters favor crisp micro-loops (Marathon, 60s WordUp, quick pending turns)
 * - Evening/Late-night unwinders lean more into deeper tactical boards (WordGrid, Archive, 1v1 Challenges)
 */
const TIME_WINDOW_MULTIPLIER: Record<TimeWindow, Partial<Record<EngagementArmId, number>>> = {
  morning: {
    marathon_next_game: 1.12,
    wordup_topic_blitz: 1.14,
    pending_wordup_turn: 1.12,
    wordgrid_quick_match: 0.94,
  },
  midday: {
    wordup_topic_blitz: 1.1,
    marathon_next_game: 1.08,
    pending_challenge: 1.08,
    upscramble_discover: 1.06,
  },
  evening: {
    wordgrid_quick_match: 1.16,
    pending_wordgrid_turn: 1.15,
    daily_archive_pick: 1.12,
    challenge_a_friend: 1.1,
  },
  late_night: {
    daily_archive_pick: 1.18,
    wordgrid_quick_match: 1.15,
    marathon_next_game: 1.06,
    challenge_a_friend: 0.9,
  },
};

// Ordered discovery rotation for cold/low-retention users ("keep trying until something clicks")
const DISCOVERY_ROTATION_ORDER: EngagementArmId[] = [
  "marathon_next_game",
  "wordup_topic_blitz",
  "wordgrid_quick_match",
  "daily_archive_pick",
  "challenge_a_friend",
  "upscramble_discover",
];

function sampleStandardNormal(rng: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Marsaglia & Tsang fast Gamma(shape, 1) sampler for true Beta Thompson Sampling.
 */
function sampleGamma(shape: number, rng: () => number): number {
  if (shape <= 0) return 0.001;
  if (shape < 1) {
    const u = Math.max(1e-7, rng());
    return sampleGamma(shape + 1, rng) * Math.pow(u, 1 / shape);
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (let i = 0; i < 16; i++) {
    const x = sampleStandardNormal(rng);
    const v = 1 + c * x;
    if (v <= 0) continue;
    const v3 = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v3;
    if (Math.log(Math.max(1e-7, u)) < 0.5 * x * x + d * (1 - v3 + Math.log(v3))) {
      return d * v3;
    }
  }
  return d;
}

export function sampleBeta(alpha: number, beta: number, rng: () => number = Math.random): number {
  const safeA = Math.max(0.25, alpha);
  const safeB = Math.max(0.25, beta);
  const x = sampleGamma(safeA, rng);
  const y = sampleGamma(safeB, rng);
  if (x + y <= 0) return safeA / (safeA + safeB);
  return x / (x + y);
}

function getGlobalPriorMean(
  armId: EngagementArmId,
  surface: EngagementSurface,
  globalPriors: GlobalArmPrior[],
): number {
  const exact = globalPriors.find(
    (p) => p.arm_id === armId && p.surface === surface && p.cohort_bucket === "global",
  );
  const fallbackSurface =
    exact ||
    globalPriors.find((p) => p.arm_id === armId && p.cohort_bucket === "global");

  if (fallbackSurface) {
    const a = Math.max(0.5, Number(fallbackSurface.alpha_sum) || 2);
    const b = Math.max(0.5, Number(fallbackSurface.beta_sum) || 4);
    return a / (a + b);
  }

  const seed = DEFAULT_GLOBAL_PRIORS[armId];
  return seed.alpha / (seed.alpha + seed.beta);
}

function computeArchetypeMultiplier(armId: EngagementArmId, archetype: ArchetypeProfile): number {
  let weighted = 0;
  for (const [arch, w] of Object.entries(archetype.weights) as Array<[PlayerArchetype, number]>) {
    const mult = ARCHETYPE_AFFINITY[arch]?.[armId] ?? 1.0;
    weighted += w * mult;
  }
  return weighted;
}

function isArmEligible(
  armId: EngagementArmId,
  liveContext: LiveEngagementContext,
  surface: EngagementSurface,
): boolean {
  switch (armId) {
    case "pending_wordgrid_turn":
      return liveContext.isAuthenticated && liveContext.pendingWordGridTurns.length > 0;
    case "pending_wordup_turn":
      return liveContext.isAuthenticated && liveContext.pendingWordUpTurns.length > 0;
    case "pending_challenge":
      return liveContext.isAuthenticated && liveContext.pendingChallenges.length > 0;
    case "marathon_next_game":
      return Boolean(
        liveContext.activeMarathon &&
          (!liveContext.activeMarathon.hasJoined ||
            liveContext.activeMarathon.hasUnlockedUnplayed),
      );
    case "wordup_topic_blitz":
      return true;
    case "wordgrid_quick_match":
      return liveContext.isAuthenticated;
    case "daily_archive_pick":
      return true;
    case "challenge_a_friend":
      return liveContext.isAuthenticated && surface !== "victory_cta";
    case "leaderboard_chase":
      return (
        liveContext.isAuthenticated &&
        surface === "gameover" &&
        Boolean(liveContext.leaderboardProximity && liveContext.leaderboardProximity.pointsBehindNext > 0)
      );
    case "upscramble_discover":
      return surface !== "victory_cta";
    case "practice_unlimited":
      // Never pitch unranked Guest Game to signed-in players on Victory or Active Popups;
      // only eligible for guests (or if explicitly requested)
      return !liveContext.isAuthenticated && surface === "gameover";
    default:
      return false;
  }
}

function buildRecommendationMetadata(
  armId: EngagementArmId,
  liveContext: LiveEngagementContext,
  isExploratory: boolean,
  score: number,
): RankedRecommendation {
  switch (armId) {
    case "pending_wordgrid_turn": {
      const turn = liveContext.pendingWordGridTurns[0];
      const count = liveContext.pendingWordGridTurns.length;
      return {
        armId,
        mode: "wordgrid",
        score,
        isPendingUrgent: true,
        isExploratory: false,
        title: `Your turn vs ${turn.opponentName}`,
        subtitle: `${turn.gridSize}×${turn.gridSize} WordGrid · ${turn.myScore}–${turn.opponentScore}`,
        ctaLabel: "Play Turn",
        badgeText: count > 1 ? `${count} turns waiting` : "Your turn",
        accent: "indigo",
        payload: { matchId: turn.matchId },
      };
    }

    case "pending_wordup_turn": {
      const turn = liveContext.pendingWordUpTurns[0];
      const count = liveContext.pendingWordUpTurns.length;
      return {
        armId,
        mode: "wordup",
        score,
        isPendingUrgent: true,
        isExploratory: false,
        title: `${turn.opponentName} challenged you`,
        subtitle: `WordUp · ${turn.categoryLabel}`,
        ctaLabel: "Play Round",
        badgeText: count > 1 ? `${count} pending` : "Your turn",
        accent: "rose",
        payload: {
          matchId: turn.matchId,
          wordupCategory: turn.category,
          wordupRole: turn.role,
        },
      };
    }

    case "pending_challenge": {
      const ch = liveContext.pendingChallenges[0];
      const count = liveContext.pendingChallenges.length;
      return {
        armId,
        mode: "challenge",
        score,
        isPendingUrgent: true,
        isExploratory: false,
        title: ch.title || `${ch.wordLength}-Letter Challenge`,
        subtitle: `Open ${ch.wordLength}-letter match waiting for you`,
        ctaLabel: "Play Now",
        badgeText: count > 1 ? `${count} open` : "Live",
        accent: "amber",
        payload: { challengeId: ch.challengeId },
      };
    }

    case "marathon_next_game": {
      const m = liveContext.activeMarathon!;
      const gameLabel =
        m.nextGameIndex !== null
          ? `Game ${m.nextGameIndex + 1}${m.nextGameWordLength ? ` · ${m.nextGameWordLength}L` : ""}`
          : "Daily Marathon";
      return {
        armId,
        mode: "marathon",
        score,
        isPendingUrgent: m.hasJoined && !m.isCompletedToday,
        isExploratory,
        title: m.hasJoined ? `Continue Daily Marathon` : "Join Today's Daily Marathon",
        subtitle: m.hasJoined
          ? `${gameLabel} unlocked · ${m.completedToday}/${m.dailyQuota || m.totalGames} today`
          : `${m.totalGames}-word multi-length sprint with live rankings`,
        ctaLabel: m.hasJoined ? `Play ${m.nextGameIndex !== null ? `Game ${m.nextGameIndex + 1}` : "Next"}` : "Join & Play",
        badgeText: m.hasJoined
          ? `${m.completedToday}/${m.dailyQuota || m.totalGames} today`
          : "Live Event",
        accent: "emerald",
        payload: {
          challengeId: m.challengeId,
          marathonGameIndex: m.nextGameIndex ?? 0,
        },
      };
    }

    case "wordup_topic_blitz": {
      const topic = liveContext.recommendedWordUpTopic;
      return {
        armId,
        mode: "wordup",
        score,
        isPendingUrgent: false,
        isExploratory,
        title: `WordUp · ${topic.categoryName}`,
        subtitle:
          topic.reason === "comfort"
            ? "60-second head-to-head trivia in your strong arena"
            : topic.reason === "adjacent"
              ? "Fast 7-question duel matched to your strengths"
              : "Fast 60-second word & trivia battle",
        ctaLabel: "Play Battle",
        badgeText: topic.reason === "trending" ? "Quick 60s" : "For You",
        accent: "rose",
        payload: { wordupCategory: topic.categoryId },
      };
    }

    case "wordgrid_quick_match":
      return {
        armId,
        mode: "wordgrid",
        score,
        isPendingUrgent: false,
        isExploratory,
        title: "WordGrid Tactical Board",
        subtitle: "Build intersecting words on a 7×7 grid vs AI or friends",
        ctaLabel: "Play 7×7",
        badgeText: isExploratory ? "Try New" : "Strategy",
        accent: "indigo",
        payload: { startBotWordGrid: true },
      };

    case "daily_archive_pick":
      return {
        armId,
        mode: "archive",
        score,
        isPendingUrgent: false,
        isExploratory,
        title: liveContext.suggestedArchiveLabel || "Daily Puzzle Archive",
        subtitle: liveContext.suggestedArchiveDate
          ? "Catch up on a past daily word you missed"
          : "Play any previous day's 4L–7L puzzle",
        ctaLabel: "Play Puzzle",
        badgeText: "Archive",
        accent: "cyan",
        payload: liveContext.suggestedArchiveDate
          ? { archiveDate: liveContext.suggestedArchiveDate }
          : undefined,
      };

    case "challenge_a_friend":
      return {
        armId,
        mode: "challenge",
        score,
        isPendingUrgent: false,
        isExploratory,
        title: "Challenge a Friend",
        subtitle: "Send a custom 4L–7L word duel and compare scores",
        ctaLabel: "Create Duel",
        badgeText: "1v1",
        accent: "amber",
      };

    case "leaderboard_chase": {
      const prox = liveContext.leaderboardProximity!;
      return {
        armId,
        mode: "leaderboard",
        score,
        isPendingUrgent: false,
        isExploratory: false,
        title: `Ranked #${prox.userRank} Today`,
        subtitle: `Only ${prox.pointsBehindNext} pts behind ${prox.nextPlayerName}`,
        ctaLabel: "View Ranks",
        badgeText: `#${prox.userRank}`,
        accent: "amber",
      };
    }

    case "upscramble_discover":
      return {
        armId,
        mode: "upscramble",
        score,
        isPendingUrgent: false,
        isExploratory,
        title: "UpScramble Anagrams",
        subtitle: "Unscramble rapid 3L–10L letter grids in Rush or Zen mode",
        ctaLabel: "Try Mode",
        badgeText: "Arcade",
        accent: "pink",
      };

    case "practice_unlimited":
    default:
      return {
        armId: "practice_unlimited",
        mode: "practice",
        score,
        isPendingUrgent: false,
        isExploratory,
        title: "Unlimited Practice",
        subtitle: "Warm up with extra puzzles before signing in",
        ctaLabel: "Play Free",
        badgeText: "Practice",
        accent: "emerald",
      };
  }
}

export interface RankRecommendationsParams {
  profile: StoredEngagementProfile;
  globalPriors: GlobalArmPrior[];
  liveContext: LiveEngagementContext;
  surface: EngagementSurface;
  excludeArms?: EngagementArmId[];
  now?: number;
  rng?: () => number;
  /** When true, strictly filter out arms in active dismiss cooldown (used for popups). */
  strictCooldown?: boolean;
}

/**
 * Self-evolving Contextual Thompson Sampling ranker.
 *
 * 1. Cold start: seeds every arm with shrunk global "what works" priors (k = 4).
 * 2. Personalization: blends each user's trial-and-error (alpha, beta) posteriors.
 * 3. Context: multiplies by live pending urgency, 6-axis archetype affinity, time-of-day pacing, and novelty decay.
 * 4. Keep-trying-until-it-clicks: untried modes receive a structured discovery boost for low-retention users.
 */
export function rankRecommendations(params: RankRecommendationsParams): RankedRecommendation[] {
  const {
    profile,
    globalPriors,
    liveContext,
    surface,
    excludeArms = [],
    now = Date.now(),
    rng = Math.random,
    strictCooldown = false,
  } = params;

  const excludeSet = new Set<EngagementArmId>(excludeArms);
  const archetype = computeArchetypeProfile(profile, new Date(now));
  const candidates = (Object.keys(DEFAULT_GLOBAL_PRIORS) as EngagementArmId[]).filter(
    (armId) => !excludeSet.has(armId) && isArmEligible(armId, liveContext, surface),
  );

  // Determine day-rotated discovery target for users who haven't clicked with any secondary loop yet
  const daySeed = Math.floor(now / (24 * 60 * 60 * 1000));
  const eligibleDiscoveryArms = DISCOVERY_ROTATION_ORDER.filter((armId) =>
    candidates.includes(armId),
  );
  const untriedDiscoveryArms = eligibleDiscoveryArms.filter((armId) => {
    const mode = ARM_TO_MODE[armId];
    const modePlays = Number(profile.modeCounts?.[mode]) || 0;
    const armState = profile.arms?.[armId];
    return modePlays === 0 && (armState?.completions || 0) === 0 && (!armState || armState.cooldownUntil <= now);
  });

  const featuredDiscoveryArm: EngagementArmId | null =
    archetype.secondaryCompletions <= 1 && untriedDiscoveryArms.length > 0
      ? untriedDiscoveryArms[daySeed % untriedDiscoveryArms.length]
      : null;

  const scored: RankedRecommendation[] = [];

  for (const armId of candidates) {
    const armState: ArmPosterior | undefined = profile.arms?.[armId];
    const inCooldown = Boolean(armState && armState.cooldownUntil > now);

    if (strictCooldown && inCooldown) {
      continue;
    }

    // 1. Empirical Bayes Cold-Start Prior + Personal Posterior
    const globalMean = getGlobalPriorMean(armId, surface, globalPriors);
    const alpha0 = PRIOR_STRENGTH_K * globalMean;
    const beta0 = PRIOR_STRENGTH_K * (1 - globalMean);

    const alpha = alpha0 + Math.max(0, Number(armState?.alpha) || 0);
    const beta = beta0 + Math.max(0, Number(armState?.beta) || 0);

    const sampledTheta = sampleBeta(alpha, beta, rng);

    // 2. Live Pending Urgency Boost (damped gently if user keeps dismissing that pending type)
    let urgencyMult = 1.0;
    if (
      armId === "pending_wordgrid_turn" ||
      armId === "pending_wordup_turn" ||
      armId === "pending_challenge"
    ) {
      const dismissPenalty = Math.pow(0.72, Math.min(3, armState?.dismissCount || 0));
      urgencyMult = 1.85 * dismissPenalty;
    } else if (
      armId === "marathon_next_game" &&
      liveContext.activeMarathon?.hasJoined &&
      !liveContext.activeMarathon.isCompletedToday
    ) {
      const dismissPenalty = Math.pow(0.78, Math.min(3, armState?.dismissCount || 0));
      urgencyMult = 1.42 * dismissPenalty;
    }

    // 3. Archetype Affinity & Circadian Pacing
    const archetypeMult = computeArchetypeMultiplier(armId, archetype);
    const timeMult = TIME_WINDOW_MULTIPLIER[archetype.currentTimeWindow]?.[armId] ?? 1.0;

    // 4. Novelty / Anti-Fatigue Decay (prevents repeating ignored banners day after day)
    const unclicked = Math.max(0, Number(armState?.unclickedStreak) || 0);
    const noveltyMult = Math.max(0.28, Math.exp(-unclicked / 2.5));

    // 5. Soft cooldown penalty (for non-strict passive Game Over slots)
    const cooldownMult = inCooldown ? 0.35 : 1.0;

    // 6. Structured Discovery Exploration Boost ("keep trying until something clicks")
    const isExploratory =
      armId === featuredDiscoveryArm ||
      ((Number(profile.modeCounts?.[ARM_TO_MODE[armId]]) || 0) === 0 &&
        (armState?.impressions || 0) < 2);
    const discoveryMult = armId === featuredDiscoveryArm ? 1.38 : isExploratory ? 1.1 : 1.0;

    const finalScore = Number(
      (
        sampledTheta *
        urgencyMult *
        archetypeMult *
        timeMult *
        noveltyMult *
        cooldownMult *
        discoveryMult
      ).toFixed(4),
    );

    scored.push(buildRecommendationMetadata(armId, liveContext, isExploratory, finalScore));
  }

  return scored.sort((a, b) => b.score - a.score);
}
