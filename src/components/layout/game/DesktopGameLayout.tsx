import React, { memo, Suspense, useCallback, useState } from 'react';
import { ChevronDown, Keyboard as KeyboardIcon, PanelRightOpen } from 'lucide-react';
import { NewGrid } from '../../NewGrid';
import { Keyboard } from '../../Keyboard';
import { PostGameHub } from '../../postgame/PostGameHub';
import { ShareCard } from '../../postgame/ShareCard';
import { useIsResponsive } from '../../../hooks/useResponsive';
import { safeLazy } from '../../../utils/safeLazy';
import { safeLocalStorage } from '../../../utils/storage';
import type { GuessResult, LetterStatus } from '../../../types/game';
import type { DailyMarathonSummary } from './DesktopSidePanel';
import type { LiveEngagementContext, RankedRecommendation } from '../../../lib/engagement/types';

const DesktopSidePanel = safeLazy(() =>
  import('./DesktopSidePanel').then((m) => ({ default: m.DesktopSidePanel })),
);

const DESKTOP_KEYBOARD_COLLAPSED_KEY = 'variant_desktop_keyboard_collapsed';
const ALPHABET_ROW_1 = 'ABCDEFGHIJKLM'.split('');
const ALPHABET_ROW_2 = 'NOPQRSTUVWXYZ'.split('');

interface CompactLetterStripProps {
  letterStatuses: Record<string, LetterStatus>;
  onChar: (char: string) => void;
  onExpandKeyboard: () => void;
}

const CompactLetterStrip = memo(
  ({ letterStatuses, onChar, onExpandKeyboard }: CompactLetterStripProps) => {
    const getChipStyle = (status?: LetterStatus) => {
      switch (status) {
        case 'correct':
          return 'bg-correct border-correct text-white';
        case 'present':
          return 'bg-present border-present text-white';
        case 'absent':
          return 'bg-absent/75 border-white/[0.06] text-white/35';
        default:
          return 'bg-white/[0.07] border-white/[0.1] text-white/85 hover:bg-white/[0.14]';
      }
    };

    return (
      <div className="w-full max-w-[460px] mx-auto px-3 py-2 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex items-center gap-2.5">
        <div className="flex-1 flex flex-col gap-1">
          {[ALPHABET_ROW_1, ALPHABET_ROW_2].map((row, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1">
              {row.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={(e) => {
                    onChar(letter);
                    e.currentTarget.blur();
                  }}
                  className={`h-6 rounded-md border text-[10px] font-bold flex items-center justify-center transition-colors cursor-pointer ${getChipStyle(letterStatuses[letter])}`}
                >
                  {letter}
                </button>
              ))}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onExpandKeyboard}
          title="Show on-screen keyboard"
          aria-label="Show on-screen keyboard"
          className="h-12 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.09] text-white/70 hover:text-white flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer shrink-0"
        >
          <KeyboardIcon size={14} />
          <span className="text-[9px] font-semibold tracking-tight">Keys</span>
        </button>
      </div>
    );
  },
);
CompactLetterStrip.displayName = 'CompactLetterStrip';

