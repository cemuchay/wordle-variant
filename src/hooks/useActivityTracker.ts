import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { ACTIVITY_TRACKER, type ActivityTierConfig } from '../constants/activityLevels';
import { computeEffectiveSeconds, getActivityTier } from '../utils/activityLevel';
import {
    readPendingActivityBuffer,
    writePendingActivityBuffer,
    upsertActivityMapEntry,
} from './queries/useActivityLevels';

interface UseActivityTrackerOptions {
    userId: string | undefined;
    isVoiceActive?: boolean;
    onLevelUp?: (tier: ActivityTierConfig) => void;
}

const INTERACTION_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'scroll', 'focus'] as const;
const CROSS_DEVICE_REFRESH_COOLDOWN_MS = 2 * 60 * 1000;

/**
 * Local-first, ultra-performant active-time tracker with cross-device per-user sync.
 *
 * - Counts active seconds purely in refs (zero React re-renders).
 * - Buffers unsynced seconds in per-user localStorage every 30s.
 * - Flushes additively to Supabase `sync_active_time` RPC every 10 minutes
 *   (and on tab hide/pagehide when >= 60s is buffered, or on boot for leftover deltas).
 * - Rehydrates the user's latest server row on mount & tab return so switching
 *   between phone and desktop stays in sync automatically.
 */
