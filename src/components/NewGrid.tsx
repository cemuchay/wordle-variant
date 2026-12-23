/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  BookOpen,
  Check,
  HelpCircle,
  History,
  Lightbulb,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  Share2,
  X,
  Zap,
} from 'lucide-react';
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
  cellSizePx,
}: CellProps) => {
  const tileClass = `
    flex items-center justify-center 
    font-bold uppercase transition-colors duration-300
    border-2 text-white ${wordLength > 5 ? 'rounded-md' : ''}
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
    ...(isRevealing && tileRevealStyle !== 'instant'
      ? {
          animationDelay: `${revealIndex * perTileDelay}ms`,
          animationFillMode: 'both',
        }
      : {}),
  };

  return (
    <div className={`${tileClass} ${statusClass} ${animationClass}`} style={style}>
      {letter}
    </div>
  );
});

Cell.displayName = 'Cell';

interface GridToolbarProps {
  wordLength: number;
  maxAttempts: number;
  guessesCount: number;
  hasTypedChars: boolean;
  isGameOver: boolean;
  isChallenge: boolean;
  isArchiveOrGuest: boolean;
  currentStreak: number;
  maxStreak: number;
  isStreakFrozen: boolean;
  canShowHint: boolean;
  usedHint: boolean;
  isHintLocked: boolean;
  onHint?: () => void;
  onLockedHintTap: () => void;
  onClearRow?: () => void;
  canShowStartersToggle: boolean;
  isStartersVisible: boolean;
  onToggleStarters?: () => void;
  canShowWordLookup: boolean;
  shouldGlowLookup: boolean;
  onOpenWordLookup?: () => void;
  onPrefetchWordLookup?: () => void;
  canShowPreviousWords: boolean;
  onOpenPreviousWords: () => void;
  onPrefetchPreviousWords: () => void;
  canShowHelp: boolean;
  isHelpOpen: boolean;
  onToggleHelp: () => void;
  isBoardCollapsed: boolean;
  onToggleBoardCollapse?: () => void;
  isSharing: boolean;
  isShareCopied: boolean;
  onShareResults: () => void;
  layout?: 'top' | 'left-rail' | 'right-rail';
}

const ICON_BTN_BASE =
  'w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl border transition-all duration-150 cursor-pointer active:scale-95 shrink-0';

const RAIL_BTN_BASE =
  'w-8 h-6 flex items-center justify-center rounded-lg border transition-all duration-150 cursor-pointer active:scale-95 shrink-0';

const GridToolbar = memo(({
  wordLength,
  maxAttempts,
  guessesCount,
  hasTypedChars,
  isGameOver,
  isChallenge,
  isArchiveOrGuest,
  currentStreak,
  maxStreak,
  isStreakFrozen,
  canShowHint,
  usedHint,
  isHintLocked,
  onHint,
  onLockedHintTap,
  onClearRow,
  canShowStartersToggle,
  isStartersVisible,
  onToggleStarters,
  canShowWordLookup,
  shouldGlowLookup,
  onOpenWordLookup,
  onPrefetchWordLookup,
  canShowPreviousWords,
  onOpenPreviousWords,
  onPrefetchPreviousWords,
  canShowHelp,
  isHelpOpen,
  onToggleHelp,
  isBoardCollapsed,
  onToggleBoardCollapse,
  isSharing,
  isShareCopied,
  onShareResults,
  layout = 'top',
}: GridToolbarProps) => {
  const showStreak = !isChallenge && !isArchiveOrGuest && !isGameOver;
  const showClear = !isGameOver && !!onClearRow && hasTypedChars;
  const showStartersBtn =
    !isGameOver &&
    !hasTypedChars &&
    guessesCount === 0 &&
    canShowStartersToggle &&
    !!onToggleStarters;
  const showHintBtn = !isGameOver && canShowHint && !!onHint;
  const showLookupBtn = !isGameOver && canShowWordLookup && !!onOpenWordLookup;
  const showPrevWordsBtn = !isGameOver && canShowPreviousWords;
  const showHelpBtn = !isGameOver && canShowHelp;
  const showPostGameActions = isGameOver && !isChallenge && !isArchiveOrGuest;

  const hasAnyRightAction =
    showClear ||
    showStartersBtn ||
    showHintBtn ||
    showLookupBtn ||
    showPrevWordsBtn ||
    showHelpBtn ||
    showPostGameActions;

  if (!showStreak && !hasAnyRightAction && isGameOver) {
    return null;
  }

  const isRail = layout !== 'top';
  const btnBase = isRail ? RAIL_BTN_BASE : ICON_BTN_BASE;
  const iconSize = isRail ? 13 : 15;

  const isHintUnavailable = isHintLocked || usedHint;
  const hintTitle = usedHint
    ? 'Hint used'
    : isHintLocked
      ? guessesCount < 2
        ? 'Guess 2 words to unlock hint'
        : 'Hint unavailable'
      : 'Hint';

  const helpControl = showHelpBtn ? (
    <div className="relative">
      <button
        type="button"
        onClick={onToggleHelp}
        className={`${btnBase} ${
          isHelpOpen
            ? 'bg-white/15 border-white/25 text-white'
            : 'bg-white/[0.06] border-white/[0.09] text-white/65 hover:bg-white/[0.12] hover:text-white'
        }`}
        title="Rules & Controls"
        aria-label="Rules & Controls"
        aria-expanded={isHelpOpen}
      >
        <HelpCircle size={iconSize} />
      </button>
      {isHelpOpen && (
        <>
          <div className="fixed inset-0 z-[9998] bg-black/55 backdrop-blur-[2px]" onClick={onToggleHelp} />
          <div
            role="dialog"
            aria-label="Rules and controls"
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[9999] w-72 max-w-[90vw] bg-[#141416]/95 backdrop-blur-xl border border-white/[0.12] p-4 rounded-2xl shadow-2xl text-left space-y-3 animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white tracking-tight">How to Play</span>
              <button
                type="button"
                onClick={onToggleHelp}
                aria-label="Close help"
                className="w-6 h-6 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>

            <p className="text-[12px] text-white/65 leading-relaxed">
              Guess the {wordLength}-letter word in {maxAttempts} tries.
            </p>

            <ul className="text-[12px] text-white/85 space-y-2">
              <li className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded bg-correct shrink-0" />
                <span>Right letter, right spot</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded bg-present shrink-0" />
                <span>Right letter, wrong spot</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-3 h-3 rounded bg-absent shrink-0 border border-white/10" />
                <span>Not in word</span>
              </li>
            </ul>

            {wordLength > 5 && (
              <div className="pt-2.5 border-t border-white/[0.08] space-y-1.5 text-[11px] text-white/65 leading-relaxed">
                <div className="text-[11px] font-semibold text-white/90">Editing Controls</div>
                <p>
                  <span className="text-blue-400 font-semibold">Tap</span> a cell to move the cursor.
                </p>
                <p>
                  <span className="text-amber-300 font-semibold">Double-tap</span> or{' '}
                  <span className="text-amber-300 font-semibold">long-press</span> a cell to edit in place without shifting.
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  ) : null;

  const actionControls = (
    <>
      {showClear && (
        <button
          type="button"
          onClick={onClearRow}
          className={`${btnBase} bg-rose-500/15 border-rose-400/30 text-rose-300 hover:bg-rose-500/25`}
          title="Clear row"
          aria-label="Clear row"
        >
          <RotateCcw size={iconSize} />
        </button>
      )}

      {showStartersBtn && (
        <button
          type="button"
          onClick={onToggleStarters}
          aria-pressed={isStartersVisible}
          className={`${btnBase} ${
            isStartersVisible
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300 hover:bg-emerald-500/25'
              : 'bg-white/[0.06] border-white/[0.09] text-white/70 hover:bg-white/[0.12] hover:text-white'
          }`}
          title={isStartersVisible ? 'Hide starter words' : 'Show starter words'}
          aria-label={isStartersVisible ? 'Hide starter words' : 'Show starter words'}
        >
          <Zap size={iconSize} className={isStartersVisible ? 'fill-emerald-300/20' : undefined} />
        </button>
      )}

      {showHintBtn && (
        <button
          type="button"
          onClick={isHintUnavailable ? onLockedHintTap : onHint}
          aria-disabled={isHintUnavailable}
          className={`${btnBase} ${
            isHintUnavailable
              ? 'bg-white/[0.04] border-white/[0.08] text-white/30 hover:bg-white/[0.07]'
              : 'bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
          }`}
          title={hintTitle}
          aria-label={hintTitle}
        >
          <Lightbulb size={iconSize} className={!isHintUnavailable ? 'fill-amber-300/20' : undefined} />
        </button>
      )}

      {showLookupBtn && (
        <button
          type="button"
          onClick={onOpenWordLookup}
          onPointerEnter={onPrefetchWordLookup}
          onTouchStart={onPrefetchWordLookup}
          className={`${btnBase} relative ${
            shouldGlowLookup
              ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300 hover:bg-emerald-500/25 shadow-[0_0_16px_rgba(52,211,153,0.4)]'
              : 'bg-white/[0.06] border-white/[0.09] text-white/70 hover:bg-white/[0.12] hover:text-white'
          }`}
          title="Word Lookup"
          aria-label="Word Lookup"
        >
          {shouldGlowLookup && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] animate-pulse"
            />
          )}
          <BookOpen size={iconSize} />
        </button>
      )}

      {showPrevWordsBtn && (
        <button
          type="button"
          onClick={onOpenPreviousWords}
          onPointerEnter={onPrefetchPreviousWords}
          onTouchStart={onPrefetchPreviousWords}
          className={`${btnBase} bg-white/[0.06] border-white/[0.09] text-white/65 hover:bg-white/[0.12] hover:text-white`}
          title="Previous Words"
          aria-label="Previous Words"
        >
          <History size={iconSize} />
        </button>
      )}

      {!isRail && helpControl}

      {showPostGameActions && (
        <>
          {onToggleBoardCollapse && (
            <button
              type="button"
              onClick={onToggleBoardCollapse}
              className={`${btnBase} bg-white/[0.07] border-white/[0.12] text-white/80 hover:bg-white/[0.14]`}
              title={isBoardCollapsed ? 'Expand board' : 'Compact board'}
              aria-label={isBoardCollapsed ? 'Expand board' : 'Compact board'}
            >
              {isBoardCollapsed ? <Maximize2 size={14} /> : <Minimize2 size={14} />}
            </button>
          )}
          <button
            type="button"
            onClick={onShareResults}
            disabled={isSharing}
            className={`${btnBase} bg-emerald-500/15 border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50`}
            title={isShareCopied ? 'Copied' : 'Share'}
            aria-label="Share results"
          >
            {isSharing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isShareCopied ? (
              <Check size={14} />
            ) : (
              <Share2 size={14} />
            )}
          </button>
        </>
      )}
    </>
  );

  if (layout === 'left-rail') {
    return (
      <div
        data-testid="grid-toolbar-left-rail"
        className="w-8 flex flex-col items-center justify-center gap-1 shrink-0"
      >
        {showStreak && (
          <StreakCounter
            size="small"
            vertical
            currentStreak={currentStreak}
            maxStreak={maxStreak}
            isFrozen={isStreakFrozen}
          />
        )}
        <span
          className="w-8 h-6 rounded-lg bg-white/[0.05] border border-white/[0.08] text-[10px] font-semibold tabular-nums text-white/55 flex items-center justify-center shrink-0"
          aria-label={`${wordLength} letters`}
        >
          {wordLength}L
        </span>
        {helpControl}
      </div>
    );
  }

  if (layout === 'right-rail') {
    return (
      <div
        data-testid="grid-toolbar-right-rail"
        className="w-8 flex flex-col items-center justify-center gap-1 shrink-0"
      >
        {actionControls}
      </div>
    );
  }

  return (
    <div className="w-full min-w-[240px] max-w-[min(92vw,420px)] mx-auto mb-2 h-9 flex items-center justify-between gap-2 px-0.5 shrink-0">
      {/* Left: Minimal Context Pills */}
      <div className="flex items-center gap-1.5 min-w-0">
        {showStreak && (
          <StreakCounter
            size="small"
            currentStreak={currentStreak}
            maxStreak={maxStreak}
            isFrozen={isStreakFrozen}
          />
        )}
        <span
          className="h-8 sm:h-9 px-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-[11px] font-semibold tabular-nums text-white/55 flex items-center justify-center shrink-0"
          aria-label={`${wordLength} letters`}
        >
          {wordLength}L
        </span>
      </div>

      {/* Right: Uniform Icon Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {actionControls}
      </div>
    </div>
  );
});

GridToolbar.displayName = 'GridToolbar';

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
  onOpenWordLookup?: () => void;
  onPrefetchWordLookup?: () => void;
  canShowWordLookup?: boolean;
  shouldGlowLookup?: boolean;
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
  canShowStartersToggle?: boolean;
  isStartersVisible?: boolean;
  onToggleStarters?: () => void;
  emptyGridOverlay?: React.ReactNode;
}

const LONG_PRESS_MS = 500;
const TOP_TOOLBAR_HEIGHT_PX = 44;
const SIDE_RAIL_HEIGHT_THRESHOLD_PX = 245;
const SIDE_RAILS_TOTAL_WIDTH_PX = 76; // two 32px rails + two 6px gaps
const SIDE_RAIL_MIN_TILE_PX = 26;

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
  onOpenWordLookup,
  onPrefetchWordLookup,
  canShowWordLookup = false,
  shouldGlowLookup = false,
  onHint,
  usedHint,
  canShowHint,
  isHintLocked,
  gameMessage,
  isBoardCollapsed = false,
  onToggleBoardCollapse,
  onClearRow,
  canShowStartersToggle = false,
  isStartersVisible = false,
  onToggleStarters,
  emptyGridOverlay,
}) => {
  const { isDesktop, isDesktopShell } = useIsResponsive();
  const { stats, triggerToast, date, profile } = useApp();

  const setPreviousWordsOpen = useAppStore((s) => s.setPreviousWordsOpen);
  const isChallenge = gameplayType === 'challenge' || Boolean(isChallengeMode);
  const isArchiveOrGuest = gameplayType === 'archive' || gameplayType === 'guest';
  const canShowPreviousWordsSearch = !isChallenge && !isArchiveOrGuest;

  const isWonInitial = guesses.some(
    (g) => g.length === wordLength && g.every((res) => res.status === 'correct'),
  );
  const isLostInitial = !isWonInitial && guesses.length === maxAttempts;
  const isGameOverInitial = isWonInitial || isLostInitial;

  const [localHelpOpen, setLocalHelpOpen] = useState(false);
  const isHelpOpen = onToggleRules ? Boolean(showRules) : localHelpOpen;
  const handleToggleHelp = useCallback(() => {
    if (onToggleRules) {
      onToggleRules();
    } else {
      setLocalHelpOpen((prev) => !prev);
    }
  }, [onToggleRules]);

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

  const displayedRowCount =
    isGameOverInitial && isBoardCollapsed ? Math.max(1, guesses.length) : maxAttempts;

  const hasToolbar =
    !isGameOverInitial || (!isChallenge && !isArchiveOrGuest);

  const isTightHeight =
    !isDesktop &&
    Boolean(maxGridHeight && maxGridHeight <= SIDE_RAIL_HEIGHT_THRESHOLD_PX) &&
    maxAttempts <= LAYOUT.COMPACT_GRID_THRESHOLD;

  const minWidthForSideRails =
    wordLength * SIDE_RAIL_MIN_TILE_PX +
    (wordLength - 1) * 4 +
    12 +
    SIDE_RAILS_TOTAL_WIDTH_PX;

  const useSideRails =
    isTightHeight &&
    hasToolbar &&
    !isGameOverInitial &&
    Boolean(maxGridWidth && maxGridWidth >= minWidthForSideRails);

  const effectiveCompact = Boolean(compact || isTightHeight);

  let cellSizePx: number | null = null;
  if (maxGridWidth && maxGridHeight) {
    // Match actual Tailwind classes: gap-1/sm:gap-1.5 (compact) or gap-1.5/sm:gap-2 (default),
    // and p-1/p-2 (compact/mobile) or sm:p-4 (desktop default).
    const gapSize = effectiveCompact ? (isDesktop ? 6 : 4) : isDesktop ? 8 : 6;
    const padding = useSideRails
      ? 8
      : effectiveCompact
        ? LAYOUT.GRID_PADDING_COMPACT
        : isDesktop
          ? LAYOUT.GRID_PADDING
          : 16;
    const extraWidth = maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD ? LAYOUT.GRID_EXTRA_WIDTH : 0;
    const sideRailsWidth = useSideRails ? SIDE_RAILS_TOTAL_WIDTH_PX : 0;
    const topButtonsHeight = hasToolbar && !useSideRails ? TOP_TOOLBAR_HEIGHT_PX : 0;
    const minTileBound = isTightHeight ? 24 : 28;

    const usableWidth = Math.max(140, maxGridWidth - padding - extraWidth - sideRailsWidth);
    const cellWidthLimit = Math.max(minTileBound, (usableWidth - (wordLength - 1) * gapSize) / wordLength);

    if (maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD) {
      cellSizePx = Math.floor(cellWidthLimit);
    } else {
      const usableHeight = Math.max(120, maxGridHeight - padding - topButtonsHeight);
      const cellHeightLimit = Math.max(
        minTileBound,
        (usableHeight - (displayedRowCount - 1) * gapSize) / displayedRowCount,
      );
      const maxTileBound = isDesktopShell ? 64 : isDesktop ? 60 : 54;
      cellSizePx = Math.floor(Math.max(minTileBound, Math.min(cellWidthLimit, cellHeightLimit, maxTileBound)));
    }

    if (isDesktop && isChallenge && maxAttempts > LAYOUT.COMPACT_GRID_THRESHOLD) {
      cellSizePx = Math.floor(cellSizePx * 0.35);
    }
  } else {
    cellSizePx = isDesktopShell ? 60 : isDesktop ? 56 : 50;
  }

  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handlePointerDown = useCallback(
    (i: number) => {
      if (wordLength <= 5) return;
      longPressTimerRef.current = setTimeout(() => {
        onSetEditIndex?.(i);
        longPressTimerRef.current = null;
      }, LONG_PRESS_MS);
    },
    [wordLength, onSetEditIndex],
  );

  const handlePointerUp = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    },
    [],
  );

  const lastClickRef = useRef<{ time: number; index: number } | null>(null);
  const handleCellClick = useCallback(
    (i: number) => {
      const now = Date.now();
      const prev = lastClickRef.current;
      if (wordLength > 5 && prev && prev.index === i && now - prev.time < 300) {
        onSetEditIndex?.(i);
        lastClickRef.current = null;
        return;
      }
      lastClickRef.current = { time: now, index: i };
      onSetCursor?.(i);
    },
    [wordLength, onSetCursor, onSetEditIndex],
  );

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
  const isWon = guesses.some(
    (g) => g.length === wordLength && g.every((res) => res.status === 'correct'),
  );
  const isLost = !isWon && attemptsCount === maxAttempts && revealingRowIndex === null;
  const isGameOver = isWon || isLost;
  const empties =
    isGameOver && isBoardCollapsed
      ? 0
      : Math.max(0, maxAttempts - guesses.length - (!isGameOver && revealingRowIndex === null ? 1 : 0));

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

  const [mascotData, setMascotData] = useState<{
    expression: import('../wordup/shared/WordUpMascot').MascotExpression;
    label: string;
  } | null>(null);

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
      window.dispatchEvent(
        new CustomEvent('mascot-changed', {
          detail: { expression: mascotData.expression, label: mascotData.label },
        }),
      );
    }
    return () => {
      window.dispatchEvent(
        new CustomEvent('mascot-changed', {
          detail: null,
        }),
      );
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
              behavior: 'smooth',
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
          top: targetTop - containerHeight / 2 + rowHeight / 2,
          behavior: 'smooth',
        });
      }
    }
  }, [guesses.length, currentGuess.length, maxAttempts, isWon, isLost, isCurrentRevealing, wordLength]);

  const rowGapClass = effectiveCompact ? 'gap-1 sm:gap-1.5' : 'gap-1.5 sm:gap-2';
  const [isShareCopied, setIsShareCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const handleLockedHintTap = useCallback(() => {
    if (usedHint) {
      triggerToast?.('Hint already used.');
    } else if (attemptsCount < 2) {
      triggerToast?.('Guess 2 words to unlock hint.');
    } else {
      triggerToast?.('Hint unlocks on your final guess.');
    }
  }, [usedHint, attemptsCount, triggerToast]);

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
  }, [
    date,
    guesses,
    maxAttempts,
    isWon,
    usedHint,
    hintRecord,
    gameMessage,
    wordLength,
    profile,
    isSharing,
    triggerToast,
  ]);

  const effectiveHintLocked = isHintLocked ?? attemptsCount < 2;
  const hasTypedChars = currentGuess.replace(/\0/g, '').length > 0;
  const canShowHelp = Boolean(onToggleRules) || wordLength > 5 || isChallenge;

  const toolbarSharedProps: GridToolbarProps = {
    wordLength,
    maxAttempts,
    guessesCount: attemptsCount,
    hasTypedChars,
    isGameOver,
    isChallenge,
    isArchiveOrGuest,
    currentStreak: stats?.currentStreak ?? 0,
    maxStreak: stats?.maxStreak ?? 0,
    isStreakFrozen: Boolean(stats?.isFrozen),
    canShowHint: Boolean(canShowHint),
    usedHint: Boolean(usedHint),
    isHintLocked: effectiveHintLocked,
    onHint,
    onLockedHintTap: handleLockedHintTap,
    onClearRow,
    canShowStartersToggle,
    isStartersVisible,
    onToggleStarters,
    canShowWordLookup,
    shouldGlowLookup,
    onOpenWordLookup,
    onPrefetchWordLookup,
    canShowPreviousWords: canShowPreviousWordsSearch,
    onOpenPreviousWords: handleOpenPreviousWords,
    onPrefetchPreviousWords: handlePrefetchPreviousWords,
    canShowHelp,
    isHelpOpen,
    onToggleHelp: handleToggleHelp,
    isBoardCollapsed,
    onToggleBoardCollapse,
    isSharing,
    isShareCopied,
    onShareResults: handleShareResults,
  };

  return (
    <div
      className={`relative mx-auto w-fit select-none shrink-0 flex items-center ${
        useSideRails ? 'flex-row gap-1.5' : 'flex-col'
      }`}
    >
      {/* Unified Minimal Bar: top on normal screens, split left/right rails on very short mobile screens */}
      {useSideRails ? (
        <GridToolbar {...toolbarSharedProps} layout="left-rail" />
      ) : (
        <GridToolbar {...toolbarSharedProps} layout="top" />
      )}

      <div
        ref={scrollContainerRef}
        className={`relative ${maxAttempts > 6 ? 'overflow-y-auto overflow-hidden scrollbar-thin pr-1.5' : ''}`}
        style={
          maxAttempts > 6
            ? { maxHeight: isDesktop ? 'min(280px, 35vh)' : 'min(360px, 60vh)', overflowY: 'auto' }
            : undefined
        }
      >
        <div
          className={`flex flex-col mx-auto h-fit max-h-full items-center justify-center rounded-2xl ${
            isChallengeMode ? 'bg-correct/5 shadow-[0_0_30px_rgba(0,255,0,0.08)] border border-correct/20' : ''
          } ${
            useSideRails
              ? 'gap-1 p-1'
              : effectiveCompact
                ? 'gap-1 sm:gap-1.5 p-2'
                : 'gap-1.5 sm:gap-2 p-2 sm:p-4'
          }`}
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
                  const letter = raw === '\0' ? '' : raw || (isHinted ? hintRecord?.letter : '');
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

        {/* Optional zero-CLS overlay inside empty grid space (e.g., Popular Starters nudge) */}
        {!useSideRails && emptyGridOverlay}
      </div>

      {useSideRails && <GridToolbar {...toolbarSharedProps} layout="right-rail" />}
      {useSideRails && emptyGridOverlay}
    </div>
  );
});

NewGrid.displayName = 'NewGrid';
