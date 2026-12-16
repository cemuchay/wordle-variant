import {
    ACTIVITY_DAILY_RETENTION,
    ACTIVITY_GRACE_PERIOD_MS,
    ACTIVITY_TIERS,
    type ActivityTierConfig,
} from '../constants/activityLevels';

export interface UserActivityRow {
    user_id: string;
    lifetime_seconds?: number;
    effective_seconds: number;
    peak_tier?: number;
    last_active_at: string;
}

export interface ActivityEvaluation {
    effectiveSeconds: number;
    effectiveHours: number;
    tier: ActivityTierConfig;
    nextTier: ActivityTierConfig | null;
    progressPct: number;
    hoursToNextTier: number;
    isDecaying: boolean;
    /** Milliseconds remaining before decay starts (0 if already decaying). */
    graceRemainingMs: number;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Computes current effective active seconds after applying lazy exponential decay.
 * Matches the SQL formula in `sync_active_time`:
 *   effective_now = stored * 0.90 ^ max(0, days_since_active - 1)
 */
export function computeEffectiveSeconds(
    storedEffectiveSeconds: number,
    lastActiveAt: string | Date | number | null | undefined,
    nowMs: number = Date.now(),
): number {
    if (!Number.isFinite(storedEffectiveSeconds) || storedEffectiveSeconds <= 0) {
        return 0;
    }
    if (lastActiveAt == null) {
        return storedEffectiveSeconds;
    }

    const lastMs =
        typeof lastActiveAt === 'number'
            ? lastActiveAt
            : lastActiveAt instanceof Date
                ? lastActiveAt.getTime()
                : Date.parse(lastActiveAt);

    if (!Number.isFinite(lastMs)) {
        return storedEffectiveSeconds;
    }

    const elapsedMs = Math.max(0, nowMs - lastMs);
    if (elapsedMs <= ACTIVITY_GRACE_PERIOD_MS) {
        return storedEffectiveSeconds;
    }

    const inactiveDays = (elapsedMs - ACTIVITY_GRACE_PERIOD_MS) / MS_PER_DAY;
    const decayed = storedEffectiveSeconds * Math.pow(ACTIVITY_DAILY_RETENTION, inactiveDays);
    return decayed < 1 ? 0 : decayed;
}

/**
 * Returns the ActivityTierConfig for a given effective seconds value.
 */
export function getActivityTier(effectiveSeconds: number): ActivityTierConfig {
    const safe = Number.isFinite(effectiveSeconds) && effectiveSeconds > 0 ? effectiveSeconds : 0;
    for (let i = ACTIVITY_TIERS.length - 1; i >= 0; i--) {
        if (safe >= ACTIVITY_TIERS[i].minSeconds) {
            return ACTIVITY_TIERS[i];
        }
    }
    return ACTIVITY_TIERS[0];
}

/**
 * Full activity evaluation (decayed seconds, current tier, progress to next tier, decay state).
 */
export function evaluateActivity(
    storedEffectiveSeconds: number,
    lastActiveAt: string | Date | number | null | undefined,
    nowMs: number = Date.now(),
): ActivityEvaluation {
    const effectiveSeconds = computeEffectiveSeconds(storedEffectiveSeconds, lastActiveAt, nowMs);
    const effectiveHours = effectiveSeconds / 3600;
    const tier = getActivityTier(effectiveSeconds);
    const nextTier = tier.tier < ACTIVITY_TIERS.length - 1 ? ACTIVITY_TIERS[tier.tier + 1] : null;

    let progressPct = 100;
    let hoursToNextTier = 0;

    if (nextTier) {
        const span = nextTier.minSeconds - tier.minSeconds;
        const gained = Math.max(0, effectiveSeconds - tier.minSeconds);
        progressPct = span > 0 ? Math.min(100, Math.max(0, (gained / span) * 100)) : 0;
        hoursToNextTier = Math.max(0, (nextTier.minSeconds - effectiveSeconds) / 3600);
    }

    let isDecaying = false;
    let graceRemainingMs = ACTIVITY_GRACE_PERIOD_MS;

    if (lastActiveAt != null) {
        const lastMs =
            typeof lastActiveAt === 'number'
                ? lastActiveAt
                : lastActiveAt instanceof Date
                    ? lastActiveAt.getTime()
                    : Date.parse(lastActiveAt);

        if (Number.isFinite(lastMs)) {
            const elapsedMs = Math.max(0, nowMs - lastMs);
            graceRemainingMs = Math.max(0, ACTIVITY_GRACE_PERIOD_MS - elapsedMs);
            isDecaying = elapsedMs > ACTIVITY_GRACE_PERIOD_MS && effectiveSeconds > 0;
        }
    }

    return {
        effectiveSeconds,
        effectiveHours,
        tier,
        nextTier,
        progressPct,
        hoursToNextTier,
        isDecaying,
        graceRemainingMs,
    };
}

/**
 * Formats seconds into a clean Nairaland-style duration string.
 * Examples: "< 1m", "24m", "3h 15m", "2d 6h"
 */
export function formatActiveDuration(totalSeconds: number): string {
    if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) {
        return '0m';
    }
    const wholeSeconds = Math.floor(totalSeconds);
    if (wholeSeconds < 60) {
        return '< 1m';
    }

    const totalMinutes = Math.floor(wholeSeconds / 60);
    const totalHours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (totalHours < 1) {
        return `${minutes}m`;
    }
    if (totalHours < 48) {
        return minutes > 0 ? `${totalHours}h ${minutes}m` : `${totalHours}h`;
    }

    const days = Math.floor(totalHours / 24);
    const remHours = totalHours % 24;
    return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

/**
 * Formats effective hours compactly for tooltips & badges (e.g., "1.4h", "28h").
 */
export function formatCompactHours(effectiveSeconds: number): string {
    if (!Number.isFinite(effectiveSeconds) || effectiveSeconds <= 0) {
        return '0h';
    }
    const hours = effectiveSeconds / 3600;
    if (hours < 1) {
        const mins = Math.max(1, Math.round(effectiveSeconds / 60));
        return `${mins}m`;
    }
    if (hours < 10) {
        return `${hours.toFixed(1)}h`;
    }
    return `${Math.round(hours)}h`;
}