export function useActivityTracker({
    userId,
    isVoiceActive = false,
    onLevelUp,
}: UseActivityTrackerOptions): void {
    const queryClient = useQueryClient();

    const pendingSecondsRef = useRef<number>(0);
    const lastInteractionMsRef = useRef<number>(Date.now());
    const isVoiceActiveRef = useRef<boolean>(isVoiceActive);
    const isSyncingRef = useRef<boolean>(false);
    const lastKnownTierRef = useRef<number | null>(null);
    const lastServerPullMsRef = useRef<number>(0);
    const onLevelUpRef = useRef(onLevelUp);

    useEffect(() => {
        isVoiceActiveRef.current = isVoiceActive;
    }, [isVoiceActive]);

    useEffect(() => {
        onLevelUpRef.current = onLevelUp;
    }, [onLevelUp]);

    useEffect(() => {
        if (!userId) {
            pendingSecondsRef.current = 0;
            lastKnownTierRef.current = null;
            return;
        }

        let isActiveEffect = true;

        // 1. Restore any unsynced local seconds for this user from a previous session
        pendingSecondsRef.current = readPendingActivityBuffer(userId);
        lastInteractionMsRef.current = Date.now();

        const persistBuffer = () => {
            writePendingActivityBuffer(userId, pendingSecondsRef.current);
        };

        // 2. Pull this user's fresh server row for seamless cross-device handoff
        const pullServerSnapshot = async (force = false) => {
            const now = Date.now();
            if (!force && now - lastServerPullMsRef.current < CROSS_DEVICE_REFRESH_COOLDOWN_MS) {
                return;
            }
            lastServerPullMsRef.current = now;

            try {
                const { data, error } = await supabase
                    .from('user_activity_time')
                    .select('user_id, lifetime_seconds, effective_seconds, peak_tier, last_active_at')
                    .eq('user_id', userId)
                    .maybeSingle();

                if (!isActiveEffect || error || !data) return;

                const effective = computeEffectiveSeconds(
                    Number(data.effective_seconds) || 0,
                    data.last_active_at,
                );
                lastKnownTierRef.current = getActivityTier(effective).tier;

                upsertActivityMapEntry(queryClient, {
                    user_id: data.user_id,
                    lifetime_seconds: Number(data.lifetime_seconds) || 0,
                    effective_seconds: Number(data.effective_seconds) || 0,
                    peak_tier: data.peak_tier ?? 0,
                    last_active_at: data.last_active_at,
                });
            } catch {
                // Non-urgent: silently ignore transient network errors
            }
        };

        // 3. Flush accumulated active seconds additively to Supabase
        const flushToServer = async (minThresholdSeconds: number) => {
            if (isSyncingRef.current) return;
            const buffered = Math.floor(pendingSecondsRef.current);
            if (buffered < minThresholdSeconds) return;

            const chunkToSend = Math.min(buffered, ACTIVITY_TRACKER.MAX_SYNC_CHUNK_SECONDS);
            isSyncingRef.current = true;

            try {
                const { data, error } = await supabase.rpc('sync_active_time', {
                    p_client_delta_seconds: chunkToSend,
                });

                if (error) {
                    // Keep buffer intact in localStorage so it retries next cycle
                    return;
                }

                // Subtract only what we sent (preserve any seconds ticked while RPC was in-flight)
                pendingSecondsRef.current = Math.max(0, pendingSecondsRef.current - chunkToSend);
                persistBuffer();

                const row = Array.isArray(data) ? data[0] : data;
                if (row && isActiveEffect) {
                    const newEffective = Number(row.effective_seconds) || 0;
                    const newTier = getActivityTier(newEffective);

                    if (
                        lastKnownTierRef.current !== null &&
                        newTier.tier > lastKnownTierRef.current &&
                        newTier.hasStar
                    ) {
                        onLevelUpRef.current?.(newTier);
                    }
                    lastKnownTierRef.current = newTier.tier;

                    upsertActivityMapEntry(queryClient, {
                        user_id: row.user_id ?? userId,
                        lifetime_seconds: Number(row.lifetime_seconds) || 0,
                        effective_seconds: newEffective,
                        peak_tier: row.peak_tier ?? newTier.tier,
                        last_active_at: row.last_active_at ?? new Date().toISOString(),
                    });
                }
            } catch {
                // Non-urgent: buffer stays in localStorage for later sync
            } finally {
                isSyncingRef.current = false;
            }
        };

        // Initial cross-device snapshot + flush any leftover buffer from prior session
        void pullServerSnapshot(true).then(() => {
            if (isActiveEffect && pendingSecondsRef.current >= 15) {
                void flushToServer(15);
            }
        });

        // 4. Passive interaction listener
        const markInteraction = () => {
            lastInteractionMsRef.current = Date.now();
        };

        for (const evt of INTERACTION_EVENTS) {
            window.addEventListener(evt, markInteraction, { passive: true });
        }

        // 5. Lightweight 5s in-memory tick (no React state changes)
        const tickSeconds = ACTIVITY_TRACKER.TICK_MS / 1000;
        const tickTimer = setInterval(() => {
            if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
                return;
            }
            const recentlyInteracted =
                Date.now() - lastInteractionMsRef.current <= ACTIVITY_TRACKER.IDLE_THRESHOLD_MS;
            if (recentlyInteracted || isVoiceActiveRef.current) {
                pendingSecondsRef.current += tickSeconds;
            }
        }, ACTIVITY_TRACKER.TICK_MS);

        // 6. Periodic local persistence (30s)
        const persistTimer = setInterval(persistBuffer, ACTIVITY_TRACKER.LOCAL_PERSIST_MS);

        // 7. Infrequent server sync (10 min)
        const syncTimer = setInterval(() => {
            void flushToServer(15);
        }, ACTIVITY_TRACKER.SYNC_INTERVAL_MS);

        // 8. Visibility & pagehide handlers (handoff across devices + offline safety)
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                persistBuffer();
                if (pendingSecondsRef.current >= ACTIVITY_TRACKER.MIN_FLUSH_ON_HIDE_SECONDS) {
                    void flushToServer(ACTIVITY_TRACKER.MIN_FLUSH_ON_HIDE_SECONDS);
                }
            } else {
                markInteraction();
                void pullServerSnapshot(false);
            }
        };

        const handlePageHide = () => {
            persistBuffer();
            if (pendingSecondsRef.current >= ACTIVITY_TRACKER.MIN_FLUSH_ON_HIDE_SECONDS) {
                void flushToServer(ACTIVITY_TRACKER.MIN_FLUSH_ON_HIDE_SECONDS);
            }
        };

        const handleOnline = () => {
            if (pendingSecondsRef.current >= 15) {
                void flushToServer(15);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pagehide', handlePageHide);
        window.addEventListener('online', handleOnline);

        return () => {
            isActiveEffect = false;
            clearInterval(tickTimer);
            clearInterval(persistTimer);
            clearInterval(syncTimer);
            for (const evt of INTERACTION_EVENTS) {
                window.removeEventListener(evt, markInteraction);
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('pagehide', handlePageHide);
            window.removeEventListener('online', handleOnline);

            persistBuffer();
            if (pendingSecondsRef.current >= 15) {
                void flushToServer(15);
            }
        };
    }, [userId, queryClient]);
}
