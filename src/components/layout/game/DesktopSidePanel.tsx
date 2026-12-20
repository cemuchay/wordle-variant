import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BookOpen,
  ChevronRight,
  Flame,
  MessageSquare,
  PanelRightClose,
  Search,
  Snowflake,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import { loadWordLists } from '../../../data/words';
import type { GuessResult } from '../../../types/game';
import { filterOfficialWords, searchLookupWords } from '../../../utils/wordLookup';
import { PopularStartersNudge } from '../../game/PopularStartersNudge';
import { MiniLeaderboardSnapshot } from '../../postgame/MiniLeaderboardSnapshot';
import { ProtectedAvatar } from '../../chat/ProtectedAvatar';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const ROW_HEIGHT = 40;
const OVERSCAN = 4;

export interface DailyMarathonSummary {
  id: string;
  title?: string;
  word_length?: number;
}

export interface DesktopSidePanelProps {
  wordLength: number;
  maxAttempts: number;
  guesses: GuessResult[][];
  currentGuess: string;
  hintRecord: { letter: string; index: number; row?: number } | null;
  date: string;
  isGameOver: boolean;
  canShowWordLookup: boolean;
  shouldGlowLookup: boolean;
  isLookupExpanded: boolean;
  onSetLookupExpanded: (expanded: boolean) => void;
  onSelectWord?: (word: string) => void;
  showStarterCard: boolean;
  canRestoreStarters: boolean;
  onDismissStarters: () => void;
  onRestoreStarters: () => void;
  onCollapsePanel: () => void;
  onNavigate?: (item: 'play' | 'chat' | 'leaderboard' | 'challenges' | 'wordup') => void;
  activeDailyMarathons?: DailyMarathonSummary[];
  setSelectedChallengeId?: (id: string | null) => void;
  setIsChallengeOpen?: (open: boolean) => void;
  activeTab: 'tools' | 'live';
  onChangeTab: (tab: 'tools' | 'live') => void;
}

const formatShortDate = (isoDate: string): string => {
  try {
    const parts = isoDate.split('-').map(Number);
    if (parts.length === 3 && !parts.some(Number.isNaN)) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      return d.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }
  } catch {
    // Fallback below
  }
  return isoDate;
};

interface InlineLookupRowProps {
  words: string[];
  top: number;
  columns: number;
  onSelect: (word: string) => void;
}

