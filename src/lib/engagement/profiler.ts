import type {
  ArchetypeProfile,
  PlayerArchetype,
  StoredEngagementProfile,
  TimeWindow,
} from "./types";

const ALL_ARCHETYPES: PlayerArchetype[] = [
  "sprinter",
  "grinder",
  "duelist",
  "strategist",
  "socializer",
  "explorer",
];

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function getTimeWindowForHour(hour: number): TimeWindow {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "midday";
  if (hour >= 17 && hour < 22) return "evening";
  return "late_night";
}

export function getPeakBucket(histogram: number[]): number | null {
  if (!Array.isArray(histogram) || histogram.length === 0) return null;
  let bestIdx = -1;
  let bestVal = 0;
  for (let i = 0; i < histogram.length; i++) {
    const val = Number(histogram[i]) || 0;
    if (val > bestVal) {
      bestVal = val;
      bestIdx = i;
    }
  }
  return bestVal > 0 ? bestIdx : null;
}

/**
 * Computes normalized Shannon entropy across recent completed game modes (0..1).
 */
export function computeModeEntropy(recentModes: string[]): number {
  const valid = recentModes.filter(Boolean);
  if (valid.length < 2) return 0;

  const counts = new Map<string, number>();
  for (const m of valid) {
    counts.set(m, (counts.get(m) || 0) + 1);
  }
  if (counts.size <= 1) return 0;

  let entropy = 0;
  for (const c of counts.values()) {
    const p = c / valid.length;
    if (p > 0) entropy -= p * Math.log(p);
  }
  const maxEntropy = Math.log(Math.min(counts.size, 6));
  return maxEntropy > 0 ? clamp(entropy / maxEntropy, 0, 1) : 0;
}

/**
 * Synthesizes a continuous 6-axis soft behavioral archetype vector from the user's
 * cross-device encrypted engagement profile.
 */
export function computeArchetypeProfile(
  profile: StoredEngagementProfile,
  nowDate: Date = new Date(),
): ArchetypeProfile {
  const counts = profile.modeCounts || {};
  const dwell = profile.modeDwellSec || {};

  const mainDaily = Number(counts.main_daily) || 0;
  const marathon = Number(counts.marathon) || 0;
  const challenge = Number(counts.challenge) || 0;
  const wordup = Number(counts.wordup) || 0;
  const wordgrid = Number(counts.wordgrid) || 0;
  const archive = Number(counts.archive) || 0;
  const upscramble = Number(counts.upscramble) || 0;
  const chat = Number(counts.chat) || 0;
  const leaderboard = Number(counts.leaderboard) || 0;

  const secondaryCompletions =
    marathon + challenge + wordup + wordgrid + archive + upscramble;
  const totalActions = mainDaily + secondaryCompletions + chat + leaderboard;
  const activeDaysCount = profile.activeDays?.length || 0;

  // Post-game exit speed (low = Play & Go Sprinter)
  const exitSamples = (profile.postGameExitSecSamples || []).filter(
    (n) => Number.isFinite(n) && n >= 0,
  );
  const avgPostGameExitSec =
    exitSamples.length > 0
      ? Number(
          (
            exitSamples.reduce((sum, n) => sum + n, 0) / exitSamples.length
          ).toFixed(1),
        )
      : null;

  const explorationEntropy = Number(
    computeModeEntropy(profile.recentModes || []).toFixed(3),
  );
  const distinctSecondaryModes = [
    marathon,
    challenge,
    wordup,
    wordgrid,
    archive,
    upscramble,
  ].filter((c) => c > 0).length;

  // Raw axis affinities (soft evidence accumulation)
  const raw: Record<PlayerArchetype, number> = {
    sprinter: 0.25,
    grinder: 0.2,
    duelist: 0.15,
    strategist: 0.15,
    socializer: 0.1,
    explorer: 0.15,
  };

  // 1. Sprinter ("Play & Go"): quick post-game exit, low secondary game depth, low same-day returns
  if (avgPostGameExitSec !== null && avgPostGameExitSec < 25) {
    raw.sprinter += 0.95;
  } else if (avgPostGameExitSec !== null && avgPostGameExitSec < 50) {
    raw.sprinter += 0.45;
  }
  if (mainDaily >= 1 && secondaryCompletions === 0) {
    raw.sprinter += 0.75;
  }
  if ((profile.sameDayReturns || 0) === 0 && activeDaysCount >= 2) {
    raw.sprinter += 0.35;
  }
  // Dampen sprinter strongly once they start playing secondary modes
  raw.sprinter *= clamp(1 - secondaryCompletions * 0.12, 0.18, 1);

  // 2. Grinder: consistent active days, Marathon + Archive + Leaderboard focus
  raw.grinder +=
    Math.min(activeDaysCount, 14) * 0.08 +
    Math.min(marathon, 10) * 0.16 +
    Math.min(archive, 10) * 0.14 +
    Math.min(leaderboard, 10) * 0.07;

  // 3. Duelist: competitive 1v1 Challenges & WordUp battles
  raw.duelist +=
    Math.min(challenge, 12) * 0.2 +
    Math.min(wordup, 15) * 0.15 +
    clamp((Number(dwell.wordup) || 0) / 600, 0, 0.6) +
    clamp((Number(dwell.challenge) || 0) / 600, 0, 0.5);

  // 4. Strategist: WordGrid tactical play, Archive & thoughtful dwell
  raw.strategist +=
    Math.min(wordgrid, 12) * 0.28 +
    Math.min(archive, 10) * 0.1 +
    clamp((Number(dwell.wordgrid) || 0) / 480, 0, 0.85);

  // 5. Socializer: Chat & Leaderboard community engagement
  raw.socializer +=
    Math.min(chat, 15) * 0.18 +
    Math.min(leaderboard, 12) * 0.1 +
    clamp((Number(dwell.chat) || 0) / 420, 0, 0.8);

  // 6. Explorer: high mode entropy & diverse play
  raw.explorer +=
    explorationEntropy * 1.15 +
    distinctSecondaryModes * 0.22 +
    Math.min(upscramble, 6) * 0.2;

  // Normalize to probability distribution summing to 1.0
  const sum = ALL_ARCHETYPES.reduce((acc, k) => acc + Math.max(0.01, raw[k]), 0);
  const weights = {} as Record<PlayerArchetype, number>;
  for (const k of ALL_ARCHETYPES) {
    weights[k] = Number((Math.max(0.01, raw[k]) / sum).toFixed(3));
  }

  const sorted = [...ALL_ARCHETYPES].sort((a, b) => weights[b] - weights[a]);
  const confidence = Number(
    clamp((totalActions + activeDaysCount * 2) / 14, 0, 1).toFixed(2),
  );

  return {
    weights,
    primary: sorted[0],
    secondary: sorted[1],
    confidence,
    avgPostGameExitSec,
    peakHour: getPeakBucket(profile.hourHistogram || []),
    peakDow: getPeakBucket(profile.dowHistogram || []),
    currentTimeWindow: getTimeWindowForHour(nowDate.getHours()),
    explorationEntropy,
    secondaryCompletions,
    activeDaysCount,
  };
}
