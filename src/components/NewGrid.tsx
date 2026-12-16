/* eslint-disable @typescript-eslint/no-explicit-any */
import { Check, ChevronRight, HelpCircle, Lightbulb, Loader2, Maximize2, Minimize2, RotateCcw, Search, Share2, X } from 'lucide-react';
import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { LAYOUT } from '../constants/game';
import { ANIMATION_DURATION } from '../constants/ui';
import { useApp } from '../context/AppContext';
import { useIsResponsive } from '../hooks/useResponsive';
import { generateShareText } from '../lib/share';
import { prefetchPreviousWords } from '../services/previousWordsService';
import { useAppStore } from '../store/useAppStore';
import type { GuessResult } from '../types/game';
import returnAnimationTime, { SLOW_TILE_REVEAL_MS } from '../utils/returnAnimationTime';
import { StreakCounter } from './StreakCounter';

interface CellProps {
  letter: string;
  status?: 'correct' | 'present' | 'absent' | 'default' | 'empty';
  isRevealing?: boolean;
  revealIndex?: number;
  isShake?: boolean;
  isPop?: boolean;
  isHinted?: boolean;
  isWinner?: boolean;
  isSaving?: boolean;
  compact?: boolean;
  gameplayType?: 'regular' | 'challenge';
  wordLength: number;
  isCursor?: boolean;
  isEditMode?: boolean;
  cellSizePx?: number | null;
}

const Cell = memo(({
  letter,
  status,
  isRevealing,
  revealIndex = 0,
  isShake,
  isPop,
  isHinted,
  isWinner,
  wordLength,
  isCursor,
  isEditMode,
  cellSizePx
}: CellProps) => {
  const tileClass = `
    flex items-center justify-center 
    font-bold uppercase transition-colors duration-300
    border-2 text-white ${wordLength > 5 ? "rounded-md" : ""}
  `;

  let statusClass = 'border-gray-800';
  let animationClass = '';

  if (status === 'correct') statusClass = 'bg-correct border-correct';
  else if (status === 'present') statusClass = 'bg-present border-present';
  else if (status === 'absent') statusClass = 'bg-absent border-absent';
  else if (letter) statusClass = 'border-gray-500';
  if (isCursor && wordLength > 5) statusClass += ' ring-2 ring-blue-400 border-blue-400';
  if (isEditMode && wordLength > 5) statusClass += ' ring-2 ring-yellow-400 border-yellow-400 bg-yellow-400/10';

  const tileRevealStyle = useAppStore((s) => s.preferences.tileRevealStyle || 'normal');

  if (isRevealing && tileRevealStyle !== 'instant') {
    if (tileRevealStyle === 'slow') {
      if (status === 'correct') animationClass = 'animate-reveal-slow-correct';
      else if (status === 'present') animationClass = 'animate-reveal-slow-present';
      else if (status === 'absent') animationClass = 'animate-reveal-slow-absent';
    } else {
      if (status === 'correct') animationClass = 'animate-reveal-correct';
      else if (status === 'present') animationClass = 'animate-reveal-present';
      else if (status === 'absent') animationClass = 'animate-reveal-absent';
    }
  } else if (isWinner) {
    animationClass = 'animate-bounce-up-down';
  } else if (isShake) {
    animationClass = 'animate-shake';
  } else if (isPop) {
    animationClass = 'animate-pop';
  } else if (isHinted) {
    animationClass = 'animate-pulse text-yellow-500/50 border-yellow-600/50';
  }

  const finalSize = cellSizePx || 48;
  const perTileDelay = tileRevealStyle === 'slow' ? SLOW_TILE_REVEAL_MS : ANIMATION_DURATION.TILE_REVEAL;

  const style: React.CSSProperties = {
    width: `${finalSize}px`,
    height: `${finalSize}px`,
    fontSize: `${finalSize * 0.45}px`,
    ...(isRevealing && tileRevealStyle !== 'instant' ? {
      animationDelay: `${revealIndex * perTileDelay}ms`,
      animationFillMode: 'both'
    } : {})
  };

  return (
    <div className={`${tileClass} ${statusClass} ${animationClass}`} style={style}>
      {letter}
    </div>
  );
});

Cell.displayName = 'Cell';

