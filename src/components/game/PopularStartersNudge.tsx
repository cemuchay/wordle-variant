import React, { memo, useEffect, useState } from 'react';
import { X, Zap } from 'lucide-react';
import {
  fetchPopularStarters,
  getInitialStartersSync,
} from '../../services/popularStartersService';

interface PopularStartersNudgeProps {
  wordLength: number;
  date?: string | null;
  visible: boolean;
  onSelectStarter: (word: string) => void;
  onDismiss?: () => void;
  variant?: 'overlay' | 'card';
}

export const PopularStartersNudge: React.FC<PopularStartersNudgeProps> = memo(
  ({ wordLength, date, visible, onSelectStarter, onDismiss, variant = 'overlay' }) => {
    const [starters, setStarters] = useState<string[]>(() =>
      getInitialStartersSync(wordLength, date),
    );

    useEffect(() => {
      let active = true;
      setStarters(getInitialStartersSync(wordLength, date));

      if (!visible) return;

      fetchPopularStarters(wordLength, date).then((words) => {
        if (active && words.length > 0) {
          setStarters(words);
        }
      });

      return () => {
        active = false;
      };
    }, [wordLength, date, visible]);

    if (!visible || starters.length === 0) return null;

    const content = (
      <div
        className={
          variant === 'card'
            ? 'w-full flex flex-col gap-2.5 p-3.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] animate-in fade-in duration-150'
            : 'pointer-events-auto flex flex-col items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#141416]/90 backdrop-blur-xl border border-white/[0.1] shadow-[0_8px_28px_rgba(0,0,0,0.45)] max-w-full'
        }
      >
        <div className="w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-white/60 tracking-tight">
            <Zap size={12} className="text-emerald-400/90 shrink-0" />
            <span>Try a starter</span>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss starter words"
              title="Dismiss"
              className="w-6 h-6 -mr-1 -my-0.5 rounded-full bg-white/[0.07] hover:bg-white/[0.16] active:scale-90 text-white/55 hover:text-white flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div
          className={
            variant === 'card'
              ? 'grid grid-cols-3 gap-1.5 w-full'
              : 'flex items-center justify-center gap-1.5 flex-wrap sm:flex-nowrap'
          }
        >
          {starters.map((word) => (
            <button
              key={word}
              type="button"
              onClick={(e) => {
                onSelectStarter(word);
                e.currentTarget.blur();
              }}
              className={
                variant === 'card'
                  ? 'h-9 px-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.15] active:scale-95 border border-white/[0.1] text-[12px] font-bold font-mono tracking-[0.1em] text-white transition-all duration-150 cursor-pointer flex items-center justify-center truncate'
                  : 'px-2.5 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] active:scale-95 border border-white/[0.11] text-[12px] font-bold font-mono tracking-[0.12em] text-white transition-all duration-150 cursor-pointer whitespace-nowrap'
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
        className="absolute inset-x-0 bottom-4 sm:bottom-5 flex justify-center px-3 pointer-events-none z-20 animate-in fade-in zoom-in-95 duration-150"
        aria-label="Popular starter words"
      >
        {content}
      </div>
    );
  },
);

PopularStartersNudge.displayName = 'PopularStartersNudge';
