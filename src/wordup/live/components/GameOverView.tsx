/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
   Award,
   ArrowLeft,
   Bookmark,
   ChevronDown,
   Flame,
   Home,
   Loader2,
   Play,
   Sparkles,
   Swords,
   Trophy,
} from "lucide-react";
import { useLiveStore } from "../store/useLiveStore";
import { BOT_PROFILES } from "../../../utils/wordupQuestionGenerator";
import { WordUpAvatar } from "../../shared/WordUpAvatar";
import { useApp } from "../../../context/AppContext";
import { calculateMatchRewards } from "../../shared/xpCalculator";
import {
   formatRankingMonthLabel,
   formatXp,
   getLevelProgressFromXp,
   getLevelTierClasses,
   getQuizUpTopicTitle,
} from "../../shared/quizupRanking";
import { CATEGORIES } from "../../shared/constants";
import { isLocalVisualToken } from "../../../../supabase/functions/generate-match-questions/shared/visualTokens.ts";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE } from "../../shared/categorySelectConstants";
import type { PlayHabitsState, TopicCategoryProgress } from "../../shared/types";
import {
   pickGameOverNudge,
   recordNudgeFeedback,
   recordTopicMatchAffinity,
} from "../../shared/topicAffinityService";
import { InlineCodeText } from "../../shared/CodePromptRenderer";
import FormulaRenderer from "../../shared/FormulaRenderer";
import QuestionMediaTile from "../../shared/QuestionMediaTile";
import QuestionPromptContent from "../../shared/QuestionPromptContent";
import {
   formatQuestionTypeBadge,
   getQuestionBadgeToneClass,
   isComputerScienceQuestion,
   isEnglishQuestion,
   isFormulaQuestion,
   isMathQuestion,
} from "../../shared/questionDisplay";
import {
   buildEnglishRuleKey,
   computeMatchDomainBreakdown,
   loadLocalSavedRules,
   recordEnglishMatchPerformance,
   toggleSavedEnglishRule,
} from "../../shared/englishMasteryService";
import {
   buildMathFormulaKey,
   computeMathMatchDomainBreakdown,
   loadLocalSavedMathFormulas,
   recordMathMatchPerformance,
   toggleSavedMathFormula,
} from "../../shared/mathMasteryService";
import {
   buildTopicRuleKey,
   computeTopicMatchDomainBreakdown,
   getTopicMasteryConfig,
   loadLocalSavedTopicNotes,
   recordTopicMatchPerformance,
   resolveManagedMasteryTopic,
   toggleSavedTopicNote,
} from "../../shared/topicMasteryService";

interface GameOverViewProps {
   matchData: any;
   setView: (view: "menu" | "matchmaking" | "home") => void;
   role: "player1" | "player2" | null;
   rematchState: "idle" | "sent" | "received" | "accepted" | "declined" | "expired";
   rematchCountdown: number;
   showRematchButton: boolean;
   sendRematch: () => void;
   acceptRematch: () => void;
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   playHabits?: PlayHabitsState | null;
   userId?: string | null;
   onPlaySuggestedTopic?: (categoryId: string) => void;
}

