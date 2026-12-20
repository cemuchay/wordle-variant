import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { Archive, CalendarDays, ChevronRight, Gamepad2, History, Swords, X } from "lucide-react";
import { useApp } from "../../context/AppContext";

export interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateWordUp: () => void;
  onOpenPreviousWords: () => void;
  onPrefetchPreviousWords?: () => void;
  onPrefetchWordUp?: () => void;
  wordupUnreadCount?: number;
  isAuthenticated?: boolean;
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 460,
  damping: 40,
  mass: 0.8,
};

export const AppSidebar = ({
  isOpen,
  onClose,
  onNavigateWordUp,
  onOpenPreviousWords,
  onPrefetchPreviousWords,
  onPrefetchWordUp,
  wordupUnreadCount = 0,
  isAuthenticated = false,
}: AppSidebarProps) => {
  const [wordupVideoFailed, setWordupVideoFailed] = useState(false);

  let isDynamicIslandVisible = false;
  try {
    const app = useApp();
    isDynamicIslandVisible = app.isDynamicIslandVisible;
  } catch {
    // Safe fallback if mounted outside AppContext
  }

  const sidebarTopPadding = isDynamicIslandVisible
    ? "calc(env(safe-area-inset-top, 0px) + 56px)"
    : "calc(env(safe-area-inset-top, 0px) + 16px)";

  // Close on Escape key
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

  // Warm Previous Words data & chunk as soon as sidebar opens so opening the tool is instant
  useEffect(() => {
    if (isOpen) {
      onPrefetchPreviousWords?.();
    }
  }, [isOpen, onPrefetchPreviousWords]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      if (info.offset.x < -72 || info.velocity.x < -300) {
        onClose();
      }
    },
    [onClose],
  );

  const handleSelectWordUp = useCallback(() => {
    onClose();
    onNavigateWordUp();
  }, [onClose, onNavigateWordUp]);

  const handleSelectPreviousWords = useCallback(() => {
    onClose();
    onOpenPreviousWords();
  }, [onClose, onOpenPreviousWords]);

  const handleOpenArchive = useCallback(() => {
    onClose();
    window.dispatchEvent(new CustomEvent("open-free-play", { detail: { mode: "archive" } }));
  }, [onClose]);

  const handleOpenGuestGame = useCallback(() => {
    onClose();
    window.dispatchEvent(new CustomEvent("open-free-play", { detail: { mode: "guest" } }));
  }, [onClose]);

  const handleOpenDailyEvent = useCallback(() => {
    onClose();
    window.dispatchEvent(new CustomEvent("open-challenges"));
  }, [onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[170] flex select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation sidebar"
        >
          {/* Dimmed Frosted Scrim */}
          <motion.div
            key="sidebar-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[3px]"
            aria-hidden="true"
          />

          {/* Slide-Over Glassmorphic Sheet */}
          <motion.aside
            key="sidebar-panel"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={SPRING_TRANSITION}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: -340, right: 0 }}
            dragElastic={{ left: 0.06, right: 0 }}
            onDragEnd={handleDragEnd}
            style={{
              paddingTop: sidebarTopPadding,
              paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)",
              willChange: "transform",
            }}
            className="relative z-10 h-full w-[84vw] max-w-[320px] flex flex-col bg-[#141416]/94 backdrop-blur-2xl border-r border-white/[0.09] shadow-[20px_0_60px_rgba(0,0,0,0.65)] px-4 overflow-y-auto overscroll-contain transition-[padding] duration-200"
          >
            {/* Top Bar: Brand & Close */}
            <div className="flex items-center justify-between pb-5 mb-5 border-b border-white/[0.07] shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="bg-correct/12 px-2.5 py-1 rounded-xl border border-correct/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                  <span className="text-xs font-black uppercase tracking-[0.14em] text-white">
                    Variant<span className="text-correct">.</span>
                  </span>
                </div>
                <span className="text-[11px] font-medium text-white/40 tracking-tight">
                  Menu
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close sidebar"
                className="w-8 h-8 rounded-full bg-white/[0.07] hover:bg-white/[0.13] active:scale-92 border border-white/[0.08] flex items-center justify-center text-white/75 hover:text-white transition-all duration-150 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Featured Game: Direct Link to WordUp with Preview Animation */}
            <div className="space-y-2.5 mb-6 shrink-0">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40 text-left">
                Games
              </p>

              <button
                type="button"
                onClick={handleSelectWordUp}
                onPointerEnter={onPrefetchWordUp}
                onTouchStart={onPrefetchWordUp}
                className="w-full relative overflow-hidden min-h-[104px] p-4 bg-linear-to-r from-red-600 via-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 border border-red-400/50 hover:border-red-300 rounded-2xl flex items-center gap-3.5 transition-all duration-300 shadow-lg shadow-red-600/25 group cursor-pointer active:scale-[0.98] text-left"
              >
                {!wordupVideoFailed && (
                  <div className="absolute inset-y-0 right-0 w-3/5 pointer-events-none overflow-hidden motion-reduce:hidden">
                    <video
                      src="/media/wordup-preview.mp4"
                      poster="/media/wordup-preview-poster.webp"
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onError={() => setWordupVideoFailed(true)}
                      className="w-full h-full object-cover opacity-95"
                    />
                    <div className="absolute inset-0 bg-linear-to-r from-red-600 via-red-600/25 to-transparent" />
                  </div>
                )}

                <div className="relative z-10 p-2.5 bg-white/15 rounded-xl border border-white/25 text-white group-hover:scale-110 transition-transform duration-200 shrink-0 backdrop-blur-xs">
                  <Swords size={18} />
                </div>

                <div className="relative z-10 flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs font-black uppercase tracking-wide text-white truncate">
                      Play WordUp
                    </h3>
                    {wordupUnreadCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-red-600 text-[9px] font-black shadow-xs">
                        {wordupUnreadCount > 9 ? "9+" : wordupUnreadCount}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-white/90 leading-snug truncate mt-0.5">
                    Fast trivia word battle
                  </p>
                </div>

                <ChevronRight
                  size={16}
                  className="relative z-10 text-white/90 group-hover:translate-x-0.5 transition-transform duration-200 shrink-0"
                />
              </button>
            </div>

            {/* Tools Section */}
            <div className="space-y-2.5 mb-6 shrink-0">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40 text-left">
                Daily Modes
              </p>

              <div className="rounded-2xl bg-white/[0.045] border border-white/[0.08] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] divide-y divide-white/[0.06]">
                <button
                  type="button"
                  onClick={handleOpenArchive}
                  className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-white/[0.06] active:bg-white/[0.09] transition-colors duration-150 group cursor-pointer text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-400/25 text-indigo-300 flex items-center justify-center shrink-0">
                    <Archive size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-white tracking-[-0.01em] truncate">
                      Archive
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-white/30 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleOpenDailyEvent}
                  className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-white/[0.06] active:bg-white/[0.09] transition-colors duration-150 group cursor-pointer text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center shrink-0">
                    <CalendarDays size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-white tracking-[-0.01em] truncate">
                      Daily Event
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-white/30 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
                  />
                </button>

                <button
                  type="button"
                  onClick={handleOpenGuestGame}
                  className="w-full px-3.5 py-3 flex items-center gap-3 hover:bg-white/[0.06] active:bg-white/[0.09] transition-colors duration-150 group cursor-pointer text-left"
                >
                  <div className="w-8 h-8 rounded-xl bg-pink-500/15 border border-pink-400/25 text-pink-300 flex items-center justify-center shrink-0">
                    <Gamepad2 size={16} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-white tracking-[-0.01em] truncate">
                      Guest Daily
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-white/30 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
                  />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 shrink-0">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40 text-left">
                Tools
              </p>

              <div className="rounded-2xl bg-white/[0.045] border border-white/[0.08] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] divide-y divide-white/[0.06]">
                <button
                  type="button"
                  onClick={handleSelectPreviousWords}
                  onPointerEnter={onPrefetchPreviousWords}
                  onTouchStart={onPrefetchPreviousWords}
                  className="w-full px-3.5 py-3.5 flex items-center gap-3 hover:bg-white/[0.06] active:bg-white/[0.09] transition-colors duration-150 group cursor-pointer text-left"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-150">
                    <History size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-white tracking-[-0.01em] truncate">
                      Search Previous Words
                    </div>
                    <div className="text-[11px] text-white/45 truncate mt-0.5">
                      Past answers, lengths &amp; date ranges
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-white/30 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
                  />
                </button>
              </div>
            </div>

            {/* Spacer & Subtle Footer */}
            <div className="mt-auto pt-6 shrink-0">
              <div className="px-3 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.06] flex items-center justify-between text-[11px] text-white/40">
                <span>Word Pool</span>
                <span className="font-semibold text-white/65">
                  {isAuthenticated ? "Daily Official" : "Guest Daily"}
                </span>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