const InlineLookupRow = memo(({ words, top, columns, onSelect }: InlineLookupRowProps) => (
  <div
    style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: ROW_HEIGHT,
      transform: `translate3d(0, ${top}px, 0)`,
      contain: 'layout style paint',
    }}
    className={`py-0.5 grid gap-1.5 ${columns === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}
  >
    {words.map((word) => (
      <button
        key={word}
        type="button"
        onClick={(e) => {
          onSelect(word);
          e.currentTarget.blur();
        }}
        className="h-full rounded-lg bg-white/[0.045] hover:bg-white/[0.12] active:scale-[0.97] border border-white/[0.075] text-[12px] font-bold font-mono tracking-[0.1em] text-white transition-colors duration-100 cursor-pointer flex items-center justify-center truncate px-1"
      >
        {word}
      </button>
    ))}
  </div>
));
InlineLookupRow.displayName = 'InlineLookupRow';

export const DesktopSidePanel: React.FC<DesktopSidePanelProps> = memo(
  ({
    wordLength,
    maxAttempts,
    guesses,
    hintRecord,
    date,
    isGameOver,
    canShowWordLookup,
    shouldGlowLookup,
    isLookupExpanded,
    onSetLookupExpanded,
    onSelectWord,
    showStarterCard,
    canRestoreStarters,
    onDismissStarters,
    onRestoreStarters,
    onCollapsePanel,
    onNavigate,
    activeDailyMarathons = [],
    setSelectedChallengeId,
    setIsChallengeOpen,
    activeTab,
    onChangeTab,
  }) => {
    const { stats, onlineUsers, profile } = useApp();

    const [officialWords, setOfficialWords] = useState<string[] | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [query, setQuery] = useState('');
    const deferredQuery = useDeferredValue(query);
    const [selectedLetter, setSelectedLetter] = useState<string | null>(null);

    const scrollRef = useRef<HTMLDivElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const [scrollTop, setScrollTop] = useState(0);
    const [viewportHeight, setViewportHeight] = useState(260);

    // Only load official word list once the user explicitly expands Inline Word Lookup
    useEffect(() => {
      if (!isLookupExpanded || !canShowWordLookup) return;
      let cancelled = false;
      setLoadError(null);

      loadWordLists(wordLength, false)
        .then((data) => {
          if (!cancelled) setOfficialWords(data.official);
        })
        .catch(() => {
          if (!cancelled) setLoadError('Could not load word list.');
        });

      return () => {
        cancelled = true;
      };
    }, [isLookupExpanded, canShowWordLookup, wordLength]);

    // Reset lookup search when puzzle length changes
    useEffect(() => {
      setQuery('');
      setSelectedLetter(null);
      setOfficialWords(null);
    }, [wordLength, date]);

    useEffect(() => {
      if (!isLookupExpanded) return;
      const el = scrollRef.current;
      if (!el) return;

      const measure = () => setViewportHeight(el.clientHeight || 260);
      measure();

      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
      }
      return undefined;
    }, [isLookupExpanded]);

    const handleScroll = useCallback(() => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        if (scrollRef.current) {
          setScrollTop(scrollRef.current.scrollTop);
        }
      });
    }, []);

    useEffect(
      () => () => {
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      },
      [],
    );

    const boardFiltered = useMemo(() => {
      if (!officialWords) {
        return {
          words: [] as string[],
          availableInitials: new Set<string>(),
          totalMatches: 0,
          isTooClose: false,
        };
      }
      return filterOfficialWords(officialWords, guesses, wordLength, hintRecord);
    }, [officialWords, guesses, wordLength, hintRecord]);

    const visibleWords = useMemo(() => {
      if (boardFiltered.isTooClose) return [];
      return searchLookupWords(boardFiltered.words, deferredQuery, selectedLetter);
    }, [boardFiltered, deferredQuery, selectedLetter]);

    useEffect(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = 0;
        setScrollTop(0);
      }
    }, [deferredQuery, selectedLetter, guesses.length]);

    const columns = wordLength >= 6 ? 2 : 3;
    const totalRows = Math.ceil(visibleWords.length / columns);
    const totalHeight = totalRows * ROW_HEIGHT;
    const startRow = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
    const visibleRowCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
    const endRow = Math.min(totalRows, startRow + visibleRowCount);

    const slicedRows = useMemo(() => {
      const rows: { index: number; words: string[] }[] = [];
      for (let r = startRow; r < endRow; r++) {
        rows.push({
          index: r,
          words: visibleWords.slice(r * columns, r * columns + columns),
        });
      }
      return rows;
    }, [visibleWords, startRow, endRow, columns]);

    const handlePrefetchWords = useCallback(() => {
      void loadWordLists(wordLength, false);
    }, [wordLength]);

    const handleSelectLookupWord = useCallback(
      (word: string) => {
        onSelectWord?.(word);
      },
      [onSelectWord],
    );

    const otherOnline = useMemo(
      () => onlineUsers.filter((u) => u.id && u.id !== profile?.id),
      [onlineUsers, profile?.id],
    );

    const gamesPlayed = stats?.gamesPlayed ?? 0;
    const winRate =
      gamesPlayed > 0 ? Math.round(((stats?.gamesWon ?? 0) / gamesPlayed) * 100) : null;
    const streak = stats?.currentStreak ?? 0;
    const isFrozen = Boolean(stats?.isFrozen);

    return (
      <aside
        aria-label="Puzzle inspector"
        className="w-[312px] xl:w-[332px] h-full shrink-0 flex flex-col bg-[#141416]/65 backdrop-blur-xl border-l border-white/[0.07] text-left select-none overflow-hidden"
      >
        {/* Inspector Header: Segmented Switch + Collapse (Focus Mode) */}
        <div className="h-12 px-3.5 border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Inspector view"
            className="flex items-center p-0.5 rounded-xl bg-white/[0.05] border border-white/[0.07]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'tools'}
              onClick={() => onChangeTab('tools')}
              className={`px-3 py-1 rounded-[10px] text-[11px] font-semibold transition-all cursor-pointer ${
                activeTab === 'tools'
                  ? 'bg-white/[0.12] text-white shadow-xs'
                  : 'text-white/50 hover:text-white/80'
              }`}
            >
              Tools
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'live'}
              onClick={() => onChangeTab('live')}
              className={`px-3 py-1 rounded-[10px] text-[11px] font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'live'
                  ? 'bg-white/[0.12] text-white shadow-xs'
                  : 'text-white/50 hover:text-white/80'
              }`}
            >
              <span>Live</span>
              {otherOnline.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onCollapsePanel}
            title="Focus mode (hide panel)"
            aria-label="Hide side panel"
            className="w-7 h-7 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.07] text-white/55 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <PanelRightClose size={14} />
          </button>
        </div>

        {/* Body */}
        {activeTab === 'tools' ? (
          <div className="flex-1 min-h-0 flex flex-col gap-3 p-3.5 overflow-hidden">
            {/* 1. Minimal Today's Puzzle Pulse Card */}
            <div className="rounded-2xl bg-white/[0.035] border border-white/[0.07] p-3.5 space-y-3 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-white/90 tracking-tight truncate">
                    {formatShortDate(date)}
                  </div>
                  <div className="text-[11px] text-white/45 mt-0.5">
                    {wordLength} letters · {maxAttempts} tries
                  </div>
                </div>

                <div
                  className={`h-7 px-2.5 rounded-xl border flex items-center gap-1 text-[11px] font-bold tabular-nums shrink-0 ${
                    isFrozen
                      ? 'bg-sky-500/12 border-sky-400/25 text-sky-300'
                      : streak > 0
                        ? 'bg-amber-500/12 border-amber-400/25 text-amber-300'
                        : 'bg-white/[0.04] border-white/[0.08] text-white/45'
                  }`}
                  title={isFrozen ? 'Streak frozen' : 'Current streak'}
                >
                  {isFrozen ? (
                    <Snowflake size={12} className="shrink-0" />
                  ) : (
                    <Flame size={12} className={streak > 0 ? 'fill-amber-400/30 shrink-0' : 'shrink-0'} />
                  )}
                  <span>{streak}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                <div className="flex items-center gap-1.5" aria-label={`Attempt ${guesses.length} of ${maxAttempts}`}>
                  {Array.from({ length: maxAttempts }).map((_, idx) => {
                    const past = guesses[idx];
                    const isRowWon =
                      past &&
                      past.length === wordLength &&
                      past.every((r) => r.status === 'correct');
                    const isCurrent = !isGameOver && idx === guesses.length;
                    return (
                      <span
                        key={idx}
                        className={`w-2 h-2 rounded-full transition-all ${
                          isRowWon
                            ? 'bg-correct'
                            : past
                              ? 'bg-white/65'
                              : isCurrent
                                ? 'bg-white/20 ring-1 ring-white/45'
                                : 'bg-white/10'
                        }`}
                      />
                    );
                  })}
                </div>

                <span className="text-[11px] text-white/45 tabular-nums">
                  {winRate !== null ? `${winRate}% win` : 'Daily'}
                </span>
              </div>
            </div>

            {/* 2. Docked Popular Starters (Before Guess 1) */}
            {showStarterCard && onSelectWord && (
              <div className="shrink-0">
                <PopularStartersNudge
                  wordLength={wordLength}
                  date={date}
                  visible={true}
                  variant="card"
                  onSelectStarter={onSelectWord}
                  onDismiss={onDismissStarters}
                />
              </div>
            )}

            {!showStarterCard && canRestoreStarters && (
              <button
                type="button"
                onClick={onRestoreStarters}
                className="w-full shrink-0 px-3.5 py-2.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.065] border border-white/[0.07] flex items-center justify-between text-[12px] text-white/65 hover:text-white transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Zap size={13} className="text-emerald-400/85" />
                  <span>Show starter words</span>
                </span>
                <ChevronRight size={14} className="text-white/35" />
              </button>
            )}

            {/* 3. Inline Official Word Lookup (Collapsed by Default) */}
            {canShowWordLookup && !isGameOver && (
              !isLookupExpanded ? (
                <button
                  type="button"
                  onClick={() => onSetLookupExpanded(true)}
                  onPointerEnter={handlePrefetchWords}
                  className={`w-full shrink-0 rounded-2xl p-3.5 border flex items-center justify-between gap-3 transition-all cursor-pointer text-left group ${
                    shouldGlowLookup
                      ? 'bg-emerald-500/[0.09] border-emerald-400/35 shadow-[0_0_18px_rgba(52,211,153,0.16)] hover:bg-emerald-500/[0.14]'
                      : 'bg-white/[0.035] border-white/[0.07] hover:bg-white/[0.065] hover:border-white/[0.12]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 relative ${
                        shouldGlowLookup
                          ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                          : 'bg-white/[0.05] border-white/[0.08] text-white/70 group-hover:text-white'
                      }`}
                    >
                      {shouldGlowLookup && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse"
                        />
                      )}
                      <BookOpen size={15} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-white/90 truncate">
                        Word Lookup
                      </div>
                      <div className="text-[11px] text-white/45 truncate">
                        Browse matching words A–Z
                      </div>
                    </div>
                  </div>
                  <ChevronRight
                    size={15}
                    className="text-white/35 group-hover:text-white/75 group-hover:translate-x-0.5 transition-all shrink-0"
                  />
                </button>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col rounded-2xl bg-white/[0.03] border border-white/[0.08] overflow-hidden">
                  {/* Lookup Header */}
                  <div className="px-3 py-2.5 border-b border-white/[0.06] flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <BookOpen size={14} className="text-emerald-400 shrink-0" />
                      <span className="text-[12px] font-semibold text-white truncate">
                        Word Lookup
                      </span>
                      {officialWords && !boardFiltered.isTooClose && (
                        <span className="text-[10px] font-medium tabular-nums px-1.5 py-0.5 rounded-full bg-white/[0.07] text-white/60">
                          {visibleWords.length}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSetLookupExpanded(false)}
                      aria-label="Collapse Word Lookup"
                      className="w-6 h-6 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-white/60 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </div>

                  {/* Search + A-Z Controls */}
                  {!boardFiltered.isTooClose && (
                    <div className="px-3 py-2 space-y-2 border-b border-white/[0.06] shrink-0">
                      <div className="relative flex items-center rounded-xl bg-white/[0.05] focus-within:bg-white/[0.08] border border-white/[0.08] focus-within:border-white/20 transition-all">
                        <Search size={13} className="ml-2.5 text-white/35 shrink-0 pointer-events-none" />
                        <input
                          type="text"
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                          placeholder={`Filter ${wordLength}L (_ for blanks)`}
                          autoComplete="off"
                          autoCorrect="off"
                          spellCheck={false}
                          aria-label="Filter matching words"
                          className="w-full bg-transparent px-2 py-1.5 text-[12px] text-white placeholder:text-white/35 focus:outline-none select-text"
                        />
                        {query && (
                          <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Clear filter"
                            className="mr-2 w-4.5 h-4.5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white/80 cursor-pointer shrink-0"
                          >
                            <X size={10} />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-hide pb-0.5">
                        <button
                          type="button"
                          onClick={() => setSelectedLetter(null)}
                          className={`h-6 px-2 rounded-md text-[10px] font-semibold transition-colors shrink-0 cursor-pointer ${
                            selectedLetter === null
                              ? 'bg-white text-black'
                              : 'bg-white/[0.05] text-white/55 hover:text-white hover:bg-white/[0.1]'
                          }`}
                        >
                          All
                        </button>
                        {ALPHABET.map((letter) => {
                          const hasMatches = boardFiltered.availableInitials.has(letter);
                          const isActive = selectedLetter === letter;
                          return (
                            <button
                              key={letter}
                              type="button"
                              disabled={!hasMatches}
                              onClick={() => setSelectedLetter(isActive ? null : letter)}
                              className={`w-6 h-6 rounded-md text-[10px] font-semibold transition-colors shrink-0 ${
                                isActive
                                  ? 'bg-white text-black cursor-pointer'
                                  : hasMatches
                                    ? 'bg-white/[0.05] text-white/75 hover:text-white hover:bg-white/[0.12] cursor-pointer'
                                    : 'bg-transparent text-white/15 cursor-default'
                              }`}
                            >
                              {letter}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Virtualized Word Results */}
                  <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 scrollbar-thin relative"
                  >
                    {!officialWords && !loadError ? (
                      <div className="py-2.5 grid grid-cols-2 gap-1.5">
                        {Array.from({ length: 10 }).map((_, idx) => (
                          <div
                            key={idx}
                            className="h-8 rounded-lg bg-white/[0.04] animate-pulse"
                          />
                        ))}
                      </div>
                    ) : loadError ? (
                      <div className="h-full flex items-center justify-center py-6 text-xs text-white/55 text-center">
                        {loadError}
                      </div>
                    ) : boardFiltered.isTooClose ? (
                      <div className="h-full flex flex-col items-center justify-center py-6 px-3 text-center gap-2">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center">
                          <Sparkles size={16} />
                        </div>
                        <p className="text-xs font-semibold text-white">Almost there</p>
                        <p className="text-[11px] text-white/50 leading-relaxed">
                          Only a few words match your clues — you&rsquo;ve got this.
                        </p>
                      </div>
                    ) : visibleWords.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center py-6 text-center gap-2">
                        <p className="text-xs text-white/60">No matching words</p>
                        {(query || selectedLetter) && (
                          <button
                            type="button"
                            onClick={() => {
                              setQuery('');
                              setSelectedLetter(null);
                            }}
                            className="px-3 py-1 rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-[11px] text-white cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    ) : (
                      <div
                        style={{ height: totalHeight + 12, position: 'relative' }}
                        className="w-full"
                      >
                        {slicedRows.map((row) => (
                          <InlineLookupRow
                            key={row.index}
                            words={row.words}
                            top={row.index * ROW_HEIGHT + 6}
                            columns={columns}
                            onSelect={handleSelectLookupWord}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {/* Minimal Keyboard Hint Footer */}
            <div className="mt-auto pt-1 text-[10.5px] text-white/35 flex items-center justify-center gap-1.5 shrink-0">
              <span>Type to play</span>
              <span>·</span>
              <span>Enter to submit</span>
              {wordLength > 5 && (
                <>
                  <span>·</span>
                  <span>Click cell</span>
                </>
              )}
            </div>
          </div>
        ) : (
          /* Live Tab: Leaderboard, Active Daily Marathon & Online Community */
          <div className="flex-1 min-h-0 overflow-y-auto scrollbar-thin p-3.5 space-y-3">
            <MiniLeaderboardSnapshot
              onOpenLeaderboard={() => onNavigate?.('leaderboard')}
            />

            {/* Active Daily Event / Marathon */}
            {activeDailyMarathons.length > 0 && (
              <div className="rounded-2xl bg-white/[0.035] border border-white/[0.08] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                    <Trophy size={13} />
                    <span>Live Event</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate?.('challenges')}
                    className="text-[10.5px] text-white/45 hover:text-white transition-colors cursor-pointer"
                  >
                    All
                  </button>
                </div>

                {activeDailyMarathons.slice(0, 2).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setSelectedChallengeId?.(ch.id);
                      setIsChallengeOpen?.(true);
                    }}
                    className="w-full p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] flex items-center justify-between gap-2 transition-colors cursor-pointer text-left"
                  >
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-white truncate">
                        {ch.title || 'Daily Marathon'}
                      </div>
                      <div className="text-[10.5px] text-white/45 truncate">
                        {ch.word_length ? `${ch.word_length}L` : 'Challenge'} · Active now
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-white/35 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {/* Online Friends & Quick Chat Jump */}
            <div className="rounded-2xl bg-white/[0.035] border border-white/[0.08] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white/80">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      otherOnline.length > 0 ? 'bg-emerald-400' : 'bg-white/25'
                    }`}
                  />
                  <span>
                    {otherOnline.length > 0
                      ? `${otherOnline.length} Online`
                      : 'Community Chat'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate?.('chat')}
                  className="text-[10.5px] font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                >
                  <MessageSquare size={11} />
                  <span>Open</span>
                </button>
              </div>

              {otherOnline.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {otherOnline.slice(0, 8).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onNavigate?.('chat')}
                      className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] transition-colors cursor-pointer"
                    >
                      <ProtectedAvatar
                        userId={u.id}
                        src={u.avatar_url}
                        username={u.username}
                        className="w-4 h-4 rounded-full"
                      />
                      <span className="text-[11px] text-white/80 max-w-[84px] truncate">
                        {u.username}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-white/45 leading-relaxed">
                  Chat with other players or jump into a challenge.
                </p>
              )}
            </div>
          </div>
        )}
      </aside>
    );
  },
);

DesktopSidePanel.displayName = 'DesktopSidePanel';
