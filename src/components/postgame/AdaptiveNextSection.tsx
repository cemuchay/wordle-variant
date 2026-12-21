/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Flame,
  Gamepad2,
  Grid3X3,
  Home,
  Play,
  Shuffle,
  Sparkles,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import { engagementEngine } from "../../lib/engagement/engine";
import type {
  EngagementArmId,
  LiveEngagementContext,
  RankedRecommendation,
  RecommendationAccent,
} from "../../lib/engagement/types";
import { computeMarathonGamesState } from "../../utils/marathon";

interface AdaptiveNextSectionProps {
  liveContext: LiveEngagementContext;
  isGuestGame?: boolean;
  onLaunchRecommendation: (rec: RankedRecommendation) => void;
  onLaunchMarathonGame?: (challenge: any, participation: any, gameIndex: number) => void;
  onOpenMarathonLobby?: (challengeId: string) => void;
  onReturnHome?: () => void;
}

function getAccentStyles(accent: RecommendationAccent) {
  switch (accent) {
    case "emerald":
      return {
        heroBg:
          "bg-linear-to-br from-emerald-950/90 via-slate-900/95 to-slate-950 border-emerald-400/35 hover:border-emerald-300/60",
        iconBg: "bg-emerald-500/20 border-emerald-400/35 text-emerald-300",
        badge: "bg-emerald-500/20 border-emerald-400/35 text-emerald-200",
        cta: "bg-emerald-400 hover:bg-emerald-300 text-slate-950",
        miniBorder: "border-emerald-500/25 hover:border-emerald-400/50",
      };
    case "rose":
      return {
        heroBg:
          "bg-linear-to-br from-rose-950/90 via-slate-900/95 to-slate-950 border-rose-400/35 hover:border-rose-300/60",
        iconBg: "bg-rose-500/20 border-rose-400/35 text-rose-300",
        badge: "bg-rose-500/20 border-rose-400/35 text-rose-200",
        cta: "bg-rose-500 hover:bg-rose-400 text-white",
        miniBorder: "border-rose-500/25 hover:border-rose-400/50",
      };
    case "indigo":
      return {
        heroBg:
          "bg-linear-to-br from-indigo-950/90 via-slate-900/95 to-slate-950 border-indigo-400/35 hover:border-indigo-300/60",
        iconBg: "bg-indigo-500/20 border-indigo-400/35 text-indigo-300",
        badge: "bg-indigo-500/20 border-indigo-400/35 text-indigo-200",
        cta: "bg-indigo-500 hover:bg-indigo-400 text-white",
        miniBorder: "border-indigo-500/25 hover:border-indigo-400/50",
      };
    case "amber":
      return {
        heroBg:
          "bg-linear-to-br from-amber-950/85 via-slate-900/95 to-slate-950 border-amber-400/35 hover:border-amber-300/60",
        iconBg: "bg-amber-500/20 border-amber-400/35 text-amber-300",
        badge: "bg-amber-500/20 border-amber-400/35 text-amber-200",
        cta: "bg-amber-400 hover:bg-amber-300 text-slate-950",
        miniBorder: "border-amber-500/25 hover:border-amber-400/50",
      };
    case "cyan":
      return {
        heroBg:
          "bg-linear-to-br from-cyan-950/85 via-slate-900/95 to-slate-950 border-cyan-400/35 hover:border-cyan-300/60",
        iconBg: "bg-cyan-500/20 border-cyan-400/35 text-cyan-300",
        badge: "bg-cyan-500/20 border-cyan-400/35 text-cyan-200",
        cta: "bg-cyan-400 hover:bg-cyan-300 text-slate-950",
        miniBorder: "border-cyan-500/25 hover:border-cyan-400/50",
      };
    case "pink":
    default:
      return {
        heroBg:
          "bg-linear-to-br from-pink-950/85 via-slate-900/95 to-slate-950 border-pink-400/35 hover:border-pink-300/60",
        iconBg: "bg-pink-500/20 border-pink-400/35 text-pink-300",
        badge: "bg-pink-500/20 border-pink-400/35 text-pink-200",
        cta: "bg-pink-500 hover:bg-pink-400 text-white",
        miniBorder: "border-pink-500/25 hover:border-pink-400/50",
      };
  }
}

function getModeIcon(mode: RankedRecommendation["mode"], size = 18) {
  switch (mode) {
    case "marathon":
      return <Flame size={size} />;
    case "challenge":
      return <Trophy size={size} />;
    case "wordup":
      return <Swords size={size} />;
    case "wordgrid":
      return <Grid3X3 size={size} />;
    case "archive":
      return <Calendar size={size} />;
    case "upscramble":
      return <Shuffle size={size} />;
    case "leaderboard":
      return <Trophy size={size} />;
    default:
      return <Gamepad2 size={size} />;
  }
}

