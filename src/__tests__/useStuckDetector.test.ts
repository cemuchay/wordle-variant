import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useStuckDetector } from '../hooks/useStuckDetector';

describe('useStuckDetector', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('stays calm on Turns 0 and 1 even after prolonged idle', () => {
    const { result } = renderHook(() =>
      useStuckDetector({ guessesCount: 1, currentGuess: '', isGameOver: false }),
    );
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current.shouldGlowLookup).toBe(false);
  });

  it('glows on Turn 2 after 25s idle and resets when typing', () => {
    const { result, rerender } = renderHook(
      ({ guess }: { guess: string }) =>
        useStuckDetector({ guessesCount: 2, currentGuess: guess, isGameOver: false }),
      { initialProps: { guess: '' } },
    );

    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(result.current.shouldGlowLookup).toBe(false);

    // Typing resets the single timer
    rerender({ guess: 'A' });
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(result.current.shouldGlowLookup).toBe(false);

    act(() => {
      vi.advanceTimersByTime(5_500);
    });
    expect(result.current.shouldGlowLookup).toBe(true);

    // Dismissing hides glow for this turn
    act(() => {
      result.current.dismissGlow();
    });
    expect(result.current.shouldGlowLookup).toBe(false);
  });

  it('glows immediately on Turn 4+', () => {
    const { result } = renderHook(() =>
      useStuckDetector({ guessesCount: 4, currentGuess: '', isGameOver: false }),
    );
    expect(result.current.shouldGlowLookup).toBe(true);
  });

  it('glows after 2 consecutive invalid word shakes', () => {
    const { result, rerender } = renderHook(
      ({ shake }: { shake: boolean }) =>
        useStuckDetector({
          guessesCount: 0,
          currentGuess: 'ZZZZZ',
          isGameOver: false,
          isShake: shake,
        }),
      { initialProps: { shake: false } },
    );

    rerender({ shake: true });
    expect(result.current.shouldGlowLookup).toBe(false);

    rerender({ shake: false });
    rerender({ shake: true });
    expect(result.current.shouldGlowLookup).toBe(true);
  });

  it('never glows when game is over or disabled', () => {
    const { result } = renderHook(() =>
      useStuckDetector({ guessesCount: 5, currentGuess: '', isGameOver: true }),
    );
    expect(result.current.shouldGlowLookup).toBe(false);
  });
});
