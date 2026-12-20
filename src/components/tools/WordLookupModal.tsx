import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, History, Search, Sparkles, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { loadWordLists } from '../../data/words';
import type { GuessResult } from '../../types/game';
import { filterOfficialWords, searchLookupWords } from '../../utils/wordLookup';

export interface WordLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  wordLength: number;
  guesses: GuessResult[][];
  hintRecord?: { index: number; letter: string } | null;
  onSelectWord?: (word: string) => void;
  onOpenPreviousWords?: () => void;
  isChallenge?: boolean;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const COLUMNS = 3;
const ROW_HEIGHT = 48;
const OVERSCAN = 5;

interface GridRowProps {
  words: string[];
  top: number;
  onSelect: (word: string) => void;
}

const WordGridRow = memo(({ words, top, onSelect }: GridRowProps) => (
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
    className="px-4 py-1 grid grid-cols-3 gap-1.5"
  >
    {words.map((word) => (
      <button
        key={word}
        type="button"
        onClick={() => onSelect(word)}
        className="h-full rounded-xl bg-white/[0.045] hover:bg-white/[0.11] active:scale-[0.97] border border-white/[0.075] text-[13px] font-bold font-mono tracking-[0.12em] text-white transition-colors duration-100 cursor-pointer flex items-center justify-center truncate px-1"
      >
        {word}
      </button>
    ))}
  </div>
));
WordGridRow.displayName = 'WordGridRow';

