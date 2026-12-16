import React, {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  History,
  Info,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import {
  checkExactWordStatus,
  filterPreviousWords,
  loadPreviousWordsDataset,
  subtractDays,
  type PreviousWordEntry,
  type PreviousWordsDataset,
} from "../../services/previousWordsService";

export interface PreviousWordsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  gameDate?: string | null;
}

type DatePreset = "all" | "30d" | "6m" | "custom";

const ROW_HEIGHT = 68;
const OVERSCAN = 6;

const LENGTH_BADGE_STYLES: Record<number, string> = {
  3: "bg-sky-500/15 text-sky-300 border-sky-400/25",
  4: "bg-indigo-500/15 text-indigo-300 border-indigo-400/25",
  5: "bg-emerald-500/15 text-emerald-300 border-emerald-400/25",
  6: "bg-amber-500/15 text-amber-300 border-amber-400/25",
  7: "bg-rose-500/15 text-rose-300 border-rose-400/25",
};

/**
 * Renders word text with subtle accent highlight on the matched substring.
 */
const HighlightedWord = memo(
  ({ word, query }: { word: string; query: string }) => {
    const trimmed = query.trim().toUpperCase();
    if (!trimmed || !/^[A-Z]+$/.test(trimmed)) {
      return <>{word}</>;
    }
    const idx = word.indexOf(trimmed);
    if (idx === -1) return <>{word}</>;

    return (
      <>
        {word.slice(0, idx)}
        <span className="text-correct bg-correct/15 rounded px-0.5">
          {word.slice(idx, idx + trimmed.length)}
        </span>
        {word.slice(idx + trimmed.length)}
      </>
    );
  },
);
HighlightedWord.displayName = "HighlightedWord";

interface WordRowProps {
  entry: PreviousWordEntry;
  top: number;
  highlightQuery: string;
}

