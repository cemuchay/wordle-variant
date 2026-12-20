import { useCallback, useEffect, useRef, useState } from 'react';

const IDLE_GLOW_MS = 25_000;

interface UseStuckDetectorOptions {
  guessesCount: number;
  currentGuess: string;
  isGameOver: boolean;
  isShake?: boolean;
  enabled?: boolean;
}

/**
 * Lightweight stuck detector using a single resettable setTimeout (zero intervals).
 * Stays calm on Turns 0-1 and softly signals when a player is likely stuck:
 * - Turn 2+ after 25s idle without submitting
 * - Turn 4+ (late-game pressure)
 * - 2+ consecutive invalid ("Not in word list") shakes
 */
export function useStuckDetector({
  guessesCount,
  currentGuess,
  isGameOver,
  isShake = false,
  enabled = true,
}: UseStuckDetectorOptions) {
  const [idleTriggered, setIdleTriggered] = useState(false);
  const [invalidStreak, setInvalidStreak] = useState(0);
  const [dismissedForTurn, setDismissedForTurn] = useState<number | null>(null);
  const prevShakeRef = useRef(false);

  // Reset per-turn triggers when guess count changes
  useEffect(() => {
    setIdleTriggered(false);
    setInvalidStreak(0);
    setDismissedForTurn(null);
  }, [guessesCount]);

  // Count rising edges of isShake as consecutive invalid word attempts
  useEffect(() => {
    if (isShake && !prevShakeRef.current && !isGameOver && enabled) {
      setInvalidStreak((prev) => prev + 1);
    }
    prevShakeRef.current = Boolean(isShake);
  }, [isShake, isGameOver, enabled]);

  // Single idle timer on Turn 2-3 (Turn 4+ glows immediately without needing a timer)
  useEffect(() => {
    if (!enabled || isGameOver || guessesCount < 2 || guessesCount >= 4 || dismissedForTurn === guessesCount) {
      return;
    }

    setIdleTriggered(false);
    const timer = setTimeout(() => {
      setIdleTriggered(true);
    }, IDLE_GLOW_MS);

    return () => clearTimeout(timer);
  }, [enabled, isGameOver, guessesCount, currentGuess, dismissedForTurn]);

  const dismissGlow = useCallback(() => {
    setIdleTriggered(false);
    setInvalidStreak(0);
    setDismissedForTurn(guessesCount);
  }, [guessesCount]);

  const shouldGlowLookup =
    enabled &&
    !isGameOver &&
    dismissedForTurn !== guessesCount &&
    (guessesCount >= 4 || (guessesCount >= 2 && idleTriggered) || invalidStreak >= 2);

  return {
    shouldGlowLookup,
    dismissGlow,
  };
}
