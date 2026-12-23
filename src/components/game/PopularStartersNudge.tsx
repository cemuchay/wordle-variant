import React, { memo, useEffect, useState } from 'react';
import { X, Zap } from 'lucide-react';
import { useIsResponsive } from '../../hooks/useResponsive';
import {
  fetchPopularStarters,
  getCachedStartersSync,
} from '../../services/popularStartersService';

interface PopularStartersNudgeProps {
  wordLength: number;
  date?: string | null;
  visible: boolean;
  onSelectStarter: (word: string) => void;
  onDismiss?: () => void;
  variant?: 'overlay' | 'card';
}

const SKELETON_SLOTS = [0, 1, 2] as const;

function getSkeletonPillWidthClass(wordLength: number): string {
  if (wordLength <= 4) return 'w-[58px]';
  if (wordLength === 5) return 'w-[68px]';
  if (wordLength === 6) return 'w-[78px]';
  return 'w-[88px]';
}

export const PopularStartersNudge: React.FC<PopularStartersNudgeProps> = memo(
  ({ wordLength, date, visible, onSelectStarter, onDismiss, variant = 'overlay' }) => {
    const { isSuperTiny } = useIsResponsive();
    const scopeKey = `${date || ''}:${wordLength}`;
    const cachedSync = getCachedStartersSync(wordLength, date);

    const [fetchedState, setFetchedState] = useState<{
      scopeKey: string;
      words: string[];
    } | null>(null);

    const starters =
      cachedSync ??
      (fetchedState?.scopeKey === scopeKey ? fetchedState.words : null);
    const isLoading = starters === null;

    useEffect(() => {
      if (!visible || cachedSync !== null) return;
      let active = true;

      fetchPopularStarters(wordLength, date).then((words) => {
        if (active && words.length > 0) {
          setFetchedState({ scopeKey, words });
        }
      });

      return () => {
        active = false;
      };
    }, [wordLength, date, visible, scopeKey, cachedSync]);

    if (!visible) return null;
    if (!isLoading && starters.length === 0) return null;

    const skeletonWidth = getSkeletonPillWidthClass(wordLength);

    const isCompactOverlay = variant === 'overlay' && isSuperTiny;

    const content = (
      <div
        className={
          variant === 'card'
            ? 'w-full flex flex-col gap-2.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] animate-in fade-in duration-150'
            : isCompactOverlay
              ? 'pointer-events-auto flex flex-col items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#141416]/95 backdrop-blur-xl border border-white/[0.12] shadow-[0_8px_24px_rgba(0,0,0,0.55)] w-max max-w-[calc(100vw-24px)]'
              : 'pointer-events-auto flex flex-col items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#141416]/90 backdrop-blur-xl border border-white/[0.1] shadow-[0_8px_28px_rgba(0,0,0,0.45)] max-w-full'
        }
      >
        <div className={`w-full flex items-center justify-between ${isCompactOverlay ? 'gap-2' : 'gap-3'}`}>
          <div className={`flex items-center gap-1 font-medium text-white/60 tracking-tight whitespace-nowrap ${isCompactOverlay ? 'text-[10px]' : 'text-[11px] gap-1.5'}`}>
            <Zap
              size={isCompactOverlay ? 10 : 12}
              className={`text-emerald-400/90 shrink-0 ${isLoading ? 'animate-pulse' : ''}`}
            />
            <span>Try a starter</span>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss starter words"
              title="Dismiss"
              className={`${
                isCompactOverlay ? 'w-5 h-5 -mr-0.5' : 'w-6 h-6 -mr-1 -my-0.5'
              } rounded-full bg-white/[0.07] hover:bg-white/[0.16] active:scale-90 text-white/55 hover:text-white flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0`}
            >
              <X size={isCompactOverlay ? 10 : 12} />
            </button>
          )}
        </div>

        <div
          className={
            variant === 'card'
              ? 'grid grid-cols-3 gap-1.5 w-full'
              : isCompactOverlay
                ? 'flex items-center justify-center gap-1 flex-nowrap'
                : 'flex items-center justify-center gap-1.5 flex-wrap sm:flex-nowrap'
          }
          aria-busy={isLoading}
        >
          {isLoading
            ? SKELETON_SLOTS.map((slot) => (
                <div
                  key={slot}
                  data-testid="starter-loading-pill"
                  aria-hidden="true"
                  className={
                    variant === 'card'
                      ? 'h-9 w-full rounded-xl bg-white/[0.07] border border-white/[0.08] animate-pulse'
                      : isCompactOverlay
                        ? 'h-6 w-14 rounded-lg bg-white/[0.08] border border-white/[0.09] animate-pulse'
                        : `h-[30px] ${skeletonWidth} rounded-xl bg-white/[0.08] border border-white/[0.09] animate-pulse`
                  }
                />
              ))
            : starters.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={(e) => {
                    onSelectStarter(word);
                    e.currentTarget.blur();
                  }}
                  className={
                    variant === 'card'
                      ? 'h-9 px-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.15] active:scale-95 border border-white/[0.1] text-[12px] font-bold font-mono tracking-[0.1em] text-white transition-all duration-150 cursor-pointer flex items-center justify-center truncate animate-in fade-in duration-150'
                      : isCompactOverlay
                        ? 'px-2 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 border border-white/[0.11] text-[10px] font-bold font-mono tracking-[0.06em] text-white transition-all duration-150 cursor-pointer whitespace-nowrap animate-in fade-in duration-150'
                        : 'px-2.5 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 border border-white/[0.11] text-[12px] font-bold font-mono tracking-[0.12em] text-white transition-all duration-150 cursor-pointer whitespace-nowrap animate-in fade-in duration-150'
                  }
                >
                  {word}
                </button>
              ))}
        </div>
      </div>
    );

    if (variant === 'card') {
      return <div aria-label="Popular starter words">{content}</div>;
    }

    return (
      <div
        className={`absolute inset-x-0 ${
          isCompactOverlay ? 'bottom-1 px-1' : 'bottom-4 sm:bottom-5 px-3'
        } flex justify-center pointer-events-none z-20 animate-in fade-in zoom-in-95 duration-150`}
        aria-label="Popular starter words"
      >
        {content}
      </div>
    );
  },
);

PopularStartersNudge.displayName = 'PopularStartersNudge';
