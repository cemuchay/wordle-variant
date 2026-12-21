/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { engagementEngine } from "../lib/engagement/engine";
import type {
  ActiveMarathonLiveItem,
  LeaderboardProximity,
  LiveEngagementContext,
  PendingChallengeItem,
  PendingWordGridTurn,
  PendingWordUpTurn,
  RecommendedWordUpTopic,
} from "../lib/engagement/types";
import { CATEGORIES } from "../wordup/shared/constants";
import {
  computeTopicStrengthScores,
  loadLocalTopicAffinityStore,
} from "../wordup/shared/topicAffinityService";
import {
  computeMarathonGamesState,
  getLocalDateString,
  getUserMarathonDailyStatus,
} from "../utils/marathon";
import {
  getCompletedArchiveDates,
  getPendingArchiveDraftDate,
  getYesterdayArchiveDate,
} from "../utils/archiveDb";
import { safeLocalStorage, safeSessionStorage } from "../utils/storage";
import formatUsername from "../utils/formatUsername";
import {
  findStaleMatchIds,
  getLastActivityAt,
  isStaleMatch,
} from "../utils/wordgrid/staleMatches";

interface UseLiveEngagementContextParams {
  userId?: string | null;
  isAuthenticated: boolean;
  isDailyCompleted: boolean;
  isDailyWon: boolean;
  dailyAttempts: number;
  todayDate: string;
  myChallenges?: any[];
  activeDailyMarathons?: any[];
  allProfiles?: Array<{ id: string; username?: string | null; avatar_url?: string | null }>;
  isTabVisible?: boolean;
}

const CATEGORY_NAME_MAP = new Map(CATEGORIES.map((c) => [c.id, c.name]));

function getCategoryLabel(catId: string): string {
  return (
    CATEGORY_NAME_MAP.get(catId) ||
    catId
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (m) => m.toUpperCase())
  );
}

function formatArchiveHintLabel(dateStr: string, isDraft: boolean, yesterdayStr: string): string {
  if (isDraft) return "Resume Archive Puzzle";
  if (dateStr === yesterdayStr) return "Yesterday's Missed Word";
  return `Archive · ${dateStr}`;
}

function resolveRecommendedWordUpTopic(): RecommendedWordUpTopic {
  try {
    const localStore = loadLocalTopicAffinityStore();
    const scores = computeTopicStrengthScores({}, localStore);
    const qualified = Object.values(scores)
      .filter((s) => s.qualified && s.score >= 55)
      .sort((a, b) => b.score - a.score);

    if (qualified.length > 0) {
      const top = qualified[0];
      return {
        categoryId: top.category,
        categoryName: getCategoryLabel(top.category),
        reason: "comfort",
      };
    }

    const adjacent = Object.values(scores)
      .filter((s) => s.inferredScore >= 45 && s.gamesPlayed === 0)
      .sort((a, b) => b.inferredScore - a.inferredScore);

    if (adjacent.length > 0) {
      const topAdj = adjacent[0];
      return {
        categoryId: topAdj.category,
        categoryName: getCategoryLabel(topAdj.category),
        reason: "adjacent",
      };
    }
  } catch {
    // Fallback cleanly
  }

  return {
    categoryId: "general_knowledge",
    categoryName: "General Knowledge",
    reason: "trending",
  };
}

/**
 * Returns true if a challenge (or a player's active LIVE attempt on it) has
 * expired or timed out and must NOT be recommended or counted as playable.
 */