export const GameOverView = ({
   matchData,
   setView,
   role,
   rematchState,
   rematchCountdown,
   showRematchButton,
   sendRematch,
   acceptRematch,
   topicProgressMap,
   playHabits,
   userId,
   onPlaySuggestedTopic,
}: GameOverViewProps) => {
   const [isNavigatingToTopic, setIsNavigatingToTopic] = useState(false);
   const [loadingRematch, setLoadingRematch] = useState(false);
   const [showStickyCta, setShowStickyCta] = useState(false);
   const [breakdownFilter, setBreakdownFilter] = useState<"all" | "missed">("all");
   const primaryCtaRef = useRef<HTMLDivElement | null>(null);
   const breakdownSectionRef = useRef<HTMLDivElement | null>(null);
   const [savedRuleKeys, setSavedRuleKeys] = useState<Set<string>>(
      () =>
         new Set([
            ...loadLocalSavedRules().map((r) => r.ruleKey),
            ...loadLocalSavedMathFormulas().map((f) => f.ruleKey),
            ...loadLocalSavedTopicNotes().map((n) => n.ruleKey),
         ]),
   );
   const questions = useLiveStore((s) => s.questions);
   const { profile: myProfile } = useApp();
   const opponentStats = useLiveStore((s) => s.opponentStats);
   const lastMatchReward = useLiveStore((s) => s.lastMatchReward);

   const isP1 = role === "player1";
   const isEnglishMatch = useMemo(
      () =>
         matchData?.category === "english_language" ||
         matchData?.category === "english_fundamentals" ||
         Boolean(questions?.some((q) => isEnglishQuestion(q, matchData?.category))),
      [matchData?.category, questions],
   );
   const isMathMatch = useMemo(
      () =>
         matchData?.category === "maths" ||
         matchData?.category === "advanced_maths" ||
         matchData?.category === "math_fundamentals" ||
         Boolean(questions?.some((q) => isMathQuestion(q, matchData?.category))),
      [matchData?.category, questions],
   );
   const managedTopicId = useMemo(
      () => resolveManagedMasteryTopic(matchData?.category, questions?.[0]?.type),
      [matchData?.category, questions],
   );
   const managedTopicCfg = managedTopicId ? getTopicMasteryConfig(managedTopicId) : null;
   const hasMasteryFeatures = isEnglishMatch || isMathMatch || Boolean(managedTopicId);
   const myAnswersList = useMemo(
      () => (isP1 ? matchData?.p1_answers : matchData?.p2_answers) || [],
      [isP1, matchData?.p1_answers, matchData?.p2_answers],
   );
   const domainBreakdown = useMemo(() => {
      if (isEnglishMatch) {
         return computeMatchDomainBreakdown(questions, myAnswersList).map((d) => ({
            id: d.id,
            label: d.label,
            correct: d.correct,
            total: d.total,
            textClass: d.textClass,
         }));
      }
      if (isMathMatch) {
         return computeMathMatchDomainBreakdown(
            matchData?.category || "maths",
            questions,
            myAnswersList,
         ).map((d) => ({
            id: d.id,
            label: d.shortLabel,
            correct: d.correct,
            total: d.total,
            textClass: d.textClass,
         }));
      }
      if (managedTopicId) {
         return computeTopicMatchDomainBreakdown(
            managedTopicId,
            questions,
            myAnswersList,
         ).map((d) => ({
            id: d.id,
            label: d.shortLabel,
            correct: d.correct,
            total: d.total,
            textClass: d.textClass,
         }));
      }
      return [];
   }, [isEnglishMatch, isMathMatch, managedTopicId, matchData?.category, questions, myAnswersList]);

   useEffect(() => {
      if (!matchData || !questions || questions.length === 0) return;
      if (isEnglishMatch) {
         recordEnglishMatchPerformance(
            matchData.id,
            matchData.category,
            questions,
            myAnswersList,
         );
      } else if (isMathMatch) {
         recordMathMatchPerformance(
            matchData.id,
            matchData.category,
            questions,
            myAnswersList,
         );
      } else if (managedTopicId) {
         recordTopicMatchPerformance(
            matchData.id,
            managedTopicId,
            questions,
            myAnswersList,
         );
      }

      // Universal hidden topic affinity & play-habit recording (local + cloud sync)
      if (myAnswersList.length > 0 && matchData.category) {
         const mySc = isP1 ? Number(matchData.p1_score) || 0 : Number(matchData.p2_score) || 0;
         const oppSc = isP1 ? Number(matchData.p2_score) || 0 : Number(matchData.p1_score) || 0;
         const outcome: "win" | "loss" | "tie" =
            mySc > oppSc ? "win" : mySc < oppSc ? "loss" : "tie";
         recordTopicMatchAffinity({
            userId: userId ?? myProfile?.id ?? null,
            matchId: String(matchData.id || `${matchData.category}-${Date.now()}`),
            category: String(matchData.category),
            answers: myAnswersList,
            outcome,
         });
      }
   }, [matchData, questions, isEnglishMatch, isMathMatch, managedTopicId, myAnswersList, isP1, userId, myProfile?.id]);

   useEffect(() => {
      const node = primaryCtaRef.current;
      if (!node || typeof IntersectionObserver === "undefined") return;
      const observer = new IntersectionObserver(
         ([entry]) => {
            setShowStickyCta(!entry.isIntersecting);
         },
         { threshold: 0.1 },
      );
      observer.observe(node);
      return () => observer.disconnect();
   }, [matchData?.id]);

   const suggestedTopic = useMemo(() => {
      if (!matchData?.category || !onPlaySuggestedTopic) return null;
      const mySc = isP1 ? Number(matchData.p1_score) || 0 : Number(matchData.p2_score) || 0;
      const oppSc = isP1 ? Number(matchData.p2_score) || 0 : Number(matchData.p1_score) || 0;
      const outcome: "win" | "loss" | "tie" =
         mySc > oppSc ? "win" : mySc < oppSc ? "loss" : "tie";
      return pickGameOverNudge({
         currentCategory: String(matchData.category),
         outcome,
         scoreDiff: mySc - oppSc,
         topicProgressMap,
         playHabits,
      });
   }, [matchData, isP1, onPlaySuggestedTopic, topicProgressMap, playHabits]);

   if (!matchData) return null;

   const guestId = localStorage.getItem("wordle_anon_id");
   const myAvatarUrl = myProfile?.avatar_url || (guestId ? `https://api.dicebear.com/7.x/bottts/svg?seed=${guestId}` : undefined);
   const myUsername = myProfile?.username || localStorage.getItem("wordle_anon_username") || "You";

   const oppProfileFromMatch = isP1 ? matchData.player2 : matchData.player1;
   const opponentAvatarUrl = opponentStats?.avatar_url ?? oppProfileFromMatch?.avatar_url ?? undefined;

   const myScore = isP1 ? matchData.p1_score : matchData.p2_score;
   const oppScore = isP1 ? matchData.p2_score : matchData.p1_score;

   const isWinner = myScore > oppScore;
   const isDraw = myScore === oppScore;

   const opponentName =
      opponentStats?.username ||
      oppProfileFromMatch?.username ||
      (matchData.is_bot_match
         ? (BOT_PROFILES[matchData.bot_profile]?.name || "Opponent")
         : "Opponent");

   const statusColor = isWinner
      ? "text-correct border-correct/20 bg-correct/10 shadow-[0_0_15px_rgba(46,204,113,0.1)]"
      : isDraw
         ? "text-yellow-500 border-yellow-500/20 bg-yellow-500/10 shadow-[0_0_15px_rgba(234,179,8,0.1)]"
         : "text-red-400 border-red-500/20 bg-red-500/10 shadow-[0_0_15px_rgba(239,68,68,0.1)]";

   const statusTextClass = isWinner ? "text-correct" : isDraw ? "text-yellow-500" : "text-red-400";

   const isLoadingRematch =
      rematchState === "accepted" || (loadingRematch && rematchState === "received");

   if (isLoadingRematch) {
      return (
         <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            data-testid="loading-rematch"
            className="flex flex-col flex-1 items-center justify-center min-h-[420px] p-6 text-center space-y-6 select-none"
         >
            <div className="flex items-center justify-center gap-5">
               <div className="flex flex-col items-center gap-1.5">
                  <div className="w-14 h-14 rounded-full border-2 border-[#E85151] overflow-hidden bg-black/40 shadow-lg shadow-[#E85151]/20">
                     <WordUpAvatar
                        src={myAvatarUrl}
                        username={myUsername}
                        className="w-full h-full"
                     />
                  </div>
                  <span className="text-[10px] font-black uppercase text-white/60 max-w-[84px] truncate">
                     You
                  </span>
               </div>

               <div className="relative flex items-center justify-center">
                  <div className="absolute w-16 h-16 rounded-full bg-[#E85151]/15 border border-[#E85151]/30 animate-ping opacity-35" />
                  <div className="relative w-12 h-12 rounded-full bg-[#E85151] flex items-center justify-center text-white shadow-lg shadow-[#E85151]/30">
                     <Swords size={20} className="animate-pulse" />
                  </div>
               </div>

               <div className="flex flex-col items-center gap-1.5">
                  <div className="w-14 h-14 rounded-full border-2 border-white/20 overflow-hidden bg-black/40 shadow-lg">
                     <WordUpAvatar
                        src={opponentAvatarUrl}
                        username={opponentName}
                        className="w-full h-full"
                     />
                  </div>
                  <span className="text-[10px] font-black uppercase text-white/60 max-w-[84px] truncate">
                     {opponentName}
                  </span>
               </div>
            </div>

            <div className="space-y-2 max-w-xs">
               <h3 className="text-lg font-black uppercase tracking-wider text-white">
                  Starting Rematch
               </h3>
               <p className="text-xs font-bold text-white/60 uppercase tracking-wider">
                  Preparing next battle vs {opponentName}
               </p>
               <div className="flex items-center justify-center gap-2 pt-2 text-[10px] font-black uppercase tracking-widest text-[#E85151]">
                  <Loader2 size={14} className="animate-spin" />
                  <span className="animate-pulse">Loading questions...</span>
               </div>
            </div>
         </motion.div>
      );
   }

   const scoreDiff = Math.abs(myScore - oppScore);
   const topicCat = matchData?.category || "mixed";
   const topicName =
      CATEGORIES.find((c) => c.id === topicCat)?.name || topicCat.replace(/_/g, " ");
   const totalQCount = questions?.length || myAnswersList.length || 0;
   const correctQCount = myAnswersList.filter((a: any) => Boolean(a?.correct)).length;
   const missedQCount = Math.max(0, totalQCount - correctQCount);
   const activeStreak = lastMatchReward?.newTopicStreak ?? 0;

   const microHook = isWinner
      ? activeStreak >= 2
         ? `🔥 ${activeStreak}-Win Streak`
         : totalQCount > 0 && correctQCount === totalQCount
           ? `Perfect ${totalQCount}/${totalQCount}!`
           : scoreDiff > 0
             ? `Won by ${scoreDiff} pts`
             : null
      : isDraw
        ? "Dead even — break the tie!"
        : scoreDiff > 0 && scoreDiff <= 25
          ? `So close — lost by ${scoreDiff} pts`
          : scoreDiff > 0
            ? `Lost by ${scoreDiff} pts`
            : null;

   const playAgainSubtext = isWinner
      ? activeStreak >= 2
         ? `Keep ${activeStreak}🔥 streak`
         : "New match"
      : isDraw
        ? "Break the tie"
        : scoreDiff > 0 && scoreDiff <= 25
          ? "Run it back"
          : "New opponent";

   const rewards = calculateMatchRewards(matchData, role, questions?.length);
   const useServer = Boolean(lastMatchReward && !lastMatchReward.alreadyClaimed);
   const totalXpEarned = useServer ? lastMatchReward!.totalXpEarned : rewards.totalXpEarned;
   const matchScoreXp = useServer ? lastMatchReward!.matchScoreXp : rewards.matchScoreXp;
   const finishBonusXp = useServer ? lastMatchReward!.finishBonusXp : rewards.finishBonusXp;
   const outcomeBonusXp = useServer ? lastMatchReward!.outcomeBonusXp : rewards.outcomeBonusXp;
   const perfectBonusXp = useServer ? lastMatchReward!.perfectBonusXp : rewards.perfectBonusXp;
   const streakBonusXp = useServer ? lastMatchReward!.streakBonusXp : rewards.streakBonusXp;

   const levelProgress = lastMatchReward
      ? getLevelProgressFromXp(lastMatchReward.newTopicXp)
      : null;
   const prevLevelProgress = lastMatchReward
      ? getLevelProgressFromXp(lastMatchReward.oldTopicXp)
      : null;
   const startBarPct =
      lastMatchReward && prevLevelProgress && !lastMatchReward.leveledUp
         ? prevLevelProgress.progressPct
         : 0;
   const xpRemainingToNext = levelProgress
      ? Math.max(0, levelProgress.xpNeededForNextLevel - levelProgress.xpIntoLevel)
      : null;
   const unlockedTitle = lastMatchReward
      ? getQuizUpTopicTitle(topicCat, lastMatchReward.newLevel)
      : null;
   const prevTitle = lastMatchReward
      ? getQuizUpTopicTitle(topicCat, lastMatchReward.oldLevel)
      : null;
   const titleUnlocked = Boolean(
      lastMatchReward?.leveledUp && unlockedTitle && prevTitle && unlockedTitle !== prevTitle,
   );

   const handleTopicLobbyNav = async () => {
      if (isNavigatingToTopic) return;
      setIsNavigatingToTopic(true);
      await new Promise((r) => setTimeout(r, 100));
      setView("menu");
   };

   const handleAcceptRematchClick = () => {
      if (isLoadingRematch) return;
      setLoadingRematch(true);
      acceptRematch();
   };

   const suggestedStyle = suggestedTopic
      ? CATEGORY_STYLE_MAP[suggestedTopic.categoryId] || DEFAULT_STYLE
      : null;

   return (
      <motion.div
         initial={{ opacity: 0, scale: 0.97 }}
         animate={{ opacity: 1, scale: 1 }}
         className="flex flex-col flex-1 gap-3 px-3 pt-3 pb-5"
      >
         {/* Top Quick-Navigation Bar (always above the fold, leaves room for floating sound button) */}
         <div className="flex items-center justify-between gap-2 pr-10 shrink-0">
            <button
               type="button"
               onClick={handleTopicLobbyNav}
               disabled={isNavigatingToTopic}
               aria-label="Topic Lobby"
               className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-white/85 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-96 disabled:opacity-50 max-w-[62%]"
            >
               {isNavigatingToTopic ? (
                  <Loader2 size={13} className="animate-spin text-[#E85151] shrink-0" />
               ) : (
                  <ArrowLeft size={13} className="shrink-0" />
               )}
               <span className="truncate">
                  {isNavigatingToTopic ? "Loading..." : topicName}
               </span>
            </button>
            <button
               type="button"
               onClick={() => setView("home")}
               aria-label="Home"
               className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-white/80 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-96 shrink-0"
            >
               <Home size={13} />
               <span>Home</span>
            </button>
         </div>

         {/* Unified Compact Match Hero + Horizontal Scoreboard */}
         <div className="bg-white/5 border border-white/10 rounded-2xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
               <div className="flex items-center gap-2 min-w-0">
                  <div
                     className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${statusColor}`}
                  >
                     <Award size={18} className={statusTextClass} />
                  </div>
                  <div className="min-w-0 text-left">
                     <h2 className={`text-lg font-black uppercase tracking-wider leading-none ${statusTextClass}`}>
                        {isWinner ? "Victory!" : isDraw ? "Draw!" : "Defeat"}
                     </h2>
                     <p className="text-[9px] text-white/50 uppercase tracking-widest font-black mt-0.5">
                        Match Completed
                     </p>
                  </div>
               </div>
               {microHook && (
                  <span
                     className={`text-[9.5px] font-black uppercase tracking-wider px-2.5 py-1 rounded-xl border shrink-0 ${statusColor}`}
                  >
                     {microHook}
                  </span>
               )}
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-2 border-t border-white/10">
               <div className="flex items-center gap-2 min-w-0">
                  <WordUpAvatar
                     src={myAvatarUrl}
                     username={myUsername}
                     className="w-9 h-9 rounded-full shrink-0 border border-white/15"
                  />
                  <div className="min-w-0 text-left">
                     <p className="text-[9px] text-white/45 font-black uppercase truncate">You</p>
                     <p className="text-lg font-black text-white leading-tight tabular-nums">
                        {myScore} <span className="text-[10px] font-bold text-white/45">pts</span>
                     </p>
                  </div>
               </div>

               <span className="text-[9px] font-black uppercase tracking-widest text-white/30 px-1.5">
                  vs
               </span>

               <div className="flex items-center justify-end gap-2 min-w-0">
                  <div className="min-w-0 text-right">
                     <p className="text-[9px] text-white/45 font-black uppercase truncate">
                        {opponentName}
                     </p>
                     <p className="text-lg font-black text-white leading-tight tabular-nums">
                        {oppScore} <span className="text-[10px] font-bold text-white/45">pts</span>
                     </p>
                  </div>
                  <WordUpAvatar
                     src={opponentAvatarUrl}
                     username={opponentName}
                     className="w-9 h-9 rounded-full shrink-0 border border-white/15"
                  />
               </div>
            </div>
         </div>

         {/* Compact Animated XP, Level Progress & Monthly Standing Card */}
         <div className={`border rounded-2xl p-3 space-y-2 ${statusColor}`}>
            <div className="flex items-center justify-between gap-2">
               <div className="text-left min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-widest text-white/65 truncate">
                     {topicName} XP
                  </p>
                  <p className="text-xl font-black text-white tabular-nums leading-tight">
                     +{formatXp(totalXpEarned)} XP
                  </p>
               </div>
               <div className="flex items-center gap-1.5 shrink-0">
                  {lastMatchReward && lastMatchReward.monthlyRank !== null && (
                     <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase px-2 py-1 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 tabular-nums">
                        <Trophy size={10} />
                        #{lastMatchReward.monthlyRank}
                     </span>
                  )}
                  {lastMatchReward && (
                     <span
                        className={`text-[10px] font-black uppercase px-2 py-1 rounded-xl border inline-flex items-center gap-1 ${getLevelTierClasses(lastMatchReward.newLevel)}`}
                     >
                        {lastMatchReward.leveledUp && <Sparkles size={10} className="animate-pulse" />}
                        Lv {lastMatchReward.newLevel}
                     </span>
                  )}
               </div>
            </div>

            {lastMatchReward?.leveledUp && (
               <div className="px-2.5 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <Sparkles size={12} className="text-amber-300 shrink-0" />
                  <span className="truncate">
                     Level Up! Lv {lastMatchReward.oldLevel} → Lv {lastMatchReward.newLevel}
                     {titleUnlocked && unlockedTitle ? ` • ${unlockedTitle}` : ""}
                  </span>
               </div>
            )}

            {levelProgress && (
               <div className="space-y-1 text-left">
                  <div className="flex items-center justify-between text-[9px] font-bold">
                     <span
                        className={`uppercase tracking-wider ${
                           xpRemainingToNext !== null && xpRemainingToNext <= 350
                              ? "text-amber-300 font-black"
                              : "text-white/70"
                        }`}
                     >
                        {xpRemainingToNext !== null && xpRemainingToNext <= 350
                           ? `Only ${formatXp(xpRemainingToNext)} XP to Lv ${levelProgress.level + 1}!`
                           : `To Lv ${levelProgress.level + 1}${unlockedTitle ? ` • ${unlockedTitle}` : ""}`}
                     </span>
                     <span className="tabular-nums text-white/70">
                        {formatXp(levelProgress.xpIntoLevel)} / {formatXp(levelProgress.xpNeededForNextLevel)}
                     </span>
                  </div>
                  <div className="w-full h-1.5 bg-black/35 rounded-full overflow-hidden">
                     <motion.div
                        initial={{ width: `${startBarPct}%` }}
                        animate={{ width: `${levelProgress.progressPct}%` }}
                        transition={{ duration: 0.75, ease: "easeOut" }}
                        className="h-full rounded-full bg-linear-to-r from-[#E85151] to-amber-400"
                     />
                  </div>
               </div>
            )}

            {/* Compact Single-Row XP Breakdown + Monthly Standing */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5 text-[9px] font-black uppercase tracking-wider">
               <div className="flex flex-wrap items-center gap-1">
                  <span className="bg-black/30 border border-white/10 text-white/80 px-1.5 py-0.5 rounded-md tabular-nums">
                     Score +{matchScoreXp}
                  </span>
                  <span className="bg-black/30 border border-white/10 text-white/80 px-1.5 py-0.5 rounded-md tabular-nums">
                     Finish +{finishBonusXp}
                  </span>
                  {outcomeBonusXp > 0 && (
                     <span className="bg-correct/15 border border-correct/30 text-correct px-1.5 py-0.5 rounded-md tabular-nums">
                        {isWinner ? "Win" : "Draw"} +{outcomeBonusXp}
                     </span>
                  )}
                  {perfectBonusXp > 0 && (
                     <span className="bg-amber-500/15 border border-amber-400/35 text-amber-300 px-1.5 py-0.5 rounded-md tabular-nums">
                        Perfect +{perfectBonusXp}
                     </span>
                  )}
                  {streakBonusXp > 0 && (
                     <span className="bg-[#E85151]/20 border border-[#E85151]/35 text-[#ff8787] px-1.5 py-0.5 rounded-md tabular-nums">
                        Streak +{streakBonusXp}
                     </span>
                  )}
               </div>
               {lastMatchReward && lastMatchReward.monthlyRank !== null && (
                  <span className="text-[9px] text-amber-300/90 font-black tabular-nums">
                     {formatRankingMonthLabel(lastMatchReward.periodMonth, true)}: {formatXp(lastMatchReward.monthlyXp)} XP
                  </span>
               )}
            </div>

            {rewards.subGameCount > 1 && (
               <div className="pt-1.5 border-t border-white/10 space-y-1 text-left">
                  <p className="text-[9px] text-white/50 font-black uppercase tracking-wider text-center">
                     Marathon Split ({rewards.subGameCount} Single Games)
                  </p>
                  <div className="grid grid-cols-1 gap-1 text-[9.5px] font-bold">
                     {rewards.subGames.map((sg: any) => (
                        <div key={sg.gameIndex} className="flex justify-between items-center bg-white/5 px-2 py-1 rounded-lg border border-white/5">
                           <span>Game {sg.gameIndex + 1} (R{sg.roundRange[0]}-{sg.roundRange[1]}): <span className="text-white/60">{sg.myScore} vs {sg.oppScore}</span></span>
                           <span className={sg.outcome === "win" ? "text-correct font-extrabold" : sg.outcome === "draw" ? "text-yellow-500 font-extrabold" : "text-white/75 font-extrabold"}>
                              +{sg.totalXp} XP
                           </span>
                        </div>
                     ))}
                  </div>
               </div>
            )}
         </div>

         {/* Primary Action Block — ALWAYS ABOVE THE FOLD (Same-Level Rematch + Play Again) */}
         <div ref={primaryCtaRef} className="space-y-2">
            {rematchState === "received" ? (
               <>
                  <button
                     type="button"
                     onClick={handleAcceptRematchClick}
                     disabled={isLoadingRematch}
                     className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-black uppercase py-3.5 px-3 rounded-xl flex flex-col items-center justify-center gap-0.5 tracking-wider shadow-[0_4px_20px_rgba(234,179,8,0.35)] cursor-pointer animate-bounce hover:scale-102 active:scale-98 transition-all relative overflow-hidden disabled:opacity-50"
                  >
                     <span className="flex items-center gap-1.5 text-xs">
                        🔥 Accept Rematch from {opponentName}! ({rematchCountdown}s)
                     </span>
                     <div
                        className="absolute bottom-0 left-0 h-1 bg-black/25 transition-all duration-1000 ease-linear"
                        style={{ width: `${(rematchCountdown / 10) * 100}%` }}
                     />
                  </button>
                  <button
                     type="button"
                     onClick={() => setView("matchmaking")}
                     className="w-full bg-white/10 hover:bg-white/15 border border-white/15 text-white font-black uppercase py-3 rounded-xl text-xs tracking-widest cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-1.5"
                  >
                     <Play size={13} fill="currentColor" />
                     <span>Play Again</span>
                  </button>
               </>
            ) : showRematchButton && (rematchState === "idle" || rematchState === "sent") ? (
               <div className="grid grid-cols-2 gap-2.5">
                  {rematchState === "idle" ? (
                     <button
                        type="button"
                        onClick={sendRematch}
                        className="bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-black uppercase py-3.5 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 tracking-wider shadow-lg cursor-pointer hover:scale-102 active:scale-98 transition-all relative overflow-hidden"
                     >
                        <span className="flex items-center gap-1 text-[11px] leading-none">
                           <Swords size={13} className="shrink-0" />
                           <span>Request Rematch</span>
                        </span>
                        <span className="text-[9px] text-amber-300/80 font-extrabold tracking-widest tabular-nums">
                           vs {opponentName} • {rematchCountdown}s
                        </span>
                        <div
                           className="absolute bottom-0 left-0 h-1 bg-amber-400/60 transition-all duration-1000 ease-linear"
                           style={{ width: `${(rematchCountdown / 10) * 100}%` }}
                        />
                     </button>
                  ) : (
                     <div className="bg-white/5 border border-white/15 text-white/60 font-black uppercase py-3.5 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 tracking-wider animate-pulse relative overflow-hidden">
                        <span className="text-xs leading-none">⏳ Waiting...</span>
                        <span className="text-[9px] text-white/45 font-bold tabular-nums">
                           {opponentName} ({rematchCountdown}s)
                        </span>
                        <div
                           className="absolute bottom-0 left-0 h-1 bg-[#E85151]/50 transition-all duration-1000 ease-linear"
                           style={{ width: `${(rematchCountdown / 10) * 100}%` }}
                        />
                     </div>
                  )}

                  <button
                     type="button"
                     onClick={() => setView("matchmaking")}
                     className="bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-3.5 px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 tracking-wider shadow-[0_4px_20px_rgba(232,81,81,0.35)] cursor-pointer hover:scale-102 active:scale-98 transition-all"
                  >
                     <span className="flex items-center gap-1.5 text-xs leading-none">
                        {isWinner && activeStreak >= 2 ? (
                           <Flame size={14} className="text-amber-300 shrink-0" />
                        ) : (
                           <Play size={13} fill="currentColor" className="shrink-0" />
                        )}
                        <span>Play Again</span>
                     </span>
                     <span className="text-[9px] text-white/80 font-extrabold tracking-widest">
                        {playAgainSubtext}
                     </span>
                  </button>
               </div>
            ) : (
               <div className="space-y-1.5">
                  {rematchState === "declined" && (
                     <p className="text-center text-[10px] font-black uppercase tracking-wider text-red-400/90">
                        ❌ {opponentName} Declined Rematch
                     </p>
                  )}
                  {rematchState === "expired" && (
                     <p className="text-center text-[10px] font-black uppercase tracking-wider text-white/45">
                        Rematch window closed
                     </p>
                  )}
                  <button
                     type="button"
                     onClick={() => setView("matchmaking")}
                     className="w-full bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 tracking-widest shadow-[0_4px_20px_rgba(232,81,81,0.35)] cursor-pointer hover:scale-102 active:scale-98 transition-all text-xs"
                  >
                     <Play size={14} fill="currentColor" />
                     <span>Play Again</span>
                     <span className="text-[10px] text-white/80 font-extrabold">• {playAgainSubtext}</span>
                  </button>
               </div>
            )}

            {/* Subtle Secondary Row: Optional 1-Click Quick-Switch Topic + Round Review Jump */}
            <div className="flex items-center justify-between gap-2 pt-0.5">
               {suggestedTopic && onPlaySuggestedTopic && rematchState !== "received" ? (
                  <button
                     type="button"
                     data-testid="gameover-topic-nudge"
                     onClick={() => {
                        recordNudgeFeedback(
                           suggestedTopic.categoryId,
                           "accepted",
                           userId ?? myProfile?.id ?? null,
                        );
                        onPlaySuggestedTopic(suggestedTopic.categoryId);
                     }}
                     className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 hover:bg-white/12 border border-white/12 text-white/85 hover:text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-97"
                  >
                     <span className="text-xs shrink-0">{suggestedStyle?.emoji || "⚡"}</span>
                     <span className="truncate">{suggestedTopic.promptText}</span>
                     <span className="text-[#E85151] shrink-0">→</span>
                  </button>
               ) : null}

               {questions && questions.length > 0 && (
                  <button
                     type="button"
                     onClick={() =>
                        breakdownSectionRef.current?.scrollIntoView({
                           behavior: "smooth",
                           block: "start",
                        })
                     }
                     className={`${
                        suggestedTopic && onPlaySuggestedTopic && rematchState !== "received"
                           ? "shrink-0"
                           : "w-full"
                     } inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/8 text-white/60 hover:text-white/90 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer`}
                  >
                     <span>
                        {missedQCount > 0
                           ? `Review (${missedQCount} Missed)`
                           : `Review ${questions.length} Rounds`}
                     </span>
                     <ChevronDown size={13} />
                  </button>
               )}
            </div>
         </div>

         {/* Round Breakdown */}
         {questions && questions.length > 0 && (() => {
            const missedCount = questions.reduce((acc, _q, idx) => {
               const myAns = myAnswersList.find((a: any) => a?.question_idx === idx) ?? myAnswersList[idx];
               return myAns?.correct ? acc : acc + 1;
            }, 0);
            const visibleRounds = questions
               .map((q, idx) => ({ q, idx }))
               .filter(({ idx }) => {
                  if (breakdownFilter === "all") return true;
                  const myAns = myAnswersList.find((a: any) => a?.question_idx === idx) ?? myAnswersList[idx];
                  return !myAns?.correct;
               });

            return (
            <div ref={breakdownSectionRef} className="space-y-4 bg-white/5 border border-white/10 rounded-2xl p-4 mt-1">
               <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                  <h3 className="text-xs font-black uppercase text-white/60 tracking-wider text-left">
                     Round Breakdown
                  </h3>
                  {hasMasteryFeatures && (
                     <div className="flex items-center gap-1.5">
                        <button
                           type="button"
                           onClick={() => setBreakdownFilter("all")}
                           className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                              breakdownFilter === "all"
                                 ? "bg-white/15 text-white border border-white/20"
                                 : "bg-white/5 text-white/50 hover:text-white/80"
                           }`}
                        >
                           All ({questions.length})
                        </button>
                        <button
                           type="button"
                           onClick={() => setBreakdownFilter("missed")}
                           className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                              breakdownFilter === "missed"
                                 ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                                 : "bg-white/5 text-white/50 hover:text-white/80"
                           }`}
                        >
                           Missed ({missedCount})
                        </button>
                     </div>
                  )}
               </div>

               {/* Match Domain Skill Strip */}
               {hasMasteryFeatures && domainBreakdown.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                     {domainBreakdown.map((d) => (
                        <div
                           key={d.id}
                           className="bg-black/25 border border-white/10 rounded-xl px-2.5 py-1.5 flex items-center justify-between text-[10px]"
                        >
                           <span className={`font-black uppercase tracking-wider ${d.textClass}`}>
                              {d.label}
                           </span>
                           <span className="font-black text-white">
                              {d.correct}/{d.total}
                           </span>
                        </div>
                     ))}
                  </div>
               )}

               {visibleRounds.length === 0 ? (
                  <p className="text-xs text-correct font-bold text-center py-3">
                     Flawless match — zero missed questions!
                  </p>
               ) : (
               <div className="divide-y divide-white/5">
                  {visibleRounds.map(({ q, idx }) => {
                     const p1Ans = matchData.p1_answers?.find((a: any) => a.question_idx === idx);
                     const p2Ans = matchData.p2_answers?.find((a: any) => a.question_idx === idx);

                     const myAns = isP1 ? p1Ans : p2Ans;
                     const oppAns = isP1 ? p2Ans : p1Ans;
                     const isEnglishQ = isEnglishQuestion(q, matchData?.category);
                     const isMathQ = isMathQuestion(q, matchData?.category);
                     const isFormulaQ = isFormulaQuestion(q, matchData?.category);
                     const qManagedTopic = resolveManagedMasteryTopic(matchData?.category, q.type);
                     const qManagedCfg = qManagedTopic ? getTopicMasteryConfig(qManagedTopic) : managedTopicCfg;
                     const ruleKey = isMathQ
                        ? buildMathFormulaKey(q)
                        : isEnglishQ
                          ? buildEnglishRuleKey(q)
                          : buildTopicRuleKey(q);
                     const isSaved = savedRuleKeys.has(ruleKey);
                     const canSaveNote = Boolean((isEnglishQ || isMathQ || qManagedTopic) && q.explanation);

                     return (
                        <div key={idx} className="py-3 first:pt-0 last:pb-0 space-y-2 text-left">
                           <div className="flex justify-between items-baseline gap-2">
                              <span className="text-[10px] font-black text-correct uppercase">Round {idx + 1}</span>
                              <span className={`text-[9px] font-black uppercase tracking-wider ${getQuestionBadgeToneClass(q.type)}`}>
                                 {formatQuestionTypeBadge(q.type)}
                              </span>
                           </div>
                           <div className="text-xs font-bold text-white leading-relaxed">
                              <QuestionPromptContent
                                 question={q}
                                 category={matchData?.category}
                                 revealAnswer={q.answer}
                                 compact
                              />
                           </div>
                           {q.subPrompt && (
                              <p className="text-[10px] text-white/60 bg-white/5 px-2 py-0.5 rounded inline-block">
                                 {q.subPrompt}
                              </p>
                           )}
                           {q.imageUrl && (
                              <div className="flex justify-center py-1">
                                 <div
                                    className={
                                       isLocalVisualToken(q.imageUrl)
                                          ? "w-[116px] h-[76px] rounded-xl overflow-hidden border border-white/10 bg-slate-950/60 flex items-center justify-center p-1"
                                          : "w-full max-w-[120px] h-[70px] rounded-lg overflow-hidden border border-white/10 bg-slate-950/60 flex items-center justify-center"
                                    }
                                 >
                                    <QuestionMediaTile media={q.imageUrl} variant="thumb" alt="Question Clue" />
                                 </div>
                              </div>
                           )}
                           {q.imageUrls && q.imageUrls.length > 0 && (
                              <div className="grid grid-cols-2 gap-1.5 py-1">
                                 {q.imageUrls.map((code, i) => (
                                    <div
                                       key={i}
                                       className={`rounded-lg overflow-hidden border ${q.choices[i] === q.answer
                                          ? "border-correct ring-1 ring-correct"
                                          : "border-white/10"
                                          } bg-slate-950/60 flex items-center justify-center ${
                                             isLocalVisualToken(code) ? "aspect-[1.6/1] p-1" : "aspect-2/1"
                                          }`}
                                    >
                                       <QuestionMediaTile
                                          media={code}
                                          variant={isLocalVisualToken(code) ? "thumb" : "grid"}
                                          alt={`Choice ${String.fromCharCode(65 + i)}`}
                                       />
                                    </div>
                                 ))}
                              </div>
                           )}
                           <div className="flex items-center justify-between gap-2 mt-1">
                              <p className="text-[10px] text-white/40">
                                 Correct Answer:{" "}
                                 <span className="text-correct font-extrabold">
                                    {isComputerScienceQuestion(q, matchData?.category) ? (
                                       <InlineCodeText text={q.answer} compact />
                                    ) : isFormulaQ ? (
                                       <FormulaRenderer text={q.answer} category={matchData?.category} />
                                    ) : (
                                       q.answer
                                    )}
                                 </span>
                              </p>
                              {canSaveNote && (
                                 <button
                                    type="button"
                                    onClick={() => {
                                       if (isMathQ) {
                                          toggleSavedMathFormula(q, matchData?.category || "maths");
                                       } else if (isEnglishQ) {
                                          toggleSavedEnglishRule(
                                             q,
                                             matchData?.category || "english_language",
                                             myProfile?.id,
                                          );
                                       } else if (qManagedTopic) {
                                          toggleSavedTopicNote(q, qManagedTopic);
                                       }
                                       setSavedRuleKeys(
                                          new Set([
                                             ...loadLocalSavedRules().map((r) => r.ruleKey),
                                             ...loadLocalSavedMathFormulas().map((f) => f.ruleKey),
                                             ...loadLocalSavedTopicNotes().map((n) => n.ruleKey),
                                          ]),
                                       );
                                    }}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-wider border transition-colors cursor-pointer ${
                                       isSaved
                                          ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                                          : "bg-white/5 border-white/10 text-white/55 hover:text-white hover:bg-white/10"
                                    }`}
                                 >
                                    <Bookmark size={10} className={isSaved ? "fill-amber-300" : ""} />
                                    <span>
                                       {isSaved
                                          ? "Saved"
                                          : isMathQ
                                            ? "Save Formula"
                                            : isEnglishQ
                                              ? "Save Rule"
                                              : qManagedCfg?.saveActionLabel || "Save Note"}
                                    </span>
                                 </button>
                              )}
                           </div>
                           {q.explanation && (
                              <p className="text-[10px] text-white/80 bg-white/5 px-2 py-1 rounded italic mt-1 leading-relaxed">
                                 💡{" "}
                                 {isComputerScienceQuestion(q, matchData?.category) ? (
                                    <InlineCodeText text={q.explanation} compact />
                                 ) : isFormulaQ ? (
                                    <FormulaRenderer text={q.explanation} category={matchData?.category} />
                                 ) : (
                                    q.explanation
                                 )}
                              </p>
                           )}
                           <div className="grid grid-cols-2 gap-2 text-[10px] pt-1">
                              <div className="bg-white/5 p-2 rounded-lg space-y-0.5 border border-white/5">
                                 <p className="font-black text-white/40 uppercase">You</p>
                                 <p className="font-bold text-white truncate">
                                    Played:{" "}
                                    <span className={myAns?.correct ? "text-correct" : "text-red-400"}>
                                       {myAns?.choice ? (
                                          isFormulaQ ? (
                                             <FormulaRenderer text={myAns.choice} category={matchData?.category} />
                                          ) : (
                                             myAns.choice
                                          )
                                       ) : (
                                          "No Answer"
                                       )}
                                    </span>
                                 </p>
                                 <p className="text-white/60 font-black">+{myAns?.points || 0} pts ({myAns?.time_taken || 0}s)</p>
                              </div>
                              <div className="bg-white/5 p-2 rounded-lg space-y-0.5 border border-white/5">
                                 <p className="font-black text-white/40 uppercase">{opponentName}</p>
                                 <p className="font-bold text-white truncate">
                                    Played:{" "}
                                    <span className={oppAns?.correct ? "text-correct" : "text-red-400"}>
                                       {oppAns?.choice ? (
                                          isFormulaQ ? (
                                             <FormulaRenderer text={oppAns.choice} category={matchData?.category} />
                                          ) : (
                                             oppAns.choice
                                          )
                                       ) : (
                                          "No Answer"
                                       )}
                                    </span>
                                 </p>
                                 <p className="text-white/60 font-black">+{oppAns?.points || 0} pts ({oppAns?.time_taken || 0}s)</p>
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>
               )}
            </div>
            );
         })()}

         {/* Sticky Mini Action Bar when scrolled down into Round Breakdown */}
         <AnimatePresence>
            {showStickyCta && (
               <motion.div
                  initial={{ y: 24, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 24, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="sticky bottom-2 z-20 flex items-center gap-2 p-2 rounded-2xl bg-[#18181b]/95 border border-white/15 shadow-2xl backdrop-blur-md"
               >
                  {rematchState === "received" ? (
                     <button
                        type="button"
                        onClick={handleAcceptRematchClick}
                        className="flex-1 bg-yellow-500 hover:bg-yellow-400 text-black font-black uppercase py-2.5 px-3 rounded-xl text-[11px] tracking-wider cursor-pointer active:scale-98 transition-all"
                     >
                        🔥 Accept Rematch ({rematchCountdown}s)
                     </button>
                  ) : showRematchButton && rematchState === "idle" ? (
                     <button
                        type="button"
                        onClick={sendRematch}
                        className="flex-1 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-black uppercase py-2.5 px-3 rounded-xl text-[11px] tracking-wider cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-1.5"
                     >
                        <Swords size={13} />
                        <span>Rematch ({rematchCountdown}s)</span>
                     </button>
                  ) : null}
                  <button
                     type="button"
                     onClick={() => setView("matchmaking")}
                     className="flex-1 bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-2.5 px-3 rounded-xl text-[11px] tracking-widest cursor-pointer active:scale-98 transition-all flex items-center justify-center gap-1.5 shadow-md"
                  >
                     <Play size={12} fill="currentColor" />
                     <span>Play Again</span>
                  </button>
               </motion.div>
            )}
         </AnimatePresence>
      </motion.div>
   );
};
