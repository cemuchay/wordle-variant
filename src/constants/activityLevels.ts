export type ActivityTierId = 0 | 1 | 2 | 3 | 4;

export interface ActivityTierConfig {
    tier: ActivityTierId;
    name: string;
    minHours: number;
    minSeconds: number;
    /** Tailwind text color for the star icon & accent text */
    starColorClass: string;
    /** Tailwind shadow color for the star glow */
    glowColorClass: string;
    /** Tailwind pill/badge styling for profile display */
    pillClass: string;
    /** Progress bar fill color */
    barClass: string;
    /** Whether a star is rendered next to the user's name app-wide */
    hasStar: boolean;
}

/**
 * 24-hour (1 skipped day) grace period before inactivity decay starts.
 */
export const ACTIVITY_GRACE_PERIOD_HOURS = 24;
export const ACTIVITY_GRACE_PERIOD_MS = ACTIVITY_GRACE_PERIOD_HOURS * 60 * 60 * 1000;

/**
 * Exponential retention factor per inactive day after the grace period (10% decay/day).
 */
export const ACTIVITY_DAILY_RETENTION = 0.9;

/**
 * Client-side tracking & sync cadence constants (non-urgent, super performant).
 */
export const ACTIVITY_TRACKER = {
    /** Sampling tick in ms (in-memory ref only, zero re-renders). */
    TICK_MS: 5_000,
    /** User is considered AFK if no interaction occurred within this window. */
    IDLE_THRESHOLD_MS: 2 * 60 * 1000,
    /** Persist unsynced seconds to localStorage every 30s. */
    LOCAL_PERSIST_MS: 30_000,
    /** Flush batched delta to Supabase every 10 minutes. */
    SYNC_INTERVAL_MS: 10 * 60 * 1000,
    /** Minimum buffered seconds required before flushing on tab hide/close. */
    MIN_FLUSH_ON_HIDE_SECONDS: 60,
    /** Hard cap per sync call (matches SQL RPC v_max_chunk). */
    MAX_SYNC_CHUNK_SECONDS: 900,
    /** LocalStorage key prefix for per-user unsynced active seconds. */
    BUFFER_KEY_PREFIX: 'variant_activity_buffer_v1:',
    /** LocalStorage key for hydrated badge map cache. */
    CACHE_KEY: 'variant_activity_cache_v1',
} as const;

export const ACTIVITY_TIERS: readonly ActivityTierConfig[] = [
    {
        tier: 0,
        name: 'Tourist',
        minHours: 0,
        minSeconds: 0,
        starColorClass: 'text-gray-500',
        glowColorClass: 'shadow-gray-500/20',
        pillClass: 'bg-white/5 text-gray-400 border-white/10',
        barClass: 'bg-gray-500',
        hasStar: false,
    },
    {
        tier: 1,
        name: 'Newbie',
        minHours: 1,
        minSeconds: 3_600,
        starColorClass: 'text-emerald-400',
        glowColorClass: 'shadow-emerald-500/40',
        pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        barClass: 'bg-emerald-400',
        hasStar: true,
    },
    {
        tier: 2,
        name: 'Lurker',
        minHours: 5,
        minSeconds: 18_000,
        starColorClass: 'text-sky-400',
        glowColorClass: 'shadow-sky-500/40',
        pillClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        barClass: 'bg-sky-400',
        hasStar: true,
    },
    {
        tier: 3,
        name: 'Hardcore',
        minHours: 20,
        minSeconds: 72_000,
        starColorClass: 'text-purple-400',
        glowColorClass: 'shadow-purple-500/40',
        pillClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
        barClass: 'bg-purple-400',
        hasStar: true,
    },
    {
        tier: 4,
        name: 'No-Lifer',
        minHours: 50,
        minSeconds: 180_000,
        starColorClass: 'text-amber-400',
        glowColorClass: 'shadow-amber-500/50',
        pillClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        barClass: 'bg-amber-400',
        hasStar: true,
    },
] as const;

export function getTierConfigById(tier: number): ActivityTierConfig {
    const clamped = Math.max(0, Math.min(ACTIVITY_TIERS.length - 1, Math.floor(tier)));
    return ACTIVITY_TIERS[clamped];
}
