import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import {
  clearPopularStartersMemoryCache,
  getCachedStartersSync,
  getInitialStartersSync,
} from '../services/popularStartersService';
import { PopularStartersNudge } from '../components/game/PopularStartersNudge';
import { supabase } from '../lib/supabaseClient';
import { gameReducer, initialState } from '../reducers/gameReducer';
import { challengeGameReducer, initialChallengeState } from '../reducers/challengeReducer';

vi.mock('../lib/supabaseClient', () => ({
  supabase: {
    functions: {
      invoke: vi.fn(),
    },
  },
}));

describe('popularStartersService, PopularStartersNudge & SET_CURRENT_GUESS reducer', () => {
  beforeEach(() => {
    localStorage.clear();
    clearPopularStartersMemoryCache();
    vi.clearAllMocks();
  });

  it('returns null from getCachedStartersSync on cache miss and curated fallbacks from getInitialStartersSync', () => {
    expect(getCachedStartersSync(5, '2026-12-21')).toBeNull();

    const five = getInitialStartersSync(5, '2026-12-21');
    expect(five).toHaveLength(3);
    five.forEach((w) => expect(w).toMatch(/^[A-Z]{5}$/));

    const seven = getInitialStartersSync(7, '2026-12-21');
    expect(seven).toHaveLength(3);
    seven.forEach((w) => expect(w).toMatch(/^[A-Z]{7}$/));
  });

  it('hydrates synchronously from localStorage cache when present', () => {
    localStorage.setItem(
      'variant_popular_starters_v1_2026-12-21_5',
      JSON.stringify(['AUDIO', 'ADIEU', 'CRANE']),
    );
    expect(getCachedStartersSync(5, '2026-12-21')).toEqual(['AUDIO', 'ADIEU', 'CRANE']);
    expect(getInitialStartersSync(5, '2026-12-21')).toEqual(['AUDIO', 'ADIEU', 'CRANE']);
  });

  it('shows pulsing skeletons instead of hardcoded fallback while fetching, then displays DB words & caches locally', async () => {
    let resolveInvoke!: (val: { data: { data: string[] }; error: null }) => void;
    vi.mocked(supabase.functions.invoke).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveInvoke = resolve as typeof resolveInvoke;
        }),
    );

    render(
      <PopularStartersNudge
        wordLength={5}
        date="2026-12-21"
        visible={true}
        onSelectStarter={vi.fn()}
      />,
    );

    // Must pulse while loading — zero hardcoded fallback flash!
    expect(screen.getAllByTestId('starter-loading-pill')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /^[A-Z]{5}$/ })).toBeNull();

    resolveInvoke({ data: { data: ['STARE', 'CRANE', 'AUDIO'] }, error: null });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'STARE' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'CRANE' })).toBeTruthy();
      expect(screen.getByRole('button', { name: 'AUDIO' })).toBeTruthy();
    });

    expect(screen.queryAllByTestId('starter-loading-pill')).toHaveLength(0);
    expect(
      JSON.parse(localStorage.getItem('variant_popular_starters_v1_2026-12-21_5')!),
    ).toEqual(['STARE', 'CRANE', 'AUDIO']);
  });

  it('shows local fallback only after DB fetch fails', async () => {
    vi.mocked(supabase.functions.invoke).mockRejectedValue(new Error('offline'));

    render(
      <PopularStartersNudge
        wordLength={5}
        date="2026-12-21"
        visible={true}
        onSelectStarter={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /^[A-Z]{5}$/ })).toHaveLength(3);
    });
    expect(screen.queryAllByTestId('starter-loading-pill')).toHaveLength(0);
    // Offline fallback should not permanently overwrite localStorage for the day
    expect(localStorage.getItem('variant_popular_starters_v1_2026-12-21_5')).toBeNull();
  });

  it('renders immediately from localStorage cache with zero loading pulse or network request', () => {
    localStorage.setItem(
      'variant_popular_starters_v1_2026-12-21_5',
      JSON.stringify(['CRANE', 'SLATE', 'AUDIO']),
    );

    render(
      <PopularStartersNudge
        wordLength={5}
        date="2026-12-21"
        visible={true}
        onSelectStarter={vi.fn()}
      />,
    );

    expect(screen.queryAllByTestId('starter-loading-pill')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'CRANE' })).toBeTruthy();
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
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