interface DesktopGameLayoutProps {
  wordLength: number;
  maxAttempts: number;
  guesses: GuessResult[][];
  currentGuess: string;
  cursorIndex?: number;
  editIndex?: number | null;
  letterStatuses: Record<string, LetterStatus>;
  keyboardStatuses: Record<string, LetterStatus>;
  hintRecord: { letter: string; index: number; row?: number } | null;
  isGameOver: boolean;
  isAlreadyPlayed?: boolean;
  isShake?: boolean;
  compact?: boolean;
  gameplayType?: 'regular' | 'challenge' | 'archive' | 'guest';
  targetWord?: string;
  gameMessage?: string;
  usedHint?: boolean;
  canShowHint?: boolean;
  isHintLocked?: boolean;
  hideKeyboard: boolean;
  isBoardCollapsed: boolean;
  gridDimensions: { maxWidth: number; maxHeight: number };
  showHelp: boolean;
  date?: string | null;
  onChar: (char: string) => void;
  onDelete: () => void;
  onClearRow?: () => void;
  onSetGuess?: (word: string) => void;
  onEnter: () => void;
  onSetCursor?: (index: number) => void;
  onSetEditIndex?: (index: number | null) => void;
  onHint?: () => void;
  onToggleRules: () => void;
  onToggleBoardCollapse: () => void;
  onOpenWordLookup?: () => void;
  onPrefetchWordLookup?: () => void;
  canShowWordLookup?: boolean;
  shouldGlowLookup?: boolean;
  canShowStartersToggle?: boolean;
  isStartersVisible?: boolean;
  isStartersDismissed?: boolean;
  onToggleStarters?: () => void;
  onDismissStarters?: () => void;
  emptyGridOverlay?: React.ReactNode;
  isInspectorOpen?: boolean;
  isInspectorLookupExpanded?: boolean;
  inspectorTab?: 'tools' | 'live';
  onSetInspectorOpen?: (open: boolean) => void;
  onSetInspectorLookupExpanded?: (expanded: boolean) => void;
  onSetInspectorTab?: (tab: 'tools' | 'live') => void;
  onNavigate?: (item: 'play' | 'chat' | 'leaderboard' | 'challenges' | 'wordup') => void;
  onOpenFreePlay?: (mode: 'guest' | 'archive') => void;
  onClose?: () => void;
  activeDailyMarathons?: DailyMarathonSummary[];
  isMarathonLoading?: boolean;
  isMarathonError?: boolean;
  setSelectedChallengeId?: (id: string | null) => void;
  setIsChallengeOpen?: (open: boolean) => void;
  liveEngagementContext?: LiveEngagementContext | null;
  onLaunchRecommendation?: (rec: RankedRecommendation) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onLaunchMarathonGame?: (challenge: any, participation: any, gameIndex: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  keyboardRef: React.RefObject<HTMLDivElement | null>;
}

export const DesktopGameLayout: React.FC<DesktopGameLayoutProps> = ({
  wordLength,
  maxAttempts,
  guesses,
  currentGuess,
  cursorIndex,
  editIndex,
  keyboardStatuses,
  hintRecord,
  isGameOver,
  isAlreadyPlayed,
  isShake,
  compact,
  gameplayType,
  targetWord = '',
  gameMessage,
  usedHint,
  canShowHint,
  isHintLocked,
  hideKeyboard,
  isBoardCollapsed,
  gridDimensions,
  showHelp,
  date,
  onChar,
  onDelete,
  onClearRow,
  onSetGuess,
  onEnter,
  onSetCursor,
  onSetEditIndex,
  onHint,
  onToggleRules,
  onToggleBoardCollapse,
  onOpenWordLookup,
  onPrefetchWordLookup,
  canShowWordLookup,
  shouldGlowLookup,
  canShowStartersToggle,
  isStartersVisible,
  isStartersDismissed = false,
  onToggleStarters,
  onDismissStarters,
  emptyGridOverlay,
  isInspectorOpen = false,
  isInspectorLookupExpanded = false,
  inspectorTab = 'tools',
  onSetInspectorOpen,
  onSetInspectorLookupExpanded,
  onSetInspectorTab,
  onNavigate,
  onOpenFreePlay,
  onClose,
  activeDailyMarathons,
  isMarathonLoading,
  isMarathonError,
  setSelectedChallengeId,
  setIsChallengeOpen,
  liveEngagementContext,
  onLaunchRecommendation,
  onLaunchMarathonGame,
  containerRef,
  keyboardRef,
}) => {
  const { isDesktopShell, isWideDesktop } = useIsResponsive();
  const isFinished = hideKeyboard && (isGameOver || isAlreadyPlayed);
  const isWon = guesses.some(
    (g) => g.length === wordLength && g.every((r) => r.status === 'correct'),
  );
  const effectiveDate = date || new Date().toISOString().split('T')[0];

  const [isKeyboardCollapsed, setIsKeyboardCollapsed] = useState<boolean>(() => {
    try {
      return safeLocalStorage.getItem(DESKTOP_KEYBOARD_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleKeyboardCollapse = useCallback(() => {
    setIsKeyboardCollapsed((prev) => {
      const next = !prev;
      try {
        safeLocalStorage.setItem(DESKTOP_KEYBOARD_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const canRenderWideInspector =
    isWideDesktop && gameplayType === 'regular' && !isFinished;
  const showDockedInspector = canRenderWideInspector && isInspectorOpen;
  const showCollapsedInspectorReopen = canRenderWideInspector && !isInspectorOpen;

  // On wide desktop with the right inspector open, Starters dock cleanly inside the inspector
  // instead of overlapping the grid; when collapsed (Focus Mode) or < 1280px, overlay on the grid.
  const gridEmptyOverlay = showDockedInspector ? null : emptyGridOverlay;

  return (
    <div
      className={`desktop-gameplay-layout flex-1 flex min-h-0 w-full ${
        isDesktopShell && gameplayType === 'regular' ? 'px-0 py-0' : 'px-4 sm:px-8 py-0'
      }`}
    >
      {/* 1. Active Playing Mode: Center Stage + Optional Collapsible Right Inspector */}
      {!isFinished && (
        <div className="flex-1 flex min-h-0 min-w-0 w-full relative">
          {/* Center Stage (Hero Puzzle Canvas) */}
          <div className="flex-1 flex flex-col justify-between items-center min-h-0 min-w-0 relative px-4 py-2 lg:py-3">
            {/* Focus Mode Re-open Pill when Wide Inspector is collapsed */}
            {showCollapsedInspectorReopen && onSetInspectorOpen && (
              <button
                type="button"
                onClick={() => onSetInspectorOpen(true)}
                title="Show tools & live panel"
                aria-label="Show side panel"
                className="absolute top-3 right-4 z-20 h-8 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.09] text-[11px] font-medium text-white/65 hover:text-white flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <PanelRightOpen size={14} />
                <span>Panel</span>
              </button>
            )}

            {/* Grid Container: uses my-auto instead of justify-center so overflowing viewports NEVER clip top toolbar */}
            <div
              ref={containerRef}
              className="flex-1 flex flex-col items-center min-h-0 w-full relative overflow-y-auto scrollbar-hide px-2"
            >
              <div className="relative grid-wrapper-parent shrink-0 my-auto py-1">
                <NewGrid
                  wordLength={wordLength}
                  maxAttempts={maxAttempts}
                  guesses={guesses}
                  currentGuess={currentGuess}
                  cursorIndex={cursorIndex}
                  editIndex={editIndex}
                  hintRecord={hintRecord}
                  isShake={isShake}
                  compact={compact}
                  gameplayType={gameplayType}
                  onSetCursor={onSetCursor}
                  onSetEditIndex={onSetEditIndex}
                  onClearRow={onClearRow}
                  maxGridWidth={gridDimensions.maxWidth}
                  maxGridHeight={gridDimensions.maxHeight}
                  onToggleRules={onToggleRules}
                  showRules={showHelp}
                  onOpenWordLookup={onOpenWordLookup}
                  onPrefetchWordLookup={onPrefetchWordLookup}
                  canShowWordLookup={canShowWordLookup}
                  shouldGlowLookup={shouldGlowLookup}
                  canShowStartersToggle={canShowStartersToggle}
                  isStartersVisible={isStartersVisible}
                  onToggleStarters={onToggleStarters}
                  emptyGridOverlay={gridEmptyOverlay}
                  onHint={onHint}
                  usedHint={usedHint}
                  canShowHint={canShowHint}
                  isHintLocked={isHintLocked}
                  gameMessage={gameMessage}
                  isBoardCollapsed={false}
                />
              </div>
            </div>

            {/* Desktop Keyboard / Optional Collapsible Compact Letter Strip */}
            <div
              ref={keyboardRef}
              className="w-full max-w-[540px] pt-1 pb-0.5 shrink-0 px-2 flex flex-col items-center gap-1"
            >
              {isDesktopShell && isKeyboardCollapsed ? (
                <CompactLetterStrip
                  letterStatuses={keyboardStatuses}
                  onChar={onChar}
                  onExpandKeyboard={handleToggleKeyboardCollapse}
                />
              ) : (
                <>
                  <Keyboard
                    onChar={onChar}
                    onDelete={onDelete}
                    onEnter={onEnter}
                    letterStatuses={keyboardStatuses}
                    gameplayType="regular"
                    wordLength={wordLength}
                  />
                  {isDesktopShell && (
                    <button
                      type="button"
                      onClick={handleToggleKeyboardCollapse}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium text-white/30 hover:text-white/65 hover:bg-white/[0.05] transition-colors cursor-pointer"
                      aria-label="Collapse on-screen keyboard to compact letter bar"
                    >
                      <span>Compact keys</span>
                      <ChevronDown size={11} />
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Context Inspector (Wide Desktop >= 1280px, Lazy-Loaded) */}
          {showDockedInspector && onSetInspectorOpen && onSetInspectorLookupExpanded && onSetInspectorTab && (
            <Suspense fallback={null}>
              <DesktopSidePanel
                wordLength={wordLength}
                maxAttempts={maxAttempts}
                guesses={guesses}
                currentGuess={currentGuess}
                hintRecord={hintRecord}
                date={effectiveDate}
                isGameOver={isGameOver}
                canShowWordLookup={Boolean(canShowWordLookup)}
                shouldGlowLookup={Boolean(shouldGlowLookup)}
                isLookupExpanded={isInspectorLookupExpanded}
                onSetLookupExpanded={onSetInspectorLookupExpanded}
                onSelectWord={onSetGuess}
                showStarterCard={Boolean(isStartersVisible)}
                canRestoreStarters={Boolean(canShowStartersToggle && isStartersDismissed && currentGuess.replace(/\0/g, '').length === 0)}
                onDismissStarters={onDismissStarters || (() => {})}
                onRestoreStarters={onToggleStarters || (() => {})}
                onCollapsePanel={() => onSetInspectorOpen(false)}
                onNavigate={onNavigate}
                activeDailyMarathons={activeDailyMarathons}
                setSelectedChallengeId={setSelectedChallengeId}
                setIsChallengeOpen={setIsChallengeOpen}
                activeTab={inspectorTab}
                onChangeTab={onSetInspectorTab}
              />
            </Suspense>
          )}
        </div>
      )}

      {/* 2. Post-Game Completed Mode: Balanced Full-Width Desktop Dashboard */}
      {isFinished && (
        <div
          ref={containerRef}
          className="flex-1 min-h-0 w-full overflow-y-auto scrollbar-thin px-4 lg:px-8 py-4 lg:py-6"
        >
          <div className="w-full max-w-6xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Column: Victory Grid Showcase + Share Card */}
            <div className="xl:col-span-5 flex flex-col gap-4 xl:sticky xl:top-2">
              <div className="w-full flex flex-col items-center bg-[#18181b]/85 border border-white/[0.08] rounded-3xl p-5 shadow-2xl backdrop-blur-xl">
                <div className="w-full flex items-center justify-between border-b border-white/[0.07] pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isWon ? 'bg-emerald-400' : 'bg-rose-400'
                      }`}
                    />
                    <span
                      className={`text-xs font-bold uppercase tracking-wider ${
                        isWon ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isWon ? 'Puzzle Solved' : 'Puzzle Complete'}
                    </span>
                  </div>

                  {onToggleBoardCollapse && (
                    <button
                      type="button"
                      onClick={onToggleBoardCollapse}
                      className="px-2.5 py-1 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-white/85 text-[11px] font-semibold transition-all cursor-pointer active:scale-95"
                    >
                      {isBoardCollapsed ? 'Full Board' : 'Compact'}
                    </button>
                  )}
                </div>

                <div className="relative grid-wrapper-parent shrink-0 py-1">
                  <NewGrid
                    wordLength={wordLength}
                    maxAttempts={maxAttempts}
                    guesses={guesses}
                    currentGuess={currentGuess}
                    cursorIndex={cursorIndex}
                    editIndex={editIndex}
                    hintRecord={hintRecord}
                    isShake={isShake}
                    compact={true}
                    gameplayType={gameplayType}
                    onSetCursor={onSetCursor}
                    onSetEditIndex={onSetEditIndex}
                    maxGridWidth={null}
                    maxGridHeight={null}
                    onToggleRules={onToggleRules}
                    showRules={showHelp}
                    onOpenWordLookup={onOpenWordLookup}
                    onPrefetchWordLookup={onPrefetchWordLookup}
                    canShowWordLookup={canShowWordLookup}
                    shouldGlowLookup={shouldGlowLookup}
                    onHint={onHint}
                    usedHint={usedHint}
                    canShowHint={canShowHint}
                    isHintLocked={isHintLocked}
                    gameMessage={gameMessage}
                    isBoardCollapsed={isBoardCollapsed}
                    onToggleBoardCollapse={onToggleBoardCollapse}
                  />
                </div>
              </div>

              {gameplayType !== 'guest' && (
                <ShareCard
                  date={effectiveDate}
                  guesses={guesses}
                  maxAttempts={maxAttempts}
                  won={isWon}
                  usedHint={!!usedHint}
                  gameMessage={gameMessage}
                  wordLength={wordLength}
                  hintRecord={hintRecord}
                  isAuthenticated={true}
                  showGrid={false}
                />
              )}
            </div>

            {/* Right Column: Trivia, Next Actions, Streak Milestones & Leaderboard */}
            <div className="xl:col-span-7 w-full">
              <PostGameHub
                word={targetWord}
                guesses={guesses}
                maxAttempts={maxAttempts}
                isWon={isWon}
                usedHint={!!usedHint}
                gameMessage={gameMessage}
                date={effectiveDate}
                hintRecord={hintRecord}
                onNavigate={onNavigate || (() => {})}
                onOpenFreePlay={onOpenFreePlay}
                activeDailyMarathons={activeDailyMarathons}
                isMarathonLoading={isMarathonLoading}
                isMarathonError={isMarathonError}
                setSelectedChallengeId={setSelectedChallengeId}
                setIsChallengeOpen={setIsChallengeOpen}
                gameplayType={gameplayType}
                onClose={onClose}
                hideShareCard={gameplayType !== 'guest'}
                liveEngagementContext={liveEngagementContext}
                onLaunchRecommendation={onLaunchRecommendation}
                onLaunchMarathonGame={onLaunchMarathonGame}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