export const WordLookupModal: React.FC<WordLookupModalProps> = ({
  isOpen,
  onClose,
  wordLength,
  guesses,
  hintRecord,
  onSelectWord,
  onOpenPreviousWords,
  isChallenge = false,
}) => {
  let isDynamicIslandVisible = false;
  try {
    const app = useApp();
    isDynamicIslandVisible = app.isDynamicIslandVisible;
  } catch {
    // Safe fallback outside AppContext
  }

  const [officialWords, setOfficialWords] = useState<string[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(440);

  // Load official words for the active length when opened
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadError(null);

    loadWordLists(wordLength, isChallenge)
      .then((data) => {
        if (!cancelled) {
          setOfficialWords(data.official);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Could not load word list.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, wordLength, isChallenge]);

  // Reset search filters when modal closes or length changes
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setSelectedLetter(null);
    }
  }, [isOpen, wordLength]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Measure virtualized scroll viewport
  useEffect(() => {
    if (!isOpen) return;
    const el = scrollRef.current;
    if (!el) return;

    const measure = () => setViewportHeight(el.clientHeight || 440);
    measure();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isOpen]);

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

  // Filter official words against current board clues (<0.3ms precompiled pass)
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

  // Apply search / A-Z filter
  const visibleWords = useMemo(() => {
    if (boardFiltered.isTooClose) return [];
    return searchLookupWords(boardFiltered.words, deferredQuery, selectedLetter);
  }, [boardFiltered, deferredQuery, selectedLetter]);

  // Reset scroll to top on filter change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [deferredQuery, selectedLetter, guesses.length]);

  const totalRows = Math.ceil(visibleWords.length / COLUMNS);
  const totalHeight = totalRows * ROW_HEIGHT;
  const startRow = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleRowCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
  const endRow = Math.min(totalRows, startRow + visibleRowCount);

  const slicedRows = useMemo(() => {
    const rows: { index: number; words: string[] }[] = [];
    for (let r = startRow; r < endRow; r++) {
      rows.push({
        index: r,
        words: visibleWords.slice(r * COLUMNS, r * COLUMNS + COLUMNS),
      });
    }
    return rows;
  }, [visibleWords, startRow, endRow]);

  const handleSelect = useCallback(
    (word: string) => {
      onSelectWord?.(word);
      onClose();
    },
    [onSelectWord, onClose],
  );

  const handleSwitchToPrevious = useCallback(() => {
    onClose();
    onOpenPreviousWords?.();
  }, [onClose, onOpenPreviousWords]);

  const topSafePadding = isDynamicIslandVisible
    ? 'calc(env(safe-area-inset-top, 0px) + 52px)'
    : 'calc(env(safe-area-inset-top, 0px) + 12px)';

  if (typeof document === 'undefined') return null;

  const isLoading = isOpen && !officialWords && !loadError;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="word-lookup-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[165] bg-[#0B0B0D]/95 backdrop-blur-2xl flex flex-col items-center select-none text-white overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Word Lookup"
        >
          <motion.div
            key="word-lookup-sheet"
            initial={{ opacity: 0, y: 16, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 460, damping: 40, mass: 0.8 }}
            style={{
              paddingTop: topSafePadding,
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            }}
            className="w-full max-w-lg h-full flex flex-col min-h-0"
          >
            {/* Header */}
            <header className="px-4 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/[0.07]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center shrink-0">
                  <BookOpen size={15} />
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-white m-0 truncate">
                    Word Lookup
                  </h2>
                  {officialWords && !boardFiltered.isTooClose && (
                    <span className="text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full bg-white/[0.07] text-white/65 border border-white/[0.08]">
                      {visibleWords.length}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {onOpenPreviousWords && !isChallenge && (
                  <button
                    type="button"
                    onClick={handleSwitchToPrevious}
                    className="h-8 px-2.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[11px] font-medium text-white/70 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Previous Words"
                  >
                    <History size={13} />
                    <span>Past</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Word Lookup"
                  className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.14] active:scale-92 border border-white/[0.08] flex items-center justify-center text-white/75 hover:text-white transition-all cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            {/* Controls: Search + A-Z Strip */}
            {!boardFiltered.isTooClose && (
              <div className="px-4 pt-3 pb-2.5 space-y-2.5 shrink-0 border-b border-white/[0.06]">
                <div className="relative flex items-center rounded-2xl bg-white/[0.06] focus-within:bg-white/[0.085] border border-white/[0.09] focus-within:border-white/25 transition-all">
                  <Search size={15} className="ml-3.5 text-white/40 shrink-0 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Filter ${wordLength}-letter words (use _ for blanks)...`}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Filter words"
                    className="w-full bg-transparent px-2.5 py-2.5 text-[13px] text-white placeholder:text-white/35 focus:outline-none select-text"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="mr-2.5 w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white/80 transition-colors cursor-pointer shrink-0"
                    >
                      <X size={11} />
                    </button>
                  )}
                </div>

                {/* Minimal A-Z Jump Strip */}
                <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide pb-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedLetter(null)}
                    className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold transition-colors shrink-0 cursor-pointer ${
                      selectedLetter === null
                        ? 'bg-white text-black'
                        : 'bg-white/[0.05] text-white/60 hover:text-white hover:bg-white/[0.1]'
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
                        className={`w-7 h-7 rounded-lg text-[11px] font-semibold transition-colors shrink-0 ${
                          isActive
                            ? 'bg-white text-black cursor-pointer'
                            : hasMatches
                              ? 'bg-white/[0.05] text-white/75 hover:text-white hover:bg-white/[0.12] cursor-pointer'
                              : 'bg-transparent text-white/20 cursor-default'
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Results Area */}
            <div
              ref={scrollRef}
              onScroll={handleScroll}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain relative"
            >
              {isLoading ? (
                <div className="px-4 py-3 grid grid-cols-3 gap-1.5">
                  {Array.from({ length: 18 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-10 rounded-xl bg-white/[0.04] border border-white/[0.06] animate-pulse"
                    />
                  ))}
                </div>
              ) : loadError ? (
                <div className="h-full flex items-center justify-center px-6 text-center text-sm text-white/60">
                  {loadError}
                </div>
              ) : boardFiltered.isTooClose ? (
                <div className="h-full flex flex-col items-center justify-center px-8 text-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center">
                    <Sparkles size={20} />
                  </div>
                  <p className="text-[15px] font-semibold text-white">Almost there</p>
                  <p className="text-xs text-white/50 max-w-[240px] leading-relaxed">
                    Only a few words match your clues — you&rsquo;ve got this.
                  </p>
                </div>
              ) : visibleWords.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center px-6 text-center gap-2">
                  <p className="text-sm font-medium text-white/80">No matching words</p>
                  {(query || selectedLetter) && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery('');
                        setSelectedLetter(null);
                      }}
                      className="mt-1 px-3.5 py-1.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      Reset filter
                    </button>
                  )}
                </div>
              ) : (
                <div
                  style={{ height: totalHeight + 16, position: 'relative' }}
                  className="w-full pt-2"
                >
                  {slicedRows.map((row) => (
                    <WordGridRow
                      key={row.index}
                      words={row.words}
                      top={row.index * ROW_HEIGHT + 8}
                      onSelect={handleSelect}
                    />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default WordLookupModal;
