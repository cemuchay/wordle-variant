import { describe, it, expect, beforeEach } from 'vitest';
import {
  clearPopularStartersMemoryCache,
  getInitialStartersSync,
} from '../services/popularStartersService';
import { gameReducer, initialState } from '../reducers/gameReducer';
import { challengeGameReducer, initialChallengeState } from '../reducers/challengeReducer';

describe('popularStartersService & SET_CURRENT_GUESS reducer', () => {
  beforeEach(() => {
    localStorage.clear();
    clearPopularStartersMemoryCache();
  });

  it('returns 3 curated fallback starters synchronously matching exact wordLength', () => {
    const five = getInitialStartersSync(5, '2026-12-19');
    expect(five).toHaveLength(3);
    five.forEach((w) => expect(w).toMatch(/^[A-Z]{5}$/));

    const seven = getInitialStartersSync(7, '2026-12-19');
    expect(seven).toHaveLength(3);
    seven.forEach((w) => expect(w).toMatch(/^[A-Z]{7}$/));
  });

  it('hydrates synchronously from localStorage cache when present', () => {
    localStorage.setItem(
      'variant_popular_starters_v1_2026-12-19_5',
      JSON.stringify(['AUDIO', 'ADIEU', 'CRANE']),
    );
    const cached = getInitialStartersSync(5, '2026-12-19');
    expect(cached).toEqual(['AUDIO', 'ADIEU', 'CRANE']);
  });

  it('fills currentGuess cleanly in gameReducer via SET_CURRENT_GUESS', () => {
    const next = gameReducer(initialState, {
      type: 'SET_CURRENT_GUESS',
      word: 'slate',
      maxLength: 5,
    });
    expect(next.currentGuess).toBe('SLATE');
    expect(next.cursorIndex).toBe(5);
    expect(next.editIndex).toBeNull();
  });

  it('fills currentGuess cleanly in challengeGameReducer via SET_CURRENT_GUESS', () => {
    const next = challengeGameReducer(initialChallengeState, {
      type: 'SET_CURRENT_GUESS',
      word: 'trades',
      wordLength: 6,
    });
    expect(next.currentGuess).toBe('TRADES');
    expect(next.cursorIndex).toBe(6);
    expect(next.editIndex).toBeNull();
  });
});