function createSeededRng(seed: number): () => number {
  let state = Math.floor(seed * 2147483647) || 12345;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export const AdaptiveNextSection: React.FC<AdaptiveNextSectionProps> = ({
  liveContext,
  isGuestGame = false,
  onLaunchRecommendation,
  onLaunchMarathonGame,
  onOpenMarathonLobby,
  onReturnHome,
}) => {
  const engineVersion = useSyncExternalStore(
    engagementEngine.subscribe,
    engagementEngine.getSnapshotVersion,
  );
  const [sessionSeed] = useState(() => Math.random());
  const [dismissedArms, setDismissedArms] = useState<EngagementArmId[]>([]);

  // Rank all eligible continuation arms using Variant Pulse Thompson Sampling
  const ranked = useMemo(() => {
    void engineVersion;
    const rng = createSeededRng(sessionSeed + dismissedArms.length * 0.13);
    return engagementEngine.getRecommendations({
      liveContext,
      surface: "gameover",
      excludeArms: dismissedArms,
      rng,
    });
  }, [liveContext, engineVersion, sessionSeed, dismissedArms]);

  const heroRec = ranked[0] || null;
  const discoveryRecs = useMemo(() => {
    if (!heroRec) return ranked.slice(0, 2);
    // Avoid duplicating the exact same mode in the 2-up discovery row right beneath Hero
    const picked: RankedRecommendation[] = [];
    const usedModes = new Set<string>([heroRec.mode]);
    for (const rec of ranked.slice(1)) {
      if (picked.length >= 2) break;
      if (usedModes.has(rec.mode)) continue;
      usedModes.add(rec.mode);
      picked.push(rec);
    }
    // Fallback fill if fewer than 2 unique modes remain
    if (picked.length < 2) {
      for (const rec of ranked.slice(1)) {
        if (picked.length >= 2) break;
        if (!picked.some((p) => p.armId === rec.armId)) {
          picked.push(rec);
        }
      }
    }
    return picked;
  }, [heroRec, ranked]);

  // Record impressions for the visible Hero & Discovery arms
  useEffect(() => {
    if (heroRec) {
      engagementEngine.recordArmImpression(heroRec.armId, "gameover");
    }
    for (const rec of discoveryRecs) {
      engagementEngine.recordArmImpression(rec.armId, "gameover");
    }
  }, [heroRec, discoveryRecs]);

  // Build compact live "Waiting on You" strip (excludes the exact match already featured as Hero)
  const pendingPills = useMemo(() => {
    const pills: Array<{
      id: string;
      label: string;
      dotColor: string;
      rec: RankedRecommendation;
    }> = [];

    for (const wg of liveContext.pendingWordGridTurns) {
      if (heroRec?.armId === "pending_wordgrid_turn" && heroRec.payload?.matchId === wg.matchId) {
        continue;
      }
      pills.push({
        id: `wg-${wg.matchId}`,
        label: `WordGrid vs ${wg.opponentName}`,
        dotColor: "bg-indigo-400",
        rec: {
          armId: "pending_wordgrid_turn",
          mode: "wordgrid",
          score: 1,
          isPendingUrgent: true,
          isExploratory: false,
          title: `Your turn vs ${wg.opponentName}`,
          subtitle: `${wg.gridSize}×${wg.gridSize} WordGrid`,
          ctaLabel: "Play Turn",
          accent: "indigo",
          payload: { matchId: wg.matchId },
        },
      });
    }

    for (const wu of liveContext.pendingWordUpTurns) {
      if (heroRec?.armId === "pending_wordup_turn" && heroRec.payload?.matchId === wu.matchId) {
        continue;
      }
      pills.push({
        id: `wu-${wu.matchId}`,
        label: `WordUp · ${wu.categoryLabel}`,
        dotColor: "bg-rose-400",
        rec: {
          armId: "pending_wordup_turn",
          mode: "wordup",
          score: 1,
          isPendingUrgent: true,
          isExploratory: false,
          title: `${wu.opponentName} challenged you`,
          subtitle: `WordUp · ${wu.categoryLabel}`,
          ctaLabel: "Play Round",
          accent: "rose",
          payload: { matchId: wu.matchId, wordupCategory: wu.category, wordupRole: wu.role },
        },
      });
    }

    for (const ch of liveContext.pendingChallenges) {
      if (heroRec?.armId === "pending_challenge" && heroRec.payload?.challengeId === ch.challengeId) {
        continue;
      }
      pills.push({
        id: `ch-${ch.challengeId}`,
        label: ch.title || `${ch.wordLength}L Challenge`,
        dotColor: "bg-amber-400",
        rec: {
          armId: "pending_challenge",
          mode: "challenge",
          score: 1,
          isPendingUrgent: true,
          isExploratory: false,
          title: ch.title,
          subtitle: `${ch.wordLength}-letter challenge`,
          ctaLabel: "Play",
          accent: "amber",
          payload: { challengeId: ch.challengeId },
        },
      });
    }

    return pills.slice(0, 4);
  }, [liveContext, heroRec]);

  // Compute interactive Marathon mini-tiles when Hero is Marathon and user already joined
  const marathonHeroState = useMemo(() => {
    const m = liveContext.activeMarathon;
    if (heroRec?.armId !== "marathon_next_game" || !m || !m.hasJoined || !m.rawChallenge) {
      return null;
    }
    const progress = m.participation?.marathon_progress || [];
    const state = computeMarathonGamesState(m.rawChallenge, progress, liveContext.todayDate);
    return {
      tiles: state.activeDayGames.slice(0, 4),
      nextUpIdx: state.globalNextUp?.idx ?? null,
    };
  }, [heroRec?.armId, liveContext.activeMarathon, liveContext.todayDate]);

  const handleDismissHero = (e: React.MouseEvent, armId: EngagementArmId) => {
    e.stopPropagation();
    engagementEngine.recordArmDismiss(armId, "gameover");
    setDismissedArms((prev) => (prev.includes(armId) ? prev : [...prev, armId]));
  };

  const completedMarathonSummary =
    liveContext.activeMarathon &&
    liveContext.activeMarathon.hasJoined &&
    liveContext.activeMarathon.isCompletedToday
      ? liveContext.activeMarathon
      : null;

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-hidden space-y-2.5" data-testid="adaptive-next-section">
      {/* 1. Live "Waiting on You" Strip (Only renders when real pending turns/invites exist) */}
      {pendingPills.length > 0 && (
        <div className="space-y-1.5 min-w-0 w-full">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/55 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Waiting on you
            </span>
          </div>
          <div className="flex items-center gap-2 w-full max-w-full min-w-0 overflow-x-auto overscroll-x-contain touch-pan-x scrollbar-hide pb-0.5">
            {pendingPills.map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => onLaunchRecommendation(pill.rec)}
                className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-semibold text-white transition-all active:scale-96 cursor-pointer"
              >
                <span className={`w-2 h-2 rounded-full ${pill.dotColor} shrink-0`} />
                <span className="max-w-[165px] truncate">{pill.label}</span>
                <ChevronRight size={13} className="text-white/50 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Adaptive Hero "Up Next" Card (Slot #1 — Thompson Sampling Winner) */}
      {heroRec && (() => {
        const style = getAccentStyles(heroRec.accent);
        return (
          <div
            role="button"
            tabIndex={0}
            data-testid={`hero-rec-${heroRec.armId}`}
            onClick={() => onLaunchRecommendation(heroRec)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onLaunchRecommendation(heroRec);
              }
            }}
            className={`w-full rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 shadow-xl cursor-pointer group text-left relative overflow-hidden ${style.heroBg}`}
          >
            {/* Header Row: Mode Badge + Optional Dismiss/Skip */}
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${style.badge}`}
              >
                <Sparkles size={10} />
                {heroRec.badgeText || (heroRec.isPendingUrgent ? "Your Turn" : "Up Next")}
              </span>

              {!heroRec.isPendingUrgent && ranked.length > 1 && (
                <button
                  type="button"
                  aria-label="Show a different suggestion"
                  title="Not right now"
                  onClick={(e) => handleDismissHero(e, heroRec.armId)}
                  className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Body Row: Icon + Title/Subtitle + 1-Tap CTA */}
            <div className="flex items-center gap-3 pr-2">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${style.iconBg}`}
              >
                {getModeIcon(heroRec.mode, 19)}
              </div>

              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-black tracking-tight text-white truncate">
                  {heroRec.title}
                </h4>
                <p className="text-[11px] text-white/70 leading-snug line-clamp-1 mt-0.5">
                  {heroRec.subtitle}
                </p>
              </div>

              <span
                className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-black tracking-wide shadow-md transition-transform group-hover:translate-x-0.5 ${style.cta}`}
              >
                <Play size={11} className="fill-current" />
                <span>{heroRec.ctaLabel}</span>
              </span>
            </div>

            {/* Interactive Marathon Next-Games Grid when Hero is an active joined Marathon */}
            {marathonHeroState && marathonHeroState.tiles.length > 0 && liveContext.activeMarathon && (
              <div
                className="mt-3 pt-2.5 border-t border-white/10 grid grid-cols-2 gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                {marathonHeroState.tiles.map((g) => {
                  const isLocked = !g.isUnlocked;
                  const isNextUp = marathonHeroState.nextUpIdx === g.idx;
                  const isPlayable = !g.isCompleted && g.isUnlocked;
                  return (
                    <button
                      key={g.idx}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        if (
                          isPlayable &&
                          onLaunchMarathonGame &&
                          liveContext.activeMarathon?.participation
                        ) {
                          engagementEngine.recordArmClick(
                            "marathon_next_game",
                            "marathon",
                            "gameover",
                          );
                          onLaunchMarathonGame(
                            liveContext.activeMarathon.rawChallenge,
                            liveContext.activeMarathon.participation,
                            g.idx,
                          );
                        } else if (liveContext.activeMarathon) {
                          onOpenMarathonLobby?.(liveContext.activeMarathon.challengeId);
                        }
                      }}
                      className={`min-w-0 overflow-hidden px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 transition-all ${
                        g.isCompleted
                          ? "bg-emerald-500/10 border-emerald-400/25 text-emerald-200 cursor-pointer"
                          : isPlayable
                            ? "bg-white/[0.08] hover:bg-white/[0.15] border-emerald-400/40 text-white cursor-pointer active:scale-97"
                            : "bg-black/25 border-white/5 text-white/35 cursor-not-allowed"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block text-[11px] font-bold truncate">
                          Game {g.idx + 1} · {g.wordLength}L
                        </span>
                        <span className="block text-[9px] text-white/55">
                          {g.isCompleted ? "Done" : isNextUp ? "Next up" : isLocked ? "Locked" : "Ready"}
                        </span>
                      </div>
                      {g.isCompleted ? (
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                      ) : isPlayable ? (
                        <Play size={12} className="text-emerald-300 fill-current shrink-0" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. Adaptive 2-Up Discovery Grid (Slots #2 & #3 — Keeps WordGrid, WordUp, Archive, Challenges 1 Tap Away) */}
      {(discoveryRecs.length > 0 || isGuestGame) && (
        <div className="grid grid-cols-2 gap-2.5 w-full min-w-0">
          {discoveryRecs.map((rec) => {
            const style = getAccentStyles(rec.accent);
            return (
              <button
                key={rec.armId}
                type="button"
                data-testid={`discovery-rec-${rec.armId}`}
                onClick={() => onLaunchRecommendation(rec)}
                className={`min-w-0 overflow-hidden p-3 rounded-2xl bg-[#16171d]/90 border ${style.miniBorder} transition-all duration-200 shadow-lg group cursor-pointer active:scale-98 text-left flex flex-col justify-between gap-2 min-h-[86px]`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${style.iconBg}`}
                  >
                    {getModeIcon(rec.mode, 15)}
                  </div>
                  {rec.badgeText && (
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full border truncate max-w-[82px] ${style.badge}`}
                    >
                      {rec.badgeText}
                    </span>
                  )}
                </div>

                <div className="w-full min-w-0">
                  <h5 className="text-xs font-extrabold text-white leading-tight truncate">
                    {rec.title}
                  </h5>
                  <p className="text-[10px] text-white/55 leading-tight truncate mt-0.5">
                    {rec.ctaLabel} →
                  </p>
                </div>
              </button>
            );
          })}

          {isGuestGame && onReturnHome && (
            <button
              type="button"
              onClick={onReturnHome}
              className="min-w-0 overflow-hidden p-3 rounded-2xl bg-[#16171d]/90 border border-indigo-500/30 hover:border-indigo-400/50 transition-all shadow-lg group cursor-pointer active:scale-98 text-left flex flex-col justify-between gap-2 min-h-[86px]"
            >
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/35 text-indigo-300 flex items-center justify-center">
                <Home size={15} />
              </div>
              <div className="min-w-0">
                <h5 className="text-xs font-extrabold text-white truncate">Return Home</h5>
                <p className="text-[10px] text-white/55 truncate mt-0.5">Back to daily →</p>
              </div>
            </button>
          )}
        </div>
      )}

      {/* 4. Quiet Single-Line Completed Marathon Pill (Replaces the cramped truncated top banner) */}
      {completedMarathonSummary && (
        <button
          type="button"
          onClick={() => onOpenMarathonLobby?.(completedMarathonSummary.challengeId)}
          className="w-full px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
            <span className="text-[11px] font-semibold text-white/80 truncate">
              Daily Marathon · {completedMarathonSummary.completedToday}/{completedMarathonSummary.dailyQuota || completedMarathonSummary.totalGames} done
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 text-[10px] text-white/55">
            {completedMarathonSummary.leaderName && (
              <span className="truncate max-w-[95px]">
                🏆 {completedMarathonSummary.leaderName} {completedMarathonSummary.leaderScore}
              </span>
            )}
            <ChevronRight size={13} />
          </div>
        </button>
      )}
    </div>
  );
};

export default AdaptiveNextSection;
