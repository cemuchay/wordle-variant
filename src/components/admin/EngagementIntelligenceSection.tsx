/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Brain,
  Calendar,
  CheckCheck,
  Clock,
  Gamepad2,
  Ghost,
  Grid3X3,
  Layers,
  Lock,
  MousePointerClick,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";

interface EngagementIntelligenceSectionProps {
  triggerToast: (text: string, type?: "success" | "error") => void;
}

interface MaskedDailyLog {
  id: string;
  date: string;
  masked_user_id: string;
  app_opens: number;
  time_spent_seconds: number;
  clicks_per_section: Record<string, number>;
  time_spent_per_section: Record<string, number>;
  is_bounce: boolean;
  is_ghost_suspect?: boolean;
  daily_completed?: boolean;
  opens_before_completion?: number;
  opens_after_completion?: number;
  opened_via_notification?: boolean;
  notification_opens_count?: number;
  games_completed?: Record<string, number>;
  hour_opens?: number[];
  post_game_exit_ms?: number | null;
  nudge_impressions?: number;
  nudge_clicks?: number;
  nudge_completions?: number;
  nudge_dismissals?: number;
  primary_archetype?: string | null;
  created_at: string;
}

interface GlobalPriorRow {
  arm_id: string;
  surface: string;
  cohort_bucket: string;
  alpha_sum: number;
  beta_sum: number;
  impressions: number;
  clicks: number;
  completions: number;
  dismissals: number;
  d1_returns: number;
}

interface MaskedUserProfileRow {
  masked_user_id: string;
  archetype: string;
  active_days: number;
  total_sessions: number;
  same_day_returns: number;
  total_games: number;
  top_mode: string;
  peak_hour: number | null;
  avg_postgame_exit_sec: number | null;
  last_active_date: string | null;
  updated_at: string;
}

type RangePreset = "7d" | "14d" | "30d" | "today" | "custom";
type CohortFilter = "all" | "completed" | "incomplete";
type DataSourceMode = "pulse" | "legacy";

const ARCHETYPE_META: Record<string, { label: string; color: string; desc: string }> = {
  sprinter: { label: "Play & Go Sprinter", color: "bg-amber-400", desc: "Fast exit after Daily" },
  grinder: { label: "Streak Grinder", color: "bg-emerald-400", desc: "Daily + Marathon + Archive" },
  duelist: { label: "Competitive Duelist", color: "bg-rose-400", desc: "Challenges & WordUp PvP" },
  strategist: { label: "Word Strategist", color: "bg-indigo-400", desc: "WordGrid & deep boards" },
  socializer: { label: "Social Butterfly", color: "bg-cyan-400", desc: "Chat & Leaderboard" },
  explorer: { label: "Curious Explorer", color: "bg-pink-400", desc: "Multi-mode hopper" },
};

const DOW_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const formatDuration = (totalSeconds: number): string => {
  if (!totalSeconds || Number.isNaN(totalSeconds)) return "0s";
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  if (m > 0) return rem > 0 ? `${m}m ${rem}s` : `${m}m`;
  return `${rem}s`;
};

const getDateOffset = (offsetDaysFromToday: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - offsetDaysFromToday);
  return d.toISOString().split("T")[0];
};

const getDaysDiff = (startStr: string, endStr: string): number => {
  const start = new Date(startStr);
  const end = new Date(endStr);
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);
};

const calcMedian = (nums: number[]): number => {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
};

const formatArmLabel = (armId: string): string =>
  armId.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