export function isChallengeExpiredOrTimedOut(
  participationOrChallenge: any,
  nowMs: number = Date.now(),
): boolean {
  const ch = participationOrChallenge?.challenge || participationOrChallenge;
  if (!ch) return true;

  if (ch.expires_at) {
    const expMs = Date.parse(ch.expires_at);
    if (!Number.isNaN(expMs) && expMs <= nowMs) {
      return true;
    }
  }

  const status = participationOrChallenge?.status;
  if (status === "timed_out" || status === "completed" || status === "declined") {
    return true;
  }

  // LIVE challenges with a max_time (minutes) time out once started_at + max_time has elapsed,
  // even if the DB row is still marked 'playing' because the player left before finishing.
  const maxTimeMin = Number(ch.max_time);
  const startedAt = participationOrChallenge?.started_at;
  if (
    status === "playing" &&
    ch.mode === "LIVE" &&
    Number.isFinite(maxTimeMin) &&
    maxTimeMin > 0 &&
    startedAt
  ) {
    const startMs = Date.parse(startedAt);
    if (!Number.isNaN(startMs) && nowMs - startMs >= maxTimeMin * 60 * 1000) {
      return true;
    }
  }

  return false;
}

/**
 * Filters out abandoned/completed/stale (>7 days inactive) WordGrid matches
 * and orders active turns by most recent activity first.
 */
export function filterFreshWordGridMatches(
  rows: any[],
  nowMs: number = Date.now(),
  limit = 6,
): any[] {
  return (rows || [])
    .filter((m: any) => m && m.status === "active" && !isStaleMatch(m, nowMs))
    .sort((a: any, b: any) => {
      const aTime = Date.parse(getLastActivityAt(a) || a.created_at || "") || 0;
      const bTime = Date.parse(getLastActivityAt(b) || b.created_at || "") || 0;
      return bTime - aTime;
    })
    .slice(0, limit);
}

/**
 * Aggregates real-time pending turns, active marathons, WordUp topic affinity,
 * missed archive puzzles, and leaderboard proximity into a single LiveEngagementContext
 * consumed by VictorySplashOverlay, PostGameHub, and EngagementNudgeHost.
 */
