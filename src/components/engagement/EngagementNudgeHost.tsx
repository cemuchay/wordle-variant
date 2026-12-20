/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Gamepad2,
  Grid3X3,
  Loader2,
  Lock,
  Play,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import type {
  ActiveMarathonLiveItem,
  RankedRecommendation,
  RecommendationAccent,
} from "../../lib/engagement/types";
import { computeMarathonGamesState } from "../../utils/marathon";

interface EngagementNudgeHostProps {
  nudge: RankedRecommendation | null;
  activeMarathon: ActiveMarathonLiveItem | null;
  todayDate: string;
  isJoiningMarathon?: boolean;
  joinMarathonError?: string | null;
  onJoinMarathon?: () => Promise<boolean>;
  onAcceptRecommendation: (rec: RankedRecommendation) => void;
  onLaunchMarathonGame?: (challenge: any, participation: any, gameIndex: number) => void;
  onOpenMarathonLobby?: (challengeId: string) => void;
  onDismiss: () => void;
}

function getAccentPalette(accent: RecommendationAccent) {
  switch (accent) {
    case "emerald":
      return {
        border: "border-emerald-400/35",
        badge: "bg-emerald-500/20 border-emerald-400/30 text-emerald-200",
        icon: "bg-emerald-500/20 border-emerald-400/35 text-emerald-300",
        cta: "bg-emerald-400 hover:bg-emerald-300 text-slate-950",
        dot: "bg-emerald-400",
      };
    case "rose":
      return {
        border: "border-rose-400/35",
        badge: "bg-rose-500/20 border-rose-400/30 text-rose-200",
        icon: "bg-rose-500/20 border-rose-400/35 text-rose-300",
        cta: "bg-rose-500 hover:bg-rose-400 text-white",
        dot: "bg-rose-400",
      };
    case "indigo":
      return {
        border: "border-indigo-400/35",
        badge: "bg-indigo-500/20 border-indigo-400/30 text-indigo-200",
        icon: "bg-indigo-500/20 border-indigo-400/35 text-indigo-300",
        cta: "bg-indigo-500 hover:bg-indigo-400 text-white",
        dot: "bg-indigo-400",
      };
    case "amber":
      return {
        border: "border-amber-400/35",
        badge: "bg-amber-500/20 border-amber-400/30 text-amber-200",
        icon: "bg-amber-500/20 border-amber-400/35 text-amber-300",
        cta: "bg-amber-400 hover:bg-amber-300 text-slate-950",
        dot: "bg-amber-400",
      };
    case "cyan":
      return {
        border: "border-cyan-400/35",
        badge: "bg-cyan-500/20 border-cyan-400/30 text-cyan-200",
        icon: "bg-cyan-500/20 border-cyan-400/35 text-cyan-300",
        cta: "bg-cyan-400 hover:bg-cyan-300 text-slate-950",
        dot: "bg-cyan-400",
      };
    case "pink":
    default:
      return {
        border: "border-pink-400/35",
        badge: "bg-pink-500/20 border-pink-400/30 text-pink-200",
        icon: "bg-pink-500/20 border-pink-400/35 text-pink-300",
        cta: "bg-pink-500 hover:bg-pink-400 text-white",
        dot: "bg-pink-400",
      };
  }
}

function renderModeIcon(mode: RankedRecommendation["mode"]) {
  switch (mode) {
    case "marathon":
      return <Flame size={16} />;
    case "challenge":
      return <Trophy size={16} />;
    case "wordup":
      return <Swords size={16} />;
    case "wordgrid":
      return <Grid3X3 size={16} />;
    case "archive":
      return <Calendar size={16} />;
    case "upscramble":
      return <Shuffle size={16} />;
    default:
      return <Gamepad2 size={16} />;
  }
}

/**
 * Single global non-blocking Apple-glass floating popup host for Variant Pulse.
 *
 * - Zero scrim / zero focus hijack / pointer-events-none outer shell so the main Daily
 *   board & keyboard always remain 100% playable underneath.
 * - Supports rich interactive Marathon cards (in-place Join Now + Next Available Games grid),
 *   pending turn alerts (WordGrid / WordUp / Challenges), and exploratory trial-and-error cards.
 * - 1-tap minimize-to-pill on mobile & desktop, positioned clear of FloatingChatBubble.
 */