const WordRow = memo(({ entry, top, highlightQuery }: WordRowProps) => {
  const badgeStyle =
    LENGTH_BADGE_STYLES[entry.length] ??
    "bg-white/10 text-white/80 border-white/15";

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: ROW_HEIGHT,
        transform: `translate3d(0, ${top}px, 0)`,
        contain: "layout style paint",
      }}
      className="px-4 py-1.5"
    >
      <div className="h-full w-full rounded-2xl bg-white/[0.035] hover:bg-white/[0.06] border border-white/[0.065] px-3.5 flex items-center justify-between gap-3 transition-colors duration-150">
        {/* Left: Puzzle number & Word */}
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[11px] font-semibold tabular-nums text-white/30 w-9 text-left shrink-0">
            #{entry.puzzleNumber}
          </span>

          <div className="flex flex-col items-start min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-bold tracking-[0.14em] text-white font-mono">
                <HighlightedWord word={entry.word} query={highlightQuery} />
              </span>
              {entry.isWithinSixMonths && (
                <span
                  className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)] shrink-0"
                  title="Used within the last 6 months — protected from repeat"
                />
              )}
            </div>
            <span className="text-[11px] text-white/45 font-medium truncate">
              {entry.displayDate} &middot; {entry.dayOfWeek}
            </span>
          </div>
        </div>

        {/* Right: Length Pill */}
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-lg border shrink-0 tabular-nums ${badgeStyle}`}
        >
          {entry.length}L
        </span>
      </div>
    </div>
  );
});
WordRow.displayName = "WordRow";

export const PreviousWordsModal: React.FC<PreviousWordsModalProps> = ({
  isOpen,
  onClose,
  isAuthenticated,
  gameDate,
}) => {
  let isDynamicIslandVisible = false;
  try {
    const app = useApp();
    isDynamicIslandVisible = app.isDynamicIslandVisible;
  } catch {
    // Safe fallback if mounted outside AppContext (e.g., tests)
  }

  const loadKey = `${isAuthenticated ? "auth" : "guest"}_${gameDate ?? ""}`;
  const [loadState, setLoadState] = useState<{
    key: string;
    dataset: PreviousWordsDataset | null;
    error: string | null;
  }>({ key: "", dataset: null, error: null });
  const [retryToken, setRetryToken] = useState(0);

  const dataset = loadState.key === loadKey ? loadState.dataset : null;
  const error = loadState.key === loadKey ? loadState.error : null;
  const isLoading = isOpen && !dataset && !error;

  // Filters
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [selectedLength, setSelectedLength] = useState<number | null>(null);
  const [datePreset, setDatePreset] = useState<DatePreset>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isDateDrawerOpen, setIsDateDrawerOpen] = useState(false);
  const [isInfoExpanded, setIsInfoExpanded] = useState(true);

  // Virtualizer state
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);

  // Load dataset when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    loadPreviousWordsDataset(isAuthenticated, gameDate)
      .then((loaded) => {
        if (!cancelled) {
          setLoadState({ key: loadKey, dataset: loaded, error: null });
        }
      })
      .catch((err) => {
        console.error("[PreviousWordsModal] Failed to load history:", err);
        if (!cancelled) {
          setLoadState({
            key: loadKey,
            dataset: null,
            error: "Could not load previous daily answers. Please try again.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, isAuthenticated, gameDate, loadKey, retryToken]);

  // Escape to close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Observe scroll viewport height for accurate virtualization
  useEffect(() => {
    if (!isOpen) return;
    const el = scrollContainerRef.current;
    if (!el) return;

    const measure = () => {
      setViewportHeight(el.clientHeight || 480);
    };
    measure();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen, isDateDrawerOpen, isInfoExpanded]);

  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (scrollContainerRef.current) {
        setScrollTop(scrollContainerRef.current.scrollTop);
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  // Apply date presets
  const handleSelectDatePreset = useCallback(
    (preset: DatePreset) => {
      setDatePreset(preset);
      if (!dataset) return;

      if (preset === "all") {
        setStartDate("");
        setEndDate("");
        setIsDateDrawerOpen(false);
      } else if (preset === "30d") {
        const from = subtractDays(dataset.maxDate, 29);
        setStartDate(from < dataset.minDate ? dataset.minDate : from);
        setEndDate(dataset.maxDate);
        setIsDateDrawerOpen(false);
      } else if (preset === "6m") {
        const from = dataset.sixMonthCutoff;
        setStartDate(from < dataset.minDate ? dataset.minDate : from);
        setEndDate(dataset.maxDate);
        setIsDateDrawerOpen(false);
      } else {
        // Custom
        setStartDate((prev) => prev || dataset.minDate);
        setEndDate((prev) => prev || dataset.maxDate);
        setIsDateDrawerOpen(true);
      }
    },
    [dataset],
  );

  const handleResetFilters = useCallback(() => {
    setQuery("");
    setSelectedLength(null);
    setDatePreset("all");
    setStartDate("");
    setEndDate("");
    setIsDateDrawerOpen(false);
  }, []);

  const hasActiveFilters = Boolean(
    query.trim() || selectedLength !== null || startDate || endDate,
  );

  const isDateRangeInverted = Boolean(
    startDate && endDate && startDate > endDate,
  );

  // Filtered list (runs on deferredQuery for smooth typing)
  const filteredEntries = useMemo(() => {
    if (!dataset) return [];
    return filterPreviousWords(dataset.entries, {
      query: deferredQuery,
      length: selectedLength,
      startDate,
      endDate,
    });
  }, [dataset, deferredQuery, selectedLength, startDate, endDate]);

  // O(1) exact word status check across the full history
  const exactWordStatus = useMemo(
    () => checkExactWordStatus(dataset, deferredQuery),
    [dataset, deferredQuery],
  );

  // Scroll back to top whenever filter results change
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      setScrollTop(0);
    }
  }, [deferredQuery, selectedLength, startDate, endDate]);

  // Compute virtualized slice
  const totalCount = filteredEntries.length;
  const totalHeight = totalCount * ROW_HEIGHT;
  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(totalCount, startIndex + visibleCount);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(startIndex, endIndex),
    [filteredEntries, startIndex, endIndex],
  );

  const topSafePadding = isDynamicIslandVisible
    ? "calc(env(safe-area-inset-top, 0px) + 52px)"
    : "calc(env(safe-area-inset-top, 0px) + 12px)";

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="previous-words-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-[165] bg-[#0B0B0D]/95 backdrop-blur-2xl flex flex-col items-center select-none text-white overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Search Previous Words"
        >
          <motion.div
            key="previous-words-sheet"
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.985 }}
            transition={{
              type: "spring",
              stiffness: 440,
              damping: 38,
              mass: 0.8,
            }}
            style={{
              paddingTop: topSafePadding,
              paddingBottom: "env(safe-area-inset-bottom, 0px)",
            }}
            className="w-full max-w-lg h-full flex flex-col min-h-0"
          >
            {/* Sticky Frosted Header */}
            <header className="px-4 pb-3 flex items-center justify-between gap-2 shrink-0 border-b border-white/[0.07]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center shrink-0">
                  <History size={16} />
                </div>
                <div className="text-left min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[16px] font-bold tracking-[-0.02em] text-white m-0 leading-tight truncate">
                      Previous Words
                    </h2>
                    {dataset && (
                      <span className="text-[11px] font-semibold tabular-nums px-2 py-0.5 rounded-full bg-white/[0.07] text-white/70 border border-white/[0.08]">
                        {hasActiveFilters
                          ? `${filteredEntries.length} / ${dataset.entries.length}`
                          : dataset.entries.length}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-white/45 leading-tight truncate">
                    Latest first &middot; up to{" "}
                    {dataset ? dataset.entries[0]?.displayDate ?? "yesterday" : "yesterday"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsInfoExpanded((v) => !v)}
                  aria-label="Toggle 6-month repeat rule info"
                  aria-expanded={isInfoExpanded}
                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-92 ${
                    isInfoExpanded
                      ? "bg-emerald-500/20 border-emerald-400/35 text-emerald-300"
                      : "bg-white/[0.06] border-white/[0.08] text-white/65 hover:text-white hover:bg-white/[0.11]"
                  }`}
                  title="Repeat Policy Info"
                >
                  <Info size={15} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Previous Words"
                  className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-92 border border-white/[0.08] flex items-center justify-center text-white/75 hover:text-white transition-all duration-150 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </header>

            {/* Controls Stack */}
            <div className="px-4 pt-3 pb-2.5 space-y-2.5 shrink-0 border-b border-white/[0.06] bg-[#0B0B0D]/80 backdrop-blur-xl">
              {/* 6-Month No-Repeat Info Section */}
              <AnimatePresence initial={false}>
                {isInfoExpanded && (
                  <motion.div
                    key="repeat-rule-info"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="p-3 rounded-2xl bg-emerald-500/[0.075] border border-emerald-400/20 flex items-start gap-2.5 text-left">
                      <div className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck size={15} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-emerald-300 tracking-[-0.01em]">
                            No-Repeat Guarantee (6+ Months)
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsInfoExpanded(false)}
                            className="text-[10px] font-medium text-white/40 hover:text-white/70 transition-colors cursor-pointer"
                          >
                            Hide
                          </button>
                        </div>
                        <p className="text-[11px] text-white/65 leading-relaxed">
                          A word cannot be repeated as the daily answer for at
                          least <strong className="text-white/90 font-semibold">6 months</strong>.
                          Entries with a{" "}
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 align-middle mx-0.5" />{" "}
                          dot appeared within the last 6 months. Today&rsquo;s word is
                          hidden to prevent spoilers.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Spotlight Search Input */}
              <div className="relative flex items-center rounded-2xl bg-white/[0.06] focus-within:bg-white/[0.085] border border-white/[0.09] focus-within:border-white/25 transition-all duration-150">
                <Search
                  size={15}
                  className="ml-3.5 text-white/45 shrink-0 pointer-events-none"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search word, date (2026-07), or #number..."
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  aria-label="Search previous words"
                  className="w-full bg-transparent px-2.5 py-2.5 text-[13px] text-white placeholder:text-white/35 focus:outline-none select-text"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="mr-2.5 w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white/80 transition-colors cursor-pointer shrink-0"
                  >
                    <X size={11} />
                  </button>
                )}
              </div>

              {/* Instant Exact-Word Status Check Banner */}
              {exactWordStatus && (
                <div
                  className={`px-3 py-2 rounded-xl border text-left flex items-center gap-2 text-[11px] ${
                    exactWordStatus.used
                      ? "bg-emerald-500/10 border-emerald-400/25 text-emerald-200"
                      : "bg-white/[0.04] border-white/[0.08] text-white/70"
                  }`}
                >
                  {exactWordStatus.used ? (
                    <>
                      <CheckCircle2
                        size={14}
                        className="text-emerald-400 shrink-0"
                      />
                      <span className="truncate">
                        <strong className="font-mono tracking-wider text-white">
                          {exactWordStatus.word}
                        </strong>{" "}
                        was used on{" "}
                        <strong className="text-white">
                          {exactWordStatus.latestMatch?.displayDate}
                        </strong>{" "}
                        (#{exactWordStatus.latestMatch?.puzzleNumber})
                        {exactWordStatus.withinSixMonths
                          ? " · Won't repeat soon"
                          : ""}
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles
                        size={14}
                        className="text-white/45 shrink-0"
                      />
                      <span className="truncate">
                        <strong className="font-mono tracking-wider text-white">
                          {exactWordStatus.word}
                        </strong>{" "}
                        has not been a previous daily answer yet
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Word Length Filter — Apple Segmented Pill Control */}
              <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/[0.045] border border-white/[0.07] overflow-x-auto scrollbar-hide">
                {[null, ...(dataset?.availableLengths ?? [3, 4, 5, 6, 7])].map(
                  (len) => {
                    const isActive = selectedLength === len;
                    const label = len === null ? "All" : `${len}L`;

                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => setSelectedLength(len)}
                        className={`relative flex-1 min-w-[44px] py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${
                          isActive
                            ? "text-white"
                            : "text-white/50 hover:text-white/80"
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="prev-words-length-pill"
                            transition={{
                              type: "spring",
                              stiffness: 500,
                              damping: 38,
                            }}
                            className="absolute inset-0 rounded-xl bg-white/[0.13] border border-white/[0.12] shadow-xs"
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    );
                  },
                )}
              </div>

              {/* Date Range Quick Presets & Custom Toggle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 flex-wrap">
                    {(
                      [
                        { id: "all", label: "All Time" },
                        { id: "30d", label: "30 Days" },
                        { id: "6m", label: "6 Months" },
                        { id: "custom", label: "Custom" },
                      ] as const
                    ).map((preset) => {
                      const active = datePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectDatePreset(preset.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all duration-150 cursor-pointer flex items-center gap-1 ${
                            active
                              ? "bg-white text-black border-white font-semibold shadow-xs"
                              : "bg-white/[0.04] text-white/60 border-white/[0.08] hover:text-white hover:bg-white/[0.08]"
                          }`}
                        >
                          {preset.id === "custom" && <Calendar size={11} />}
                          <span>{preset.label}</span>
                          {preset.id === "custom" && (
                            <ChevronDown
                              size={11}
                              className={`transition-transform duration-150 ${
                                isDateDrawerOpen ? "rotate-180" : ""
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-[11px] font-medium text-white/55 hover:text-white flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0"
                    >
                      <RotateCcw size={11} />
                      <span>Reset</span>
                    </button>
                  )}
                </div>

                {/* Custom Date Range Pickers */}
                <AnimatePresence initial={false}>
                  {isDateDrawerOpen && (
                    <motion.div
                      key="custom-date-drawer"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="p-2.5 rounded-2xl bg-white/[0.04] border border-white/[0.08] grid grid-cols-2 gap-2 text-left">
                        <label className="flex flex-col gap-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45 px-1">
                            From
                          </span>
                          <input
                            type="date"
                            value={startDate}
                            min={dataset?.minDate}
                            max={dataset?.maxDate}
                            onChange={(e) => {
                              setDatePreset("custom");
                              setStartDate(e.target.value);
                            }}
                            className="w-full rounded-xl bg-white/[0.06] border border-white/[0.1] px-2.5 py-1.5 text-[12px] text-white [color-scheme:dark] focus:outline-none focus:border-white/30"
                          />
                        </label>

                        <label className="flex flex-col gap-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45 px-1">
                            To
                          </span>
                          <input
                            type="date"
                            value={endDate}
                            min={dataset?.minDate}
                            max={dataset?.maxDate}
                            onChange={(e) => {
                              setDatePreset("custom");
                              setEndDate(e.target.value);
                            }}
                            className="w-full rounded-xl bg-white/[0.06] border border-white/[0.1] px-2.5 py-1.5 text-[12px] text-white [color-scheme:dark] focus:outline-none focus:border-white/30"
                          />
                        </label>

                        {isDateRangeInverted && (
                          <p className="col-span-2 text-[10px] text-amber-300/90 px-1">
                            Start date is after end date — showing answers between{" "}
                            {endDate} and {startDate}.
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Virtualized Results List */}
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain relative"
            >
              {isLoading ? (
                <div className="px-4 py-3 space-y-2.5">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-[56px] rounded-2xl bg-white/[0.04] border border-white/[0.06] animate-pulse"
                    />
                  ))}
                </div>
              ) : error ? (
                <div className="h-full flex flex-col items-center justify-center px-6 text-center gap-3">
                  <p className="text-sm text-white/70">{error}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setLoadState({ key: "", dataset: null, error: null });
                      setRetryToken((n) => n + 1);
                    }}
                    className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 transition-colors cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredEntries.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center px-6 text-center gap-3 py-12">
                  <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-white/40">
                    <Search size={20} />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-white">
                      No matching words found
                    </p>
                    <p className="text-xs text-white/45 max-w-[260px]">
                      Try a different search term, word length, or expand your
                      date range.
                    </p>
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-1 px-4 py-1.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.12] text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div
                  style={{ height: totalHeight + 16, position: "relative" }}
                  className="w-full pt-2"
                >
                  {visibleEntries.map((entry, i) => (
                    <WordRow
                      key={entry.date}
                      entry={entry}
                      top={(startIndex + i) * ROW_HEIGHT + 8}
                      highlightQuery={deferredQuery}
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

export default PreviousWordsModal;
