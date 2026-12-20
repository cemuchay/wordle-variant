/* eslint-disable @typescript-eslint/no-explicit-any */
import { AnimatePresence, motion } from "framer-motion";
import {
   Clock,
   Home,
   Loader2,
   PauseCircle,
   Play,
   Search,
   Swords,
   Trash2,
   Trophy,
   UserPlus,
   Volume2, VolumeX
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { WordUpAvatar } from "../shared/WordUpAvatar";
import { supabase } from "../../lib/supabaseClient";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE, getTopFrequentCategories, loadClickData, recordClick } from "../shared/categorySelectConstants";
import { CategorySelectModal } from "../shared/CategorySelectModal";
import { CATEGORIES } from "../shared/constants";
import { RankingView } from "../shared/RankingView";
import { type PlayHabitsState, type ProfileStats, type TopicCategoryProgress } from "../shared/types";
import { hydrateAffinityFromHistory } from "../shared/topicAffinityService";
import SubtleTopicNudgePopup from "./components/SubtleTopicNudgePopup";
import { type PausedMatch } from "../shared/pauseStorage";
import { formatXp, getLevelFromXp, getLevelTierClasses } from "../shared/quizupRanking";
import { partitionPendingMatches } from "../shared/streakUtils";
import PendingGamesSection from "./components/PendingGamesSection";
import ProfileSummaryCard from "./components/ProfileSummaryCard";
import { TopicDetailsView } from "./TopicDetailsView";
import { safeLocalStorage } from "@/utils/storage";
import HelpSection from "./components/HelpSection";

type TabId = "home" | "live" | "async" | "rankings" | "history";

interface UnifiedLobbyProps {
   userStats: ProfileStats | null;
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   playHabits?: PlayHabitsState | null;
   monthlyTotalXp?: number;
   getRankColor: (rankName: string) => string;
   allProfiles: any[];
   currentUser: any;
   onSelectHistoryMatch?: (match: any) => void;
   soundEnabled: boolean;
   onToggleSound: () => void;
   onPlayLive: (catId: string, vsBot?: boolean) => void;
   onPlayAsync: (targetUser: any, catId: string) => void;
   onPlayAsyncTurn: (match: any) => void;
   pendingMatches: any[];
   pausedMatches?: PausedMatch[];
   onResumePausedMatch?: (paused: PausedMatch) => void;
   onDiscardPausedMatch?: (matchId: string) => void;
   onRefreshPending: () => void;
   onBackToClassic?: () => void;
   onTutorial?: () => void;
   restoreCategory?: string | null;
   onSelectCategory?: (catId: string | null) => void;
   onPlayMarathon?: (catId: string) => void;
}

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
   { id: "home", label: "Home", icon: <Play size={13} /> },
   // { id: "live", label: "Live", icon: <Radio size={13} /> },
   // { id: "async", label: "1v1", icon: <Shield size={13} /> },
   { id: "rankings", label: "Rankings", icon: <Trophy size={13} /> },
   { id: "history", label: "History", icon: <Clock size={13} /> },
];

