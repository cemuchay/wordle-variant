import { describe, it, expect } from 'vitest';
import {
    computeEffectiveSeconds,
    evaluateActivity,
    formatActiveDuration,
    formatCompactHours,
    getActivityTier,
} from '../utils/activityLevel';

const HOUR = 3600;
const DAY_MS = 24 * 60 * 60 * 1000;

describe('activityLevel decay and tier calculations', () => {
    const baseNow = Date.UTC(2026, 11, 16, 12, 0, 0);

    it('applies zero decay within the 24-hour (1 skipped day) grace period', () => {
        const stored = 10 * HOUR;
        expect(computeEffectiveSeconds(stored, baseNow - 12 * 60 * 60 * 1000, baseNow)).toBe(stored);
        expect(computeEffectiveSeconds(stored, baseNow - DAY_MS, baseNow)).toBe(stored);
    });

    it('applies 10% exponential daily decay after 24-hour grace period', () => {
        const stored = 60 * HOUR;

        // 2 days inactive => 1 day past grace => 60 * 0.90 = 54h
        const after2Days = computeEffectiveSeconds(stored, baseNow - 2 * DAY_MS, baseNow);
        expect(after2Days).toBeCloseTo(54 * HOUR, 2);

        // 7 days inactive => 6 days past grace => 60 * 0.90^6 ≈ 31.89h (drops from No-Lifer to Hardcore)
        const after7Days = computeEffectiveSeconds(stored, baseNow - 7 * DAY_MS, baseNow);
        expect(after7Days / HOUR).toBeCloseTo(60 * Math.pow(0.9, 6), 3);
        expect(getActivityTier(after7Days).name).toBe('Hardcore');

        // 15 days inactive => 14 days past grace => drops into Lurker
        const after15Days = computeEffectiveSeconds(stored, baseNow - 15 * DAY_MS, baseNow);
        expect(getActivityTier(after15Days).name).toBe('Lurker');
    });

    it('maps exact tier thresholds (Tourist -> Newbie -> Lurker -> Hardcore -> No-Lifer)', () => {
        expect(getActivityTier(0)).toMatchObject({ tier: 0, name: 'Tourist', hasStar: false });
        expect(getActivityTier(HOUR - 1)).toMatchObject({ tier: 0, name: 'Tourist', hasStar: false });
        expect(getActivityTier(HOUR)).toMatchObject({ tier: 1, name: 'Newbie', hasStar: true });
        expect(getActivityTier(5 * HOUR)).toMatchObject({ tier: 2, name: 'Lurker', hasStar: true });
        expect(getActivityTier(20 * HOUR)).toMatchObject({ tier: 3, name: 'Hardcore', hasStar: true });
        expect(getActivityTier(50 * HOUR)).toMatchObject({ tier: 4, name: 'No-Lifer', hasStar: true });
    });

    it('evaluates progress percentage, next tier, and decaying flag accurately', () => {
        // 3h active => Newbie (1h-5h) => 50% progress to Lurker
        const fresh = evaluateActivity(3 * HOUR, baseNow - 1000, baseNow);
        expect(fresh.tier.name).toBe('Newbie');
        expect(fresh.nextTier?.name).toBe('Lurker');
        expect(fresh.progressPct).toBeCloseTo(50, 2);
        expect(fresh.hoursToNextTier).toBeCloseTo(2, 2);
        expect(fresh.isDecaying).toBe(false);

        // 3 days inactive => isDecaying true
        const stale = evaluateActivity(3 * HOUR, baseNow - 3 * DAY_MS, baseNow);
        expect(stale.isDecaying).toBe(true);
        expect(stale.graceRemainingMs).toBe(0);

        // Max tier => 100% progress, no nextTier
        const max = evaluateActivity(75 * HOUR, baseNow, baseNow);
        expect(max.tier.name).toBe('No-Lifer');
        expect(max.nextTier).toBeNull();
        expect(max.progressPct).toBe(100);
    });

    it('handles invalid/edge inputs safely', () => {
        expect(computeEffectiveSeconds(-50, baseNow, baseNow)).toBe(0);
        expect(computeEffectiveSeconds(NaN, baseNow, baseNow)).toBe(0);
        // Future timestamp should not increase hours
        expect(computeEffectiveSeconds(10 * HOUR, baseNow + DAY_MS, baseNow)).toBe(10 * HOUR);
    });

    it('formats Nairaland-style lifetime durations and compact hours cleanly', () => {
        expect(formatActiveDuration(0)).toBe('0m');
        expect(formatActiveDuration(30)).toBe('< 1m');
        expect(formatActiveDuration(15 * 60)).toBe('15m');
        expect(formatActiveDuration(3 * HOUR + 25 * 60)).toBe('3h 25m');
        expect(formatActiveDuration(52 * HOUR)).toBe('2d 4h');

        expect(formatCompactHours(0)).toBe('0h');
        expect(formatCompactHours(1800)).toBe('30m');
        expect(formatCompactHours(2.5 * HOUR)).toBe('2.5h');
        expect(formatCompactHours(28.4 * HOUR)).toBe('28h');
    });
});