function aggregateMaskedLogs(logs: MaskedDailyLog[], startDate: string, endDate: string) {
  const users = new Set<string>();
  const completedUsers = new Set<string>();
  const incompleteUsers = new Set<string>();
  const atLeastOneGameUsers = new Set<string>();
  const notifUsers = new Set<string>();
  const ghostUsers = new Set<string>();

  const timeArr: number[] = [];
  const opensArr: number[] = [];
  const exitSecArr: number[] = [];

  let totalOpens = 0;
  let totalTime = 0;
  let bounces = 0;
  let activePlayOpens = 0;
  let postCompletionOpens = 0;
  let notifOpens = 0;
  let nudgeImpressions = 0;
  let nudgeClicks = 0;
  let nudgeCompletions = 0;
  let nudgeDismissals = 0;

  const games = {
    main_daily: 0,
    marathon: 0,
    challenge: 0,
    wordup: 0,
    wordgrid: 0,
    archive: 0,
    practice: 0,
    upscramble: 0,
    total: 0,
  };

  const clicksTotals: Record<string, number> = {};
  const timesTotals: Record<string, number> = {};
  const dailyMap: Record<string, { users: Set<string>; opens: number; time: number; bounces: number; rows: number }> = {};

  const cur = new Date(startDate);
  const stop = new Date(endDate);
  while (cur <= stop) {
    const key = cur.toISOString().split("T")[0];
    dailyMap[key] = { users: new Set(), opens: 0, time: 0, bounces: 0, rows: 0 };
    cur.setDate(cur.getDate() + 1);
  }

  for (const log of logs) {
    users.add(log.masked_user_id);
    const opens = Number(log.app_opens) || 0;
    const time = Number(log.time_spent_seconds) || 0;
    opensArr.push(opens);
    timeArr.push(time);
    totalOpens += opens;
    totalTime += time;
    if (log.is_bounce) bounces += 1;
    if (log.is_ghost_suspect) ghostUsers.add(log.masked_user_id);

    const isDone = Boolean(log.daily_completed);
    if (isDone) completedUsers.add(log.masked_user_id);
    else incompleteUsers.add(log.masked_user_id);

    activePlayOpens +=
      log.opens_before_completion !== undefined ? Number(log.opens_before_completion) : isDone ? 1 : opens;
    postCompletionOpens +=
      log.opens_after_completion !== undefined ? Number(log.opens_after_completion) : isDone ? Math.max(0, opens - 1) : 0;

    if (log.opened_via_notification || (log.notification_opens_count || 0) > 0) {
      notifUsers.add(log.masked_user_id);
      notifOpens += Number(log.notification_opens_count) || 1;
    }

    nudgeImpressions += Number(log.nudge_impressions) || 0;
    nudgeClicks += Number(log.nudge_clicks) || 0;
    nudgeCompletions += Number(log.nudge_completions) || 0;
    nudgeDismissals += Number(log.nudge_dismissals) || 0;

    if (typeof log.post_game_exit_ms === "number" && log.post_game_exit_ms >= 0) {
      exitSecArr.push(log.post_game_exit_ms / 1000);
    }

    const gc = log.games_completed || {};
    const mDaily = Number(gc.main_daily) || (isDone ? 1 : 0);
    const mar = Number(gc.marathon) || 0;
    const ch = Number(gc.challenge) || 0;
    const wu = Number(gc.wordup) || 0;
    const wg = Number(gc.wordgrid) || 0;
    const arc = Number(gc.archive) || 0;
    const prac = Number(gc.practice) || 0;
    const ups = Number(gc.upscramble) || 0;
    const rowTotal = mDaily + mar + ch + wu + wg + arc + prac + ups;

    games.main_daily += mDaily;
    games.marathon += mar;
    games.challenge += ch;
    games.wordup += wu;
    games.wordgrid += wg;
    games.archive += arc;
    games.practice += prac;
    games.upscramble += ups;
    games.total += rowTotal;

    if (rowTotal > 0) atLeastOneGameUsers.add(log.masked_user_id);

    for (const [sec, cnt] of Object.entries(log.clicks_per_section || {})) {
      clicksTotals[sec] = (clicksTotals[sec] || 0) + (Number(cnt) || 0);
    }
    for (const [sec, secTime] of Object.entries(log.time_spent_per_section || {})) {
      timesTotals[sec] = (timesTotals[sec] || 0) + (Number(secTime) || 0);
    }

    if (!dailyMap[log.date]) {
      dailyMap[log.date] = { users: new Set(), opens: 0, time: 0, bounces: 0, rows: 0 };
    }
    dailyMap[log.date].users.add(log.masked_user_id);
    dailyMap[log.date].opens += opens;
    dailyMap[log.date].time += time;
    if (log.is_bounce) dailyMap[log.date].bounces += 1;
    dailyMap[log.date].rows += 1;
  }

  const sectionClicks = Object.entries(clicksTotals)
    .map(([section, total]) => ({ section, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const sectionTimes = Object.entries(timesTotals)
    .map(([section, total]) => ({ section, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const dailyBreakdown = Object.keys(dailyMap)
    .sort()
    .map((d) => {
      const item = dailyMap[d];
      return {
        date: d,
        activeUsers: item.users.size,
        appOpens: item.opens,
        timeSeconds: item.time,
        bounceRate: item.rows > 0 ? (item.bounces / item.rows) * 100 : 0,
      };
    });

  const uniqueUsers = users.size;
  return {
    uniqueUsers,
    completedUsers: completedUsers.size,
    incompleteUsers: incompleteUsers.size,
    completionRatePct: uniqueUsers > 0 ? (completedUsers.size / uniqueUsers) * 100 : 0,
    atLeastOneGameUsers: atLeastOneGameUsers.size,
    atLeastOnePct: uniqueUsers > 0 ? (atLeastOneGameUsers.size / uniqueUsers) * 100 : 0,
    totalOpens,
    activePlayOpens,
    postCompletionOpens,
    medianOpens: calcMedian(opensArr),
    totalTime,
    medianTimeSeconds: calcMedian(timeArr),
    medianPostGameExitSec: exitSecArr.length > 0 ? calcMedian(exitSecArr) : null,
    bounceRatePct: logs.length > 0 ? (bounces / logs.length) * 100 : 0,
    notifUsers: notifUsers.size,
    notifOpens,
    ghostUsers: ghostUsers.size,
    ghostPct: uniqueUsers > 0 ? (ghostUsers.size / uniqueUsers) * 100 : 0,
    nudgeImpressions,
    nudgeClicks,
    nudgeCompletions,
    nudgeDismissals,
    games,
    sectionClicks,
    sectionTimes,
    dailyBreakdown,
  };
}

export const EngagementIntelligenceSection: React.FC<EngagementIntelligenceSectionProps> = ({
  triggerToast,
}) => {
  const [dataSource, setDataSource] = useState<DataSourceMode>("pulse");
  const [preset, setPreset] = useState<RangePreset>("7d");
  const [startDate, setStartDate] = useState<string>(() => getDateOffset(6));
  const [endDate, setEndDate] = useState<string>(() => getDateOffset(0));
  const [compareEnabled, setCompareEnabled] = useState(true);
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>("all");
  const [excludeGhosts, setExcludeGhosts] = useState(true);
  const [surfaceFilter, setSurfaceFilter] = useState<"all" | "gameover" | "victory_cta" | "active_popup">("all");
  const [activeChartMetric, setActiveChartMetric] = useState<"users" | "opens" | "time" | "bounces">("users");
  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(false);
  const [primaryLogs, setPrimaryLogs] = useState<MaskedDailyLog[]>([]);
  const [compareLogs, setCompareLogs] = useState<MaskedDailyLog[]>([]);
  const [priors, setPriors] = useState<GlobalPriorRow[]>([]);
  const [archetypeCounts, setArchetypeCounts] = useState<Record<string, number>>({});
  const [circadianHours, setCircadianHours] = useState<number[]>(() => new Array(24).fill(0));
  const [circadianDays, setCircadianDays] = useState<number[]>(() => new Array(7).fill(0));
  const [maskedProfiles, setMaskedProfiles] = useState<MaskedUserProfileRow[]>([]);

  const compareRange = useMemo(() => {
    const days = getDaysDiff(startDate, endDate);
    const curStart = new Date(startDate);
    const compEnd = new Date(curStart);
    compEnd.setDate(compEnd.getDate() - 1);
    const compStart = new Date(compEnd);
    compStart.setDate(compStart.getDate() - (days - 1));
    return {
      start: compStart.toISOString().split("T")[0],
      end: compEnd.toISOString().split("T")[0],
      days,
    };
  }, [startDate, endDate]);

  const handlePresetSelect = (next: RangePreset) => {
    setPreset(next);
    if (next === "today") {
      const today = getDateOffset(0);
      setStartDate(today);
      setEndDate(today);
    } else if (next === "7d") {
      setStartDate(getDateOffset(6));
      setEndDate(getDateOffset(0));
    } else if (next === "14d") {
      setStartDate(getDateOffset(13));
      setEndDate(getDateOffset(0));
    } else if (next === "30d") {
      setStartDate(getDateOffset(29));
      setEndDate(getDateOffset(0));
    }
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (dataSource === "pulse") {
        const { data, error } = await supabase.functions.invoke("engagement-admin-analytics", {
          body: {
            startDate,
            endDate,
            compareStart: compareEnabled ? compareRange.start : null,
            compareEnd: compareEnabled ? compareRange.end : null,
          },
        });
        if (error) throw error;
        setPrimaryLogs(Array.isArray(data?.primaryLogs) ? data.primaryLogs : []);
        setCompareLogs(Array.isArray(data?.compareLogs) ? data.compareLogs : []);
        setPriors(Array.isArray(data?.priors) ? data.priors : []);
        setArchetypeCounts(data?.archetypeCounts || {});
        setCircadianHours(
          Array.isArray(data?.circadianHours) && data.circadianHours.length === 24
            ? data.circadianHours
            : new Array(24).fill(0),
        );
        setCircadianDays(
          Array.isArray(data?.circadianDays) && data.circadianDays.length === 7
            ? data.circadianDays
            : new Array(7).fill(0),
        );
        setMaskedProfiles(Array.isArray(data?.maskedProfiles) ? data.maskedProfiles : []);
      } else {
        // Optional read-only legacy archive inspection
        const { data: priData, error: priErr } = await supabase
          .from("daily_telemetry")
          .select("*")
          .gte("date", startDate)
          .lte("date", endDate)
          .order("date", { ascending: true });
        if (priErr) throw priErr;

        const mapLegacy = (rows: any[]): MaskedDailyLog[] =>
          (rows || []).map((r) => ({
            ...r,
            masked_user_id: `legacy_${String(r.client_hash || "").slice(0, 10)}`,
          }));

        setPrimaryLogs(mapLegacy(priData || []));
        if (compareEnabled) {
          const { data: compData } = await supabase
            .from("daily_telemetry")
            .select("*")
            .gte("date", compareRange.start)
            .lte("date", compareRange.end)
            .order("date", { ascending: true });
          setCompareLogs(mapLegacy(compData || []));
        } else {
          setCompareLogs([]);
        }
        setPriors([]);
        setArchetypeCounts({});
        setMaskedProfiles([]);
      }
    } catch (err: any) {
      triggerToast(err?.message || "Failed to load engagement analytics", "error");
    } finally {
      setLoading(false);
    }
  }, [dataSource, startDate, endDate, compareEnabled, compareRange.start, compareRange.end, triggerToast]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void fetchData();
    }, 0);
    return () => window.clearTimeout(t);
  }, [fetchData]);

  const filterLogs = useCallback(
    (logs: MaskedDailyLog[]) =>
      logs.filter((l) => {
        if (excludeGhosts && l.is_ghost_suspect) return false;
        if (cohortFilter === "completed") return Boolean(l.daily_completed);
        if (cohortFilter === "incomplete") return !l.daily_completed;
        return true;
      }),
    [excludeGhosts, cohortFilter],
  );

  const activePrimaryLogs = useMemo(() => filterLogs(primaryLogs), [primaryLogs, filterLogs]);
  const activeCompareLogs = useMemo(() => filterLogs(compareLogs), [compareLogs, filterLogs]);

  const baseline = useMemo(
    () => aggregateMaskedLogs(primaryLogs, startDate, endDate),
    [primaryLogs, startDate, endDate],
  );
  const metrics = useMemo(
    () => aggregateMaskedLogs(activePrimaryLogs, startDate, endDate),
    [activePrimaryLogs, startDate, endDate],
  );
  const compMetrics = useMemo(
    () => aggregateMaskedLogs(activeCompareLogs, compareRange.start, compareRange.end),
    [activeCompareLogs, compareRange.start, compareRange.end],
  );

  const filteredPriors = useMemo(() => {
    const list =
      surfaceFilter === "all" ? priors : priors.filter((p) => p.surface === surfaceFilter);
    return [...list].sort((a, b) => {
      const scoreA = a.alpha_sum / Math.max(1, a.alpha_sum + a.beta_sum);
      const scoreB = b.alpha_sum / Math.max(1, b.alpha_sum + b.beta_sum);
      return scoreB - scoreA;
    });
  }, [priors, surfaceFilter]);

  const filteredProfiles = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return maskedProfiles;
    return maskedProfiles.filter(
      (p) =>
        p.masked_user_id.toLowerCase().includes(q) ||
        p.archetype.toLowerCase().includes(q) ||
        p.top_mode.toLowerCase().includes(q),
    );
  }, [maskedProfiles, searchQuery]);

  const totalArchetypeUsers = Object.values(archetypeCounts).reduce((a, b) => a + b, 0);
  const maxHourVal = Math.max(1, ...circadianHours);
  const maxDowVal = Math.max(1, ...circadianDays);

  const renderTrendChart = () => {
    const data = metrics.dailyBreakdown;
    const compData = compMetrics.dailyBreakdown;
    if (data.length === 0) return null;

    const w = 700;
    const h = 160;
    const padX = 40;
    const padY = 24;
    const getVal = (item: any) => {
      if (!item) return 0;
      if (activeChartMetric === "users") return item.activeUsers || 0;
      if (activeChartMetric === "opens") return item.appOpens || 0;
      if (activeChartMetric === "time") return Math.round((item.timeSeconds || 0) / 60);
      return Number(item.bounceRate || 0);
    };

    const maxVal = Math.max(...data.map(getVal), ...(compareEnabled ? compData.map(getVal) : [0]), 1);
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;
    const stepX = data.length > 1 ? usableW / (data.length - 1) : usableW / 2;

    const pts = data.map((d, i) => ({
      x: padX + (data.length === 1 ? usableW / 2 : i * stepX),
      y: h - padY - (getVal(d) / maxVal) * usableH,
      val: getVal(d),
      date: d.date,
    }));
    const linePath = pts.reduce((acc, p, i) => `${acc} ${i === 0 ? "M" : "L"} ${p.x},${p.y}`, "");
    const areaPath =
      pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x},${h - padY} L ${pts[0].x},${h - padY} Z`
        : "";

    let compPath = "";
    if (compareEnabled && compData.length > 0) {
      const cStepX = compData.length > 1 ? usableW / (compData.length - 1) : usableW / 2;
      compPath = compData.reduce((acc, d, i) => {
        const x = padX + (compData.length === 1 ? usableW / 2 : i * cStepX);
        const y = h - padY - (getVal(d) / maxVal) * usableH;
        return `${acc} ${i === 0 ? "M" : "L"} ${x},${y}`;
      }, "");
    }

    return (
      <div className="w-full overflow-hidden">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44 overflow-visible">
          <defs>
            <linearGradient id="pulseAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((pct, i) => {
            const y = h - padY - pct * usableH;
            const lbl = Math.round(pct * maxVal);
            return (
              <g key={i}>
                <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3,3" />
                <text x={padX - 8} y={y + 3} textAnchor="end" fill="rgba(255,255,255,0.65)" fontSize="10" fontFamily="monospace">
                  {activeChartMetric === "time" ? `${lbl}m` : activeChartMetric === "bounces" ? `${lbl}%` : lbl}
                </text>
              </g>
            );
          })}
          {compareEnabled && compPath && (
            <path d={compPath} fill="none" stroke="#818cf8" strokeWidth="2" strokeDasharray="4,4" opacity="0.8" />
          )}
          {areaPath && <path d={areaPath} fill="url(#pulseAreaGrad)" />}
          {linePath && <path d={linePath} fill="none" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />}
          {pts.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="3.5" fill="#34d399" stroke="#ffffff" strokeWidth="1.5" />
              <text x={p.x} y={h - 6} textAnchor="middle" fill="rgba(255,255,255,0.75)" fontSize="9" fontFamily="monospace">
                {p.date.slice(5)}
              </text>
              <title>{`${p.date}: ${p.val}`}</title>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6 text-white">
      {/* Header & Controls */}
      <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-xl font-black uppercase tracking-tight text-white flex items-center gap-2.5">
              <Brain className="text-emerald-400" size={23} /> Variant Pulse Intelligence
            </h3>
            <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-300 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-emerald-400/25">
              <Lock size={11} /> AES-256-GCM · ID Masked
            </span>
          </div>
          <p className="text-xs text-gray-300 font-semibold uppercase tracking-wider">
            Cross-device encrypted player profiles, self-evolving bandit performance &amp; all-mode retention
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Pulse vs Legacy Archive toggle */}
          <div className="flex items-center bg-black/50 p-1 rounded-xl border border-white/10 text-xs font-bold">
            <button
              type="button"
              onClick={() => setDataSource("pulse")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                dataSource === "pulse" ? "bg-emerald-400 text-black font-black" : "text-gray-400 hover:text-white"
              }`}
            >
              Encrypted Pulse
            </button>
            <button
              type="button"
              onClick={() => setDataSource("legacy")}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                dataSource === "legacy" ? "bg-white text-black font-black" : "text-gray-400 hover:text-white"
              }`}
            >
              Legacy Archive
            </button>
          </div>

          {/* Preset Range */}
          <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 text-xs font-bold uppercase">
            {(["today", "7d", "14d", "30d"] as RangePreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePresetSelect(p)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  preset === p ? "bg-correct text-black font-black" : "text-gray-300 hover:text-white"
                }`}
              >
                {p === "today" ? "Today" : p}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 rounded-xl px-3 py-1.5">
            <Calendar size={14} className="text-gray-400" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPreset("custom");
              }}
              className="bg-transparent text-xs text-white font-mono focus:outline-none w-28"
            />
            <span className="text-gray-500 text-xs">–</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPreset("custom");
              }}
              className="bg-transparent text-xs text-white font-mono focus:outline-none w-28"
            />
          </div>

          <button
            type="button"
            onClick={() => setCompareEnabled((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              compareEnabled
                ? "bg-indigo-500/20 border-indigo-400/40 text-indigo-200"
                : "bg-white/5 border-white/10 text-gray-300"
            }`}
          >
            <ArrowLeftRight size={13} />
            <span>Compare</span>
          </button>

          <button
            type="button"
            onClick={() => void fetchData()}
            disabled={loading}
            className="p-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-300 hover:text-white cursor-pointer"
            title="Refresh"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Cohort & Ghost Filters */}
      <div className="bg-gray-900/90 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <Users size={14} className="text-indigo-400" /> Cohort:
          </span>
          {(["all", "completed", "incomplete"] as CohortFilter[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCohortFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer ${
                cohortFilter === c ? "bg-white text-black" : "bg-black/40 text-gray-400 hover:text-white"
              }`}
            >
              {c === "all"
                ? `All (${baseline.uniqueUsers})`
                : c === "completed"
                  ? `Completed Daily (${baseline.completedUsers})`
                  : `Incomplete (${baseline.incompleteUsers})`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setExcludeGhosts((v) => !v)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-mono font-bold border cursor-pointer ${
            excludeGhosts
              ? "bg-purple-500/20 border-purple-400/40 text-purple-200"
              : "bg-black/40 border-white/10 text-gray-400"
          }`}
        >
          <Ghost size={14} />
          <span>Exclude Ghosts ({baseline.ghostUsers})</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gray-900 border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-400">
            <span>Cross-Device Users</span>
            <Users size={17} className="text-emerald-400" />
          </div>
          <div className="text-3xl font-black font-mono">{metrics.uniqueUsers}</div>
          <div className="text-xs text-gray-400 font-mono">
            Daily Done: <strong className="text-emerald-300">{baseline.completionRatePct.toFixed(1)}%</strong> · ≥1 Game:{" "}
            <strong className="text-white">{baseline.atLeastOnePct.toFixed(0)}%</strong>
          </div>
        </div>

        <div className="bg-gray-900 border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-400">
            <span>Post-Game Dwell &amp; Returns</span>
            <Clock size={17} className="text-indigo-400" />
          </div>
          <div className="text-3xl font-black font-mono">{formatDuration(metrics.medianTimeSeconds)}</div>
          <div className="text-xs text-gray-400 font-mono">
            Exit speed:{" "}
            <strong className="text-amber-300">
              {metrics.medianPostGameExitSec !== null ? `${Math.round(metrics.medianPostGameExitSec)}s` : "—"}
            </strong>{" "}
            · Post-play returns: <strong className="text-indigo-300">{metrics.postCompletionOpens}</strong>
          </div>
        </div>

        <div className="bg-gray-900 border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-400">
            <span>Active Nudge Conversion</span>
            <Zap size={17} className="text-amber-400" />
          </div>
          <div className="text-3xl font-black font-mono">
            {metrics.nudgeImpressions > 0
              ? `${((metrics.nudgeClicks / metrics.nudgeImpressions) * 100).toFixed(1)}%`
              : "0.0%"}
          </div>
          <div className="text-xs text-gray-400 font-mono">
            {metrics.nudgeClicks}/{metrics.nudgeImpressions} clicks ·{" "}
            <strong className="text-emerald-300">{metrics.nudgeCompletions} completed</strong>
          </div>
        </div>

        <div className="bg-gray-900 border border-white/10 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-gray-400">
            <span>Push Attribution</span>
            <Bell size={17} className="text-yellow-400" />
          </div>
          <div className="text-3xl font-black font-mono">{baseline.notifOpens}</div>
          <div className="text-xs text-gray-400 font-mono">
            {baseline.notifUsers} masked users · Bounce:{" "}
            <strong className="text-rose-300">{metrics.bounceRatePct.toFixed(1)}%</strong>
          </div>
        </div>
      </div>

      {/* Full 8-Mode Cross-Game Completion Volume (All Games Seen!) */}
      <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
            <Gamepad2 size={17} className="text-emerald-400" /> Cross-Mode Game Completions (All Systems)
          </h4>
          <span className="text-xs font-mono text-gray-400">Total: {baseline.games.total} games/turns</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {[
            { label: "Main Daily", val: baseline.games.main_daily, color: "text-emerald-400" },
            { label: "Marathon", val: baseline.games.marathon, color: "text-rose-400" },
            { label: "Challenges", val: baseline.games.challenge, color: "text-amber-400" },
            { label: "WordUp", val: baseline.games.wordup, color: "text-pink-400" },
            { label: "WordGrid", val: baseline.games.wordgrid, color: "text-indigo-400" },
            { label: "Archive", val: baseline.games.archive, color: "text-cyan-400" },
            { label: "Practice", val: baseline.games.practice, color: "text-teal-300" },
            { label: "UpScramble", val: baseline.games.upscramble, color: "text-fuchsia-300" },
          ].map((item) => (
            <div key={item.label} className="bg-black/35 border border-white/10 rounded-xl p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block truncate">
                {item.label}
              </span>
              <div className={`text-2xl font-black font-mono mt-1 ${item.color}`}>{item.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Self-Evolving Bandit Performance Table & Archetype Breakdown */}
      {dataSource === "pulse" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Bandit Arm Leaderboard (8 Cols) */}
          <div className="lg:col-span-8 bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-400" /> Self-Evolving Bandit Performance ("What Works")
                </h4>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Global cold-start priors updated live from deduplicated completions &amp; D1 returns
                </p>
              </div>
              <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 text-[11px] font-bold">
                {(["all", "gameover", "victory_cta", "active_popup"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSurfaceFilter(s)}
                    className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${
                      surfaceFilter === s ? "bg-indigo-500 text-white" : "text-gray-400 hover:text-white"
                    }`}
                  >
                    {s.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="py-2 pr-3">Arm</th>
                    <th className="py-2 px-2">Surface</th>
                    <th className="py-2 px-2 text-right">Prior μ</th>
                    <th className="py-2 px-2 text-right">Impr.</th>
                    <th className="py-2 px-2 text-right">CTR</th>
                    <th className="py-2 px-2 text-right">Compl.</th>
                    <th className="py-2 pl-2 text-right">Dismiss</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 font-mono">
                  {filteredPriors.slice(0, 15).map((row) => {
                    const mean = row.alpha_sum / Math.max(1, row.alpha_sum + row.beta_sum);
                    const ctr = row.impressions > 0 ? (row.clicks / row.impressions) * 100 : 0;
                    return (
                      <tr key={`${row.arm_id}-${row.surface}`} className="hover:bg-white/[0.03]">
                        <td className="py-2.5 pr-3 font-sans font-bold text-white">
                          {formatArmLabel(row.arm_id)}
                        </td>
                        <td className="py-2.5 px-2 text-[10px] text-gray-400">{row.surface}</td>
                        <td className="py-2.5 px-2 text-right font-bold text-emerald-300">
                          {(mean * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-2 text-right text-gray-300">{row.impressions}</td>
                        <td className="py-2.5 px-2 text-right text-indigo-300">{ctr.toFixed(1)}%</td>
                        <td className="py-2.5 px-2 text-right text-emerald-400 font-bold">
                          {row.completions}
                        </td>
                        <td className="py-2.5 pl-2 text-right text-rose-300">{row.dismissals}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 6-Axis Archetype Distribution (4 Cols) */}
          <div className="lg:col-span-4 bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
            <div className="border-b border-white/10 pb-3">
              <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <Trophy size={16} className="text-emerald-400" /> Player Archetypes ({totalArchetypeUsers})
              </h4>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Learned cross-device behavioral segments
              </p>
            </div>

            <div className="space-y-3">
              {Object.entries(ARCHETYPE_META).map(([key, meta]) => {
                const count = archetypeCounts[key] || 0;
                const pct = totalArchetypeUsers > 0 ? (count / totalArchetypeUsers) * 100 : 0;
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{meta.label}</span>
                      <span className="font-mono text-gray-300">
                        {count} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden border border-white/10">
                      <div className={`h-full rounded-full ${meta.color}`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] text-gray-400 block">{meta.desc}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Daily Trend + Circadian Activity Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-400" /> Daily Progression
            </h4>
            <div className="flex items-center bg-black/40 p-1 rounded-xl border border-white/10 text-[11px] font-bold uppercase">
              {(["users", "opens", "time", "bounces"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setActiveChartMetric(m)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    activeChartMetric === m ? "bg-correct text-black font-black" : "text-gray-400"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          {renderTrendChart()}
        </div>

        <div className="lg:col-span-5 bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="border-b border-white/10 pb-3">
            <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
              <Grid3X3 size={16} className="text-indigo-400" /> Circadian Rhythm (Active Hours &amp; Days)
            </h4>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Powers automatic personal push reminder timing &amp; session pacing
            </p>
          </div>

          {/* 24-hour strip */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Local Hour Distribution (00h–23h)
            </span>
            <div className="grid grid-cols-12 gap-1">
              {circadianHours.map((val, hour) => {
                const intensity = val / maxHourVal;
                return (
                  <div
                    key={hour}
                    title={`${String(hour).padStart(2, "0")}:00 — ${val} sessions`}
                    className="h-9 rounded-lg border border-white/10 flex flex-col items-center justify-center text-[9px] font-mono"
                    style={{
                      backgroundColor: `rgba(52, 211, 153, ${0.07 + intensity * 0.65})`,
                    }}
                  >
                    <span className="font-bold text-white/90">{String(hour).padStart(2, "0")}</span>
                    <span className="text-[8px] text-white/70">{val}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7-day strip */}
          <div className="space-y-1.5 pt-2 border-t border-white/10">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Day of Week Activity
            </span>
            <div className="grid grid-cols-7 gap-1.5">
              {circadianDays.map((val, idx) => {
                const pct = Math.round((val / maxDowVal) * 100);
                return (
                  <div key={idx} className="bg-black/35 border border-white/10 rounded-lg p-2 text-center">
                    <span className="text-[10px] font-bold text-gray-300 block">{DOW_LABELS[idx]}</span>
                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden my-1">
                      <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] font-mono text-white font-bold">{val}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Section Clicks & Section Dwell */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-3">
          <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2 border-b border-white/10 pb-3">
            <MousePointerClick size={16} className="text-emerald-400" /> Top Clicked Surfaces
          </h4>
          {metrics.sectionClicks.length === 0 ? (
            <p className="text-xs text-gray-400 py-4">No clicks logged in this period.</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.sectionClicks.map((s) => (
                <div key={s.section} className="flex items-center justify-between text-xs bg-black/30 px-3 py-2 rounded-xl border border-white/10">
                  <span className="capitalize font-semibold text-white">{s.section.replace(/[-_]/g, " ")}</span>
                  <span className="font-mono font-bold text-emerald-300">{s.total} clicks</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-3">
          <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2 border-b border-white/10 pb-3">
            <BarChart3 size={16} className="text-indigo-400" /> Top Dwell Surfaces
          </h4>
          {metrics.sectionTimes.length === 0 ? (
            <p className="text-xs text-gray-400 py-4">No dwell time logged in this period.</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.sectionTimes.map((s) => (
                <div key={s.section} className="flex items-center justify-between text-xs bg-black/30 px-3 py-2 rounded-xl border border-white/10">
                  <span className="capitalize font-semibold text-white">{s.section.replace(/[-_]/g, " ")}</span>
                  <span className="font-mono font-bold text-indigo-300">{formatDuration(s.total)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Masked Cross-Device User Explorer */}
      {dataSource === "pulse" && (
        <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <Layers size={16} className="text-amber-400" /> Masked Cross-Device User Profiles ({filteredProfiles.length})
              </h4>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Unified phone + desktop profiles identified strictly by irreversible HMAC masked IDs
              </p>
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter masked ID or archetype..."
                className="bg-black/40 border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white font-mono focus:outline-none focus:border-emerald-400/50"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-white/10">
                <tr>
                  <th className="py-2.5 px-3">Masked ID</th>
                  <th className="py-2.5 px-3">Archetype</th>
                  <th className="py-2.5 px-3 text-right">Active Days</th>
                  <th className="py-2.5 px-3 text-right">Total Games</th>
                  <th className="py-2.5 px-3">Top Mode</th>
                  <th className="py-2.5 px-3 text-right">Peak Hour</th>
                  <th className="py-2.5 px-3 text-right">Exit Latency</th>
                  <th className="py-2.5 px-3 text-right">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {filteredProfiles.slice(0, 80).map((prof) => {
                  const meta = ARCHETYPE_META[prof.archetype];
                  return (
                    <tr key={prof.masked_user_id} className="hover:bg-white/[0.03]">
                      <td className="py-2.5 px-3 text-emerald-300 font-bold">
                        {prof.masked_user_id.slice(0, 14)}…
                      </td>
                      <td className="py-2.5 px-3 font-sans">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold">
                          <span className={`w-1.5 h-1.5 rounded-full ${meta?.color || "bg-gray-400"}`} />
                          {meta?.label || prof.archetype}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">{prof.active_days}d</td>
                      <td className="py-2.5 px-3 text-right font-bold text-white">{prof.total_games}</td>
                      <td className="py-2.5 px-3 capitalize text-indigo-300">
                        {prof.top_mode.replace(/_/g, " ")}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-300">
                        {prof.peak_hour !== null ? `${String(prof.peak_hour).padStart(2, "0")}:00` : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right text-amber-300">
                        {prof.avg_postgame_exit_sec !== null ? `${prof.avg_postgame_exit_sec}s` : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-400">
                        {prof.last_active_date || "—"}
                      </td>
                    </tr>
                  );
                })}
                {filteredProfiles.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-gray-400 font-sans">
                      {loading ? "Decrypting masked profiles..." : "No synced masked user profiles yet."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Compact Daily Log Stream */}
      <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
            <Activity size={16} className="text-emerald-400" /> Daily Encrypted Session Rollups ({activePrimaryLogs.length})
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[10px] uppercase tracking-wider text-gray-400 border-b border-white/10">
              <tr>
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Masked ID</th>
                <th className="py-2 px-3 text-right">Opens</th>
                <th className="py-2 px-3">Daily</th>
                <th className="py-2 px-3 text-right">Dwell</th>
                <th className="py-2 px-3 text-right">Nudges (Clk/Imp)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {activePrimaryLogs.slice(0, 60).map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.03]">
                  <td className="py-2 px-3 text-white">{log.date}</td>
                  <td className="py-2 px-3 text-gray-300">{log.masked_user_id.slice(0, 14)}…</td>
                  <td className="py-2 px-3 text-right font-bold">{log.app_opens}</td>
                  <td className="py-2 px-3 font-sans">
                    {log.daily_completed ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded">
                        <CheckCheck size={11} /> Done
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded">
                        Playing
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-right text-indigo-300">
                    {formatDuration(log.time_spent_seconds)}
                  </td>
                  <td className="py-2 px-3 text-right text-gray-300">
                    {log.nudge_clicks || 0}/{log.nudge_impressions || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EngagementIntelligenceSection;
