import { describe, it, expect } from 'vitest';
import { checkGuess, isGuessCompatible } from '../lib/game-logic';
import {
  filterOfficialWords,
  searchLookupWords,
  WORD_LOOKUP_MIN_DISPLAY,
} from '../utils/wordLookup';

describe('wordLookup (precompiled official word matcher + Minimum-3 floor)', () => {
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

  it('matches isGuessCompatible across tricky duplicate-letter guesses and never hides small result sets', () => {
    const scenarios = [
      { answer: 'ABBEY', guesses: ['BABES'] },
      { answer: 'APPLE', guesses: ['PUPPY'] },
      { answer: 'ROBOT', guesses: ['FLOOR'] },
      { answer: 'SLATE', guesses: ['CRANE', 'TRACE'] },
    ];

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
      expect(res.exactOfficialCount).toBe(expected.length);

      if (expected.length >= WORD_LOOKUP_MIN_DISPLAY) {
        expect(res.isPadded).toBe(false);
        expect(res.words).toEqual(expected);
        expect(res.totalMatches).toBe(expected.length);
      } else if (expected.length > 0) {
        expect(res.isPadded).toBe(true);
        expect(res.words.length).toBe(WORD_LOOKUP_MIN_DISPLAY);
        expect(res.totalMatches).toBe(WORD_LOOKUP_MIN_DISPLAY);
        // Every real match must be included and sorted A–Z
        for (const realWord of expected) {
          expect(res.words).toContain(realWord);
        }
        expect(res.words).toEqual([...res.words].sort());
      }
    }
  });

  it('pads 1 or 2 official matches to 3 using Tier 1 clue-compatible words from validWords first', () => {
    const guesses = [checkGuess('PUPPY', 'APPLE')];
    const officialPool = ['AMPLE', 'APPLE', 'APPLY', 'BAKER', 'CRANE', 'PUPPY']; // only APPLE matches
    // APING, APTLY, APHID don't match PUPPY->APPLE (P at idx 2, P at idx 1? Wait: PUPPY vs APPLE -> P(present), U(absent), P(correct), P(absent), Y(absent) -> needs 2 P's, P at idx 2, not idx 0 or 3)
    const validPool = new Set([...officialPool, 'APPLX', 'EPPLE', 'OPPLE']);

    const res = filterOfficialWords(officialPool, guesses, 5, null, validPool);
    expect(res.exactOfficialCount).toBe(1);
    expect(res.isPadded).toBe(true);
    expect(res.words).toHaveLength(3);
    expect(res.words).toContain('APPLE');
    // Tier 1 valid matches should be picked ahead of non-matching official words
    expect(res.words.filter((w) => ['APPLE', 'EPPLE', 'OPPLE'].includes(w))).toHaveLength(3);
    expect(res.words).toEqual([...res.words].sort());
    // availableInitials reflects all displayed words (never leaks real initial alone)
    expect(res.availableInitials.size).toBe(3);
  });

  it('falls back to Tier 2 previous-round unplayed official distractors and NEVER includes guessed words', () => {
    // Round 1: CRANE vs SLATE -> A(correct at 2), E(correct at 4), C/R/N absent
    // Round 2: STALE vs SLATE -> S(correct), T(present), A(correct), L(present), E(correct) -> only SLATE matches
    const guesses = [checkGuess('CRANE', 'SLATE'), checkGuess('STALE', 'SLATE')];
    const officialPool = [
      'BAKER',
      'CRANE',
      'SHALE',
      'SKATE',
      'SLATE',
      'SLAVE',
      'SPATE',
      'STALE',
      'STATE',
    ].sort();

    // No extra validWords -> must pull 2 unplayed distractors from Round 1 (SHALE/SKATE/SLAVE/SPATE/STATE)
    const res = filterOfficialWords(officialPool, guesses, 5, null, new Set(officialPool));
    expect(res.exactOfficialCount).toBe(1);
    expect(res.isPadded).toBe(true);
    expect(res.words).toHaveLength(3);
    expect(res.words).toContain('SLATE');
    expect(res.words).not.toContain('CRANE');
    expect(res.words).not.toContain('STALE');
    // BAKER did not match Round 1, whereas S_A_E words did (and share green S, A, E!)
    expect(res.words).not.toContain('BAKER');
    expect(res.words).toEqual([...res.words].sort());
  });

  it('produces deterministic results across repeated calls on the same board state', () => {
    const guesses = [checkGuess('CRANE', 'SLATE'), checkGuess('STALE', 'SLATE')];
    const officialPool = [
      'SHALE',
      'SKATE',
      'SLADE',
      'SLATE',
      'SLAVE',
      'SPATE',
      'STALE',
      'STATE',
      'SWALE',
    ].sort();

    const first = filterOfficialWords(officialPool, guesses, 5);
    const second = filterOfficialWords(officialPool, guesses, 5);
    const third = filterOfficialWords(officialPool, guesses, 5);

    expect(first.words).toEqual(second.words);
    expect(second.words).toEqual(third.words);
    expect(first.words).toHaveLength(3);
  });

  it('does NOT include non-official validWords when >= 3 official words already match', () => {
    const guesses = [checkGuess('CRANE', 'SLATE')];
    const officialPool = ['SHALE', 'SKATE', 'SLATE', 'SPATE', 'STALE'].sort();
    const validPool = new Set([...officialPool, 'SWALE', 'SYLPE', 'ZAPAE']);

    const res = filterOfficialWords(officialPool, guesses, 5, null, validPool);
    expect(res.isPadded).toBe(false);
    expect(res.exactOfficialCount).toBe(5);
    expect(res.words).toEqual(officialPool);
  });

  it('does NOT pad on Turn 0 (no guesses made yet)', () => {
    const tinyPool = ['CRANE', 'SLATE'];
    const res = filterOfficialWords(tinyPool, [], 5);
    expect(res.isPadded).toBe(false);
    expect(res.words).toEqual(['CRANE', 'SLATE']);
  });

  it('returns empty when 0 matches exist in both official and valid pools', () => {
    const guesses = [checkGuess('ZZZZZ', 'XXXXX')];
    const officialPool = ['ZZZZZ'];
    const res = filterOfficialWords(officialPool, guesses, 5, null, new Set(officialPool));
    expect(res.words).toEqual([]);
    expect(res.totalMatches).toBe(0);
    expect(res.isPadded).toBe(false);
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
