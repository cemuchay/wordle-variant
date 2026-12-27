import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Loader2, Share2 } from 'lucide-react';
import { NewGrid } from '../../NewGrid';
import { Keyboard } from '../../Keyboard';
import { PostGameHub } from '../../postgame/PostGameHub';
import { ShareCard } from '../../postgame/ShareCard';
import { useShareResult } from '../../../hooks/useShareResult';
import { useIsResponsive } from '../../../hooks/useResponsive';
import type { GuessResult, LetterStatus } from '../../../types/game';
import type { DailyMarathonSummary } from './DesktopSidePanel';
import type { LiveEngagementContext, RankedRecommendation } from '../../../lib/engagement/types';

interface MobileGameLayoutProps {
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
  onToggleStarters?: () => void;
  emptyGridOverlay?: React.ReactNode;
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

export const MobileGameLayout: React.FC<MobileGameLayoutProps> = ({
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
  onToggleStarters,
  emptyGridOverlay,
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
  const isFinished = hideKeyboard && (isGameOver || isAlreadyPlayed);
  const { isSuperTiny } = useIsResponsive();
  const [isPostGameBoardExpanded, setIsPostGameBoardExpanded] = useState(false);
  const isWon = guesses.some((g) => g.length === wordLength && g.every((r) => r.status === 'correct'));
  const effectiveDate = date || new Date().toISOString().split('T')[0];

  const { copied, isSharing, handleShare } = useShareResult({
    date: effectiveDate,
    guesses,
    maxAttempts,
    won: isWon,
    usedHint: !!usedHint,
    gameMessage,
    wordLength,
    hintRecord,
    isAuthenticated: gameplayType !== 'guest',
  });

  return (
    <div
      className={`mobile-gameplay-layout flex-1 flex flex-col justify-between min-h-0 min-w-0 w-full max-w-full overflow-x-hidden ${
        isSuperTiny ? 'px-1 pb-0 gap-0.5' : 'px-1.5 pb-1 gap-1.5'
      }`}
    >
      {/* 1. Active Playing Mode */}
      {!isFinished && (
        <>
          {/* Grid Container: uses my-auto instead of justify-center so short viewports NEVER clip top toolbar */}
          <div
            ref={containerRef}
            className="flex-1 flex flex-col items-center min-h-0 min-w-0 w-full max-w-full relative overflow-y-auto overflow-x-hidden overscroll-x-none scrollbar-hide"
          >
            <div className={`relative grid-wrapper-parent shrink-0 my-auto ${isSuperTiny ? 'py-0.5' : 'py-1'}`}>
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
                emptyGridOverlay={emptyGridOverlay}
                onHint={onHint}
                usedHint={usedHint}
                canShowHint={canShowHint}
                isHintLocked={isHintLocked}
                gameMessage={gameMessage}
                isBoardCollapsed={false}
              />
            </div>
          </div>

          <div ref={keyboardRef} className="w-full max-w-[500px] mx-auto pb-0.5 shrink-0 px-1">
            <Keyboard
              onChar={onChar}
              onDelete={onDelete}
              onEnter={onEnter}
              letterStatuses={keyboardStatuses}
              gameplayType="regular"
              wordLength={wordLength}
            />
          </div>
        </>
      )}

      {/* 2. Post-Game Completed Mode (Scrollable Stream with Generous Overflow) */}
      {isFinished && (
        <div
          ref={containerRef}
          className="flex-1 min-h-0 min-w-0 w-full max-w-full overflow-y-auto overflow-x-hidden overscroll-x-none touch-pan-y scrollbar-thin flex flex-col items-center justify-start gap-3 px-1 pt-1 pb-4"
        >
          {/* Collapsible Victory Board Card (Collapsed by default on mobile post-game) */}
          <div className="shrink-0 w-full max-w-sm min-w-0 flex flex-col items-center bg-slate-900/60 border border-white/10 rounded-2xl p-2.5 shadow-lg backdrop-blur-md">
            <div className="w-full flex items-center justify-between gap-2 px-2 py-1">
              <button
                type="button"
                onClick={() => setIsPostGameBoardExpanded((prev) => !prev)}
                className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
              >
                <span className={`text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0 ${isWon ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                  {isWon ? `${guesses.length}/${maxAttempts}` : 'X/' + maxAttempts}
                </span>
                <span className="text-sm font-bold text-white uppercase tracking-wide truncate">
                  {targetWord}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {!isPostGameBoardExpanded && (
                  <button
                    type="button"
                    disabled={isSharing}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleShare();
                    }}
                    aria-label="Share your result"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                  >
                    {isSharing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Share2 className="w-3.5 h-3.5" />
                    )}
                    <span>{copied ? 'Copied' : 'Share'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsPostGameBoardExpanded((prev) => !prev)}
                  className="flex items-center gap-1 text-xs font-semibold text-gray-400 hover:text-gray-200 transition-colors cursor-pointer"
                >
                  {isPostGameBoardExpanded ? 'Hide Grid' : 'View Grid'}
                  {isPostGameBoardExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isPostGameBoardExpanded && (
              <div className="mt-2 pt-2 border-t border-white/10 w-full flex flex-col items-center gap-3">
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
                  maxGridWidth={Math.min(gridDimensions.maxWidth, 240)}
                  maxGridHeight={180}
                  onToggleRules={onToggleRules}
                  showRules={showHelp}
                  onHint={onHint}
                  usedHint={usedHint}
                  canShowHint={canShowHint}
                  isHintLocked={isHintLocked}
                  gameMessage={gameMessage}
                  isBoardCollapsed={isBoardCollapsed}
                  onToggleBoardCollapse={onToggleBoardCollapse}
                />
                <div className="w-full">
                  <ShareCard
                    date={date || new Date().toISOString().split('T')[0]}
                    guesses={guesses}
                    maxAttempts={maxAttempts}
                    won={isWon}
                    usedHint={!!usedHint}
                    gameMessage={gameMessage}
                    wordLength={wordLength}
                    hintRecord={hintRecord}
                    isAuthenticated={gameplayType !== 'guest'}
                    showGrid={false}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Post-Game Hub Cards */}
          <div className="w-full max-w-sm min-w-0">
            <PostGameHub
              word={targetWord}
              guesses={guesses}
              maxAttempts={maxAttempts}
              isWon={guesses.some((g) => g.length === wordLength && g.every((r) => r.status === 'correct'))}
              usedHint={!!usedHint}
              gameMessage={gameMessage}
              date={date || new Date().toISOString().split('T')[0]}
              hintRecord={hintRecord}
              onNavigate={onNavigate || (() => { })}
              onOpenFreePlay={onOpenFreePlay}
              activeDailyMarathons={activeDailyMarathons}
              isMarathonLoading={isMarathonLoading}
              isMarathonError={isMarathonError}
              setSelectedChallengeId={setSelectedChallengeId}
              setIsChallengeOpen={setIsChallengeOpen}
              gameplayType={gameplayType}
              onClose={onClose}
              hideShareCard={true}
              liveEngagementContext={liveEngagementContext}
              onLaunchRecommendation={onLaunchRecommendation}
              onLaunchMarathonGame={onLaunchMarathonGame}
            />
          </div>
        </div>
      )}
    </div>
  );
};