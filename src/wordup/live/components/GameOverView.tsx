/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Award, ArrowLeft, Bookmark, Home, Loader2, Sparkles, Trophy } from "lucide-react";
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
   rematchState: "idle" | "sent" | "received" | "declined" | "expired";
   rematchCountdown: number;
   showRematchButton: boolean;
   sendRematch: () => void;
   acceptRematch: () => void;
}

export const GameOverView = ({
   matchData,
   setView,
   role,
   rematchState,
   rematchCountdown,
   showRematchButton,
   sendRematch,
   acceptRematch
}: GameOverViewProps) => {
   const [isNavigatingToTopic, setIsNavigatingToTopic] = useState(false);
   const [breakdownFilter, setBreakdownFilter] = useState<"all" | "missed">("all");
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
   }, [matchData, questions, isEnglishMatch, isMathMatch, managedTopicId, myAnswersList]);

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

   return (
      <motion.div
         initial={{ opacity: 0, scale: 0.95 }}
         animate={{ opacity: 1, scale: 1 }}
         className="flex flex-col flex-1 justify-center gap-6 py-1 pt-2"
      >
         <div className="text-center space-y-1">
            <Award size={48} className={`mx-auto animate-bounce ${statusTextClass}`} />
            <h2 className={`text-2xl font-black uppercase tracking-wider ${statusTextClass}`}>
               {isWinner ? "Victory!" : isDraw ? "Draw!" : "Defeat"}
            </h2>
            <p className="text-xs text-white/60 uppercase tracking-widest font-black">Match Completed</p>
         </div>

         {/* Side-by-Side Scores */}
         <div className="grid grid-cols-2 gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 text-center">
            <div className="flex flex-col items-center justify-center gap-1.5">
               <WordUpAvatar
                  src={myAvatarUrl}
                  username={myUsername}
                  className="w-10 h-10 rounded-full"
               />
               <p className="text-[10px] text-white/40 font-black uppercase">You</p>
               <p className="text-2xl font-black text-white">{myScore} pts</p>
            </div>
            <div className="border-l border-white/10 flex flex-col items-center justify-center gap-1.5">
               <WordUpAvatar
                  src={opponentAvatarUrl}
                  username={opponentName}
                  className="w-10 h-10 rounded-full"
               />
               <p className="text-[10px] text-white/40 font-black uppercase">
                  {opponentName}
               </p>
               <p className="text-2xl font-black text-white">{oppScore} pts</p>
            </div>
         </div>

         {/* QuizUp Match XP, Level Progress & Monthly Standing */}
         {(() => {
            const rewards = calculateMatchRewards(matchData, role, questions?.length);
            const useServer = Boolean(lastMatchReward && !lastMatchReward.alreadyClaimed);
            const totalXpEarned = useServer ? lastMatchReward!.totalXpEarned : rewards.totalXpEarned;
            const matchScoreXp = useServer ? lastMatchReward!.matchScoreXp : rewards.matchScoreXp;
            const finishBonusXp = useServer ? lastMatchReward!.finishBonusXp : rewards.finishBonusXp;
            const outcomeBonusXp = useServer ? lastMatchReward!.outcomeBonusXp : rewards.outcomeBonusXp;
            const perfectBonusXp = useServer ? lastMatchReward!.perfectBonusXp : rewards.perfectBonusXp;
            const streakBonusXp = useServer ? lastMatchReward!.streakBonusXp : rewards.streakBonusXp;

            const topicCat = matchData?.category || "mixed";
            const topicName = CATEGORIES.find((c) => c.id === topicCat)?.name || topicCat.replace(/_/g, " ");
            const levelProgress = lastMatchReward
               ? getLevelProgressFromXp(lastMatchReward.newTopicXp)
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

            return (
               <div className={`border rounded-2xl p-4 space-y-3 ${statusColor}`}>
                  <div className="flex items-center justify-between gap-2">
                     <div className="text-left">
                        <p className="text-[10px] font-black uppercase tracking-widest text-white/65">
                           {topicName} XP Earned
                        </p>
                        <p className="text-2xl font-black text-white tabular-nums leading-tight">
                           +{formatXp(totalXpEarned)} XP
                        </p>
                     </div>
                     {lastMatchReward && (
                        <div className="text-right">
                           <span
                              className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-xl border inline-flex items-center gap-1 ${getLevelTierClasses(lastMatchReward.newLevel)}`}
                           >
                              {lastMatchReward.leveledUp && <Sparkles size={11} className="animate-pulse" />}
                              Lv {lastMatchReward.newLevel}
                           </span>
                           {unlockedTitle && (
                              <p className="text-[9.5px] font-bold text-white/75 mt-1">{unlockedTitle}</p>
                           )}
                        </div>
                     )}
                  </div>

                  {/* Level-Up Celebration Banner */}
                  {lastMatchReward?.leveledUp && (
                     <div className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-2">
                        <Sparkles size={13} className="text-amber-300" />
                        <span>
                           Level Up! Lv {lastMatchReward.oldLevel} → Lv {lastMatchReward.newLevel}
                           {titleUnlocked && unlockedTitle ? ` • New Title: ${unlockedTitle}` : ""}
                        </span>
                     </div>
                  )}

                  {/* Animated Topic Level Progress Bar */}
                  {levelProgress && (
                     <div className="space-y-1 text-left">
                        <div className="flex items-center justify-between text-[9.5px] font-bold text-white/70">
                           <span className="uppercase tracking-wider">To Level {levelProgress.level + 1}</span>
                           <span className="tabular-nums">
                              {formatXp(levelProgress.xpIntoLevel)} / {formatXp(levelProgress.xpNeededForNextLevel)} XP
                           </span>
                        </div>
                        <div className="w-full h-2 bg-black/35 rounded-full overflow-hidden">
                           <div
                              className="h-full rounded-full bg-linear-to-r from-[#E85151] to-amber-400 transition-all duration-700"
                              style={{ width: `${levelProgress.progressPct}%` }}
                           />
                        </div>
                     </div>
                  )}

                  {/* Itemized QuizUp XP Breakdown Pills */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[9.5px] font-black uppercase tracking-wider">
                     <span className="bg-black/30 border border-white/10 text-white/85 px-2 py-1 rounded-lg tabular-nums">
                        Score +{matchScoreXp}
                     </span>
                     <span className="bg-black/30 border border-white/10 text-white/85 px-2 py-1 rounded-lg tabular-nums">
                        Finish +{finishBonusXp}
                     </span>
                     {outcomeBonusXp > 0 && (
                        <span className="bg-correct/15 border border-correct/30 text-correct px-2 py-1 rounded-lg tabular-nums">
                           {isWinner ? "Win" : "Draw"} +{outcomeBonusXp}
                        </span>
                     )}
                     {perfectBonusXp > 0 && (
                        <span className="bg-amber-500/15 border border-amber-400/35 text-amber-300 px-2 py-1 rounded-lg tabular-nums">
                           Perfect +{perfectBonusXp}
                        </span>
                     )}
                     {streakBonusXp > 0 && (
                        <span className="bg-[#E85151]/20 border border-[#E85151]/35 text-[#ff8787] px-2 py-1 rounded-lg tabular-nums">
                           Streak +{streakBonusXp}
                        </span>
                     )}
                  </div>

                  {/* Live Monthly Rank Strip */}
                  {lastMatchReward && lastMatchReward.monthlyRank !== null && (
                     <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
                        <span className="text-white/70 flex items-center gap-1.5">
                           <Trophy size={12} className="text-amber-400" />
                           {formatRankingMonthLabel(lastMatchReward.periodMonth, true)} Rank
                        </span>
                        <span className="text-amber-300 tabular-nums">
                           #{lastMatchReward.monthlyRank} in {topicName} ({formatXp(lastMatchReward.monthlyXp)} XP)
                        </span>
                     </div>
                  )}

                  {rewards.subGameCount > 1 && (
                     <div className="pt-2 border-t border-white/10 space-y-1.5 text-left">
                        <p className="text-[10px] text-white/50 font-black uppercase tracking-wider text-center">
                           Marathon Split ({rewards.subGameCount} Single Games)
                        </p>
                        <div className="grid grid-cols-1 gap-1 text-[10px] font-bold">
                           {rewards.subGames.map((sg: any) => (
                              <div key={sg.gameIndex} className="flex justify-between items-center bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/5">
                                 <span>Game {sg.gameIndex + 1} (Rounds {sg.roundRange[0]}-{sg.roundRange[1]}): <span className="text-white/60">{sg.myScore} vs {sg.oppScore} pts</span></span>
                                 <span className={sg.outcome === "win" ? "text-correct font-extrabold" : sg.outcome === "draw" ? "text-yellow-500 font-extrabold" : "text-white/75 font-extrabold"}>
                                    +{sg.totalXp} XP
                                 </span>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}
               </div>
            );
         })()}

         {/* Rematch Actions */}
         {(showRematchButton || rematchState === "declined" || rematchState === "expired") && (
            <div className="space-y-3">
               {rematchState === "idle" && showRematchButton && (
                  <button
                     onClick={sendRematch}
                     className="w-full bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-4 rounded-xl flex items-center justify-center gap-2 tracking-widest shadow-[0_4px_20px_rgba(232,81,81,0.3)] cursor-pointer hover:scale-102 active:scale-98 transition-all"
                  >
                     🤝 Request Rematch
                  </button>
               )}
               {rematchState === "sent" && (
                  <div className="w-full bg-white/5 border border-white/10 text-white/40 font-black uppercase py-4 rounded-xl flex flex-col items-center justify-center gap-1 tracking-widest animate-pulse relative overflow-hidden">
                     <span className="flex items-center gap-2">⏳ Waiting for {opponentName} ({rematchCountdown}s)</span>
                     <div
                        className="absolute bottom-0 left-0 h-1 bg-[#E85151]/40 transition-all duration-1000 ease-linear"
                        style={{ width: `${(rematchCountdown / 10) * 100}%` }}
                     />
                  </div>
               )}
               {rematchState === "received" && (
                  <button
                     onClick={acceptRematch}
                     className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-black uppercase py-4 rounded-xl flex flex-col items-center justify-center gap-1 tracking-widest shadow-lg cursor-pointer animate-bounce hover:scale-102 active:scale-98 transition-all relative overflow-hidden"
                  >
                     <span className="flex items-center gap-2">🔥 Accept Rematch from {opponentName}! ({rematchCountdown}s)</span>
                     <div
                        className="absolute bottom-0 left-0 h-1 bg-black/20 transition-all duration-1000 ease-linear"
                        style={{ width: `${(rematchCountdown / 10) * 100}%` }}
                     />
                  </button>
               )}
               {rematchState === "declined" && (
                  <div className="w-full bg-red-500/10 border border-red-500/20 text-red-400 font-black uppercase py-4 rounded-xl flex items-center justify-center gap-2 tracking-widest">
                     ❌ {opponentName} Declined Rematch
                  </div>
               )}
               {rematchState === "expired" && (
                  <div className="w-full bg-red-500/10 border border-red-500/20 text-red-500 font-black uppercase py-4 rounded-xl flex items-center justify-center gap-2 tracking-widest">
                     ❌ Rematch Expired
                  </div>
               )}
            </div>
         )}

         {/* Play Again / Lobby */}
         <button
            onClick={() => setView("matchmaking")}
            className={`w-full font-black uppercase py-4 rounded-xl tracking-widest cursor-pointer hover:scale-102 active:scale-98 transition-all ${
               showRematchButton && (rematchState === "idle" || rematchState === "received")
                  ? "bg-white/10 hover:bg-white/15 border border-white/15 text-white shadow-lg"
                  : "bg-[#E85151] hover:bg-[#d44343] text-white shadow-[0_4px_20px_rgba(232,81,81,0.3)] animate-pulse"
            }`}
         >
            Play Again
         </button>
         <div className="grid grid-cols-2 gap-3">
            <button
               onClick={async () => {
                  setIsNavigatingToTopic(true);
                  await new Promise((r) => setTimeout(r, 120));
                  setView("menu");
               }}
               disabled={isNavigatingToTopic}
               className="bg-white/10 hover:bg-white/15 text-white font-black uppercase py-3.5 px-2 rounded-xl flex items-center justify-center gap-1.5 tracking-wider shadow-lg cursor-pointer hover:scale-102 active:scale-98 transition-all border border-white/10 text-xs disabled:opacity-50"
            >
               {isNavigatingToTopic ? (
                  <Loader2 size={16} className="animate-spin text-[#E85151]" />
               ) : (
                  <ArrowLeft size={16} />
               )}
               <span>{isNavigatingToTopic ? "Loading..." : "Topic Lobby"}</span>
            </button>
            <button
               onClick={() => setView("home")}
               className="bg-[#E85151] hover:bg-[#d44343] text-white font-black uppercase py-3.5 px-2 rounded-xl flex items-center justify-center gap-1.5 tracking-wider shadow-lg cursor-pointer hover:scale-102 active:scale-98 transition-all border border-red-500/30 text-xs"
            >
               <Home size={16} />
               <span>Home</span>
            </button>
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
            <div className="space-y-4 bg-white/5 border border-white/10 rounded-2xl p-4 mt-2">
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
                                       q.imageUrl.startsWith("logo:")
                                          ? "w-[88px] h-[72px] rounded-xl overflow-hidden border border-white/10 bg-slate-950/60 flex items-center justify-center p-1"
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
                                             code.startsWith("logo:") ? "aspect-[1.6/1] p-1" : "aspect-2/1"
                                          }`}
                                    >
                                       <QuestionMediaTile
                                          media={code}
                                          variant={code.startsWith("logo:") ? "thumb" : "grid"}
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
      </motion.div>
   );
};
