import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, UserPlus, Search, ChevronLeft, ChevronRight, Play, Users, Flame, PauseCircle, Trash2, Eye, X, Bookmark, Sparkles, Trophy, Crown } from "lucide-react";
import { fetchTopicPreviewMedia, type TopicPreviewMedia } from "../shared/topicPreviewMedia";
import { CATEGORIES } from "../shared/constants";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE } from "../shared/categorySelectConstants";
import { type ProfileStats, type TopicCategoryProgress } from "../shared/types";
import { pickTopicDetailsNudge, recordNudgeFeedback } from "../shared/topicAffinityService";
import { type PausedMatch } from "../shared/pauseStorage";
import { RankingView } from "../shared/RankingView";
import { WordUpAvatar } from "../shared/WordUpAvatar";
import {
   formatXp,
   getLevelProgressFromXp,
   getLevelTierClasses,
   getNextTopicTitleUnlock,
   getQuizUpTopicTitle,
} from "../shared/quizupRanking";
import EnglishPromptRenderer from "../shared/EnglishPromptRenderer";
import FormulaRenderer from "../shared/FormulaRenderer";
import QuestionPromptContent from "../shared/QuestionPromptContent";
import { formatQuestionTypeBadge, getQuestionBadgeToneClass, isFormulaQuestion } from "../shared/questionDisplay";
import {
   computeEnglishMasterySummary,
   loadLocalEnglishSkillStats,
   loadLocalSavedRules,
   removeSavedEnglishRule,
   syncEnglishSkillStatsFromServer,
   syncSavedEnglishRulesFromServer,
   type EnglishSkillStatsMap,
   type SavedEnglishRule,
} from "../shared/englishMasteryService";
import {
   computeMathMasterySummary,
   loadLocalMathSkillStats,
   loadLocalSavedMathFormulas,
   removeSavedMathFormula,
   syncMathSkillStatsFromServer,
   syncSavedMathFormulasFromServer,
   type MathSkillStatsMap,
   type SavedMathFormula,
} from "../shared/mathMasteryService";
import {
   computeTopicMasterySummary,
   getTopicMasteryConfig,
   loadLocalSavedTopicNotes,
   loadLocalTopicSkillStats,
   removeSavedTopicNote,
   syncSavedTopicNotesFromServer,
   syncTopicSkillStatsFromServer,
   type SavedTopicNote,
   type TopicSkillStatsMap,
} from "../shared/topicMasteryService";
import { supabase } from "../../lib/supabaseClient";
import { Z_INDEX } from "../../constants/ui";
import { useApp } from "../../context/AppContext";
import { useAsyncMatchmaking } from "../async/hooks/useMatchmaking";
import { PlayNowLaterPopup } from "../async/components/PlayNowLaterPopup";
import { TOAST_DURATION } from "../../constants/ui";

interface TopicDetailsViewProps {
   categoryId: string;
   onBack: () => void;
   currentUser: any;
   userStats: ProfileStats | null;
   topicProgress?: TopicCategoryProgress | null;
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   getRankColor: (rankName: string) => string;
   allProfiles: any[];
   onPlayLive: () => void;
   onPlaySuggestedTopic?: (catId: string) => void;
   onChallengePlayer: (targetUser: any) => void;
   onPlayBot?: () => void;
   onPlayMarathon?: () => void;
   pausedMatches?: PausedMatch[];
   onResumePausedMatch?: (paused: PausedMatch) => void;
   onDiscardPausedMatch?: (matchId: string) => void;
}

