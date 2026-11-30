import { useCallback, useEffect, useMemo, useState } from "react";
import { TOAST_DURATION } from "../constants/ui";
import { useApp } from "../context/AppContext";
import { generateShareText } from "../lib/share";
import type { GuessResult } from "../types/game";

export interface UseShareResultOptions {
  date: string;
  guesses: GuessResult[][];
  maxAttempts: number;
  won: boolean;
  usedHint: boolean;
  gameMessage?: string;
  wordLength: number;
  hintRecord?: { index: number; letter: string; row?: number } | null;
  isAuthenticated?: boolean;
}

export function useShareResult({
  date,
  guesses,
  maxAttempts,
  won,
  usedHint,
  gameMessage = "",
  wordLength,
  hintRecord,
  isAuthenticated = false,
}: UseShareResultOptions) {
  const { triggerToast } = useApp();
  const [copied, setCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  // Ensure button state recovers on iOS if WebKit doesn't settle navigator.share() after app-switching
  useEffect(() => {
    if (!isSharing) return;
    const handleResume = () => {
      if (document.visibilityState === "visible") {
        setIsSharing(false);
      }
    };
    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);
    return () => {
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
    };
  }, [isSharing]);

  const shareText = useMemo(() => {
    return generateShareText({
      date,
      guesses,
      maxAttempts,
      won,
      usedHint,
      gameMessage,
      wordLength,
      isAuthenticated,
      hintRecord,
    });
  }, [
    date,
    guesses,
    maxAttempts,
    won,
    usedHint,
    gameMessage,
    wordLength,
    isAuthenticated,
    hintRecord,
  ]);

  const handleShare = useCallback(async () => {
    if (isSharing) return;
    setIsSharing(true);

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Variant - ${date}`,
          text: shareText,
        });
        triggerToast("Result shared successfully!", TOAST_DURATION.DEFAULT);
        setIsSharing(false);
        return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } catch (err: any) {
        if (err?.name === "AbortError") {
          setIsSharing(false);
          return;
        }
      }
    }

    // Fallback: Clipboard copy
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = shareText;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }

      setCopied(true);
      triggerToast("Result copied to clipboard! 📋", TOAST_DURATION.DEFAULT);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      triggerToast("Failed to copy results", TOAST_DURATION.DEFAULT);
    } finally {
      setIsSharing(false);
    }
  }, [date, isSharing, shareText, triggerToast]);

  return {
    copied,
    isSharing,
    shareText,
    handleShare,
  };
}
