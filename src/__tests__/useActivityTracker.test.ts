import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { ACTIVITY_TRACKER } from '../constants/activityLevels';
import { readPendingActivityBuffer, writePendingActivityBuffer } from '../hooks/queries/useActivityLevels';
import { safeLocalStorage } from '../utils/storage';

const mockRpc = vi.fn();
const mockMaybeSingle = vi.fn();

vi.mock('../lib/supabaseClient', () => ({
    supabase: {
        rpc: (...args: unknown[]) => mockRpc(...args),
        from: () => ({
            select: () => ({
                eq: () => ({
                    maybeSingle: () => mockMaybeSingle(),
                }),
            }),
        }),
    },
}));

import { useActivityTracker } from '../hooks/useActivityTracker';

function createWrapper() {
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    return ({ children }: { children: React.ReactNode }) =>
        React.createElement(QueryClientProvider, { client: queryClient }, children);
}

describe('useActivityTracker', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.clearAllMocks();
        localStorage.clear();
        safeLocalStorage.clear();
        Object.defineProperty(document, 'visibilityState', {
            configurable: true,
            get: () => 'visible',
        });
        mockMaybeSingle.mockResolvedValue({ data: null, error: null });
        mockRpc.mockResolvedValue({
            data: [
                {
                    user_id: 'user-1',
                    lifetime_seconds: 3600,
                    effective_seconds: 3600,
                    peak_tier: 1,
                    last_active_at: new Date().toISOString(),
                    credited_seconds: 600,
                },
            ],
            error: null,
        });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('buffers active time locally, pauses when AFK, and syncs on the 10-minute cadence', async () => {
        const wrapper = createWrapper();
        renderHook(() => useActivityTracker({ userId: 'user-1', isVoiceActive: false }), { wrapper });

        // Flush initial snapshot microtask
        await act(async () => {
            await Promise.resolve();
        });

        // Simulate 60 seconds of active presence (within 2-min idle window)
        await act(async () => {
            vi.advanceTimersByTime(60_000);
        });

        // Persisted locally at 30s & 60s, NOT synced to Supabase yet
        expect(readPendingActivityBuffer('user-1')).toBe(60);
        expect(mockRpc).not.toHaveBeenCalled();

        // Advance 3 more minutes with NO user interaction:
        // Only the remaining 60s of the 2-min idle threshold should count (+60s -> 120s total)
        await act(async () => {
            vi.advanceTimersByTime(180_000);
        });
        expect(readPendingActivityBuffer('user-1')).toBe(120);

        // Advance to the 10-minute sync interval -> triggers single batched RPC
        await act(async () => {
            vi.advanceTimersByTime(ACTIVITY_TRACKER.SYNC_INTERVAL_MS - 240_000);
            await Promise.resolve();
        });

        expect(mockRpc).toHaveBeenCalledTimes(1);
        expect(mockRpc).toHaveBeenCalledWith('sync_active_time', {
            p_client_delta_seconds: 120,
        });
        expect(readPendingActivityBuffer('user-1')).toBe(0);
    });

    it('scopes local buffers per user and flushes leftover buffer on boot', async () => {
        writePendingActivityBuffer('user-1', 95);
        writePendingActivityBuffer('user-2', 45);

        const wrapper = createWrapper();
        renderHook(() => useActivityTracker({ userId: 'user-1', isVoiceActive: false }), { wrapper });

        await act(async () => {
            await Promise.resolve();
            await Promise.resolve();
        });

        expect(mockRpc).toHaveBeenCalledWith('sync_active_time', {
            p_client_delta_seconds: 95,
        });
        // user-2's buffer must remain untouched
        expect(readPendingActivityBuffer('user-2')).toBe(45);
    });

    it('counts active time while in a voice call even without keyboard/pointer input', async () => {
        const wrapper = createWrapper();
        renderHook(() => useActivityTracker({ userId: 'user-1', isVoiceActive: true }), { wrapper });

        await act(async () => {
            await Promise.resolve();
            await Promise.resolve();
        });

        await act(async () => {
            vi.advanceTimersByTime(180_000);
        });

        expect(readPendingActivityBuffer('user-1')).toBe(180);
    });
});
