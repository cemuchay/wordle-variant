import { useEffect, useState, useCallback, useMemo } from "react";
import {
   Loader2,
   Trophy,
   Medal,
   Crown,
   Calendar,
   Globe,
   MapPin,
   Flame,
   Sparkles,
} from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { WordUpAvatar } from "./WordUpAvatar";
import {
   type LeaderboardScope,
   type LeaderboardTimeframe,
   type MonthlyChampionSummary,
   type ProfileStats,
   type TopicLeaderboardEntry,
} from "./types";
import formatUsername from "../../utils/formatUsername";
import { CATEGORIES } from "./constants";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE } from "./categorySelectConstants";
import { estimateUserLocation } from "./locationEstimator";
import {
   formatRankingMonthLabel,
   formatXp,
   getLevelFromXp,
   getLevelTierClasses,
   getNextMonthlyResetCountdownWat,
   getQuizUpTopicTitle,
} from "./quizupRanking";

interface RankingViewProps {
   currentUser: { id: string; user_metadata?: { full_name?: string; avatar_url?: string } } | null;
   userStats: ProfileStats | null;
   /** Specific topic slug (including `"mixed"` for Words). Omit or pass `"overall"` for combined leaderboard. */
   categoryId?: string;
   /** Renders a tighter card suited for the Topic Lobby's side Rankings column. */
   compact?: boolean;
   /** Enables a horizontal topic filter pill bar (used in the main Rankings hub tab). */
   allowTopicPicker?: boolean;
   /** Frequently played topic IDs surfaced first in the topic picker strip. */
   frequentCategoryIds?: string[];
   /** Optional callback when a user selects a topic in the picker. */
   onSelectTopic?: (catId: string) => void;
   /** Optional callback reporting the current user's resolved monthly/all-time rank for the topic. */
   onMyStandingLoaded?: (standing: {
      monthlyRank: number | null;
      monthlyXp: number;
      allTimeRank: number | null;
      totalPlayers: number;
   }) => void;
}

