import { describe, it, expect } from 'vitest';
import { checkGuess, isGuessCompatible } from '../lib/game-logic';
import {
  filterOfficialWords,
  searchLookupWords,
  WORD_LOOKUP_MIN_CUTOFF,
} from '../utils/wordLookup';

describe('wordLookup (precompiled official word matcher)', () => {
  const samplePool = [
    'ABBEY',
    'ABBOT',
    'ACORN',
    'AMPLE',
    'APPLE',
    'APPLY',
    'BABES',
    'BAKER',
    'CABIN',
    'CRANE',
    'CRATE',
    'FLOOR',
    'GRAPE',
    'MAPLE',
    'PAPER',
    'PUPPY',
    'RAISE',
    'ROBOT',
    'SLATE',
    'TRACE',
  ].sort();

  it('matches isGuessCompatible across tricky duplicate-letter guesses (ABBEY vs BABES, APPLE vs PUPPY)', () => {
    const scenarios = [
      { answer: 'ABBEY', guesses: ['BABES'] },
      { answer: 'APPLE', guesses: ['PUPPY'] },
      { answer: 'ROBOT', guesses: ['FLOOR'] },
      { answer: 'SLATE', guesses: ['CRANE', 'TRACE'] },
    ];

    // Add filler words so we stay above the anti-spoiler cutoff when validating raw matching
    const expandedPool = [
      ...samplePool,
      'ABBEY',
      'ABBOT',
      'OBESE',
      'EBONY',
      'RABBI',
      'TABBY',
      'APING',
      'APTLY',
      'POPPY',
      'PIPER',
      'HAPPY',
      'SLAVE',
      'SLADE',
      'SHALE',
      'SCALE',
      'STALE',
      'SPATE',
      'STATE',
      'SKATE',
    ]
      .filter((w, idx, arr) => arr.indexOf(w) === idx)
      .sort();

    for (const { answer, guesses: guessWords } of scenarios) {
      const feedbackRows = guessWords.map((gw) => checkGuess(gw, answer));
      const expected = expandedPool.filter(
        (cand) =>
          !guessWords.includes(cand) &&
          feedbackRows.every((row) => isGuessCompatible(cand, row)),
      );

      const res = filterOfficialWords(expandedPool, feedbackRows, 5);
      expect(res.totalMatches).toBe(expected.length);
      if (expected.length > WORD_LOOKUP_MIN_CUTOFF) {
        expect(res.isTooClose).toBe(false);
        expect(res.words).toEqual(expected);
      } else if (expected.length > 0) {
        expect(res.isTooClose).toBe(true);
        expect(res.words).toEqual([]);
      }
    }
  });

  it('enforces the <= 3 anti-spoiler cutoff after Guess 1+', () => {
    const guesses = [checkGuess('PUPPY', 'APPLE')];
    const smallPool = ['AMPLE', 'APPLE', 'APPLY', 'PUPPY']; // APPLE is only 1 compatible match
    const res = filterOfficialWords(smallPool, guesses, 5);
    expect(res.totalMatches).toBe(1);
    expect(res.isTooClose).toBe(true);
    expect(res.words).toEqual([]);
  });

  it('does NOT trigger anti-spoiler cutoff on Turn 0 (no guesses made yet)', () => {
    const tinyPool = ['CRANE', 'SLATE'];
    const res = filterOfficialWords(tinyPool, [], 5);
    expect(res.isTooClose).toBe(false);
    expect(res.words).toEqual(['CRANE', 'SLATE']);
  });

  it('respects hintRecord positional lock', () => {
    const pool = ['SLATE', 'SHALE', 'SCALE', 'STALE', 'SPATE', 'STATE', 'SKATE'].sort();
    const res = filterOfficialWords(pool, [], 5, { index: 1, letter: 'T' });
    expect(res.words).toEqual(['STALE', 'STATE']);
  });

  it('supports A-Z initial filtering and _ wildcard search', () => {
    const words = ['SCALE', 'SHALE', 'SKATE', 'SLATE', 'SPATE', 'STALE', 'STATE', 'TRACE'];
    expect(searchLookupWords(words, '', 'T')).toEqual(['TRACE']);
    expect(searchLookupWords(words, 'S_A_E', null)).toEqual([
      'SCALE',
      'SHALE',
      'SKATE',
      'SLATE',
      'SPATE',
      'STALE',
      'STATE',
    ]);
    expect(searchLookupWords(words, 'T_TE', 'S')).toEqual(['STATE']);
  });

  it('filters 2,400 7-letter words in under 15ms', () => {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const synthetic: string[] = [];
    for (let i = 0; i < 2400; i++) {
      let w = '';
      let n = i + 12345;
      for (let j = 0; j < 7; j++) {
        w += letters[n % 26];
        n = Math.floor(n / 7) + j * 13 + i;
      }
      synthetic.push(w);
    }
    const guesses = [checkGuess('PARTIES', 'RETAINS')];
    const start = performance.now();
    const res = filterOfficialWords(synthetic, guesses, 7);
    const elapsed = performance.now() - start;

    expect(elapsed).toBeLessThan(15);
    expect(res.totalMatches).toBeGreaterThanOrEqual(0);
  });
});