export const TopicDetailsView = ({
   categoryId,
   onBack,
   currentUser,
   topicProgress,
   topicProgressMap,
   allProfiles,
   onPlayLive,
   onPlaySuggestedTopic,
   onChallengePlayer,
   onPlayMarathon,
   pausedMatches = [],
   onResumePausedMatch,
   onDiscardPausedMatch,
}: TopicDetailsViewProps) => {
   const [mobileTabState, setMobileTabState] = useState<{ cat: string; tab: "lobby" | "rankings" }>({
      cat: categoryId,
      tab: "lobby",
   });
   const mobileTab = mobileTabState.cat === categoryId ? mobileTabState.tab : "lobby";
   const setMobileTab = useCallback(
      (tab: "lobby" | "rankings") => setMobileTabState({ cat: categoryId, tab }),
      [categoryId],
   );
   const [monthlyStandingState, setMonthlyStandingState] = useState<{
      cat: string;
      monthlyRank: number | null;
      monthlyXp: number;
      totalPlayers: number;
   } | null>(null);
   const monthlyStanding =
      monthlyStandingState && monthlyStandingState.cat === categoryId
         ? monthlyStandingState
         : {
              cat: categoryId,
              monthlyRank: topicProgress?.monthly_rank ?? null,
              monthlyXp: topicProgress?.monthly_xp ?? 0,
              totalPlayers: 0,
           };
   const [playerSearch, setPlayerSearch] = useState("");
   const [showInviteOverlay, setShowInviteOverlay] = useState(false);
   const [showSavedRules, setShowSavedRules] = useState(false);
   const [fetchedCategoryStats, setFetchedCategoryStats] = useState<{ cat: string; stats: ProfileStats } | null>(null);
   const [englishStats, setEnglishStats] = useState<EnglishSkillStatsMap>(() => loadLocalEnglishSkillStats());
   const [savedRules, setSavedRules] = useState<SavedEnglishRule[]>(() => loadLocalSavedRules("english_language"));
   const [mathStats, setMathStats] = useState<MathSkillStatsMap>(() => loadLocalMathSkillStats());
   const [savedMathFormulas, setSavedMathFormulas] = useState<SavedMathFormula[]>(() =>
      loadLocalSavedMathFormulas(categoryId),
   );
   const [managedStats, setManagedStats] = useState<TopicSkillStatsMap>(() =>
      loadLocalTopicSkillStats(categoryId),
   );
   const [savedTopicNotes, setSavedTopicNotes] = useState<SavedTopicNote[]>(() =>
      loadLocalSavedTopicNotes(categoryId),
   );
   const inviteSectionRef = useRef<HTMLDivElement | null>(null);
   const isEnglishTopic = categoryId === "english_language" || categoryId === "english_fundamentals";
   const isMathTopic =
      categoryId === "maths" || categoryId === "advanced_maths" || categoryId === "math_fundamentals";
   const managedTopicConfig = getTopicMasteryConfig(categoryId);
   const upNextNudge = useMemo(
      () =>
         onPlaySuggestedTopic
            ? pickTopicDetailsNudge({
                 currentCategory: categoryId,
                 topicProgressMap,
              })
            : null,
      [categoryId, topicProgressMap, onPlaySuggestedTopic],
   );

   const { triggerToast } = useApp();
   const { createMatch } = useAsyncMatchmaking(currentUser, categoryId, triggerToast);
   const [isCreatingMatch, setIsCreatingMatch] = useState<string | null>(null);
   const [pendingChallengeMatch, setPendingChallengeMatch] = useState<any | null>(null);
   const [creationTimeout, setCreationTimeout] = useState(false);

   const handleChallenge = async (profile: any) => {
      if (isCreatingMatch) return;
      setIsCreatingMatch(profile.id);
      setCreationTimeout(false);

      const timer = setTimeout(() => {
         setCreationTimeout(true);
      }, 10000);

      try {
         const mId = await createMatch(profile);
         clearTimeout(timer);
         if (mId) {
            const { data: match } = await supabase
               .from("wordup_async_matches")
               .select("*, player1:player1_id(username, avatar_url), player2:player2_id(username, avatar_url)")
               .eq("id", mId)
               .single();
            if (match) {
               setPendingChallengeMatch({ match, profile });
            }
         }
      } catch (err) {
         console.error("Failed to challenge player:", err);
         clearTimeout(timer);
      } finally {
         setIsCreatingMatch(null);
      }
   };

   // Topic preview media (video + screenshots from Supabase Storage)
   const [previewMedia, setPreviewMedia] = useState<TopicPreviewMedia | null>(null);
   const [lightboxOpen, setLightboxOpen] = useState(false);
   const [lightboxIndex, setLightboxIndex] = useState(0);
   const [showLightboxControls, setShowLightboxControls] = useState(true);
   const lightboxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

   const bumpLightboxControls = () => {
      setShowLightboxControls(true);
      if (lightboxTimerRef.current) clearTimeout(lightboxTimerRef.current);
      lightboxTimerRef.current = setTimeout(() => {
         setShowLightboxControls(false);
      }, 2000);
   };

   useEffect(() => {
      if (!lightboxOpen) {
         if (lightboxTimerRef.current) clearTimeout(lightboxTimerRef.current);
         return;
      }
      bumpLightboxControls();
      return () => {
         if (lightboxTimerRef.current) clearTimeout(lightboxTimerRef.current);
      };
   }, [lightboxOpen, lightboxIndex]);

   useEffect(() => {
      let cancelled = false;
      setPreviewMedia(null);
      setLightboxOpen(false);
      setLightboxIndex(0);
      if (!categoryId) return;
      fetchTopicPreviewMedia(categoryId).then((media) => {
         if (!cancelled) setPreviewMedia(media);
      });
      return () => {
         cancelled = true;
      };
   }, [categoryId]);

   useEffect(() => {
      if (showInviteOverlay) {
         setTimeout(() => {
            inviteSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
         }, 150);
      }
   }, [showInviteOverlay]);

   useEffect(() => {
      if (!currentUser || !categoryId || topicProgress) return;
      let cancelled = false;

      const fetchCategoryStats = async () => {
         try {
            const { data, error } = await supabase
               .from("wordup_category_profiles")
               .select("*")
               .eq("user_id", currentUser.id)
               .eq("category", categoryId)
               .maybeSingle();

            if (cancelled) return;
            if (!error && data) {
               setFetchedCategoryStats({ cat: categoryId, stats: data as ProfileStats });
            } else {
               setFetchedCategoryStats({
                  cat: categoryId,
                  stats: {
                     rating: 1000,
                     xp: 0,
                     level: 1,
                     monthly_xp: 0,
                     monthly_rank: null,
                     games_played: 0,
                     games_won: 0,
                     games_lost: 0,
                     games_tied: 0,
                     rank_name: "Lv 1",
                  },
               });
            }
         } catch (err) {
            console.error("Failed to fetch category stats:", err);
         }
      };

      void fetchCategoryStats();
      return () => {
         cancelled = true;
      };
   }, [currentUser, categoryId, topicProgress]);

   const categoryStats: ProfileStats | null = topicProgress
      ? {
           rating: topicProgress.rating,
           xp: topicProgress.xp,
           level: topicProgress.level,
           monthly_xp: topicProgress.monthly_xp,
           monthly_rank: topicProgress.monthly_rank,
           games_played: topicProgress.games_played,
           games_won: topicProgress.games_won,
           games_lost: topicProgress.games_lost,
           games_tied: topicProgress.games_tied,
           current_win_streak: topicProgress.current_win_streak,
           max_win_streak: topicProgress.max_win_streak,
           rank_name: `Lv ${topicProgress.level}`,
        }
      : fetchedCategoryStats?.cat === categoryId
        ? fetchedCategoryStats.stats
        : null;

   const handleMyStandingLoaded = useCallback(
      (standing: { monthlyRank: number | null; monthlyXp: number; allTimeRank: number | null; totalPlayers: number }) => {
         if (standing.monthlyRank !== null || standing.monthlyXp > 0) {
            setMonthlyStandingState({
               cat: categoryId,
               monthlyRank: standing.monthlyRank,
               monthlyXp: standing.monthlyXp,
               totalPlayers: standing.totalPlayers,
            });
         }
      },
      [categoryId],
   );

   useEffect(() => {
      if (!isEnglishTopic) return;
      let cancelled = false;
      Promise.resolve().then(() => {
         if (cancelled) return;
         setEnglishStats(loadLocalEnglishSkillStats());
         setSavedRules(loadLocalSavedRules("english_language"));
      });
      void syncEnglishSkillStatsFromServer(currentUser?.id).then((merged) => {
         if (!cancelled) setEnglishStats(merged);
      });
      void syncSavedEnglishRulesFromServer(currentUser?.id, "english_language").then((rules) => {
         if (!cancelled) setSavedRules(rules);
      });
      return () => {
         cancelled = true;
      };
   }, [isEnglishTopic, currentUser?.id]);

   useEffect(() => {
      if (!isMathTopic) return;
      let cancelled = false;
      Promise.resolve().then(() => {
         if (cancelled) return;
         setMathStats(loadLocalMathSkillStats());
         setSavedMathFormulas(loadLocalSavedMathFormulas(categoryId));
      });
      void syncMathSkillStatsFromServer().then((merged) => {
         if (!cancelled) setMathStats(merged);
      });
      void syncSavedMathFormulasFromServer(categoryId).then((formulas) => {
         if (!cancelled) setSavedMathFormulas(formulas);
      });
      return () => {
         cancelled = true;
      };
   }, [isMathTopic, categoryId, currentUser?.id]);

   useEffect(() => {
      if (!managedTopicConfig) return;
      let cancelled = false;
      Promise.resolve().then(() => {
         if (cancelled) return;
         setManagedStats(loadLocalTopicSkillStats(managedTopicConfig.id));
         setSavedTopicNotes(loadLocalSavedTopicNotes(managedTopicConfig.id));
      });
      void syncTopicSkillStatsFromServer(managedTopicConfig.id).then((merged) => {
         if (!cancelled) setManagedStats(merged);
      });
      void syncSavedTopicNotesFromServer(managedTopicConfig.id).then((notes) => {
         if (!cancelled) setSavedTopicNotes(notes);
      });
      return () => {
         cancelled = true;
      };
   }, [managedTopicConfig, currentUser?.id]);

   const englishMastery = isEnglishTopic ? computeEnglishMasterySummary(englishStats) : null;
   const mathMastery = isMathTopic ? computeMathMasterySummary(categoryId, mathStats) : null;
   const managedMastery = managedTopicConfig
      ? computeTopicMasterySummary(managedTopicConfig.id, managedStats)
      : null;

   const categoryObj = CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
   const style = CATEGORY_STYLE_MAP[categoryId] || DEFAULT_STYLE;

   const topicXp = categoryStats?.xp ?? 0;
   const levelProgress = getLevelProgressFromXp(topicXp);
   const topicTitle = getQuizUpTopicTitle(categoryId, levelProgress.level);
   const nextTitleUnlock = getNextTopicTitleUnlock(categoryId, levelProgress.level);
   const displayedMonthlyRank = monthlyStanding.monthlyRank ?? categoryStats?.monthly_rank ?? null;
   const displayedMonthlyXp = monthlyStanding.monthlyXp || categoryStats?.monthly_xp || 0;

   const topicPausedMatches = (pausedMatches || []).filter((pm) => pm.categoryId === categoryId);

   // Filter out current user and match username query
   const filteredPlayers = (allProfiles || []).filter((p: any) =>
      p.id !== currentUser?.id &&
      (p.username || "").toLowerCase().includes(playerSearch.toLowerCase())
   );

   return (
      <div className="flex flex-col flex-1 bg-[#121212] text-white min-h-0 relative select-none w-full max-w-6xl mx-auto">
         {/* Navigation Bar / Top Header */}
         <div className="flex items-center justify-between p-4 border-b border-white/10 bg-[#181818] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
               <button
                  onClick={onBack}
                  className="p-2 bg-black/40 hover:bg-black/60 rounded-full border border-white/10 transition-all cursor-pointer shrink-0"
               >
                  <ChevronLeft size={20} className="text-[#E85151]" />
               </button>
               <div className="min-w-0">
                  <h1 className="text-base font-black uppercase tracking-wider text-white truncate">
                     {categoryObj.name}
                  </h1>
                  <div className="flex items-center gap-1.5 mt-0.5">
                     <span className={`text-[8.5px] font-black uppercase px-1.5 py-0.25 rounded border ${getLevelTierClasses(levelProgress.level)}`}>
                        Lv {levelProgress.level}
                     </span>
                     <span className="text-[10px] font-bold text-white/60 truncate">
                        {topicTitle}
                     </span>
                  </div>
               </div>
            </div>

            {/* Top Action: Play Live Match */}
            <button
               type="button"
               onClick={onPlayLive}
               className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E85151] hover:bg-[#d64545] text-white text-xs font-black uppercase tracking-wider shadow-md transition-all active:scale-98 cursor-pointer shrink-0"
            >
               <Swords size={14} />
               <span className="hidden sm:inline">Play Live Match</span>
               <span className="sm:hidden">Play</span>
            </button>
         </div>

         {/* Mobile & Tablet Tab Bar (Desktop shows dedicated 3rd Rankings column side-by-side) */}
         <div className="lg:hidden flex gap-1.5 px-4 pt-3 pb-1 shrink-0 bg-[#121212]">
            <button
               type="button"
               onClick={() => setMobileTab("lobby")}
               className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  mobileTab === "lobby"
                     ? "bg-[#E85151] text-white shadow-md shadow-[#E85151]/30"
                     : "bg-white/5 text-white/55 hover:text-white border border-white/10"
               }`}
            >
               <Play size={12} />
               <span>Topic Lobby</span>
            </button>
            <button
               type="button"
               onClick={() => setMobileTab("rankings")}
               className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  mobileTab === "rankings"
                     ? "bg-[#E85151] text-white shadow-md shadow-[#E85151]/30"
                     : "bg-white/5 text-white/55 hover:text-white border border-white/10"
               }`}
            >
               <Trophy size={12} />
               <span>Rankings</span>
               {displayedMonthlyRank !== null && (
                  <span
                     className={`px-1.5 py-0.25 rounded-md text-[9px] font-black tabular-nums ${
                        mobileTab === "rankings"
                           ? "bg-black/25 text-white"
                           : "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                     }`}
                  >
                     #{displayedMonthlyRank}
                  </span>
               )}
            </button>
         </div>

         {/* Content Area */}
         <div className="flex-1 overflow-y-auto p-4 sm:p-5 scrollbar-hide">
            <motion.div
               key={`topic-grid-${categoryId}`}
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
               {/* LEFT COLUMN: Cover Header & QuizUp Topic Level / Mastery Card */}
               <div className={`${mobileTab === "rankings" ? "hidden lg:block" : "block"} lg:col-span-4 space-y-4`}>
                        <div
                           onClick={() => {
                              if (previewMedia?.videoUrl || (previewMedia && previewMedia.screenshots.length > 0)) {
                                 setLightboxIndex(0);
                                 setLightboxOpen(true);
                              }
                           }}
                           className={`relative overflow-hidden min-h-[240px] pt-10 pb-8 px-6 bg-linear-to-b from-[#E85151]/20 via-[#181818]/60 to-[#121212] border border-white/10 rounded-3xl flex flex-col items-center justify-end text-center shadow-lg ${
                              previewMedia?.videoUrl || (previewMedia && previewMedia.screenshots.length > 0) ? "cursor-pointer" : ""
                           }`}
                        >
                           {/* Background Gameplay Preview Media */}
                           {previewMedia?.videoUrl ? (
                              <>
                                 <video
                                    src={previewMedia.videoUrl}
                                    autoPlay
                                    loop
                                    muted
                                    playsInline
                                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                                 />
                                 <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/30 to-[#121212]/75 pointer-events-none" />
                              </>
                           ) : previewMedia && previewMedia.screenshots.length > 0 ? (
                              <>
                                 <img
                                    src={previewMedia.screenshots[0].url}
                                    alt={categoryObj.name}
                                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                                 />
                                 <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/30 to-[#121212]/75 pointer-events-none" />
                              </>
                           ) : null}

                           {(previewMedia?.videoUrl || (previewMedia && previewMedia.screenshots.length > 0)) && (
                              <button
                                 type="button"
                                 onClick={() => {
                                    setLightboxIndex(0);
                                    setLightboxOpen(true);
                                 }}
                                 className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-[10px] font-black uppercase tracking-wider text-white/90 backdrop-blur-sm transition-colors cursor-pointer"
                              >
                                 <Eye className="w-3 h-3" />
                                 Preview
                              </button>
                           )}

                           {/* Category Emoji/SVG Circle */}
                           <div className="relative z-10 w-20 h-20 rounded-full bg-white/10 border-2 border-white/20 flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.1)] mb-4 overflow-hidden p-4 backdrop-blur-sm pointer-events-none">
                              {style.svg ? (
                                 <div className="w-full h-full text-white flex items-center justify-center [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: style.svg }} />
                              ) : (
                                 <span className="text-4xl">{style.emoji}</span>
                              )}
                           </div>

                           {/* Category Title & Description */}
                           <h2 className="relative z-10 text-2xl font-black uppercase tracking-wider text-white mb-2 pointer-events-none">
                              {categoryObj.name}
                           </h2>
                           <p className="relative z-10 text-xs text-white/80 font-bold max-w-sm leading-relaxed pointer-events-none">
                              {categoryObj.desc}
                           </p>
                        </div>

                        {/* QuizUp Topic Level & Monthly Standing Card */}
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 shadow-lg">
                           <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                 <div className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 ${getLevelTierClasses(levelProgress.level)}`}>
                                    <span className="text-[8px] font-black uppercase leading-none opacity-75">LV</span>
                                    <span className="text-sm font-black leading-none mt-0.5 tabular-nums">{levelProgress.level}</span>
                                 </div>
                                 <div className="min-w-0">
                                    <p className="text-xs font-black uppercase tracking-wider text-white truncate">
                                       {topicTitle}
                                    </p>
                                    <p className="text-[10px] font-bold text-white/55 truncate">
                                       {nextTitleUnlock
                                          ? `Next title at Lv ${nextTitleUnlock.minLevel}: ${nextTitleUnlock.title}`
                                          : "Max Title Tier Unlocked"}
                                    </p>
                                 </div>
                              </div>

                              {displayedMonthlyRank !== null && (
                                 <button
                                    type="button"
                                    onClick={() => setMobileTab("rankings")}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer hover:bg-amber-500/25 transition-colors"
                                 >
                                    {displayedMonthlyRank === 1 ? <Crown size={11} /> : <Trophy size={11} />}
                                    <span>#{displayedMonthlyRank}</span>
                                 </button>
                              )}
                           </div>

                           {/* XP Progress Bar to Next Level */}
                           <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-bold">
                                 <span className="text-white/60 uppercase tracking-wider">Level {levelProgress.level + 1} Progress</span>
                                 <span className="text-white/85 tabular-nums">
                                    {formatXp(levelProgress.xpIntoLevel)} / {formatXp(levelProgress.xpNeededForNextLevel)} XP
                                 </span>
                              </div>
                              <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                                 <div
                                    className="h-full rounded-full bg-linear-to-r from-[#E85151] to-amber-400 transition-all duration-500"
                                    style={{ width: `${levelProgress.progressPct}%` }}
                                 />
                              </div>
                           </div>

                           {/* Bottom 3 Compact Stats: This Month XP, All-Time XP, Record */}
                           <div className="grid grid-cols-3 text-center pt-2.5 border-t border-white/10">
                              <div>
                                 <p className="text-[8.5px] text-white/55 font-black uppercase tracking-wider">This Month</p>
                                 <p className="text-xs font-black text-amber-300 tabular-nums mt-0.5">
                                    {formatXp(displayedMonthlyXp)} XP
                                 </p>
                              </div>
                              <div>
                                 <p className="text-[8.5px] text-white/55 font-black uppercase tracking-wider">All-Time</p>
                                 {categoryStats ? (
                                    <p className="text-xs font-black text-white tabular-nums mt-0.5">
                                       {formatXp(topicXp)} XP
                                    </p>
                                 ) : (
                                    <div className="h-4 w-14 bg-white/10 rounded-md animate-pulse mx-auto mt-1" />
                                 )}
                              </div>
                              <div>
                                 <p className="text-[8.5px] text-white/55 font-black uppercase tracking-wider">Record</p>
                                 {categoryStats ? (
                                    <p className="text-xs font-black text-correct tabular-nums mt-0.5">
                                       {categoryStats.games_won}
                                       <span className="text-white/45 text-[10px]">/</span>
                                       <span className="text-red-400">{categoryStats.games_lost}</span>
                                    </p>
                                 ) : (
                                    <div className="h-4 w-10 bg-white/10 rounded-md animate-pulse mx-auto mt-1" />
                                 )}
                              </div>
                           </div>

                           {/* Mobile quick jump to Topic Rankings */}
                           <button
                              type="button"
                              onClick={() => setMobileTab("rankings")}
                              className="lg:hidden w-full flex items-center justify-between px-3 py-2 rounded-xl bg-black/30 hover:bg-black/45 border border-white/10 text-[10px] font-black uppercase tracking-wider text-white/80 transition-colors cursor-pointer"
                           >
                              <span className="flex items-center gap-1.5">
                                 <Trophy size={12} className="text-amber-400" />
                                 {displayedMonthlyRank !== null
                                    ? `Ranked #${displayedMonthlyRank} in ${categoryObj.name} This Month`
                                    : `View ${categoryObj.name} Monthly Rankings`}
                              </span>
                              <ChevronRight size={13} className="text-[#E85151]" />
                           </button>
                        </div>

                        {/* English Mastery Profile Card (Synced Across Devices) */}
                        {isEnglishTopic && englishMastery && (
                           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 shadow-lg">
                              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                                 <div className="flex items-center gap-1.5">
                                    <Sparkles size={14} className="text-sky-400" />
                                    <span className="text-[11px] font-black uppercase tracking-wider text-white">
                                       English Mastery
                                    </span>
                                 </div>
                                 <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-300">
                                    Lv {levelProgress.level} • {topicTitle}
                                 </span>
                              </div>

                              <div className="space-y-2.5">
                                 {englishMastery.pillars.map((pillar) => (
                                    <div key={pillar.id} className="space-y-1">
                                       <div className="flex items-center justify-between text-[10px] font-bold">
                                          <span className={`uppercase tracking-wider font-black ${pillar.textClass}`}>
                                             {pillar.label}
                                          </span>
                                          <span className="text-white/75">
                                             {pillar.accuracyPct !== null
                                                ? `${pillar.accuracyPct}% (${pillar.correct}/${pillar.attempts})${pillar.avgTimeSec ? ` • ${pillar.avgTimeSec}s` : ""}`
                                                : "Unplayed"}
                                          </span>
                                       </div>
                                       <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                          <div
                                             className={`h-full rounded-full transition-all duration-500 ${pillar.barClass}`}
                                             style={{ width: `${pillar.accuracyPct ?? 0}%` }}
                                          />
                                       </div>
                                    </div>
                                 ))}
                              </div>

                              {englishMastery.weakestArchetype ? (
                                 <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px]">
                                    <span className="text-white/55 font-bold uppercase tracking-wider">
                                       Growth Focus
                                    </span>
                                    <span className="text-amber-300 font-black uppercase tracking-wider">
                                       {englishMastery.weakestArchetype.label} ({englishMastery.weakestArchetype.accuracyPct}%)
                                    </span>
                                 </div>
                              ) : (
                                 <p className="text-[10px] text-white/50 font-bold text-center pt-1">
                                    Play matches to track your 4-pillar accuracy & speed across 16 English disciplines.
                                 </p>
                              )}
                           </div>
                        )}

                        {/* Mathematics Mastery Profile Card (Basic & Advanced, Synced Across Devices) */}
                        {isMathTopic && mathMastery && (
                           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 shadow-lg">
                              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                                 <div className="flex items-center gap-1.5">
                                    <Sparkles
                                       size={14}
                                       className={categoryId === "advanced_maths" ? "text-cyan-400" : "text-orange-400"}
                                    />
                                    <span className="text-[11px] font-black uppercase tracking-wider text-white">
                                       {categoryId === "advanced_maths" ? "Advanced Math Mastery" : "Basic Maths Mastery"}
                                    </span>
                                 </div>
                                 <span
                                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border ${
                                       categoryId === "advanced_maths"
                                          ? "bg-cyan-500/15 border-cyan-400/30 text-cyan-300"
                                          : "bg-orange-500/15 border-orange-400/30 text-orange-300"
                                    }`}
                                 >
                                    {`Lv ${levelProgress.level} • ${topicTitle}`}
                                 </span>
                              </div>

                              <div className="space-y-2.5">
                                 {mathMastery.pillars.map((pillar) => (
                                    <div key={pillar.id} className="space-y-1">
                                       <div className="flex items-center justify-between text-[10px] font-bold">
                                          <span className={`uppercase tracking-wider font-black ${pillar.textClass}`}>
                                             {pillar.label}
                                          </span>
                                          <span className="text-white/75">
                                             {pillar.accuracyPct !== null
                                                ? `${pillar.accuracyPct}% (${pillar.correct}/${pillar.attempts})${pillar.avgTimeSec ? ` • ${pillar.avgTimeSec}s` : ""}`
                                                : "Unplayed"}
                                          </span>
                                       </div>
                                       <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                          <div
                                             className={`h-full rounded-full transition-all duration-500 ${pillar.barClass}`}
                                             style={{ width: `${pillar.accuracyPct ?? 0}%` }}
                                          />
                                       </div>
                                    </div>
                                 ))}
                              </div>

                              {mathMastery.weakestArchetype ? (
                                 <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px]">
                                    <span className="text-white/55 font-bold uppercase tracking-wider">
                                       Growth Focus
                                    </span>
                                    <span className="text-amber-300 font-black uppercase tracking-wider">
                                       {mathMastery.weakestArchetype.label} ({mathMastery.weakestArchetype.accuracyPct}%)
                                    </span>
                                 </div>
                              ) : (
                                 <p className="text-[10px] text-white/50 font-bold text-center pt-1">
                                    Play matches to track your 4-pillar accuracy & speed across 12{" "}
                                    {categoryId === "advanced_maths" ? "Advanced Math" : "Basic Maths"} disciplines.
                                 </p>
                              )}
                           </div>
                        )}

                        {/* Unified Mastery Profile Card (Chemistry, Physics, Logos, CS, Mythology, Anatomy) */}
                        {managedTopicConfig && managedMastery && (
                           <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 shadow-lg">
                              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                                 <div className="flex items-center gap-1.5">
                                    <Sparkles size={14} className={managedTopicConfig.accentIconClass} />
                                    <span className="text-[11px] font-black uppercase tracking-wider text-white">
                                       {managedTopicConfig.title}
                                    </span>
                                 </div>
                                 <span
                                    className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border ${managedTopicConfig.badgeClass}`}
                                 >
                                    {`Lv ${levelProgress.level} • ${topicTitle}`}
                                 </span>
                              </div>

                              <div className="space-y-2.5">
                                 {managedMastery.pillars.map((pillar) => (
                                    <div key={pillar.id} className="space-y-1">
                                       <div className="flex items-center justify-between text-[10px] font-bold">
                                          <span className={`uppercase tracking-wider font-black ${pillar.textClass}`}>
                                             {pillar.label}
                                          </span>
                                          <span className="text-white/75">
                                             {pillar.accuracyPct !== null
                                                ? `${pillar.accuracyPct}% (${pillar.correct}/${pillar.attempts})${pillar.avgTimeSec ? ` • ${pillar.avgTimeSec}s` : ""}`
                                                : "Unplayed"}
                                          </span>
                                       </div>
                                       <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                          <div
                                             className={`h-full rounded-full transition-all duration-500 ${pillar.barClass}`}
                                             style={{ width: `${pillar.accuracyPct ?? 0}%` }}
                                          />
                                       </div>
                                    </div>
                                 ))}
                              </div>

                              {managedMastery.weakestArchetype ? (
                                 <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px]">
                                    <span className="text-white/55 font-bold uppercase tracking-wider">
                                       Growth Focus
                                    </span>
                                    <span className="text-amber-300 font-black uppercase tracking-wider">
                                       {managedMastery.weakestArchetype.label} ({managedMastery.weakestArchetype.accuracyPct}%)
                                    </span>
                                 </div>
                              ) : (
                                 <p className="text-[10px] text-white/50 font-bold text-center pt-1">
                                    Play matches to track your 4-pillar accuracy & speed across{" "}
                                    {managedTopicConfig.disciplineCount} {managedTopicConfig.disciplineLabel} disciplines.
                                 </p>
                              )}
                           </div>
                        )}
                     </div>

                     {/* CENTER COLUMN: Action Buttons & Collapsible Challenge Panel */}
                     <div className={`${mobileTab === "rankings" ? "hidden lg:block" : "block"} lg:col-span-4 space-y-4`}>
                        {/* Topic Paused Match Card */}
                        {topicPausedMatches.map((pm) => {
                           const isP1 = pm.role === "player1";
                           const myScore = isP1 ? (pm.matchData?.p1_score || 0) : (pm.matchData?.p2_score || 0);
                           const oppScore = isP1 ? (pm.matchData?.p2_score || 0) : (pm.matchData?.p1_score || 0);
                           const totalQ = pm.questions?.length || 7;

                           return (
                              <div key={pm.matchId} className="bg-amber-500/10 border-2 border-amber-500/40 rounded-2xl p-4 space-y-2 shadow-lg">
                                 <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-amber-400">
                                       <PauseCircle size={20} />
                                       <span className="text-xs font-black uppercase tracking-wider">Paused Game in Progress</span>
                                    </div>
                                    <button
                                       onClick={() => onDiscardPausedMatch?.(pm.matchId)}
                                       className="p-1 bg-white/5 hover:bg-white/10 text-white/40 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                                       title="Discard Match"
                                    >
                                       <Trash2 size={14} />
                                    </button>
                                 </div>
                                 <p className="text-[11px] text-amber-200 font-bold uppercase">
                                    Paused at Round {pm.currentIdx + 1}/{totalQ} • Score: {myScore} - {oppScore} pts
                                 </p>
                                 <button
                                    onClick={() => onResumePausedMatch?.(pm)}
                                    className="w-full bg-amber-500 hover:bg-amber-600 text-black font-black uppercase py-3.5 rounded-xl flex items-center justify-center gap-2 tracking-widest shadow-md transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
                                 >
                                    <Play size={16} fill="black" />
                                    <span>Resume Paused Game</span>
                                 </button>
                              </div>
                           );
                        })}

                        <div className="space-y-3">
                           <button
                              onClick={onPlayLive}
                              className="w-full bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-4 rounded-2xl flex items-center justify-center gap-2.5 tracking-widest shadow-[0_4px_25px_rgba(232,81,81,0.25)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                           >
                              <Swords size={18} className="stroke-3" />
                              <span>Play Live Match</span>
                           </button>

                           {onPlayMarathon && (
                              <button
                                 onClick={onPlayMarathon}
                                 className="w-full bg-linear-to-r from-amber-500 to-red-600 hover:from-amber-600 hover:to-red-700 text-white font-black uppercase py-4 rounded-2xl flex items-center justify-center gap-2.5 tracking-widest shadow-[0_4px_20px_rgba(245,158,11,0.3)] hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                              >
                                 <Flame size={18} className="fill-white" />
                                 <span>Play Marathon</span>
                              </button>
                           )}

                           <button
                              onClick={() => setShowInviteOverlay(!showInviteOverlay)}
                              className="w-full bg-white hover:bg-gray-100 text-black font-black uppercase py-4 rounded-2xl flex items-center justify-center gap-2.5 tracking-widest shadow-md hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
                           >
                              <UserPlus size={18} className="stroke-3" />
                              <span>Challenge a Friend</span>
                           </button>

                           {(isEnglishTopic || isMathTopic || Boolean(managedTopicConfig)) && (
                              <button
                                 type="button"
                                 onClick={() => setShowSavedRules((prev) => !prev)}
                                 className="w-full bg-white/5 hover:bg-white/10 border border-white/15 text-white font-black uppercase py-3.5 rounded-2xl flex items-center justify-center gap-2 tracking-widest transition-all cursor-pointer text-xs"
                              >
                                 <Bookmark size={15} className="text-amber-300" />
                                 <span>
                                    {isMathTopic
                                       ? `Saved Formulas Notebook (${savedMathFormulas.length})`
                                       : isEnglishTopic
                                         ? `Saved Rules Notebook (${savedRules.length})`
                                         : `${managedTopicConfig?.notebookButtonLabel || "Saved Notes"} (${savedTopicNotes.length})`}
                                 </span>
                              </button>
                           )}
                        </div>

                        {/* Collapsible Saved Notebook Drawer for Managed Topics */}
                        <AnimatePresence>
                           {managedTopicConfig && showSavedRules && (
                              <motion.div
                                 initial={{ opacity: 0, height: 0 }}
                                 animate={{ opacity: 1, height: "auto" }}
                                 exit={{ opacity: 0, height: 0 }}
                                 className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 overflow-hidden"
                              >
                                 <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                    <div className="flex items-center gap-1.5">
                                       <Bookmark size={14} className="text-amber-300" />
                                       <span className="text-xs font-black uppercase tracking-wider text-white">
                                          {managedTopicConfig.notebookTitle} ({savedTopicNotes.length})
                                       </span>
                                    </div>
                                    <button
                                       type="button"
                                       onClick={() => setShowSavedRules(false)}
                                       className="text-white/50 hover:text-white cursor-pointer"
                                    >
                                       <X size={14} />
                                    </button>
                                 </div>

                                 {savedTopicNotes.length === 0 ? (
                                    <p className="text-[11px] text-white/55 font-bold py-3 text-center leading-relaxed">
                                       {managedTopicConfig.emptyNotebookHint}
                                    </p>
                                 ) : (
                                    <div className="space-y-2.5 max-h-[260px] overflow-y-auto scrollbar-hide pr-0.5">
                                       {savedTopicNotes.map((note) => (
                                          <div
                                             key={note.ruleKey}
                                             className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-1.5 text-left"
                                          >
                                             <div className="flex items-center justify-between gap-2">
                                                <span className={`text-[9px] font-black uppercase tracking-wider ${getQuestionBadgeToneClass(note.archetype)}`}>
                                                   {formatQuestionTypeBadge(note.archetype)}
                                                </span>
                                                <button
                                                   type="button"
                                                   onClick={() => {
                                                      const next = removeSavedTopicNote(note.ruleKey, managedTopicConfig.id);
                                                      setSavedTopicNotes(next);
                                                   }}
                                                   className="p-1 rounded-md text-white/40 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                                                   title="Mark mastered / remove"
                                                >
                                                   <Trash2 size={12} />
                                                </button>
                                             </div>
                                             <div className="text-[11px] font-bold text-white leading-snug">
                                                <QuestionPromptContent
                                                   question={{ type: note.archetype, prompt: note.prompt, answer: note.answer }}
                                                   category={managedTopicConfig.id}
                                                   revealAnswer={note.answer}
                                                   compact
                                                />
                                             </div>
                                             <p className="text-[10px] text-correct font-bold">
                                                Answer:{" "}
                                                {isFormulaQuestion({ type: note.archetype }, managedTopicConfig.id) ? (
                                                   <FormulaRenderer text={note.answer} category={managedTopicConfig.id} />
                                                ) : (
                                                   note.answer
                                                )}
                                             </p>
                                             <p className="text-[10px] text-amber-200/90 leading-relaxed">
                                                💡{" "}
                                                {isFormulaQuestion({ type: note.archetype }, managedTopicConfig.id) ? (
                                                   <FormulaRenderer text={note.explanation} category={managedTopicConfig.id} />
                                                ) : (
                                                   note.explanation
                                                )}
                                             </p>
                                          </div>
                                       ))}
                                    </div>
                                 )}
                              </motion.div>
                           )}
                        </AnimatePresence>

                        {/* Collapsible Saved Rules / Formulas Notebook Drawer */}
                        <AnimatePresence>
                           {isMathTopic && showSavedRules && (
                              <motion.div
                                 initial={{ opacity: 0, height: 0 }}
                                 animate={{ opacity: 1, height: "auto" }}
                                 exit={{ opacity: 0, height: 0 }}
                                 className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 overflow-hidden"
                              >
                                 <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                    <div className="flex items-center gap-1.5">
                                       <Bookmark size={14} className="text-amber-300" />
                                       <span className="text-xs font-black uppercase tracking-wider text-white">
                                          Saved Formulas ({savedMathFormulas.length})
                                       </span>
                                    </div>
                                    <button
                                       type="button"
                                       onClick={() => setShowSavedRules(false)}
                                       className="text-white/50 hover:text-white cursor-pointer"
                                    >
                                       <X size={14} />
                                    </button>
                                 </div>

                                 {savedMathFormulas.length === 0 ? (
                                    <p className="text-[11px] text-white/55 font-bold py-3 text-center leading-relaxed">
                                       No formulas saved yet. Tap "Save Formula" on any question after a match to build your formula deck.
                                    </p>
                                 ) : (
                                    <div className="space-y-2.5 max-h-[260px] overflow-y-auto scrollbar-hide pr-0.5">
                                       {savedMathFormulas.map((formula) => (
                                          <div
                                             key={formula.ruleKey}
                                             className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-1.5 text-left"
                                          >
                                             <div className="flex items-center justify-between gap-2">
                                                <span className={`text-[9px] font-black uppercase tracking-wider ${getQuestionBadgeToneClass(formula.archetype)}`}>
                                                   {formatQuestionTypeBadge(formula.archetype)}
                                                </span>
                                                <button
                                                   type="button"
                                                   onClick={() => {
                                                      const next = removeSavedMathFormula(formula.ruleKey, categoryId);
                                                      setSavedMathFormulas(next);
                                                   }}
                                                   className="p-1 rounded-md text-white/40 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                                                   title="Mark mastered / remove"
                                                >
                                                   <Trash2 size={12} />
                                                </button>
                                             </div>
                                             <div className="text-[11px] font-bold text-white leading-snug">
                                                <FormulaRenderer text={formula.prompt} category={categoryId} />
                                             </div>
                                             <p className="text-[10px] text-correct font-bold">
                                                Answer: <FormulaRenderer text={formula.answer} category={categoryId} />
                                             </p>
                                             <p className="text-[10px] text-amber-200/90 leading-relaxed">
                                                💡 <FormulaRenderer text={formula.explanation} category={categoryId} />
                                             </p>
                                          </div>
                                       ))}
                                    </div>
                                 )}
                              </motion.div>
                           )}
                        </AnimatePresence>

                        <AnimatePresence>
                           {isEnglishTopic && showSavedRules && (
                              <motion.div
                                 initial={{ opacity: 0, height: 0 }}
                                 animate={{ opacity: 1, height: "auto" }}
                                 exit={{ opacity: 0, height: 0 }}
                                 className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3 overflow-hidden"
                              >
                                 <div className="flex items-center justify-between border-b border-white/10 pb-2">
                                    <div className="flex items-center gap-1.5">
                                       <Bookmark size={14} className="text-amber-300" />
                                       <span className="text-xs font-black uppercase tracking-wider text-white">
                                          Saved Rules ({savedRules.length})
                                       </span>
                                    </div>
                                    <button
                                       type="button"
                                       onClick={() => setShowSavedRules(false)}
                                       className="text-white/50 hover:text-white cursor-pointer"
                                    >
                                       <X size={14} />
                                    </button>
                                 </div>

                                 {savedRules.length === 0 ? (
                                    <p className="text-[11px] text-white/55 font-bold py-3 text-center leading-relaxed">
                                       No rules saved yet. Tap "Save Rule" on any question after a match to build your personal study deck.
                                    </p>
                                 ) : (
                                    <div className="space-y-2.5 max-h-[260px] overflow-y-auto scrollbar-hide pr-0.5">
                                       {savedRules.map((rule) => (
                                          <div
                                             key={rule.ruleKey}
                                             className="bg-black/30 border border-white/10 rounded-xl p-3 space-y-1.5 text-left"
                                          >
                                             <div className="flex items-center justify-between gap-2">
                                                <span className={`text-[9px] font-black uppercase tracking-wider ${getQuestionBadgeToneClass(rule.archetype)}`}>
                                                   {formatQuestionTypeBadge(rule.archetype)}
                                                </span>
                                                <button
                                                   type="button"
                                                   onClick={() => {
                                                      const next = removeSavedEnglishRule(rule.ruleKey, currentUser?.id);
                                                      setSavedRules(next);
                                                   }}
                                                   className="p-1 rounded-md text-white/40 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                                                   title="Mark mastered / remove"
                                                >
                                                   <Trash2 size={12} />
                                                </button>
                                             </div>
                                             <div className="text-[11px] font-bold text-white leading-snug">
                                                <EnglishPromptRenderer prompt={rule.prompt} revealAnswer={rule.answer} compact />
                                             </div>
                                             <p className="text-[10px] text-amber-200/90 leading-relaxed">
                                                💡 {rule.explanation}
                                             </p>
                                          </div>
                                       ))}
                                    </div>
                                 )}
                              </motion.div>
                           )}
                        </AnimatePresence>

                        {/* Collapsible Invite Friend Drawer */}
                        <AnimatePresence>
                           {showInviteOverlay && (
                              <motion.div
                                 ref={inviteSectionRef}
                                 initial={{ opacity: 0, height: 0 }}
                                 animate={{ opacity: 1, height: "auto" }}
                                 exit={{ opacity: 0, height: 0 }}
                                 className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-4 overflow-hidden"
                              >
                                 <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                                    <Users size={16} className="text-[#E85151]" />
                                    <span className="text-xs font-black uppercase tracking-wider text-white">Select Opponent</span>
                                 </div>

                                 <div className="bg-black/40 border border-white/10 rounded-xl p-2.5 flex items-center gap-2">
                                    <Search size={16} className="text-white/60 shrink-0" />
                                    <input
                                       type="text"
                                       placeholder="Search username..."
                                       value={playerSearch}
                                       onChange={(e) => setPlayerSearch(e.target.value)}
                                       className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/40 font-bold"
                                    />
                                 </div>

                                 <div className="space-y-1.5 max-h-[180px] overflow-y-auto scrollbar-hide">
                                    {filteredPlayers.length > 0 ? (
                                       filteredPlayers.map((profile: any) => (
                                          <div
                                             key={profile.id}
                                             className="flex items-center justify-between bg-black/25 border border-white/10 rounded-xl p-2.5 hover:bg-white/5 transition-all"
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
                                                onClick={() => handleChallenge(profile)}
                                                disabled={isCreatingMatch !== null}
                                                className="flex items-center gap-1 bg-[#E85151]/10 hover:bg-[#E85151]/20 border border-[#E85151]/25 text-[#E85151] text-[9px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl transition-all cursor-pointer disabled:opacity-50"
                                             >
                                                {isCreatingMatch === profile.id ? "..." : "Challenge"}
                                             </button>
                                          </div>
                                       ))
                                    ) : (
                                       <div className="text-center py-4 text-white/60 text-[10px] font-bold uppercase tracking-wider">
                                          No players found
                                       </div>
                                    )}
                                 </div>
                              </motion.div>
                           )}
                        </AnimatePresence>

                        {upNextNudge && onPlaySuggestedTopic && (() => {
                           const upNextStyle = CATEGORY_STYLE_MAP[upNextNudge.categoryId] || DEFAULT_STYLE;
                           return (
                              <button
                                 type="button"
                                 onClick={() => {
                                    recordNudgeFeedback(upNextNudge.categoryId, "accepted", currentUser?.id ?? null);
                                    onPlaySuggestedTopic(upNextNudge.categoryId);
                                 }}
                                 className="w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all cursor-pointer active:scale-99"
                              >
                                 <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-sm shrink-0">{upNextStyle.emoji}</span>
                                    <span className="text-[11px] font-black uppercase tracking-wider text-white/80 truncate">
                                       {upNextNudge.promptText}
                                    </span>
                                 </div>
                                 <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#E85151] shrink-0">
                                    <Play size={10} fill="currentColor" />
                                    <span>Play</span>
                                 </span>
                              </button>
                           );
                        })()}
                     </div>

                     {/* RIGHT COLUMN: Dedicated Topic Rankings Column (Always visible on desktop; tab-switched on mobile) */}
                     <div className={`${mobileTab === "rankings" ? "block" : "hidden lg:block"} lg:col-span-4 lg:sticky lg:top-0`}>
                        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-3.5 shadow-lg">
                           <RankingView
                              currentUser={currentUser}
                              userStats={categoryStats}
                              categoryId={categoryId}
                              compact
                              onMyStandingLoaded={handleMyStandingLoaded}
                           />
                        </div>
                     </div>
            </motion.div>
         </div>

         {pendingChallengeMatch && (
            <PlayNowLaterPopup
               opponentName={pendingChallengeMatch.profile.username || "Opponent"}
               category={categoryId}
               onPlayNow={() => {
                  const pcm = pendingChallengeMatch;
                  setPendingChallengeMatch(null);
                  onChallengePlayer(pcm.match);
               }}
               onLater={() => {
                  setPendingChallengeMatch(null);
                  setShowInviteOverlay(false);
                  triggerToast("Challenge saved! Play when you're ready.", TOAST_DURATION.DEFAULT);
               }}
            />
         )}

         {isCreatingMatch && (
            <div className="fixed inset-0 flex flex-col items-center justify-center bg-black/85 backdrop-blur-xs p-6 text-center space-y-5 animate-in fade-in duration-200" style={{ zIndex: Z_INDEX.TOPIC_DETAILS }}>
               <div className="w-12 h-12 border-4 border-[#E85151]/30 border-t-[#E85151] rounded-full animate-spin" />
               <div className="space-y-1">
                  <h3 className="text-sm font-black uppercase tracking-wider text-white">Creating 1v1 Game</h3>
                  <p className="text-[10px] text-white/60 font-bold uppercase tracking-wider">Generating questions and preparing match...</p>
               </div>
               {creationTimeout && (
                  <button
                     onClick={() => {
                        setIsCreatingMatch(null);
                        setCreationTimeout(false);
                        triggerToast("Matchmaking creation cancelled.", TOAST_DURATION.DEFAULT);
                     }}
                     className="mt-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-wider text-white transition-all cursor-pointer hover:scale-102 active:scale-98"
                  >
                     Cancel & Return
                  </button>
               )}
            </div>
         )}
         {lightboxOpen && previewMedia && (
            <div
               className="fixed inset-0 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
               style={{ zIndex: Z_INDEX.TOPIC_DETAILS }}
               onClick={() => setLightboxOpen(false)}
            >
               <div
                  className="relative w-full max-w-2xl bg-[#121212] border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
                  onClick={(e) => {
                     e.stopPropagation();
                     bumpLightboxControls();
                  }}
                  onMouseMove={bumpLightboxControls}
                  onTouchStart={bumpLightboxControls}
               >
                  <div className={`flex items-center justify-between px-4 py-3 border-b border-white/10 transition-opacity duration-300 ${showLightboxControls ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
                     <span className="text-xs font-black uppercase tracking-wider text-white">
                        {categoryObj.name} Preview
                     </span>
                     <button
                        type="button"
                        onClick={() => setLightboxOpen(false)}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors cursor-pointer"
                     >
                        <X className="w-4 h-4" />
                     </button>
                  </div>

                  {(() => {
                     const items: { type: "video" | "image"; url: string }[] = [
                        ...(previewMedia.videoUrl ? [{ type: "video" as const, url: previewMedia.videoUrl }] : []),
                        ...previewMedia.screenshots.map((s) => ({ type: "image" as const, url: s.url })),
                     ];
                     const current = items[lightboxIndex] ?? items[0];
                     if (!current) return null;

                     return (
                        <div className="relative bg-black flex items-center justify-center min-h-[260px] max-h-[70vh]">
                           {current.type === "video" ? (
                              <video
                                 src={current.url}
                                 autoPlay
                                 loop
                                 muted
                                 playsInline
                                 className="w-full max-h-[70vh] object-contain"
                              />
                           ) : (
                              <img
                                 src={current.url}
                                 alt={`${categoryObj.name} screenshot`}
                                 className="w-full max-h-[70vh] object-contain"
                              />
                           )}

                           {items.length > 1 && (
                              <div className={`transition-opacity duration-300 ${showLightboxControls ? "opacity-100" : "opacity-0 pointer-events-none"}`}>
                                 <button
                                    type="button"
                                    onClick={() => setLightboxIndex((i) => (i - 1 + items.length) % items.length)}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 cursor-pointer"
                                 >
                                    <ChevronLeft className="w-4 h-4" />
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setLightboxIndex((i) => (i + 1) % items.length)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/70 hover:bg-black text-white border border-white/15 cursor-pointer"
                                 >
                                    <ChevronRight className="w-4 h-4" />
                                 </button>
                                 <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/70 text-[10px] font-bold text-white/80">
                                    {lightboxIndex + 1} / {items.length}
                                 </div>
                              </div>
                           )}
                        </div>
                     );
                  })()}
               </div>
            </div>
         )}
      </div>
   );
};