export const RankingView = ({
   currentUser,
   userStats,
   categoryId,
   compact = false,
   allowTopicPicker = false,
   frequentCategoryIds = [],
   onSelectTopic,
   onMyStandingLoaded,
}: RankingViewProps) => {
   const initialCategory = categoryId && categoryId !== "overall" ? categoryId : "overall";
   const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
   const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>("monthly");
   const [scope, setScope] = useState<LeaderboardScope>("global");
   const [entries, setEntries] = useState<TopicLeaderboardEntry[]>([]);
   const [myEntry, setMyEntry] = useState<TopicLeaderboardEntry | null>(null);
   const [lastMonthChampion, setLastMonthChampion] = useState<MonthlyChampionSummary | null>(null);
   const [totalPlayers, setTotalPlayers] = useState<number>(0);
   const [loading, setLoading] = useState<boolean>(true);
   const [countdownTick, setCountdownTick] = useState<number>(0);

   // Live monthly countdown refresh every 60s
   useEffect(() => {
      const interval = window.setInterval(() => {
         setCountdownTick((t) => t + 1);
      }, 60_000);
      return () => window.clearInterval(interval);
   }, []);

   const countdown = useMemo(() => {
      void countdownTick;
      return getNextMonthlyResetCountdownWat();
   }, [countdownTick]);

   const localCountryCode = useMemo(() => {
      const fromStats = userStats?.country_code?.toUpperCase();
      if (fromStats) return fromStats;
      return estimateUserLocation().countryCode;
   }, [userStats?.country_code]);

   const activeCategory = allowTopicPicker ? selectedCategory : initialCategory;
   const isOverall = activeCategory === "overall";

   const orderedTopics = useMemo(() => {
      const frequentSet = new Set(frequentCategoryIds);
      const frequent = frequentCategoryIds
         .map((id) => CATEGORIES.find((c) => c.id === id))
         .filter((c): c is NonNullable<typeof c> => Boolean(c));
      const rest = CATEGORIES.filter((c) => !frequentSet.has(c.id)).sort((a, b) =>
         a.name.localeCompare(b.name),
      );
      return [...frequent, ...rest];
   }, [frequentCategoryIds]);

   const loadLeaderboard = useCallback(async () => {
      setLoading(true);
      try {
         const limit = compact ? 25 : 50;
         const countryParam = scope === "country" ? localCountryCode : null;

         const { data, error } = await supabase.rpc("get_wordup_leaderboard", {
            p_category: activeCategory,
            p_timeframe: timeframe,
            p_period_month: null,
            p_country_code: countryParam,
            p_user_id: currentUser?.id || null,
            p_limit: limit,
         });

         if (!error && data) {
            const parsed = typeof data === "string" ? JSON.parse(data) : data;
            const rows: TopicLeaderboardEntry[] = Array.isArray(parsed.entries)
               ? parsed.entries.map((row: Record<string, unknown>, idx: number) => ({
                    rank_position: Number(row.rank_position) || idx + 1,
                    user_id: String(row.user_id || ""),
                    username: String(row.username || "Player"),
                    avatar_url: (row.avatar_url as string | null) ?? null,
                    country_code: (row.country_code as string | null) ?? null,
                    is_bot: Boolean(row.is_bot),
                    xp: Number(row.xp) || 0,
                    all_time_xp: Number(row.all_time_xp ?? row.xp) || 0,
                    level: Math.max(1, Number(row.level) || getLevelFromXp(Number(row.all_time_xp ?? row.xp) || 0)),
                    games_played: Number(row.games_played) || 0,
                    games_won: Number(row.games_won) || 0,
                    games_lost: Number(row.games_lost) || 0,
                    games_tied: Number(row.games_tied) || 0,
                    top_topic: (row.top_topic as string | null) ?? null,
                    top_topic_level: row.top_topic_level ? Number(row.top_topic_level) : null,
                 }))
               : [];

            const meRaw = parsed.my_entry as Record<string, unknown> | null;
            const me: TopicLeaderboardEntry | null = meRaw
               ? {
                    rank_position: Number(meRaw.rank_position) || 0,
                    user_id: String(meRaw.user_id || ""),
                    username: String(meRaw.username || "You"),
                    avatar_url: (meRaw.avatar_url as string | null) ?? null,
                    country_code: (meRaw.country_code as string | null) ?? null,
                    is_bot: Boolean(meRaw.is_bot),
                    xp: Number(meRaw.xp) || 0,
                    all_time_xp: Number(meRaw.all_time_xp ?? meRaw.xp) || 0,
                    level: Math.max(1, Number(meRaw.level) || 1),
                    games_played: Number(meRaw.games_played) || 0,
                    games_won: Number(meRaw.games_won) || 0,
                    games_lost: Number(meRaw.games_lost) || 0,
                    games_tied: Number(meRaw.games_tied) || 0,
                    top_topic: (meRaw.top_topic as string | null) ?? null,
                    top_topic_level: meRaw.top_topic_level ? Number(meRaw.top_topic_level) : null,
                    xp_to_next_rank:
                       meRaw.xp_to_next_rank !== null && meRaw.xp_to_next_rank !== undefined
                          ? Number(meRaw.xp_to_next_rank)
                          : null,
                 }
               : null;

            const champRaw = parsed.last_month_champion as Record<string, unknown> | null;
            const champ: MonthlyChampionSummary | null = champRaw
               ? {
                    period_month: String(champRaw.period_month || countdown.previousMonth),
                    user_id: String(champRaw.user_id || ""),
                    username: String(champRaw.username || "Player"),
                    avatar_url: (champRaw.avatar_url as string | null) ?? null,
                    country_code: (champRaw.country_code as string | null) ?? null,
                    monthly_xp: Number(champRaw.monthly_xp) || 0,
                    level: Math.max(1, Number(champRaw.level) || 1),
                    games_won: Number(champRaw.games_won) || 0,
                 }
               : null;

            const total = Number(parsed.total_players) || rows.length;
            setEntries(rows);
            setMyEntry(me);
            setLastMonthChampion(champ);
            setTotalPlayers(total);

            if (onMyStandingLoaded) {
               onMyStandingLoaded({
                  monthlyRank: timeframe === "monthly" ? (me?.rank_position ?? null) : null,
                  monthlyXp: timeframe === "monthly" ? (me?.xp ?? 0) : 0,
                  allTimeRank: timeframe === "all_time" ? (me?.rank_position ?? null) : null,
                  totalPlayers: total,
               });
            }
            return;
         }

         // Fallback to raw tables if RPC migration has not been applied yet
         const query = isOverall
            ? supabase
                 .from("wordup_profiles")
                 .select("*, profiles:id(username, avatar_url, country_code, is_bot)")
                 .gt("games_played", 0)
                 .order("xp", { ascending: false })
                 .limit(limit)
            : supabase
                 .from("wordup_category_profiles")
                 .select("*, profiles:user_id(username, avatar_url, country_code, is_bot)")
                 .eq("category", activeCategory)
                 .gt("games_played", 0)
                 .order("xp", { ascending: false })
                 .limit(limit);

         const { data: rawRows, error: rawErr } = await query;
         if (rawErr) throw rawErr;

         // eslint-disable-next-line @typescript-eslint/no-explicit-any
         const processed: TopicLeaderboardEntry[] = ((rawRows as any[]) || [])
            .filter((row) => {
               if (scope !== "country") return true;
               return (row.profiles?.country_code || "").toUpperCase() === localCountryCode;
            })
            .map((row, idx) => {
               const xp = Number(row.xp) || 0;
               return {
                  rank_position: idx + 1,
                  user_id: isOverall ? row.id : row.user_id,
                  username: row.profiles?.username || "Player",
                  avatar_url: row.profiles?.avatar_url || null,
                  country_code: row.profiles?.country_code || null,
                  is_bot: Boolean(row.profiles?.is_bot || row.is_bot),
                  xp,
                  all_time_xp: xp,
                  level: Math.max(1, Number(row.level ?? row.total_level) || getLevelFromXp(xp)),
                  games_played: Number(row.games_played) || 0,
                  games_won: Number(row.games_won) || 0,
                  games_lost: Number(row.games_lost) || 0,
                  games_tied: Number(row.games_tied) || 0,
               };
            });

         setEntries(processed);
         setTotalPlayers(processed.length);
         setLastMonthChampion(null);
         const foundMe = currentUser
            ? processed.find((e) => e.user_id === currentUser.id) ?? null
            : null;
         setMyEntry(foundMe);
      } catch (err) {
         console.error("[WordUp] Failed to load QuizUp rankings:", err);
         setEntries([]);
         setMyEntry(null);
      } finally {
         setLoading(false);
      }
   }, [
      activeCategory,
      compact,
      countdown.previousMonth,
      currentUser,
      isOverall,
      localCountryCode,
      onMyStandingLoaded,
      scope,
      timeframe,
   ]);

   useEffect(() => {
      let active = true;
      const timer = window.setTimeout(() => {
         if (active) void loadLeaderboard();
      }, 0);
      return () => {
         active = false;
         window.clearTimeout(timer);
      };
   }, [loadLeaderboard]);

   const topicObj = !isOverall ? CATEGORIES.find((c) => c.id === activeCategory) : null;
   const headingLabel = isOverall ? "Overall" : topicObj?.name || activeCategory.replace(/_/g, " ");

   const getRankBadge = (pos: number) => {
      if (pos === 1) {
         return (
            <span className="flex items-center gap-0.5 text-[10px] font-black text-amber-300">
               <Crown size={13} className="text-amber-400 fill-amber-400/30" />
               #1
            </span>
         );
      }
      if (pos === 2) {
         return (
            <span className="flex items-center gap-0.5 text-[10px] font-black text-slate-200">
               <Medal size={13} className="text-slate-300" />
               #2
            </span>
         );
      }
      if (pos === 3) {
         return (
            <span className="flex items-center gap-0.5 text-[10px] font-black text-amber-500">
               <Medal size={13} className="text-amber-600" />
               #3
            </span>
         );
      }
      return <span className="text-[10px] text-white/45 font-black tabular-nums">#{pos}</span>;
   };

   const userInVisibleList = Boolean(
      currentUser && entries.some((e) => e.user_id === currentUser.id),
   );
   const showHoistedSelfRow = Boolean(currentUser && myEntry && !userInVisibleList);

   return (
      <div className="w-full max-w-full min-w-0 space-y-3 pb-6">
         {/* Topic Filter Strip (Main Rankings Hub) */}
         {allowTopicPicker && (
            <div className="w-full max-w-full min-w-0 flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
               <button
                  type="button"
                  onClick={() => {
                     setSelectedCategory("overall");
                     onSelectTopic?.("overall");
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                     activeCategory === "overall"
                        ? "bg-[#E85151] text-white border-[#E85151] shadow-sm shadow-[#E85151]/30"
                        : "bg-white/5 text-white/65 border-white/10 hover:text-white hover:bg-white/10"
                  }`}
               >
                  <Trophy size={11} />
                  <span>Overall</span>
               </button>

               {orderedTopics.map((cat) => {
                  const style = CATEGORY_STYLE_MAP[cat.id] || DEFAULT_STYLE;
                  const isActive = activeCategory === cat.id;
                  return (
                     <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                           setSelectedCategory(cat.id);
                           onSelectTopic?.(cat.id);
                        }}
                        className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                           isActive
                              ? "bg-[#E85151] text-white border-[#E85151] shadow-sm shadow-[#E85151]/30"
                              : "bg-white/5 text-white/65 border-white/10 hover:text-white hover:bg-white/10"
                        }`}
                     >
                        <span className="text-xs leading-none">{style.emoji}</span>
                        <span>{cat.name}</span>
                     </button>
                  );
               })}
            </div>
         )}

         {/* Header Row: Title + Reset Countdown */}
         <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2 min-w-0">
               <Trophy size={15} className="text-amber-400 shrink-0" />
               <h3 className="text-xs font-black uppercase tracking-widest text-white truncate">
                  {headingLabel} Rankings
               </h3>
               {!loading && totalPlayers > 0 && (
                  <span className="text-[9px] font-extrabold text-white/45 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-md tabular-nums shrink-0">
                     {totalPlayers}
                  </span>
               )}
            </div>

            {timeframe === "monthly" && (
               <div
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/25 text-amber-300 text-[9px] font-black uppercase tracking-wider shrink-0"
                  title={`Clears automatically on the 1st of next month at 00:00 WAT (${countdown.resetsAtIso})`}
               >
                  <Calendar size={10} />
                  <span>Resets {countdown.shortLabel}</span>
               </div>
            )}
         </div>

         {/* Controls Row: This Month | All-Time + Global | Country */}
         <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 w-full min-w-0">
            <div className="flex bg-white/5 border border-white/10 rounded-xl p-0.5 flex-1 min-w-[150px]">
               <button
                  type="button"
                  onClick={() => setTimeframe("monthly")}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                     timeframe === "monthly"
                        ? "bg-[#E85151] text-white shadow-sm shadow-[#E85151]/30"
                        : "text-white/55 hover:text-white"
                  }`}
               >
                  {countdown.shortMonthLabel}
               </button>
               <button
                  type="button"
                  onClick={() => setTimeframe("all_time")}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                     timeframe === "all_time"
                        ? "bg-[#E85151] text-white shadow-sm shadow-[#E85151]/30"
                        : "text-white/55 hover:text-white"
                  }`}
               >
                  All-Time
               </button>
            </div>

            <div className="flex bg-white/5 border border-white/10 rounded-xl p-0.5 shrink-0">
               <button
                  type="button"
                  onClick={() => setScope("global")}
                  className={`flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                     scope === "global"
                        ? "bg-white/15 text-white"
                        : "text-white/50 hover:text-white"
                  }`}
                  title="Global Leaderboard"
               >
                  <Globe size={11} />
                  <span>Global</span>
               </button>
               <button
                  type="button"
                  onClick={() => setScope("country")}
                  className={`flex items-center gap-1 py-1.5 px-2.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                     scope === "country"
                        ? "bg-white/15 text-white"
                        : "text-white/50 hover:text-white"
                  }`}
                  title={`Local Leaderboard (${localCountryCode})`}
               >
                  <MapPin size={11} />
                  <span>{localCountryCode}</span>
               </button>
            </div>
         </div>

         {/* Last Month's Champion Banner */}
         {!loading && lastMonthChampion && (
            <div className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl bg-linear-to-r from-amber-500/15 via-amber-400/10 to-transparent border border-amber-400/30">
               <div className="flex items-center gap-2 min-w-0">
                  <Crown size={14} className="text-amber-300 fill-amber-400/30 shrink-0" />
                  <div className="min-w-0">
                     <p className="text-[8.5px] font-black uppercase tracking-wider text-amber-300 leading-none">
                        Best in {headingLabel} • {formatRankingMonthLabel(lastMonthChampion.period_month, true)}
                     </p>
                     <p className="text-xs font-black text-white truncate mt-0.5">
                        {formatUsername(lastMonthChampion.username) || "Player"}
                     </p>
                  </div>
               </div>
               <div className="text-right shrink-0">
                  <p className="text-[11px] font-black text-amber-300 tabular-nums">
                     {formatXp(lastMonthChampion.monthly_xp)} XP
                  </p>
               </div>
            </div>
         )}

         {/* Rankings List Card */}
         {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-white/40 gap-2.5 bg-white/5 border border-white/10 rounded-2xl">
               <Loader2 className="animate-spin text-[#E85151]" size={22} />
               <p className="text-[10px] font-black uppercase tracking-widest animate-pulse">
                  Loading {timeframe === "monthly" ? countdown.shortMonthLabel : "All-Time"} Rankings...
               </p>
            </div>
         ) : (
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden shadow-xl flex flex-col divide-y divide-white/5">
               <div className={compact ? "max-h-[470px] overflow-y-auto scrollbar-hide divide-y divide-white/5" : "divide-y divide-white/5"}>
                  {entries.map((entry) => {
                     const isMe = entry.user_id === currentUser?.id;
                     const topicTitle = !isOverall
                        ? getQuizUpTopicTitle(activeCategory, entry.level)
                        : entry.top_topic
                          ? `${CATEGORIES.find((c) => c.id === entry.top_topic)?.name || entry.top_topic} Lv ${entry.top_topic_level || 1}`
                          : "All-Rounder";

                     return (
                        <div
                           key={`${entry.user_id}-${entry.rank_position}`}
                           className={`flex items-center justify-between gap-2 ${
                              compact ? "px-2.5 py-2.5" : "px-3 py-2.5 sm:p-3.5"
                           } transition-all ${
                              isMe
                                 ? "bg-[#E85151]/12 border-y border-[#E85151]/25"
                                 : entry.rank_position === 1
                                   ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.08]"
                                   : "hover:bg-white/5"
                           }`}
                        >
                           <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                              {/* Rank Position */}
                              <div className="w-7 sm:w-8 flex items-center justify-center shrink-0">
                                 {getRankBadge(entry.rank_position)}
                              </div>

                              {/* Avatar */}
                              <WordUpAvatar
                                 userId={entry.user_id}
                                 src={entry.avatar_url || undefined}
                                 username={formatUsername(entry.username) || "Player"}
                                 className={`${compact ? "w-7 h-7" : "w-7 h-7 sm:w-8 sm:h-8"} rounded-full border ${
                                    entry.rank_position === 1 ? "border-amber-400/50" : "border-white/10"
                                 } shrink-0`}
                              />

                              {/* Identity + Level + QuizUp Title */}
                              <div className="min-w-0 flex-1">
                                 <div className="flex items-center gap-1.5 min-w-0">
                                    <p className="text-xs font-black text-white truncate">
                                       {formatUsername(entry.username) || "Player"}
                                    </p>
                                    {isMe && (
                                       <span className="bg-[#E85151] text-white text-[8px] font-extrabold px-1 py-0.25 rounded shrink-0">
                                          YOU
                                       </span>
                                    )}
                                 </div>
                                 <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                                    <span
                                       className={`text-[8.5px] font-black uppercase px-1.5 py-0.25 rounded border shrink-0 leading-tight ${getLevelTierClasses(entry.level)}`}
                                    >
                                       Lv {entry.level}
                                    </span>
                                    <span className="text-[9.5px] font-bold text-white/55 truncate">
                                       {topicTitle}
                                    </span>
                                 </div>
                              </div>
                           </div>

                           {/* Right Stats: W/L + XP */}
                           <div className={`flex items-center ${compact ? "gap-2.5" : "gap-3 sm:gap-5"} shrink-0 text-right`}>
                              {!compact && (
                                 <div className="hidden sm:block">
                                    <p className="text-[8.5px] text-white/40 font-bold uppercase">W / L</p>
                                    <p className="text-xs font-black text-white tabular-nums">
                                       {entry.games_won}
                                       <span className="text-white/35 text-[10px]">/</span>
                                       <span className="text-red-400/90">{entry.games_lost}</span>
                                    </p>
                                 </div>
                              )}
                              <div className={compact ? "min-w-[60px]" : "min-w-[64px] sm:min-w-[82px]"}>
                                 <p className="text-[8.5px] text-white/40 font-bold uppercase">
                                    {timeframe === "monthly" ? "Monthly XP" : "Total XP"}
                                 </p>
                                 <p className="text-xs font-black text-[#E85151] tabular-nums">
                                    {formatXp(entry.xp, compact)} XP
                                 </p>
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>

               {/* Hoisted Self Row when outside Top N */}
               {showHoistedSelfRow && myEntry && (
                  <div
                     className="flex items-center justify-between gap-2 px-3 py-3 bg-[#E85151]/12"
                     style={{ borderTop: "1px dashed rgba(255, 255, 255, 0.25)" }}
                  >
                     <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 flex items-center justify-center shrink-0">
                           <span className="text-[10px] text-[#E85151] font-black tabular-nums">
                              #{myEntry.rank_position}
                           </span>
                        </div>
                        <WordUpAvatar
                           userId={currentUser?.id}
                           src={myEntry.avatar_url || currentUser?.user_metadata?.avatar_url}
                           username={formatUsername(myEntry.username || currentUser?.user_metadata?.full_name) || "You"}
                           className="w-7 h-7 rounded-full border border-[#E85151]/40 shrink-0"
                        />
                        <div className="min-w-0">
                           <p className="text-xs font-black text-white truncate flex items-center gap-1.5">
                              {formatUsername(myEntry.username || currentUser?.user_metadata?.full_name) || "You"}
                              <span className="bg-[#E85151] text-white text-[8px] font-extrabold px-1 py-0.25 rounded shrink-0">
                                 YOU
                              </span>
                           </p>
                           <p className="text-[9px] font-bold text-white/60 truncate">
                              Lv {myEntry.level}
                              {!isOverall ? ` • ${getQuizUpTopicTitle(activeCategory, myEntry.level)}` : ""}
                           </p>
                        </div>
                     </div>

                     <div className="text-right shrink-0">
                        <p className="text-xs font-black text-[#E85151] tabular-nums">
                           {formatXp(myEntry.xp)} XP
                        </p>
                        {myEntry.xp_to_next_rank && (
                           <p className="text-[8.5px] font-bold text-amber-300 tabular-nums">
                              +{formatXp(myEntry.xp_to_next_rank)} to #{myEntry.rank_position - 1}
                           </p>
                        )}
                     </div>
                  </div>
               )}

               {/* Motivational Gap Footer when User is in Top N (Rank > 1) */}
               {userInVisibleList && myEntry && myEntry.rank_position > 1 && myEntry.xp_to_next_rank && (
                  <div className="px-3 py-2 bg-black/30 flex items-center justify-between text-[10px]">
                     <span className="text-white/60 font-bold flex items-center gap-1">
                        <Flame size={11} className="text-amber-400" />
                        You are #{myEntry.rank_position} {timeframe === "monthly" ? `in ${countdown.shortMonthLabel}` : "All-Time"}
                     </span>
                     <span className="text-amber-300 font-black tabular-nums">
                        {formatXp(myEntry.xp_to_next_rank)} XP to #{myEntry.rank_position - 1}
                     </span>
                  </div>
               )}

               {/* Unranked Current User CTA */}
               {currentUser && !myEntry && entries.length > 0 && (
                  <div className="px-3 py-2.5 bg-black/30 flex items-center justify-between gap-2 text-[10px]">
                     <span className="text-white/65 font-bold flex items-center gap-1.5">
                        <Sparkles size={11} className="text-[#E85151] shrink-0" />
                        Play 1 match to enter {timeframe === "monthly" ? `${countdown.shortMonthLabel} rankings` : "all-time rankings"}!
                     </span>
                  </div>
               )}

               {/* Empty Board State (e.g. Fresh Month Reset) */}
               {entries.length === 0 && (
                  <div className="text-center py-10 px-4 space-y-1.5">
                     <Trophy size={22} className="mx-auto text-white/25" />
                     <p className="text-white/75 text-xs font-black uppercase tracking-wider">
                        {timeframe === "monthly"
                           ? `Fresh ${countdown.monthLabel} Board!`
                           : "No Rankings Yet"}
                     </p>
                     <p className="text-white/45 text-[10px] font-bold max-w-[240px] mx-auto leading-relaxed">
                        {timeframe === "monthly"
                           ? `Monthly rankings reset every 1st at 00:00 WAT. Play a match to claim #1 in ${headingLabel}!`
                           : `Play a match in ${headingLabel} to be the first on the leaderboard.`}
                     </p>
                  </div>
               )}
            </div>
         )}
      </div>
   );
};