interface NewGridProps {
  wordLength: number;
  maxAttempts: number;
  guesses: GuessResult[][];
  currentGuess: string;
  hintRecord?: { index: number; letter: string } | null;
  isChallengeMode?: boolean;
  isShake?: boolean;
  compact?: boolean;
  gameplayType?: 'regular' | 'challenge' | 'archive' | 'guest';
  cursorIndex?: number;
  editIndex?: number | null;
  onSetCursor?: (index: number) => void;
  onSetEditIndex?: (index: number | null) => void;
  maxGridWidth?: number | null;
  maxGridHeight?: number | null;
  onToggleRules?: () => void;
  showRules?: boolean;
  onOpenPreviousWords?: () => void;
  onOpenArchive?: () => void;
  onOpenGuestGame?: () => void;
  onOpenDailyEvent?: () => void;
  onHint?: () => void;
  usedHint?: boolean;
  canShowHint?: boolean;
  isHintLocked?: boolean;
  gameMessage?: string;
  isBoardCollapsed?: boolean;
  onToggleBoardCollapse?: () => void;
  onClearRow?: () => void;
}

const LONG_PRESS_MS = 500;

export const NewGrid: React.FC<NewGridProps> = memo(({
  wordLength,
  maxAttempts,
  guesses,
  currentGuess,
  hintRecord,
  isChallengeMode,
  isShake,
  compact,
  gameplayType,
  cursorIndex,
  editIndex,
  onSetCursor,
  onSetEditIndex,
  maxGridWidth,
  maxGridHeight,
  onToggleRules,
  showRules,
  onOpenPreviousWords,
  onOpenArchive,
  onOpenGuestGame,
  onOpenDailyEvent,
  onHint,
  usedHint,
  canShowHint,
  isHintLocked,
  gameMessage,
  isBoardCollapsed = false,
  onToggleBoardCollapse,
  onClearRow,
}) => {
  const { isDesktop } = useIsResponsive();
  const { stats, triggerToast, date, profile } = useApp();

  const setPreviousWordsOpen = useAppStore((s) => s.setPreviousWordsOpen);
  const isChallenge = gameplayType === 'challenge' || isChallengeMode;
  const isArchiveOrGuest = gameplayType === 'archive' || gameplayType === 'guest';
  const canShowPreviousWordsSearch = !isChallenge && !isArchiveOrGuest;

  const isWonInitial = guesses.some(g => g.length === wordLength && g.every(res => res.status === 'correct'));
  const isLostInitial = !isWonInitial && guesses.length === maxAttempts;
  const isGameOverInitial = isWonInitial || isLostInitial;
  const shouldHideNavButtons = isChallenge || isArchiveOrGuest || isGameOverInitial;

  const handleOpenPreviousWords = useCallback(() => {
    if (onOpenPreviousWords) {
      onOpenPreviousWords();
    } else {
      setPreviousWordsOpen(true);
    }
  }, [onOpenPreviousWords, setPreviousWordsOpen]);

  const handlePrefetchPreviousWords = useCallback(() => {
    void import('./tools/PreviousWordsModal');
    prefetchPreviousWords(!!profile, date);
  }, [profile, date]);

  const displayedRowCount = (isGameOverInitial && isBoardCollapsed)
    ? Math.max(1, guesses.length)
    : maxAttempts;

  let cellSizePx: number | null = null;
  if (maxGridWidth && maxGridHeight) {
    const gapSize = compact ? 4 : 6;
    const padding = compact ? LAYOUT.GRID_PADDING_COMPACT : LAYOUT.GRID_PADDING;
    const extraWidth = maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD ? LAYOUT.GRID_EXTRA_WIDTH : 0;
    const showTopBar = !shouldHideNavButtons || (!isGameOverInitial && !!onClearRow);
    const topButtonsHeight = showTopBar ? 36 : 0;

    const usableWidth = Math.max(180, maxGridWidth - padding - extraWidth);
    const cellWidthLimit = Math.max(32, (usableWidth - (wordLength - 1) * gapSize) / wordLength);

    if (maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD) {
      cellSizePx = Math.floor(cellWidthLimit);
    } else {
      const usableHeight = Math.max(180, maxGridHeight - padding - topButtonsHeight);
      const cellHeightLimit = Math.max(32, (usableHeight - (displayedRowCount - 1) * gapSize) / displayedRowCount);
      // Provide generous sizing while bounding to standard maximum
      const maxTileBound = isDesktop ? 62 : 54;
      cellSizePx = Math.floor(Math.max(28, Math.min(cellWidthLimit, cellHeightLimit, maxTileBound)));
    }

    // On desktop in challenge mode, apply resize scale
    if (isDesktop && isChallenge) {
      const resizeScale = maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD ? 0.35 : LAYOUT.GRID_RESIZE_SCALE;
      cellSizePx = Math.floor(cellSizePx * resizeScale);
    }
  } else {
    // Fallback default cellSize if container dimensions haven't fired yet
    cellSizePx = isDesktop ? 58 : 50;
  }

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlePointerDown = useCallback((i: number) => {
    if (wordLength <= 5) return;
    longPressTimerRef.current = setTimeout(() => {
      onSetEditIndex?.(i);
      longPressTimerRef.current = null;
    }, LONG_PRESS_MS);
  }, [wordLength, onSetEditIndex]);

  const handlePointerUp = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
  }, []);

  const lastClickRef = useRef<{ time: number; index: number } | null>(null);
  const handleCellClick = useCallback((i: number) => {
    const now = Date.now();
    const prev = lastClickRef.current;
    if (wordLength > 5 && prev && prev.index === i && now - prev.time < 300) {
      onSetEditIndex?.(i);
      lastClickRef.current = null;
      return;
    }
    lastClickRef.current = { time: now, index: i };
    onSetCursor?.(i);
  }, [wordLength, onSetCursor, onSetEditIndex]);

  const [revealedRowsCount, setRevealedRowsCount] = useState(guesses.length);

  useEffect(() => {
    if (guesses.length > revealedRowsCount) {
      const timer = setTimeout(() => {
        setRevealedRowsCount(guesses.length);
      }, returnAnimationTime(wordLength));
      return () => clearTimeout(timer);
    } else if (guesses.length < revealedRowsCount) {
      setRevealedRowsCount(guesses.length);
    }
  }, [guesses.length, revealedRowsCount, wordLength]);

  const isCurrentRevealing = guesses.length > revealedRowsCount;
  const revealingRowIndex = isCurrentRevealing ? guesses.length - 1 : null;
  const attemptsCount = guesses.length;
  const isOneAttemptLeft = attemptsCount === maxAttempts - 1 && revealingRowIndex === null;
  const isWon = guesses.some(g => g.length === wordLength && g.every(res => res.status === 'correct'));
  const isLost = !isWon && attemptsCount === maxAttempts && revealingRowIndex === null;
  const isGameOver = isWon || isLost;
  const empties = (isGameOver && isBoardCollapsed)
    ? 0
    : Math.max(0, maxAttempts - guesses.length - (!isGameOver && revealingRowIndex === null ? 1 : 0));

  // Quick Nav Carousel State (infinite swipe, 3 items per slide)
  const [navSlideIndex, setNavSlideIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  const lastGuess = guesses[guesses.length - 1];
  let hasRepeatedLetters = false;
  if (lastGuess) {
    const charCounts: Record<string, number> = {};
    for (const res of lastGuess) {
      if (res.letter) {
        const char = res.letter.toUpperCase();
        charCounts[char] = (charCounts[char] || 0) + 1;
        if (charCounts[char] >= 3) {
          hasRepeatedLetters = true;
          break;
        }
      }
    }
  }

  const [mascotData, setMascotData] = useState<{ expression: import('../wordup/shared/WordUpMascot').MascotExpression; label: string } | null>(null);

  useEffect(() => {
    const delay = isCurrentRevealing ? returnAnimationTime(wordLength) : 0;
    let expression: import('../wordup/shared/WordUpMascot').MascotExpression = 'idle';
    let label = 'Looking good!';

    if (isWon) {
      expression = 'happy';
      label = 'Splendid job!';
    } else if (isLost) {
      expression = 'sad';
      label = 'Aww, maybe next time!';
    } else if (isOneAttemptLeft) {
      expression = 'worried';
      label = 'Only 1 guess left!';
    } else if (hasRepeatedLetters) {
      expression = 'thinking';
      label = 'Interesting choice...';
    } else if (attemptsCount > 0) {
      const labels = ['Thinking...', 'Let us see...', 'Keep going!'];
      const idx = (attemptsCount - 1) % labels.length;
      expression = 'thinking';
      label = labels[idx];
    }

    const timer = setTimeout(() => {
      setMascotData({ expression, label });
    }, delay);

    return () => clearTimeout(timer);
  }, [isWon, isLost, isOneAttemptLeft, hasRepeatedLetters, attemptsCount, isCurrentRevealing, wordLength]);

  useEffect(() => {
    if (mascotData) {
      window.dispatchEvent(new CustomEvent('mascot-changed', {
        detail: { expression: mascotData.expression, label: mascotData.label }
      }));
    }
    return () => {
      window.dispatchEvent(new CustomEvent('mascot-changed', {
        detail: null
      }));
    };
  }, [mascotData]);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const currentRowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD) {
      if (isLost && scrollContainerRef.current) {
        const delay = isCurrentRevealing ? returnAnimationTime(wordLength) : 0;
        const timer = setTimeout(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({
              top: scrollContainerRef.current.scrollHeight,
              behavior: 'smooth'
            });
          }
        }, delay);
        return () => clearTimeout(timer);
      } else if (currentRowRef.current && scrollContainerRef.current) {
        const container = scrollContainerRef.current;
        const targetRow = currentRowRef.current;
        const targetTop = targetRow.offsetTop;
        const containerHeight = container.clientHeight;
        const rowHeight = targetRow.clientHeight;

        container.scrollTo({
          top: targetTop - (containerHeight / 2) + (rowHeight / 2),
          behavior: 'smooth'
        });
      }
    }
  }, [guesses.length, currentGuess.length, maxAttempts, isWon, isLost, isCurrentRevealing, wordLength]);

  const rowGapClass = compact ? 'gap-1 sm:gap-1.5' : 'gap-1.5 sm:gap-2';
  const [showEditHelp, setShowEditHelp] = useState(false);
  const [isShareCopied, setIsShareCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const handleShareResults = useCallback(async () => {
    if (isSharing) return;
    setIsSharing(true);
    try {
      const text = generateShareText({
        date: date || new Date().toISOString().split('T')[0],
        guesses,
        maxAttempts,
        won: isWon,
        usedHint: usedHint ?? false,
        hintRecord: hintRecord || null,
        gameMessage: gameMessage ?? '',
        wordLength,
        isAuthenticated: !!profile,
      });

      if (navigator.share) {
        try {
          await navigator.share({ text });
          triggerToast?.('Shared results!');
          return;
        } catch {
          /* Fallback to clipboard if native share cancelled */
        }
      }

      await navigator.clipboard.writeText(text);
      setIsShareCopied(true);
      triggerToast?.('Results copied to clipboard!');
      setTimeout(() => setIsShareCopied(false), 2500);
    } catch (err) {
      console.error('Failed to share results:', err);
      triggerToast?.('Failed to copy results');
    } finally {
      setIsSharing(false);
    }
  }, [date, guesses, maxAttempts, isWon, usedHint, gameMessage, wordLength, profile, isSharing, triggerToast]);

  return (
    <div className={`relative mx-auto w-fit select-none shrink-0 `}>
      {/* Challenge / Minimal Top Bar for Clear Row (When main nav bar is hidden but game is active) */}
      {shouldHideNavButtons && !isGameOver && onClearRow && (
        <div className="flex items-center justify-center mb-2 w-full shrink-0 px-0.5 py-0.5">
          <button
            onClick={onClearRow}
            disabled={!currentGuess || currentGuess.length === 0}
            className={`shrink-0 px-2.5 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95 ${!currentGuess || currentGuess.length === 0
              ? 'bg-white/5 text-gray-500 border border-white/5 opacity-40 cursor-not-allowed pointer-events-none'
              : 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-rose-200 border border-rose-500/30'
              }`}
            title="Clear current typed guess row"
          >
            <RotateCcw size={11} className={!currentGuess || currentGuess.length === 0 ? "text-gray-500" : "text-rose-400"} />
            <span>clear row</span>
          </button>
        </div>
      )}

      {/* Top Lightweight Quick Nav Buttons (Hidden in challenge/archive/guest modes) */}
      {!shouldHideNavButtons && (() => {
        // Collect active nav button elements
        const navItems: React.ReactNode[] = [];

        if (!isGameOver && canShowHint && onHint) {
          const isTooEarly = guesses.length < 2;
          const isLocked = isHintLocked ?? isTooEarly;
          const isUnavailable = isLocked || !!usedHint;

          const getHintTooltip = () => {
            if (usedHint) return "Hint Used";
            if (isTooEarly) return "Unlock hint by guessing 2+ words";
            if (isLocked) return "Hint Unavailable: Only one letter remains or max attempts reached";
            return "Get Hint";
          };

          navItems.push(
            <button
              key="btn-hint"
              onClick={onHint}
              disabled={isUnavailable}
              className={`shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg transition-all flex items-center justify-center gap-1 shadow-xs relative ${isUnavailable
                ? 'bg-black/80 text-gray-500 border border-gray-800 opacity-50 cursor-not-allowed pointer-events-none'
                : 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30 border border-yellow-500/40 cursor-pointer active:scale-95 animate-pulse'
                }`}
              title={getHintTooltip()}
            >
              <Lightbulb size={12} className={isUnavailable ? "text-gray-600" : "text-yellow-400 fill-yellow-400/20"} />
              <span className="truncate">{usedHint ? "hint used" : isLocked ? "hint 🔒" : "get hint"}</span>
              {isLocked && !usedHint && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-[80%] h-[1.5px] bg-red-600/60 rotate-45" />
                </div>
              )}
            </button>
          );
        }

        if (!isGameOver && onClearRow) {
          navItems.push(
            <button
              key="btn-clear"
              onClick={onClearRow}
              disabled={!currentGuess || currentGuess.length === 0}
              className={`shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg transition-all flex items-center justify-center gap-1 shadow-xs cursor-pointer active:scale-95 ${!currentGuess || currentGuess.length === 0
                ? 'bg-white/5 text-gray-500 border border-white/5 opacity-40 cursor-not-allowed pointer-events-none'
                : 'bg-rose-500/15 hover:bg-rose-500/25 text-white'
                }`}
              title="Clear current typed guess row"
            >
              <RotateCcw size={11} className={!currentGuess || currentGuess.length === 0 ? "text-gray-500" : "text-rose-400"} />
              <span className="truncate">clear row</span>
            </button>
          );
        }

        navItems.push(
          <div key="item-streak" className="w-full flex justify-center">
            <StreakCounter
              size="small"
              currentStreak={stats?.currentStreak ?? 0}
              maxStreak={stats?.maxStreak ?? 0}
            />
          </div>
        );

        if (isGameOver && onToggleBoardCollapse) {
          navItems.push(
            <button
              key="btn-collapse"
              onClick={onToggleBoardCollapse}
              className="shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg bg-white/10 hover:bg-white/20 text-white/90 border border-white/20 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-xs"
              title={isBoardCollapsed ? "View Full Board (6 rows)" : "Collapse Completed Board"}
            >
              {isBoardCollapsed ? (
                <>
                  <Maximize2 size={12} className="text-white shrink-0" />
                  <span className="truncate">full board</span>
                </>
              ) : (
                <>
                  <Minimize2 size={12} className="text-white shrink-0" />
                  <span className="truncate">compact</span>
                </>
              )}
            </button>
          );
        }

        if (isGameOver) {
          navItems.push(
            <button
              key="btn-share"
              onClick={handleShareResults}
              disabled={isSharing}
              className="shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 hover:text-emerald-200 border border-emerald-500/30 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-xs disabled:opacity-50"
              title="Share game results"
            >
              {isSharing ? (
                <>
                  <Loader2 size={12} className="animate-spin text-emerald-400 shrink-0" />
                  <span className="truncate">sharing...</span>
                </>
              ) : isShareCopied ? (
                <>
                  <Check size={12} className="text-emerald-400 shrink-0" />
                  <span className="truncate">copied!</span>
                </>
              ) : (
                <>
                  <Share2 size={12} className="text-emerald-400 shrink-0" />
                  <span className="truncate">share</span>
                </>
              )}
            </button>
          );
        }

        navItems.push(
          <button
            key="btn-archive"
            onClick={() => {
              if (onOpenArchive) {
                onOpenArchive();
              } else {
                window.dispatchEvent(new CustomEvent('open-free-play', { detail: { mode: 'archive' } }));
              }
            }}
            className="shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-white border border-indigo-500/25 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-xs"
            title="Variant Archive"
          >
            <span className="truncate">archive</span>
            <ChevronRight size={13} className="opacity-80 shrink-0" />
          </button>
        );

        navItems.push(
          <button
            key="btn-event"
            onClick={() => {
              if (onOpenDailyEvent) {
                onOpenDailyEvent();
              } else {
                window.dispatchEvent(new CustomEvent('open-challenges'));
              }
            }}
            className="shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-white border border-emerald-500/25 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-xs"
            title="Daily Event / Bot Event"
          >
            <span className="truncate">daily event</span>
            <ChevronRight size={13} className="opacity-80 shrink-0" />
          </button>
        );

        navItems.push(
          <button
            key="btn-archive"
            onClick={() => {
              if (onOpenGuestGame) {
                onOpenGuestGame();
              } else {
                window.dispatchEvent(new CustomEvent('open-free-play', { detail: { mode: 'guest' } }));
              }
            }}
            className="shrink-0 w-full px-2 py-1 text-[11px] sm:text-xs font-bold tracking-wide rounded-lg bg-pink-500/10 hover:bg-pink-500/20 text-white border border-pink-500/25 transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-xs"
            title="guest game"

          >
            <span className="truncate">guest game</span>
            <ChevronRight size={13} className="opacity-80 shrink-0" />
          </button>
        );


        // Group into slides of 3 items each
        const itemsPerSlide = 3;
        const totalSlides = Math.max(1, Math.ceil(navItems.length / itemsPerSlide));
        const activeSlide = ((navSlideIndex % totalSlides) + totalSlides) % totalSlides;

        const handleTouchStart = (e: React.TouchEvent) => {
          touchStartXRef.current = e.touches[0].clientX;
          touchEndXRef.current = null;
        };

        const handleTouchMove = (e: React.TouchEvent) => {
          touchEndXRef.current = e.touches[0].clientX;
        };

        const handleTouchEnd = () => {
          if (touchStartXRef.current !== null && touchEndXRef.current !== null) {
            const diff = touchStartXRef.current - touchEndXRef.current;
            if (Math.abs(diff) > 35) {
              if (diff > 0) {
                // Swipe left -> next slide (infinite loop)
                setNavSlideIndex((prev) => (prev + 1) % totalSlides);
              } else {
                // Swipe right -> prev slide (infinite loop)
                setNavSlideIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
              }
            }
          }
          touchStartXRef.current = null;
          touchEndXRef.current = null;
        };

        const currentSlideItems = navItems.slice(
          activeSlide * itemsPerSlide,
          activeSlide * itemsPerSlide + itemsPerSlide
        );

        return (
          <div className="w-full max-w-[90vw] sm:max-w-md mx-auto mb-2.5 select-none flex flex-col items-center">
            {/* Carousel Container */}
            <div
              className="w-full overflow-hidden touch-pan-y flex justify-center"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className={`items-center min-h-[34px] px-1 py-0.5 w-full ${currentSlideItems.length === 3
                  ? 'grid grid-cols-3 gap-1.5 sm:gap-2'
                  : 'flex justify-center gap-1.5 sm:gap-2'
                  }`}
              >
                {currentSlideItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-center min-w-0 ${currentSlideItems.length === 3
                      ? 'w-full'
                      : currentSlideItems.length === 2
                        ? 'w-1/2 max-w-[140px]'
                        : 'w-full max-w-[150px]'
                      }`}
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {/* Carousel Dot Indicators (When more than 1 slide) */}
            {totalSlides > 1 && (
              <div className="flex items-center justify-center gap-1.5 mt-1">
                {Array.from({ length: totalSlides }).map((_, sIdx) => (
                  <button
                    key={sIdx}
                    onClick={() => setNavSlideIndex(sIdx)}
                    className={`transition-all rounded-full cursor-pointer ${sIdx === activeSlide
                      ? 'w-3.5 h-1 bg-amber-400'
                      : 'w-1.5 h-1 bg-white/20 hover:bg-white/40'
                      }`}
                    title={`Slide ${sIdx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })()}


      {/*Right Side Rules & Quick Tools */}
      {(onToggleRules || wordLength > 5 || canShowPreviousWordsSearch) && (
        <div className="absolute top-12 right-2 flex items-center gap-2 md:left-full md:ml-3 md:top-2 md:flex-col md:right-auto z-30 shrink-0">
          {canShowPreviousWordsSearch && (
            <button
              type="button"
              onClick={handleOpenPreviousWords}
              onPointerEnter={handlePrefetchPreviousWords}
              onTouchStart={handlePrefetchPreviousWords}
              className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center rounded-xl bg-white/10 text-white/60 hover:bg-white/20 hover:text-white active:scale-95 transition-all cursor-pointer"
              title="Search Previous Words"
              aria-label="Search Previous Words"
            >
              <Search size={13} className="sm:w-[15px] sm:h-[15px]" />
            </button>
          )}
          {onToggleRules && (
            <div className="relative">
              <button
                onClick={onToggleRules}
                className="w-3.5 h-3.5 sm:w-7 sm:h-7 flex items-center justify-center rounded-xl bg-white/10 text-white/50 hover:bg-white/20 hover:text-white/80 transition-all cursor-pointer"
                title="Quick rules"
              >
                <HelpCircle size={15} />
              </button>
              {showRules && (
                <>
                  <div className="fixed inset-0 z-[9998] bg-black/50" onClick={onToggleRules} />
                  <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] w-64 max-w-[90vw] bg-gray-900/95 backdrop-blur-md border border-white/10 p-3.5 rounded-2xl shadow-2xl text-left animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[9px] font-black uppercase tracking-wider text-correct">Quick Rules</span>
                      <button onClick={onToggleRules} className="text-gray-500 hover:text-white p-0.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer">
                        <X size={14} />
                      </button>
                    </div>
                    <p className="text-[9px] text-gray-400 uppercase font-black tracking-wide mb-2 leading-relaxed">
                      Guess the word in {maxAttempts} tries. Colors show status:
                    </p>
                    <ul className="text-[9px] text-gray-300 space-y-1 font-black uppercase tracking-wide">
                      <li className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-correct shrink-0 border border-white/10" />
                        <span>Correct Spot</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-present shrink-0 border border-white/10" />
                        <span>Wrong Spot</span>
                      </li>
                      <li className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-absent shrink-0 border border-white/10" />
                        <span>Not In Word</span>
                      </li>
                    </ul>
                  </div>
                </>
              )}
            </div>
          )}

          {wordLength > 5 && (
            <div className="relative">
              <button
                onClick={() => setShowEditHelp(!showEditHelp)}
                className="w-5 h-5 sm:w-7 sm:h-7 flex items-center justify-center rounded-xl bg-white/10 text-white/50 hover:bg-white/20 hover:text-white/80 text-xs font-bold transition-all cursor-pointer"
                title="Edit controls help"
              >
                ?
              </button>
              {showEditHelp && (
                <>
                  <div className="fixed inset-0 z-[9998] bg-black/50" onClick={() => setShowEditHelp(false)} />
                  <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] w-64 max-w-[90vw] bg-slate-900 border border-white/10 rounded-xl p-3 shadow-2xl text-[11px] leading-relaxed text-white/80 space-y-1.5 animate-in fade-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="font-bold text-white/90 text-xs">Editing Controls</div>
                      <button onClick={() => setShowEditHelp(false)} className="text-gray-500 hover:text-white p-0.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer">
                        <X size={14} />
                      </button>
                    </div>
                    <p><span className="text-blue-400 font-bold">Tap</span> a cell to move the cursor there.</p>
                    <p><span className="text-red-400 font-bold">Backspace</span> deletes the letter at cursor and shifts remaining left.</p>
                    <p><span className="text-yellow-400 font-bold">Double-click</span> or <span className="text-yellow-400 font-bold">long-press</span> a cell to enter <span className="text-yellow-400">edit mode</span>.</p>
                    <p>In edit mode, <span className="text-red-400 font-bold">Backspace</span> clears that cell without shifting. Type a letter to fill it.</p>
                    <button
                      onClick={() => setShowEditHelp(false)}
                      className="mt-2 w-full text-center text-[10px] text-white/40 hover:text-white/70 uppercase tracking-wider font-bold cursor-pointer"
                    >
                      Got it
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      <div
        ref={scrollContainerRef}
        className={maxAttempts > 6 ? "overflow-y-auto overflow-hidden scrollbar-thin pr-1.5" : ""}
        style={maxAttempts > 6 ? { maxHeight: isDesktop ? 'min(280px, 35vh)' : 'min(360px, 60vh)', overflowY: 'auto' } : undefined}
      >
        <div
          className={`flex flex-col mx-auto h-fit max-h-full items-center justify-center rounded-2xl ${isChallengeMode ? 'bg-correct/5 shadow-[0_0_30px_rgba(0,255,0,0.08)] border border-correct/20' : ''} ${compact ? 'gap-1 sm:gap-1.5 p-2' : 'gap-1.5 sm:gap-2 p-2 sm:p-4'}`}
          style={{ width: 'max-content' }}
        >
          {/* Past Guesses */}
          {guesses.map((guess, i) => {
            const isRevealing = i === revealingRowIndex;
            const isWinningRow = isWon && i === guesses.length - 1 && !isCurrentRevealing;

            return (
              <div key={`row-past-${i}`} className="flex items-center gap-2">
                {maxAttempts > 6 && (
                  <div className="w-6 text-[9px] font-black text-white/20 text-right shrink-0">
                    #{i + 1}
                  </div>
                )}
                <div className={`flex justify-center ${rowGapClass}`}>
                  {guess.map((res, j) => (
                    <Cell
                      key={`past-${i}-${j}`}
                      letter={res.letter || (res as any).char || ''}
                      status={res.status}
                      isRevealing={isRevealing}
                      revealIndex={j}
                      isWinner={isWinningRow}
                      wordLength={wordLength}
                      cellSizePx={cellSizePx}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Current Guess Row */}
          {!isGameOver && guesses.length < maxAttempts && revealingRowIndex === null && (
            <div ref={currentRowRef} className="flex items-center gap-2">
              {maxAttempts > 6 && (
                <div className="w-6 text-[9px] font-black text-white/20 text-right shrink-0">
                  #{guesses.length + 1}
                </div>
              )}
              <div className={`flex justify-center ${rowGapClass}`}>
                {Array.from({ length: wordLength }).map((_, i) => {
                  const isHinted = hintRecord?.index === i;
                  const raw = currentGuess[i];
                  const letter = raw === '\0' ? '' : (raw || (isHinted ? hintRecord?.letter : ''));
                  const isEditMode = editIndex === i;

                  return (
                    <div
                      key={`current-${i}`}
                      onClick={() => handleCellClick(i)}
                      onPointerDown={() => handlePointerDown(i)}
                      onPointerUp={handlePointerUp}
                      onPointerLeave={handlePointerUp}
                      className="cursor-pointer"
                    >
                      <Cell
                        letter={letter}
                        isPop={!!raw && raw !== '\0'}
                        isShake={isShake}
                        isHinted={isHinted}
                        wordLength={wordLength}
                        isCursor={!isWon && !isLost && !isEditMode && cursorIndex === i}
                        isEditMode={isEditMode}
                        cellSizePx={cellSizePx}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty Rows */}
          {Array.from({ length: empties }).map((_, i) => {
            const index = guesses.length + (revealingRowIndex !== null ? 0 : 1) + i;
            return (
              <div key={`row-empty-${i}`} className="flex items-center gap-2">
                {maxAttempts > 6 && (
                  <div className="w-6 text-[9px] font-black text-white/20 text-right shrink-0">
                    #{index + 1}
                  </div>
                )}
                <div className={`flex justify-center ${rowGapClass}`}>
                  {Array.from({ length: wordLength }).map((_, j) => (
                    <Cell
                      key={`empty-${i}-${j}`}
                      letter=""
                      wordLength={wordLength}
                      cellSizePx={cellSizePx}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
});

NewGrid.displayName = 'NewGrid';
