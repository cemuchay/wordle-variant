import { useQuery, type QueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { QUERY } from '../../constants/queries';
import { ACTIVITY_TRACKER } from '../../constants/activityLevels';
import { safeLocalStorage } from '../../utils/storage';
import type { UserActivityRow } from '../../utils/activityLevel';

export const ACTIVITY_LEVELS_QUERY_KEY = ['activity-levels-map'] as const;

interface CachedActivityPayload {
    updatedAt: number;
    entries: Array<[string, UserActivityRow]>;
}

function readCachedActivityMap(): { map: Map<string, UserActivityRow>; updatedAt: number } | null {
    try {
        const raw = safeLocalStorage.getItem(ACTIVITY_TRACKER.CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as CachedActivityPayload;
        if (!parsed || !Array.isArray(parsed.entries) || typeof parsed.updatedAt !== 'number') {
            return null;
        }
        return {
            map: new Map(parsed.entries),
            updatedAt: parsed.updatedAt,
        };
    } catch {
        return null;
    }
}

function writeCachedActivityMap(map: Map<string, UserActivityRow>): void {
    try {
        const payload: CachedActivityPayload = {
            updatedAt: Date.now(),
            entries: Array.from(map.entries()),
        };
        safeLocalStorage.setItem(ACTIVITY_TRACKER.CACHE_KEY, JSON.stringify(payload));
    } catch {
        // Non-fatal: ignore quota or serialization issues
    }
}

/**
 * Reads any unsynced local active-second buffer for a specific user.
 * Scoped per userId so switching accounts on a shared device never mixes buffers.
 */
export function readPendingActivityBuffer(userId: string | undefined): number {
    if (!userId) return 0;
    try {
        const raw = safeLocalStorage.getItem(`${ACTIVITY_TRACKER.BUFFER_KEY_PREFIX}${userId}`);
        if (!raw) return 0;
        const val = Number(raw);
        return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
    } catch {
        return 0;
    }
}

export function writePendingActivityBuffer(userId: string, seconds: number): void {
    try {
        const key = `${ACTIVITY_TRACKER.BUFFER_KEY_PREFIX}${userId}`;
        const safe = Math.max(0, Math.floor(seconds));
        if (safe <= 0) {
            safeLocalStorage.removeItem(key);
        } else {
            safeLocalStorage.setItem(key, String(safe));
        }
    } catch {
        // Non-fatal
    }
}

/**
 * Single shared O(1) Map of all ranked users' activity rows.
 * Hydrated immediately from localStorage and refreshed at most every 15 minutes
 * so rendering 100+ star badges across chat & leaderboards costs 0 extra queries.
 */
export function useActivityLevelsMap() {
    const cached = readCachedActivityMap();

    return useQuery<Map<string, UserActivityRow>>({
        queryKey: ACTIVITY_LEVELS_QUERY_KEY,
        queryFn: async () => {
            const { data, error } = await supabase
                .from('user_activity_time')
                .select('user_id, effective_seconds, last_active_at, peak_tier')
                .gt('effective_seconds', 0);

            if (error) {
                // Gracefully degrade if migration isn't applied yet
                return cached?.map ?? new Map<string, UserActivityRow>();
            }

            const map = new Map<string, UserActivityRow>();
            for (const row of data ?? []) {
                map.set(row.user_id, {
                    user_id: row.user_id,
                    effective_seconds: Number(row.effective_seconds) || 0,
                    last_active_at: row.last_active_at,
                    peak_tier: row.peak_tier ?? 0,
                });
            }

            writeCachedActivityMap(map);
            return map;
        },
        initialData: cached?.map,
        initialDataUpdatedAt: cached?.updatedAt,
        staleTime: QUERY.STALE_15M,
        gcTime: QUERY.STALE_1H,
        refetchOnWindowFocus: false,
        retry: 1,
    });
}

/**
 * Optimistically patches a single user's entry in the shared activity Map & localStorage cache.
 * Used after cross-device sync or own-profile refresh so changes appear immediately without a full refetch.
 */
export function upsertActivityMapEntry(
    queryClient: QueryClient,
    row: UserActivityRow,
): void {
    queryClient.setQueryData<Map<string, UserActivityRow>>(ACTIVITY_LEVELS_QUERY_KEY, (prev) => {
        const next = new Map(prev ?? []);
        next.set(row.user_id, {
            user_id: row.user_id,
            effective_seconds: Number(row.effective_seconds) || 0,
            last_active_at: row.last_active_at,
            peak_tier: row.peak_tier ?? 0,
            lifetime_seconds: row.lifetime_seconds,
        });
        writeCachedActivityMap(next);
        return next;
    });
}
