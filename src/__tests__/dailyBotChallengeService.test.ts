import { describe, it, expect } from 'vitest';
import {
    BOT_MARATHON_PRESETS,
    getBotMarathonExpiry,
    isLagosSunday,
    getNextWeekSpan,
    resolvePresetVariations
} from '../services/dailyBotChallengeService';
import { getBotMarathonNumDays } from '../utils/marathon';

describe('dailyBotChallengeService', () => {
    it('provides exactly 10 presets', () => {
        expect(BOT_MARATHON_PRESETS).toHaveLength(10);
    });

    it('ensures each preset has between 4 and 7 games and no sentences', () => {
        for (const preset of BOT_MARATHON_PRESETS) {
            expect(preset.wordLengths.length).toBeGreaterThanOrEqual(4);
            expect(preset.wordLengths.length).toBeLessThanOrEqual(7);
            // Each individual game word length must be between 3 and 7 (standard word sizes, no length 2 sentence codes)
            for (const len of preset.wordLengths) {
                expect(len).toBeGreaterThanOrEqual(3);
                expect(len).toBeLessThanOrEqual(7);
            }
        }
    });

    it('resolves preset variations dynamically with valid parameters (Layer 2)', () => {
        for (const preset of BOT_MARATHON_PRESETS) {
            const resolved = resolvePresetVariations(preset);
            expect(resolved.wordLengths.length).toBeGreaterThanOrEqual(4);
            expect(resolved.wordLengths.length).toBeLessThanOrEqual(7);
            for (const len of resolved.wordLengths) {
                expect(len).toBeGreaterThanOrEqual(3);
                expect(len).toBeLessThanOrEqual(7);
            }
            expect(resolved.maxAttempts).toBeGreaterThanOrEqual(4);
            expect(resolved.maxAttempts).toBeLessThanOrEqual(7);
            expect(typeof resolved.marathonForceOrder).toBe('boolean');
            expect(typeof resolved.disableHints).toBe('boolean');
            expect(typeof resolved.isHandicap).toBe('boolean');
        }
    });

    it('identifies Sunday in Lagos timezone properly', () => {
        // 2026-11-01 is Sunday
        const sundayDate = new Date('2026-11-01T12:00:00Z');
        expect(isLagosSunday(sundayDate)).toBe(true);

        // 2026-11-02 is Monday
        const mondayDate = new Date('2026-11-02T12:00:00Z');
        expect(isLagosSunday(mondayDate)).toBe(false);
    });

    it('computes next week span correctly from Sunday', () => {
        const sundayDate = new Date('2026-11-01T12:00:00Z');
        const { nextMonday, nextSunday } = getNextWeekSpan(sundayDate);

        // next Monday should be 2026-11-02 00:00:00 UTC
        expect(nextMonday.getUTCDay()).toBe(1); // Monday
        expect(nextSunday.getUTCDay()).toBe(0); // Sunday

        // Difference should be 7 days span
        const diffMs = nextSunday.getTime() - nextMonday.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);
        expect(diffHours).toBeCloseTo(168, 0); // 7 full days
    });

    it('computes midnight (23:59:59.999 Africa/Lagos) expiry 7 calendar days after creation', () => {
        // Early Sunday morning in Lagos: 2026-11-01 00:05:00+01:00 === 2026-10-31T23:05:00Z
        const earlySunday = new Date('2026-10-31T23:05:00.000Z');
        expect(getBotMarathonExpiry(earlySunday, 7).toISOString()).toBe('2026-11-08T22:59:59.999Z');

        // Afternoon Sunday in Lagos: 2026-11-01 14:29:17+01:00 === 2026-11-01T13:29:17Z
        const afternoonSunday = new Date('2026-11-01T13:29:17.000Z');
        expect(getBotMarathonExpiry(afternoonSunday, 7).toISOString()).toBe('2026-11-08T22:59:59.999Z');

        // Late Sunday night in Lagos: 2026-11-01 23:50:00+01:00 === 2026-11-01T22:50:00Z
        const lateSunday = new Date('2026-11-01T22:50:00.000Z');
        expect(getBotMarathonExpiry(lateSunday, 7).toISOString()).toBe('2026-11-08T22:59:59.999Z');

        // Cross-month and cross-year rollover: Sunday 2026-12-27 -> Sunday 2027-01-03 23:59:59.999 Lagos
        const yearEndSunday = new Date('2026-12-27T10:00:00.000Z');
        expect(getBotMarathonExpiry(yearEndSunday, 7).toISOString()).toBe('2027-01-03T22:59:59.999Z');
    });

    it('computes bot marathon numDays accurately without rounding midnight-extended weeks to 8', () => {
        // Created 00:05 Lagos Sunday, expires 23:59:59.999 Lagos next Sunday (~191h 55m)
        expect(
            getBotMarathonNumDays('2026-10-31T23:05:00.000Z', '2026-11-08T22:59:59.999Z')
        ).toBe(7);

        // Created 14:29 Lagos Sunday, expires 23:59:59.999 Lagos next Sunday (~177.5h)
        expect(
            getBotMarathonNumDays('2026-11-01T13:29:17.000Z', '2026-11-08T22:59:59.999Z')
        ).toBe(7);

        // Exact 168h with minor sub-second client/DB clock skew (-579ms)
        expect(
            getBotMarathonNumDays('2026-10-17T10:51:57.884Z', '2026-10-24T10:51:57.305Z')
        ).toBe(7);

        // Manual 3-day bot marathon
        expect(
            getBotMarathonNumDays('2026-11-04T12:00:00.000Z', '2026-11-07T12:00:00.000Z')
        ).toBe(3);

        // Legacy UTC-midnight row (23:59:59.999Z === 00:59:59.999+01 next day) safely clamps to 7
        expect(
            getBotMarathonNumDays('2026-11-01T14:29:17.018Z', '2026-11-08T23:59:59.999Z')
        ).toBe(7);
    });
});