export function useLiveEngagementContext({
  userId,
  isAuthenticated,
  isDailyCompleted,
  isDailyWon,
  dailyAttempts,
  todayDate,
  myChallenges = [],
  activeDailyMarathons = [],
  allProfiles = [],
  isTabVisible = true,
}: UseLiveEngagementContextParams): LiveEngagementContext {
  const [pendingWordGridTurns, setPendingWordGridTurns] = useState<PendingWordGridTurn[]>([]);
  const [pendingWordUpTurns, setPendingWordUpTurns] = useState<PendingWordUpTurn[]>([]);
  const [nowRefMs, setNowRefMs] = useState<number>(() => Date.now());
  const [recommendedWordUpTopic] = useState<RecommendedWordUpTopic>(() =>
    resolveRecommendedWordUpTopic(),
  );
  const [archiveSuggestion, setArchiveSuggestion] = useState<{
    date: string | null;
    label: string | null;
  }>({ date: null, label: null });

  const profileLookup = useMemo(() => {
    const map = new Map<string, { username: string; avatar_url?: string | null }>();
    for (const p of allProfiles || []) {
      if (p?.id) {
        map.set(p.id, {
          username: formatUsername(p.username || "Opponent"),
          avatar_url: p.avatar_url || null,
        });
      }
    }
    return map;
  }, [allProfiles]);

  const fetchPendingGames = useCallback(async () => {
    setNowRefMs(Date.now());
    if (!userId || !isAuthenticated) {
      setPendingWordGridTurns([]);
      setPendingWordUpTurns([]);
      return;
    }

    try {
      const fetchNowMs = Date.now();
      const [wgRes, wuRes] = await Promise.all([
        supabase
          .from("wordgrid_matches")
          .select(
            "id, player1_id, player2_id, players_data, p1_score, p2_score, grid_size, is_bot_match, bot_difficulty, current_turn, status, moves, last_move_at, created_at",
          )
          .eq("status", "active")
          .eq("current_turn", userId)
          .order("created_at", { ascending: false })
          .limit(20),
        supabase
          .from("wordup_async_matches")
          .select("id, category, player1_id, player2_id, p1_answered, p2_answered, status")
          .in("status", ["pending", "active", "turn_submitted"])
          .or(`player1_id.eq.${userId},player2_id.eq.${userId}`)
          .limit(8),
      ]);

      if (!wgRes.error && Array.isArray(wgRes.data)) {
        // Auto-cancel client-owned stale (>7d) matches so they stop reappearing
        const staleIds = findStaleMatchIds(wgRes.data);
        if (staleIds.length > 0) {
          void supabase
            .from("wordgrid_matches")
            .update({
              status: "abandoned",
              completed_at: new Date(fetchNowMs).toISOString(),
            })
            .in("id", staleIds);
        }

        const freshWgRows = filterFreshWordGridMatches(wgRes.data, fetchNowMs, 6);
        const mappedWg: PendingWordGridTurn[] = freshWgRows.map((m: any) => {
          const isBot = Boolean(m.is_bot_match);
          let opponentName = isBot ? `AI (${(m.bot_difficulty || "normal").toUpperCase()})` : "Opponent";
          let opponentAvatar: string | null = null;
          let myScore = m.player1_id === userId ? Number(m.p1_score) || 0 : Number(m.p2_score) || 0;
          let opponentScore = m.player1_id === userId ? Number(m.p2_score) || 0 : Number(m.p1_score) || 0;

          if (Array.isArray(m.players_data) && m.players_data.length > 0) {
            const me = m.players_data.find((p: any) => p.id === userId);
            const opp = m.players_data.find((p: any) => p.id !== userId);
            if (me) myScore = Number(me.score) || myScore;
            if (opp) {
              opponentScore = Number(opp.score) || opponentScore;
              if (!isBot && opp.username) opponentName = formatUsername(opp.username);
              opponentAvatar = opp.avatar_url || null;
            }
          } else if (!isBot) {
            const oppId = m.player1_id === userId ? m.player2_id : m.player1_id;
            const prof = oppId ? profileLookup.get(oppId) : null;
            if (prof) {
              opponentName = prof.username;
              opponentAvatar = prof.avatar_url || null;
            }
          }

          return {
            matchId: String(m.id),
            opponentName,
            opponentAvatar,
            gridSize: Number(m.grid_size) || 7,
            isBotMatch: isBot,
            myScore,
            opponentScore,
          };
        });
        setPendingWordGridTurns(mappedWg);
      }

      if (!wuRes.error && Array.isArray(wuRes.data)) {
        const mappedWu: PendingWordUpTurn[] = wuRes.data
          .filter((m: any) => {
            if (m.player1_id === userId && !m.p1_answered) return true;
            if (m.player2_id === userId && !m.p2_answered) return true;
            return false;
          })
          .map((m: any) => {
            const isP1 = m.player1_id === userId;
            const oppId = isP1 ? m.player2_id : m.player1_id;
            const prof = oppId ? profileLookup.get(oppId) : null;
            const cat = String(m.category || "mixed");
            return {
              matchId: String(m.id),
              category: cat,
              categoryLabel: getCategoryLabel(cat),
              opponentName: prof?.username || "Challenger",
              opponentAvatar: prof?.avatar_url || null,
              role: isP1 ? "player1" : "player2",
            };
          });
        setPendingWordUpTurns(mappedWu);
      }
    } catch {
      // Non-fatal: keep previous pending lists
    }
  }, [userId, isAuthenticated, profileLookup]);

  // Fetch pending WordGrid & WordUp turns on mount & whenever tab returns
  useEffect(() => {
    if (!isTabVisible) return;
    const t = setTimeout(() => {
      void fetchPendingGames();
    }, 0);
    // Periodically refresh reference clock so expiring/timing-out challenges drop off automatically
    const clockInterval = setInterval(() => {
      setNowRefMs(Date.now());
    }, 60_000);
    return () => {
      clearTimeout(t);
      clearInterval(clockInterval);
    };
  }, [fetchPendingGames, isTabVisible]);

  // Keep pending lists fresh via lightweight realtime listener
  useEffect(() => {
    if (!userId || !isAuthenticated || !isTabVisible) return;
    const channel = supabase
      .channel(`engagement_pending_turns_${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wordgrid_matches", filter: `player1_id=eq.${userId}` },
        () => void fetchPendingGames(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wordgrid_matches", filter: `player2_id=eq.${userId}` },
        () => void fetchPendingGames(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wordup_async_matches", filter: `player1_id=eq.${userId}` },
        () => void fetchPendingGames(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "wordup_async_matches", filter: `player2_id=eq.${userId}` },
        () => void fetchPendingGames(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, isAuthenticated, isTabVisible, fetchPendingGames]);

  // Resolve smart archive suggestion (in-progress draft OR missed yesterday)
  useEffect(() => {
    let active = true;
    const resolveArchive = async () => {
      try {
        const draftDate = getPendingArchiveDraftDate();
        const completed = new Set(await getCompletedArchiveDates());
        const yesterday = getYesterdayArchiveDate();
        if (!active) return;

        if (draftDate && !completed.has(draftDate)) {
          setArchiveSuggestion({
            date: draftDate,
            label: formatArchiveHintLabel(draftDate, true, yesterday),
          });
          return;
        }
        if (yesterday && !completed.has(yesterday)) {
          setArchiveSuggestion({
            date: yesterday,
            label: formatArchiveHintLabel(yesterday, false, yesterday),
          });
          return;
        }
        setArchiveSuggestion({ date: null, label: null });
      } catch {
        // non-fatal
      }
    };
    void resolveArchive();
    return () => {
      active = false;
    };
  }, [todayDate, isDailyCompleted]);

  // Pending 1v1 / custom non-marathon challenges (excludes expired & timed-out LIVE attempts)
  const pendingChallenges: PendingChallengeItem[] = useMemo(() => {
    return (myChallenges || [])
      .filter((c: any) => {
        const ch = c?.challenge;
        if (!ch || ch.is_bot_marathon || ch.is_marathon) return false;
        const activeStatus = c.status === "pending" || c.status === "playing";
        if (!activeStatus) return false;
        return !isChallengeExpiredOrTimedOut(c, nowRefMs);
      })
      .map((c: any) => ({
        challengeId: String(c.challenge?.id || c.challenge_id),
        title: String(c.challenge?.title || `${c.challenge?.word_length || 5}-Letter Duel`),
        wordLength: Number(c.challenge?.word_length) || 5,
        expiresAt: String(c.challenge?.expires_at || ""),
        status: String(c.status),
        isMarathon: false,
      }))
      .slice(0, 5);
  }, [myChallenges, nowRefMs]);

  // Active Daily Bot Marathon summary (prioritizes any unplayed marathon first!)
  const activeMarathon: ActiveMarathonLiveItem | null = useMemo(() => {
    if (!activeDailyMarathons || activeDailyMarathons.length === 0) return null;
    const effectiveUserId = userId || safeLocalStorage.getItem("wordle_anon_id");
    const effectiveDate = todayDate || getLocalDateString();

    const evaluated: ActiveMarathonLiveItem[] = activeDailyMarathons
      .map((item: any): ActiveMarathonLiveItem | null => {
        const raw = item?.challenge || item;
        if (!raw?.id) return null;
        if (raw.expires_at) {
          const expMs = Date.parse(raw.expires_at);
          if (!Number.isNaN(expMs) && expMs <= nowRefMs) return null;
        }

        const participants: any[] = raw.participants || [];
        const myPart =
          participants.find((p: any) => p.user_id === effectiveUserId) ||
          (myChallenges || []).find((mc: any) => (mc.challenge?.id || mc.challenge_id) === raw.id) ||
          null;

        const hasJoined = Boolean(myPart && (myPart.id && !String(myPart.id).startsWith("open-")));
        const dailyStatus = getUserMarathonDailyStatus(item, effectiveUserId, effectiveDate);
        const progress = myPart?.marathon_progress || [];
        const gamesState = computeMarathonGamesState(raw, progress, effectiveDate);

        const leader = [...participants]
          .filter((p: any) => p.profiles?.username && Number(p.score) > 0)
          .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))[0];

        const nextGame = gamesState.globalNextUp;
        const completedCount = gamesState.gamesWithMetadata.filter((g) => g.isCompleted).length;

        return {
          challengeId: String(raw.id),
          rawChallenge: raw,
          participation: hasJoined ? myPart : null,
          title: String(raw.title || "Daily Marathon"),
          hasJoined,
          completedToday: dailyStatus.completedToday,
          dailyQuota: dailyStatus.dailyQuota,
          isCompletedToday: dailyStatus.isCompletedToday,
          hasUnlockedUnplayed: hasJoined ? gamesState.hasUnlockedUnplayed : true,
          nextGameIndex: nextGame ? nextGame.idx : null,
          nextGameWordLength: nextGame ? nextGame.wordLength : null,
          totalGames: gamesState.gamesWithMetadata.length,
          completedGames: completedCount,
          leaderName: leader?.profiles?.username ? formatUsername(leader.profiles.username) : null,
          leaderScore: leader?.score ? Number(leader.score) : 0,
          expiresAt: raw.expires_at,
        };
      })
      .filter((x): x is ActiveMarathonLiveItem => x !== null);

    if (evaluated.length === 0) return null;

    // Prefer an active marathon that still has unplayed games today over one already finished
    const playable = evaluated.find((m) => !m.hasJoined || m.hasUnlockedUnplayed);
    return playable || evaluated[0];
  }, [activeDailyMarathons, myChallenges, userId, todayDate, nowRefMs]);

  // Zero-cost Leaderboard proximity from already-cached today's leaderboard
  const leaderboardProximity: LeaderboardProximity | null = useMemo(() => {
    if (!userId || !todayDate || !isDailyCompleted) return null;
    try {
      const key = `wordle_global_leaderboard_today_${todayDate}`;
      const raw = safeSessionStorage.getItem(key) || safeLocalStorage.getItem(key);
      if (!raw) return null;
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || list.length < 2) return null;

      const idx = list.findIndex((e: any) => e?.user_id === userId);
      if (idx <= 0) return null; // Not found or already #1!

      const me = list[idx];
      const above = list[idx - 1];
      const diff = Math.max(0, (Number(above?.total_score) || 0) - (Number(me?.total_score) || 0));
      if (diff <= 0 || diff > 350) return null;

      return {
        userRank: idx + 1,
        pointsBehindNext: diff,
        nextPlayerName: formatUsername(above?.username || "Next rank"),
      };
    } catch {
      return null;
    }
  }, [userId, todayDate, isDailyCompleted]);

  return useMemo(
    () => ({
      isAuthenticated,
      isDailyCompleted,
      isDailyWon,
      dailyAttempts,
      todayDate,
      pendingWordGridTurns,
      pendingWordUpTurns,
      pendingChallenges,
      activeMarathon,
      recommendedWordUpTopic,
      suggestedArchiveDate: archiveSuggestion.date,
      suggestedArchiveLabel: archiveSuggestion.label,
      leaderboardProximity,
      opensAfterCompletionToday: engagementEngine.getOpensAfterCompletionToday(),
    }),
    [
      isAuthenticated,
      isDailyCompleted,
      isDailyWon,
      dailyAttempts,
      todayDate,
      pendingWordGridTurns,
      pendingWordUpTurns,
      pendingChallenges,
      activeMarathon,
      recommendedWordUpTopic,
      archiveSuggestion,
      leaderboardProximity,
    ],
  );
}