export const UnifiedLobby = ({
   userStats,
   topicProgressMap = {},
   playHabits = null,
   monthlyTotalXp = 0,
   getRankColor,
   allProfiles,
   currentUser,
   onSelectHistoryMatch,
   soundEnabled,
   onToggleSound,
   onPlayLive,
   onPlayAsync,
   onPlayAsyncTurn,
   pendingMatches,
   pausedMatches = [],
   onResumePausedMatch,
   onDiscardPausedMatch,
   onBackToClassic,
   onTutorial,
   restoreCategory,
   onSelectCategory,
   onRefreshPending,
   onPlayMarathon,
}: UnifiedLobbyProps) => {
   const [activeTab, setActiveTab] = useState<TabId>("home");
   const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
      () => restoreCategory ?? safeLocalStorage.getItem("wordup_last_category") ?? null
   );

   useEffect(() => {
      if (restoreCategory !== undefined) {
         // eslint-disable-next-line react-hooks/set-state-in-effect
         setSelectedCategoryId(restoreCategory);
      }
   }, [restoreCategory]);
   const [liveCategory, setLiveCategory] = useState("mixed");
   const [asyncCategory, setAsyncCategory] = useState("mixed");
   const [historyMatches, setHistoryMatches] = useState<any[]>(() => {
      try {
         const cached = safeLocalStorage.getItem("wordup_cached_history_matches");
         return cached ? JSON.parse(cached) : [];
      } catch {
         return [];
      }
   });
   const [asyncHistoryMatches, setAsyncHistoryMatches] = useState<any[]>(() => {
      try {
         const cached = safeLocalStorage.getItem("wordup_cached_async_history_matches");
         return cached ? JSON.parse(cached) : [];
      } catch {
         return [];
      }
   });
   const [isLoadingHistory, setIsLoadingHistory] = useState(() => {
      try {
         const cached1 = safeLocalStorage.getItem("wordup_cached_history_matches");
         const cached2 = safeLocalStorage.getItem("wordup_cached_async_history_matches");
         return !(cached1 || cached2);
      } catch {
         return true;
      }
   });
   const [showHelp, setShowHelp] = useState(false);
   const [showCategoryModalFor, setShowCategoryModalFor] = useState<"live" | "async" | null>(null);
   const [frequentCategoryIds, setFrequentCategoryIds] = useState<string[]>(() =>
      getTopFrequentCategories(loadClickData(), 6)
   );
   const [playerSearch, setPlayerSearch] = useState("");

   const historyMatchesRef = useRef<any[]>(historyMatches);
   const asyncHistoryMatchesRef = useRef<any[]>(asyncHistoryMatches);

   useEffect(() => {
      historyMatchesRef.current = historyMatches;
   }, [historyMatches]);

   useEffect(() => {
      asyncHistoryMatchesRef.current = asyncHistoryMatches;
   }, [asyncHistoryMatches]);

   const trackTopicClick = useCallback((catId: string) => {
      const data = recordClick(catId);
      setFrequentCategoryIds(getTopFrequentCategories(data, 6));
      setSelectedCategoryId(catId);
      safeLocalStorage.setItem("wordup_last_category", catId);
      onSelectCategory?.(catId);
   }, [onSelectCategory]);

   const fetchHistory = useCallback(async () => {
      if (!currentUser) {
         setIsLoadingHistory(false);
         return;
      }

      const hasCache = historyMatchesRef.current.length > 0 || asyncHistoryMatchesRef.current.length > 0;
      if (!hasCache) {
         setIsLoadingHistory(true);
      }

      try {
         // Fire both queries concurrently in the background
         const queryLimit = 20;
         const [liveResponse, asyncResponse] = await Promise.all([
            supabase
               .from("wordup_matches")
               .select(`
           *,
           player1:player1_id (username, avatar_url),
           player2:player2_id (username, avatar_url)
        `)
               .eq("status", "completed")
               .or(`player1_id.eq.${currentUser.id},player2_id.eq.${currentUser.id}`)
               .order("completed_at", { ascending: false })
               .limit(queryLimit),
            supabase
               .from("wordup_async_matches")
               .select(`
           *,
           player1:player1_id (username, avatar_url),
           player2:player2_id (username, avatar_url)
        `)
               .eq("status", "completed")
               .or(`player1_id.eq.${currentUser.id},player2_id.eq.${currentUser.id}`)
               .order("completed_at", { ascending: false })
               .limit(queryLimit)
         ]);

         if (liveResponse.data) {
            setHistoryMatches(liveResponse.data);
            try { safeLocalStorage.setItem("wordup_cached_history_matches", JSON.stringify(liveResponse.data)); } catch (e) { console.warn(e); }
         }

         if (asyncResponse.data) {
            setAsyncHistoryMatches(asyncResponse.data);
            try { safeLocalStorage.setItem("wordup_cached_async_history_matches", JSON.stringify(asyncResponse.data)); } catch (e) { console.warn(e); }
         }
      } catch (e) {
         console.error("Failed to fetch history:", e);
      } finally {
         setIsLoadingHistory(false);
      }
   }, [currentUser]);

   useEffect(() => {
      const timer = setTimeout(() => {
         void fetchHistory();
      }, 0);
      return () => clearTimeout(timer);
   }, [fetchHistory, activeTab]);

   const allHistory = [...(historyMatches || []), ...(asyncHistoryMatches || [])]
      .sort((a, b) => new Date(b.completed_at || b.created_at).getTime() - new Date(a.completed_at || a.created_at).getTime());

   // Hydrate local affinity cache from recent server history for instant day-1 accuracy signals
   useEffect(() => {
      if (currentUser?.id && allHistory.length > 0) {
         hydrateAffinityFromHistory(allHistory, currentUser.id);
      }
   }, [currentUser?.id, historyMatches, asyncHistoryMatches]); // eslint-disable-line react-hooks/exhaustive-deps

   if (selectedCategoryId) {
      return (
         <TopicDetailsView
            categoryId={selectedCategoryId}
            onBack={() => {
               setSelectedCategoryId(null);
               safeLocalStorage.removeItem("wordup_last_category");
               onSelectCategory?.(null);
            }}
            currentUser={currentUser}
            userStats={userStats}
            topicProgress={topicProgressMap[selectedCategoryId] ?? null}
            topicProgressMap={topicProgressMap}
            getRankColor={getRankColor}
            allProfiles={allProfiles}
            onPlayLive={() => onPlayLive(selectedCategoryId, false)}
            onPlaySuggestedTopic={(targetCatId) => onPlayLive(targetCatId, false)}
            onChallengePlayer={onPlayAsyncTurn}
            onPlayBot={() => onPlayLive(selectedCategoryId, true)}
            onPlayMarathon={() => onPlayMarathon?.(selectedCategoryId)}
            pausedMatches={pausedMatches}
            onResumePausedMatch={onResumePausedMatch}
            onDiscardPausedMatch={onDiscardPausedMatch}
         />
      );
   }

   const catObj = CATEGORIES.find(c => c.id === liveCategory) || CATEGORIES[0];
   const catStyle = CATEGORY_STYLE_MAP[catObj.id] || DEFAULT_STYLE;

   const asyncCatObj = CATEGORIES.find(c => c.id === asyncCategory) || CATEGORIES[0];
   const asyncCatStyle = CATEGORY_STYLE_MAP[asyncCatObj.id] || DEFAULT_STYLE;

   const frequentCategories = frequentCategoryIds
      .map(id => CATEGORIES.find(c => c.id === id))
      .filter((c): c is NonNullable<typeof c> => !!c);
   const allCategories = [...CATEGORIES].sort((a, b) => a.name.localeCompare(b.name));

   const filteredPlayers = (allProfiles || []).filter((p: any) =>
      p.id !== currentUser?.id &&
      (p.username || "").toLowerCase().includes(playerSearch.toLowerCase())
   );

   const { actionable: actionablePendingMatches, waiting: waitingPendingMatches } =
      partitionPendingMatches(pendingMatches || [], currentUser?.id);
   const pendingCount = actionablePendingMatches.length;

   return (
      <motion.div
         initial={{ opacity: 0, y: 15 }}
         animate={{ opacity: 1, y: 0 }}
         exit={{ opacity: 0, y: -15 }}
         className="flex flex-col gap-3 flex-1 w-full max-w-5xl mx-auto min-w-0 bg-[#121212] text-white py-1 md:py-2 select-none min-h-0 overflow-y-auto overflow-x-hidden scrollbar-hide"
      >
         {/* Header */}
         <div className="flex items-center justify-between px-4 pb-2 border-b border-white/5 shrink-0">
            <div className="flex items-center gap-2">
               {onBackToClassic && (
                  <button
                     onClick={onBackToClassic}
                     className="p-1.5 me-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-all cursor-pointer"
                     title="Back to Classic"
                  >
                     <Home size={20} />
                  </button>
               )}
               <div className="w-7 h-7 rounded-xl bg-[#E85151] flex items-center justify-center text-white shadow-md shadow-[#E85151]/35">
                  <Play size={14} fill="white" />
               </div>
               <h1 className="text-lg font-black uppercase tracking-wider text-white">WordUp</h1>
            </div>
            <div className="flex items-center gap-1.5">
               <button
                  onClick={onToggleSound}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-all cursor-pointer"
                  title="Toggle Sound"
               >
                  {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
               </button>
               {onTutorial && (
                  <button
                     onClick={onTutorial}
                     className="bg-white/5 hover:bg-white/10 border border-white/15 px-2.5 py-1.5 rounded-lg text-[8px] font-black uppercase tracking-widest text-[#E85151] cursor-pointer"
                  >
                     Tutorial
                  </button>
               )}
            </div>
         </div>

         {/* Tab Bar */}
         <div className="flex gap-0.5 px-4 shrink-0">
            {TABS.map((tab) => (
               <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex items-center justify-center gap-1.5 flex-1 py-2.5 rounded-xl text-[12px] font-black uppercase tracking-widest transition-all cursor-pointer ${activeTab === tab.id
                     ? "bg-[#E85151] text-white shadow-md shadow-[#E85151]/30"
                     : "text-white/40 hover:text-white hover:bg-white/5"
                     }`}
               >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.id === "home" && pendingCount > 0 && activeTab !== "home" && (
                     <span className="ml-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E85151] text-white text-[9px] font-black flex items-center justify-center leading-none">
                        {pendingCount}
                     </span>
                  )}
               </button>
            ))}
         </div>

         {/* Content Area */}
         <div className="flex-1 w-full min-w-0 overflow-y-auto overflow-x-hidden scrollbar-hide px-3 sm:px-4 pb-4">
            <AnimatePresence mode="wait">
               {/* HOME TAB */}
               {activeTab === "home" && (
                  <motion.div
                     key="home"
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -10 }}
                     className="flex flex-col gap-4"
                  >
                     {/* Profile summary card */}
                     <ProfileSummaryCard
                        userStats={userStats}
                        topicProgressMap={topicProgressMap}
                        monthlyTotalXp={monthlyTotalXp}
                        currentUser={currentUser}
                        getRankColor={getRankColor} />

                     {/* Actionable Pending Games ("Your Turn") — only shown on top when user can act */}
                     <PendingGamesSection
                        pendingMatches={actionablePendingMatches}
                        currentUser={currentUser}
                        onPlayAsyncTurn={onPlayAsyncTurn}
                        onSelectHistoryMatch={onSelectHistoryMatch}
                        onRefreshPending={onRefreshPending}
                        variant="actionable"
                     />

                     {/* Paused Games Section */}
                     {pausedMatches && pausedMatches.length > 0 && (
                        <div className="space-y-2.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 shadow-lg">
                           <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2 text-amber-400">
                                 <PauseCircle size={18} />
                                 <h3 className="text-xs font-black uppercase tracking-wider">Paused Games In Progress</h3>
                              </div>
                              <span className="text-[10px] font-black uppercase text-amber-400 bg-amber-500/20 px-2 py-0.5 rounded-md">
                                 {pausedMatches.length} Paused
                              </span>
                           </div>
                           <div className="space-y-2">
                              {pausedMatches.map((pm) => {
                                 const catObj = CATEGORIES.find((c) => c.id === pm.categoryId) || CATEGORIES[0];
                                 const isP1 = pm.role === "player1";
                                 const myScore = isP1 ? (pm.matchData?.p1_score || 0) : (pm.matchData?.p2_score || 0);
                                 const oppScore = isP1 ? (pm.matchData?.p2_score || 0) : (pm.matchData?.p1_score || 0);
                                 const totalQ = pm.questions?.length || 7;

                                 return (
                                    <div key={pm.matchId} className="bg-black/40 border border-amber-500/20 rounded-xl p-3 flex items-center justify-between gap-3">
                                       <div className="min-w-0 flex-1">
                                          <p className="text-xs font-black text-white truncate uppercase tracking-wider">{catObj.name}</p>
                                          <p className="text-[10px] text-amber-300 font-bold uppercase mt-0.5">
                                             Round {pm.currentIdx + 1}/{totalQ} • Score: {myScore} - {oppScore} pts
                                          </p>
                                       </div>
                                       <div className="flex items-center gap-1.5 shrink-0">
                                          <button
                                             onClick={() => onResumePausedMatch?.(pm)}
                                             className="bg-amber-500 hover:bg-amber-600 text-black font-black uppercase text-[10px] tracking-wider px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-md flex items-center gap-1"
                                          >
                                             <Play size={12} fill="black" />
                                             <span>Resume</span>
                                          </button>
                                          <button
                                             onClick={() => onDiscardPausedMatch?.(pm.matchId)}
                                             className="p-1.5 bg-white/5 hover:bg-white/10 text-white/50 hover:text-red-400 rounded-xl border border-white/10 transition-colors cursor-pointer"
                                             title="Discard Game"
                                          >
                                             <Trash2 size={13} />
                                          </button>
                                       </div>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     )}

                     {/* Frequently Used Topics */}
                     {frequentCategories.length > 0 && (
                        <div className="space-y-2">
                           <div className="flex items-center justify-between">
                              <p className="text-[12px] font-black uppercase tracking-wider text-white">Frequently Played</p>
                              <button
                                 type="button"
                                 onClick={() => document.getElementById("all-topics-section")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                                 className="text-[10px] font-black uppercase tracking-wider text-[#E85151] hover:text-white transition-colors cursor-pointer"
                              >
                                 See All Topics
                              </button>
                           </div>
                           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                              {frequentCategories.slice(0, 6).map((cat) => {
                                 const style = CATEGORY_STYLE_MAP[cat.id] || DEFAULT_STYLE;
                                 const prog = topicProgressMap[cat.id];
                                 return (
                                    <div
                                       key={cat.id}
                                       onClick={() => trackTopicClick(cat.id)}
                                       data-testid={`frequent-topic-card-${cat.id}`}
                                       className={`bg-linear-to-br ${style.gradient} border ${style.border.split(" ")[0]} ${style.glow} rounded-2xl p-3.5 min-h-[112px] flex flex-col items-center justify-between text-center gap-2 cursor-pointer transition-all hover:scale-[1.02] active:scale-98 shadow-md`}
                                    >
                                       <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 p-2 overflow-hidden text-white shadow-inner">
                                          {style.svg ? (
                                             <div className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: style.svg }} />
                                          ) : (
                                             <span className="text-2xl leading-none">{style.emoji}</span>
                                          )}
                                       </div>
                                       <div className="w-full flex flex-col items-center gap-1">
                                          <p className="text-xs font-black text-white uppercase tracking-wide leading-snug line-clamp-2 break-words">
                                             {cat.name}
                                          </p>
                                          {prog ? (
                                             <div className="flex items-center justify-center gap-1.5">
                                                <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded border leading-tight ${getLevelTierClasses(prog.level)}`}>
                                                   Lv {prog.level}
                                                </span>
                                                {prog.monthly_rank !== null && (
                                                   <span className="text-[9px] font-black text-amber-300 tabular-nums">
                                                      #{prog.monthly_rank}
                                                   </span>
                                                )}
                                             </div>
                                          ) : (
                                             <p className="text-[8.5px] text-[#E85151] font-black uppercase tracking-widest">Play</p>
                                          )}
                                       </div>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     )}

                     {/* Featured Topics */}
                     {/* {featuredCategories.length > 0 && (
                        <div className="space-y-2">
                           <p className="text-[12px] font-black uppercase tracking-wider text-[#E85151]">Featured Topics</p>
                           <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                              {featuredCategories.slice(0, 4).map((cat) => {
                                 const style = CATEGORY_STYLE_MAP[cat.id] || DEFAULT_STYLE;
                                 return (
                                    <div
                                       key={cat.id}
                                       onClick={() => trackTopicClick(cat.id)}
                                       className={`bg-linear-to-br ${style.gradient} border ${style.border.split(" ")[0]} ${style.glow} rounded-2xl p-3 flex items-center gap-2.5 cursor-pointer transition-all active:scale-98 shadow-md`}
                                    >
                                       <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center shrink-0 p-1.5 overflow-hidden text-white">
                                          {style.svg ? (
                                             <div className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: style.svg }} />
                                          ) : (
                                             <span className="text-xl">{style.emoji}</span>
                                          )}
                                       </div>
                                       <div className="min-w-0">
                                          <p className="text-xs font-black text-white truncate uppercase tracking-wider leading-none mb-1">{cat.name}</p>
                                          <p className="text-[8px] text-[#E85151] font-black uppercase tracking-widest">Select Topic</p>
                                       </div>
                                    </div>
                                 );
                              })}
                           </div>
                        </div>
                     )} */}

                     {/* All Topics */}
                     <div id="all-topics-section" className="space-y-2.5">
                        <p className="text-[12px] font-black uppercase tracking-wider text-white">Topics</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                           {allCategories.map((cat) => {
                              const style = CATEGORY_STYLE_MAP[cat.id] || DEFAULT_STYLE;
                              const prog = topicProgressMap[cat.id];
                              return (
                                 <div
                                    key={cat.id}
                                    onClick={() => trackTopicClick(cat.id)}
                                    data-testid={`lobby-topic-card-${cat.id}`}
                                    className={`bg-linear-to-br ${style.gradient} border ${style.border.split(" ")[0]} ${style.glow} rounded-2xl p-3.5 min-h-[112px] flex flex-col items-center justify-between text-center gap-2 cursor-pointer transition-all hover:scale-[1.02] active:scale-98 shadow-md`}
                                 >
                                    <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 p-2 overflow-hidden text-white shadow-inner">
                                       {style.svg ? (
                                          <div className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: style.svg }} />
                                       ) : (
                                          <span className="text-2xl leading-none">{style.emoji}</span>
                                       )}
                                    </div>
                                    <div className="w-full flex flex-col items-center gap-1">
                                       <p className="text-xs font-black text-white uppercase tracking-wide leading-snug line-clamp-2 break-words">
                                          {cat.name}
                                       </p>
                                       {prog ? (
                                          <div className="flex items-center justify-center gap-1.5">
                                             <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded border leading-tight ${getLevelTierClasses(prog.level)}`}>
                                                Lv {prog.level}
                                             </span>
                                             {prog.monthly_rank !== null && (
                                                <span className="text-[9px] font-black text-amber-300 tabular-nums">
                                                   #{prog.monthly_rank}
                                                </span>
                                             )}
                                          </div>
                                       ) : (
                                          <p className="text-[8.5px] text-white/75 font-extrabold uppercase tracking-widest">Lv 1 • Play</p>
                                       )}
                                    </div>
                                 </div>
                              );
                           })}
                        </div>
                     </div>

                     {/* Waiting on Opponent Games — tucked below Topics so Topics stay on top */}
                     <PendingGamesSection
                        pendingMatches={waitingPendingMatches}
                        currentUser={currentUser}
                        onPlayAsyncTurn={onPlayAsyncTurn}
                        onSelectHistoryMatch={onSelectHistoryMatch}
                        onRefreshPending={onRefreshPending}
                        variant="waiting"
                     />

                     {/* Help Section */}
                     <HelpSection
                        setShowHelp={setShowHelp}
                        showHelp={showHelp} />

                     {/* Footer Nav */}
                     <div className="mt-2 pt-4 border-t border-white/10 mb-2 space-y-2">
                        {onBackToClassic && (
                           <button
                              onClick={onBackToClassic}
                              className="w-full flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer group"
                           >
                              <div className="flex-1 text-left">
                                 <p className="text-xs font-black text-white group-hover:text-[#E85151] transition-colors">Classic Daily Wordle</p>
                              </div>
                              <Clock size={14} className="text-white/80 group-hover:text-white" />
                           </button>
                        )}
                     </div>
                  </motion.div>
               )}

               {/* LIVE TAB */}
               {activeTab === "live" && (
                  <motion.div
                     key="live"
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -10 }}
                     className="space-y-5"
                  >
                     {userStats && (
                        <div className="grid grid-cols-3 bg-white/5 border border-white/10 rounded-2xl p-4 text-center shadow-md">
                           <div>
                              <p className="text-[9px] text-white/80 font-bold uppercase tracking-wider">Total XP</p>
                              <p className="text-lg font-black text-white">{formatXp(userStats.xp)} XP</p>
                           </div>
                           <div>
                              <p className="text-[9px] text-white/80 font-bold uppercase tracking-wider">Total Level</p>
                              <p className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border inline-block mt-1 ${getLevelTierClasses(userStats.total_level ?? getLevelFromXp(userStats.xp))}`}>
                                 Lv {userStats.total_level ?? getLevelFromXp(userStats.xp)}
                              </p>
                           </div>
                           <div>
                              <p className="text-[9px] text-white/80 font-bold uppercase tracking-wider">Wins/Losses</p>
                              <p className="text-lg font-black text-correct">
                                 {userStats.games_won}<span className="text-white/80 text-xs">/</span><span className="text-red-400">{userStats.games_lost}</span>
                              </p>
                           </div>
                        </div>
                     )}

                     <div className="space-y-3">
                        <p className="text-[10px] font-black uppercase text-white/85 tracking-wider">Active Arena Category</p>
                        <div className={`bg-linear-to-br ${catStyle.gradient} border ${catStyle.border.split(" ")[0]} ${catStyle.glow} rounded-2xl p-4 flex flex-col gap-3 shadow-lg`}>
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/25 flex items-center justify-center text-lg shadow-inner shrink-0">
                                 {catStyle.emoji}
                              </div>
                              <div className="min-w-0">
                                 <p className="text-[9px] text-white/90 font-extrabold uppercase tracking-widest leading-none mb-1">Active Arena</p>
                                 <p className="text-base font-black uppercase tracking-wider text-white truncate leading-none">{catObj.name}</p>
                              </div>
                           </div>
                           <p className="text-xs text-white leading-relaxed font-bold">{catObj.desc}</p>
                           <button
                              onClick={() => setShowCategoryModalFor("live")}
                              className="w-full mt-1 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-black uppercase text-[10px] tracking-widest py-3 rounded-xl transition-all cursor-pointer text-center"
                           >
                              Change Category
                           </button>
                        </div>
                     </div>

                     <button
                        onClick={() => onPlayLive(liveCategory)}
                        className="w-full bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-4 rounded-2xl flex items-center justify-center gap-2 tracking-widest shadow-[0_4px_20px_rgba(232,81,81,0.3)] cursor-pointer hover:scale-102 active:scale-98 transition-all"
                     >
                        <Swords size={16} /> Search Opponent
                     </button>

                     <CategorySelectModal
                        isOpen={showCategoryModalFor === "live"}
                        onClose={() => setShowCategoryModalFor(null)}
                        category={liveCategory}
                        setCategory={(id) => { setLiveCategory(id); setShowCategoryModalFor(null); }}
                        startMatchmaking={() => { setShowCategoryModalFor(null); onPlayLive(liveCategory); }}
                     />
                  </motion.div>
               )}

               {/* 1V1 (ASYNC) TAB */}
               {activeTab === "async" && (
                  <motion.div
                     key="async"
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -10 }}
                     className="space-y-5"
                  >
                     {userStats && (
                        <div className="grid grid-cols-3 bg-white/5 border border-white/10 rounded-2xl p-4 text-center shadow-md">
                           <div>
                              <p className="text-[9px] text-white/80 font-bold uppercase tracking-wider">Total XP</p>
                              <p className="text-lg font-black text-white">{formatXp(userStats.xp)} XP</p>
                           </div>
                           <div>
                              <p className="text-[9px] text-white/80 font-bold uppercase tracking-wider">Total Level</p>
                              <p className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border inline-block mt-1 ${getLevelTierClasses(userStats.total_level ?? getLevelFromXp(userStats.xp))}`}>
                                 Lv {userStats.total_level ?? getLevelFromXp(userStats.xp)}
                              </p>
                           </div>
                           <div>
                              <p className="text-[9px] text-white/80 font-bold uppercase tracking-wider">Wins/Losses</p>
                              <p className="text-lg font-black text-indigo-400">
                                 {userStats.games_won}<span className="text-white/80 text-xs">/</span><span className="text-red-400">{userStats.games_lost}</span>
                              </p>
                           </div>
                        </div>
                     )}

                     <div className="space-y-3">
                        <p className="text-[10px] font-black uppercase text-white/85 tracking-wider">Active Arena Category</p>
                        <div className={`bg-linear-to-br ${asyncCatStyle.gradient} border ${asyncCatStyle.border.split(" ")[0]} ${asyncCatStyle.glow} rounded-2xl p-4 flex flex-col gap-3 shadow-lg ring-1 ring-[#E85151]/15`}>
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/25 flex items-center justify-center text-lg shadow-inner shrink-0">
                                 {asyncCatStyle.emoji}
                              </div>
                              <div className="min-w-0">
                                 <p className="text-[9px] text-white/90 font-extrabold uppercase tracking-widest leading-none mb-1">Active Arena</p>
                                 <p className="text-base font-black uppercase tracking-wider text-white truncate leading-none">{asyncCatObj.name}</p>
                              </div>
                           </div>
                           <p className="text-xs text-white leading-relaxed font-bold">{asyncCatObj.desc}</p>
                           <button
                              onClick={() => setShowCategoryModalFor("async")}
                              className="w-full mt-1 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-black uppercase text-[10px] tracking-widest py-3 rounded-xl transition-all cursor-pointer text-center"
                           >
                              Change Category
                           </button>
                        </div>
                     </div>

                     <div className="space-y-3">
                        <p className="text-[10px] font-black uppercase text-white/85 tracking-wider">Challenge Players</p>
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center gap-2">
                           <Search size={16} className="text-white/60 shrink-0" />
                           <input
                              type="text"
                              placeholder="Search by username..."
                              value={playerSearch}
                              onChange={(e) => setPlayerSearch(e.target.value)}
                              className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/40 font-bold"
                           />
                           {playerSearch && (
                              <button onClick={() => setPlayerSearch("")} className="text-[10px] font-black uppercase text-white/60 hover:text-white tracking-widest cursor-pointer">
                                 Clear
                              </button>
                           )}
                        </div>
                        <div className="space-y-1 max-h-[200px] overflow-y-auto scrollbar-hide">
                           {filteredPlayers.length > 0 ? (
                              filteredPlayers.map((profile: any) => (
                                 <div
                                    key={profile.id}
                                    className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl p-2.5 hover:bg-white/5 transition-all"
                                 >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                       <WordUpAvatar
                                          userId={profile.id}
                                          src={profile.avatar_url}
                                          username={profile.username}
                                          className="w-7 h-7 rounded-full shrink-0"
                                       />
                                       <div className="min-w-0">
                                          <p className="text-xs font-black text-white truncate">{profile.username}</p>
                                       </div>
                                    </div>
                                    <button
                                       onClick={() => onPlayAsync(profile, asyncCategory)}
                                       className="flex items-center gap-1 bg-[#E85151]/20 hover:bg-[#E85151]/30 border border-[#E85151]/30 text-white text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                                    >
                                       <UserPlus size={12} />
                                       Invite
                                    </button>
                                 </div>
                              ))
                           ) : (
                              <div className="text-center py-6 text-white/60 text-[10px] font-bold uppercase tracking-wider">
                                 {playerSearch ? "No players found" : "No other players available"}
                              </div>
                           )}
                        </div>
                     </div>

                     <button
                        onClick={() => {
                           if (filteredPlayers.length > 0) {
                              onPlayAsync(filteredPlayers[0], asyncCategory);
                           }
                        }}
                        className="w-full bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-4 rounded-2xl flex items-center justify-center gap-2 tracking-widest shadow-[0_4px_20px_rgba(232,81,81,0.3)] cursor-pointer hover:scale-102 active:scale-98 transition-all"
                        disabled={filteredPlayers.length === 0}
                     >
                        <Swords size={16} /> Start New Challenge
                     </button>

                     {/* Pending Challenges Subsection */}
                     {pendingMatches.length > 0 && (
                        <div className="space-y-3">
                           <p className="text-[10px] font-black uppercase text-white/80 tracking-wider pt-2 border-t border-white/10">
                              Pending Challenges {pendingCount > 0 && <span className="text-[#E85151]">({pendingCount} your turn)</span>}
                           </p>
                           {pendingMatches.map((match: any) => {
                              const isP1 = match.player1_id === currentUser?.id;
                              const oppProfile = isP1 ? match.player2 : match.player1;
                              const oppName = oppProfile?.username || "Opponent";
                              const hasPlayed = isP1 ? match.p1_answered : match.p2_answered;
                              const myTurn = !hasPlayed;

                              return (
                                 <div
                                    key={match.id}
                                    className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-center justify-between text-xs"
                                 >
                                    <div className="min-w-0">
                                       <div className="flex items-center gap-2">
                                          <p className="font-black text-white truncate">vs {oppName}</p>
                                          <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md tracking-wider ${myTurn ? "bg-[#E85151]/10 border border-[#E85151]/30 text-[#E85151] animate-pulse" : "bg-yellow-500/10 border border-yellow-500/30 text-yellow-400"}`}>
                                             {myTurn ? "Your Turn" : "Waiting"}
                                          </span>
                                       </div>
                                       <p className="text-[9px] text-white/70 font-bold uppercase mt-0.5">{match.category?.replace(/_/g, " ")}</p>
                                    </div>
                                    {myTurn ? (
                                       <button
                                          onClick={() => onPlayAsyncTurn(match)}
                                          className="bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase text-[9px] tracking-wider px-4 py-2 rounded-xl transition-all cursor-pointer"
                                       >
                                          Play Turn
                                       </button>
                                    ) : (
                                       <button
                                          onClick={() => onSelectHistoryMatch?.(match)}
                                          className="bg-white/10 hover:bg-white/20 border border-white/25 text-white font-black uppercase text-[9px] tracking-wider px-4 py-2 rounded-xl transition-all cursor-pointer"
                                       >
                                          Preview
                                       </button>
                                    )}
                                 </div>
                              );
                           })}
                        </div>
                     )}

                     <CategorySelectModal
                        isOpen={showCategoryModalFor === "async"}
                        onClose={() => setShowCategoryModalFor(null)}
                        category={asyncCategory}
                        setCategory={(id) => { setAsyncCategory(id); setShowCategoryModalFor(null); }}
                        startMatchmaking={() => { setShowCategoryModalFor(null); }}
                     />
                  </motion.div>
               )}

               {/* RANKINGS TAB (Topic-First QuizUp Rankings Hub) */}
               {activeTab === "rankings" && (
                  <motion.div
                     key="rankings"
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -10 }}
                     className="w-full min-w-0"
                  >
                     <RankingView
                        currentUser={currentUser}
                        userStats={userStats}
                        allowTopicPicker
                        frequentCategoryIds={frequentCategoryIds}
                     />
                  </motion.div>
               )}

               {/* HISTORY TAB */}
               {activeTab === "history" && (
                  <motion.div
                     key="history"
                     initial={{ opacity: 0, y: 10 }}
                     animate={{ opacity: 1, y: 0 }}
                     exit={{ opacity: 0, y: -10 }}
                     className="space-y-3 min-h-[200px] text-[12px]"
                  >
                     <div className="flex items-center gap-2">
                        <Clock size={14} className="text-[#E85151]" />
                        <h3 className="text-[12px] font-black uppercase tracking-widest text-white">Match History</h3>
                     </div>
                     {isLoadingHistory ? (
                        <div className="flex items-center justify-center py-12">
                           <Loader2 className="w-6 h-6 text-[#E85151] animate-spin" />
                        </div>
                     ) : allHistory.length > 0 ? (
                        <div className="space-y-2">
                           {allHistory.map((match) => {
                              const isP1 = match.player1_id === currentUser?.id;
                              const oppProfile = isP1 ? match.player2 : match.player1;
                              const myScore = isP1 ? match.p1_score || 0 : match.p2_score || 0;
                              const oppScore = isP1 ? match.p2_score || 0 : match.p1_score || 0;
                              const oppName = oppProfile?.username || "Opponent";

                              let outcome = "DRAW";
                              let outcomeStyle = "text-white border-white/10 bg-white/5";
                              if (myScore > oppScore) {
                                 outcome = "WIN";
                                 outcomeStyle = "text-white border-correct bg-correct";
                              } else if (oppScore > myScore) {
                                 outcome = "LOSS";
                                 outcomeStyle = "text-white border-[#E85151] bg-[#E85151]";
                              }

                              const dateStr = new Date(match.completed_at || match.created_at).toLocaleDateString(undefined, {
                                 month: 'short',
                                 day: 'numeric'
                              });

                              const isLive = !!match.p1_score && match.game_type !== "async" && !match.encrypted_questions;
                              const mode = isLive ? "Live" : "1v1";
                              const modeColor = isLive ? "text-correct" : "text-[#E85151]";

                              return (
                                 <div
                                    key={match.id}
                                    onClick={() => onSelectHistoryMatch?.(match)}
                                    className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl p-3.5 cursor-pointer hover:bg-white/5 active:scale-98 transition-all"
                                 >
                                    <div className="min-w-0">
                                       <div className="flex items-center gap-2">
                                          <p className="font-black text-white truncate">vs {oppName}</p>
                                          <span className={`text-[9.5px] font-black uppercase ${modeColor}`}>{mode}</span>
                                       </div>
                                       <p className="text-[12px] text-white/70 font-bold uppercase mt-0.5">
                                          {match.category?.replace(/_/g, " ")} • {dateStr}
                                       </p>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                       <span className="font-bold text-white text-[12px]">{myScore} - {oppScore}</span>
                                       <span className={`text-[12px] font-black uppercase px-2 py-1 rounded-lg border ${outcomeStyle}`}>
                                          {outcome}
                                       </span>
                                    </div>
                                 </div>
                              );
                           })}
                        </div>
                     ) : (
                        <div className="text-center py-12 text-white/60">
                           <p className="text-[10px] uppercase font-black tracking-wider">No completed matches</p>
                        </div>
                     )}
                  </motion.div>
               )}
            </AnimatePresence>
         </div>
         {/* Subtle, frequency-capped floating mini-popup (1-click launches match) */}
         <SubtleTopicNudgePopup
            active={activeTab === "home" && !selectedCategoryId && pendingCount === 0 && pausedMatches.length === 0}
            userId={currentUser?.id ?? null}
            topicProgressMap={topicProgressMap}
            playHabits={playHabits}
            onPlayTopic={(targetCatId) => onPlayLive(targetCatId, false)}
         />
      </motion.div>
   );
};

export default UnifiedLobby;