export const EngagementNudgeHost: React.FC<EngagementNudgeHostProps> = ({
  nudge,
  activeMarathon,
  todayDate,
  isJoiningMarathon = false,
  joinMarathonError = null,
  onJoinMarathon,
  onAcceptRecommendation,
  onLaunchMarathonGame,
  onOpenMarathonLobby,
  onDismiss,
}) => {
  const [minimizedArmId, setMinimizedArmId] = useState<string | null>(null);
  const isMinimized = Boolean(nudge && minimizedArmId === nudge.armId);

  const marathonGames = useMemo(() => {
    if (!nudge || nudge.armId !== "marathon_next_game" || !activeMarathon?.rawChallenge) {
      return null;
    }
    const progress = activeMarathon.participation?.marathon_progress || [];
    return computeMarathonGamesState(activeMarathon.rawChallenge, progress, todayDate);
  }, [nudge, activeMarathon, todayDate]);

  if (typeof document === "undefined") return null;

  const isInteractiveMarathon = Boolean(
    nudge && nudge.armId === "marathon_next_game" && activeMarathon,
  );

  return createPortal(
    <div
      className="fixed bottom-[76px] inset-x-3 lg:bottom-5 lg:right-5 lg:left-auto lg:w-[360px] z-[65] pointer-events-none flex justify-center lg:justify-end"
      aria-live="polite"
    >
      <AnimatePresence mode="wait">
        {nudge && (() => {
          const palette = getAccentPalette(nudge.accent);

          if (isMinimized) {
            return (
              <motion.div
                key={`pill-${nudge.armId}`}
                initial={{ opacity: 0, y: 14, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.94 }}
                transition={{ duration: 0.18 }}
                className="pointer-events-auto"
              >
                <div
                  className={`flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full bg-[#15161c]/95 border ${palette.border} backdrop-blur-xl shadow-2xl`}
                >
                  <button
                    type="button"
                    onClick={() => setMinimizedArmId(null)}
                    className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <span className={`w-2 h-2 rounded-full ${palette.dot} animate-pulse`} />
                    <span className="max-w-[190px] truncate">{nudge.title}</span>
                    <ChevronUp size={14} className="text-white/60" />
                  </button>
                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss suggestion"
                    className="p-1 rounded-full text-white/45 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                </div>
              </motion.div>
            );
          }

          return (
            <motion.div
              key={`card-${nudge.armId}`}
              data-testid="engagement-nudge-card"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className={`pointer-events-auto w-full max-w-[380px] rounded-2xl bg-[#15161c]/95 border ${palette.border} backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] p-3.5 text-white`}
            >
              {/* Top Control Bar */}
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${palette.badge}`}
                >
                  <Sparkles size={10} />
                  {nudge.badgeText || (nudge.isPendingUrgent ? "Waiting on You" : "Try Next")}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMinimizedArmId(nudge.armId)}
                    aria-label="Minimize suggestion"
                    title="Minimize"
                    className="p-1 rounded-lg text-white/45 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <ChevronDown size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={onDismiss}
                    aria-label="Dismiss suggestion"
                    title="Not right now"
                    className="p-1 rounded-lg text-white/45 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              {/* Interactive Marathon Variant (In-Place Join OR Next Available Games Grid) */}
              {isInteractiveMarathon && activeMarathon ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${palette.icon}`}
                    >
                      <Flame size={17} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-black tracking-tight text-white truncate">
                        {activeMarathon.title}
                      </h4>
                      <p className="text-[11px] text-white/65 truncate">
                        {activeMarathon.hasJoined
                          ? `${activeMarathon.completedToday}/${activeMarathon.dailyQuota || activeMarathon.totalGames} played today · Tap a game to play`
                          : `${activeMarathon.totalGames}-puzzle sprint · Instant start`}
                      </p>
                    </div>
                  </div>

                  {!activeMarathon.hasJoined ? (
                    <div className="space-y-2">
                      {joinMarathonError && (
                        <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-lg px-2.5 py-1.5">
                          {joinMarathonError}
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isJoiningMarathon}
                          onClick={async () => {
                            if (onJoinMarathon) {
                              await onJoinMarathon();
                            } else {
                              onAcceptRecommendation(nudge);
                            }
                          }}
                          className={`flex-1 py-2.5 px-3.5 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all active:scale-97 cursor-pointer disabled:opacity-60 ${palette.cta}`}
                        >
                          {isJoiningMarathon ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              <span>Joining...</span>
                            </>
                          ) : (
                            <>
                              <Play size={13} className="fill-current" />
                              <span>Join Now</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenMarathonLobby?.(activeMarathon.challengeId);
                            onDismiss();
                          }}
                          className="px-3 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[11px] font-semibold text-white/75 flex items-center gap-1 cursor-pointer"
                        >
                          <span>Lobby</span>
                          <ExternalLink size={11} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1.5">
                        {(marathonGames?.activeDayGames || []).slice(0, 4).map((g) => {
                          const isLocked = !g.isUnlocked;
                          const isNextUp = marathonGames?.globalNextUp?.idx === g.idx;
                          const canLaunch = !g.isCompleted && g.isUnlocked;
                          return (
                            <button
                              key={g.idx}
                              type="button"
                              disabled={isLocked}
                              onClick={() => {
                                if (
                                  canLaunch &&
                                  onLaunchMarathonGame &&
                                  activeMarathon.participation
                                ) {
                                  onAcceptRecommendation(nudge);
                                  onLaunchMarathonGame(
                                    activeMarathon.rawChallenge,
                                    activeMarathon.participation,
                                    g.idx,
                                  );
                                } else {
                                  onOpenMarathonLobby?.(activeMarathon.challengeId);
                                }
                              }}
                              className={`px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 transition-all ${
                                g.isCompleted
                                  ? "bg-emerald-500/10 border-emerald-400/25 text-emerald-200"
                                  : canLaunch
                                    ? isNextUp
                                      ? "bg-emerald-400/20 hover:bg-emerald-400/30 border-emerald-400/50 text-white cursor-pointer active:scale-97"
                                      : "bg-white/[0.07] hover:bg-white/[0.14] border-white/15 text-white cursor-pointer active:scale-97"
                                    : "bg-black/25 border-white/5 text-white/35 cursor-not-allowed"
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="block text-[11px] font-bold truncate">
                                  Game {g.idx + 1} · {g.wordLength}L
                                </span>
                                <span className="block text-[9px] text-white/60">
                                  {g.isCompleted
                                    ? "Completed"
                                    : isNextUp
                                      ? "Play next"
                                      : isLocked
                                        ? "Locked"
                                        : "Available"}
                                </span>
                              </div>
                              {g.isCompleted ? (
                                <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                              ) : canLaunch ? (
                                <Play size={12} className="text-emerald-300 fill-current shrink-0" />
                              ) : (
                                <Lock size={12} className="text-white/35 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenMarathonLobby?.(activeMarathon.challengeId);
                            onDismiss();
                          }}
                          className="text-[10px] font-semibold text-white/55 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>View full lobby</span>
                          <ExternalLink size={10} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* Standard Interactive Nudge Card (WordGrid Turn, WordUp Blitz/Turn, Challenge, Archive, UpScramble) */
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.icon}`}
                  >
                    {renderModeIcon(nudge.mode)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="text-xs sm:text-sm font-black tracking-tight text-white truncate">
                      {nudge.title}
                    </h4>
                    <p className="text-[11px] text-white/65 leading-snug line-clamp-2 mt-0.5">
                      {nudge.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onAcceptRecommendation(nudge)}
                    className={`shrink-0 inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[11px] font-black tracking-wide shadow-md transition-all active:scale-96 cursor-pointer ${palette.cta}`}
                  >
                    <Play size={11} className="fill-current" />
                    <span>{nudge.ctaLabel}</span>
                  </button>
                </div>
              )}
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>,
    document.body,
  );
};

export default EngagementNudgeHost;
