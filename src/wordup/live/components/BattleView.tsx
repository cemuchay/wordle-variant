import type { TargetAndTransition, Transition } from "framer-motion";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, PauseCircle, Volume2, VolumeX } from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { useConfirmation } from "../../../hooks/useConfirmation";
import { BOT_PROFILES, type WordUpQuestion } from "../../../utils/wordupQuestionGenerator";
import { getCachedFlagUrl } from "../../../utils/wordupQuestionPostProcessor";
import { isLocalVisualToken } from "../../../../supabase/functions/generate-match-questions/shared/visualTokens.ts";
import { InlineCodeText } from "../../shared/CodePromptRenderer";
import FormulaRenderer from "../../shared/FormulaRenderer";
import QuestionMediaTile from "../../shared/QuestionMediaTile";
import QuestionPromptContent from "../../shared/QuestionPromptContent";
import { type ProfileStats } from "../../shared/types";


import { WordUpAvatar } from "../../shared/WordUpAvatar";
import { CHOICE_FONT_SIZE, CONFETTI, PROMPT_FONT_SIZE, WORDUP_GAME } from "../../../constants/wordup";
import { CircularTimer } from "../../shared/CircularTimer";
import { GameStatusToast } from "../../shared/GameStatusToast";
import { ScoreBar } from "../../shared/ScoreBar";
import { SignalBar } from "../../shared/SignalBar";
import { CATEGORIES } from "../../shared/constants";
import {
   formatQuestionTypeBadge,
   getQuestionBadgeToneClass,
   isComputerScienceQuestion,
   isFormulaQuestion,
   shouldPreserveChoiceCase,
   supportsPostRoundInsight,
} from "../../shared/questionDisplay";
import { getQuestionDuration } from "../hooks/useGameEngine.core";
import { useLiveStore } from "../store/useLiveStore";

interface MatchData {
   p1_score?: number;
   p2_score?: number;
   p1_answered?: boolean;
   p2_answered?: boolean;
   p1_answers?: { choice: string }[];
   p2_answers?: { choice: string }[];
   is_bot_match?: boolean;
   bot_profile?: string;
   player1_id?: string;
   player2_id?: string;
   category?: string;
   allow_pause?: boolean;
   is_marathon?: boolean;
}

interface PlayerProfile {
   id?: string;
   username?: string;
   avatar_url?: string;
}

interface BattleViewProps {
   questions: WordUpQuestion[];
   currentIdx: number;
   matchData: MatchData | null;
   opponentStats: ProfileStats | null;
   maxTime: number;
   selectedAnswer: string | null;
   revealAnswers: boolean;
   handleAnswerSelect: (choice: string) => void;
   role: "player1" | "player2" | null;
   playerProfile: PlayerProfile | null;
   onAbort: () => void;
   lastRoundPopup: boolean;
   waitingForOpponent: boolean;
   playerSignalLevel?: number;
   opponentSignalLevel?: number;
   onPause?: () => void;
   soundEnabled?: boolean;
   onToggleSound?: () => void;
}

interface Particle {
   id: number;
   targetX: number;
   targetY: number;
   size: number;
   color: string;
   rotation: number;
   shape: string;
   duration: number;
}

export const BattleView = ({
   questions,
   currentIdx,
   matchData,
   opponentStats,
   maxTime,
   selectedAnswer,
   revealAnswers,
   handleAnswerSelect,
   role,
   playerProfile,
   onAbort,
   lastRoundPopup,
   waitingForOpponent,
   playerSignalLevel,
   opponentSignalLevel,
   onPause,
   soundEnabled,
   onToggleSound,
}: BattleViewProps) => {
   const [particles, setParticles] = useState<Particle[]>([]);
   const [imgErrorMap, setImgErrorMap] = useState<Record<string, boolean>>({});
   const [isSavingPause, setIsSavingPause] = useState(false);
   const { ask } = useConfirmation();



   useEffect(() => {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setParticles([]);
   }, [currentIdx]);

   const activeQuestion = questions[currentIdx];

   // Pre-verify external image load status when activeQuestion changes (skip inline logo: SVG tokens)
   useEffect(() => {
      const url = activeQuestion?.imageUrl;
      if (!url || isLocalVisualToken(url)) return;

      const targetUrl = url.length === 2 ? getCachedFlagUrl(url) : url;
      const img = new Image();
      img.onerror = () => {
         setImgErrorMap((prev) => ({ ...prev, [url]: true }));
      };
      img.src = targetUrl;
   }, [activeQuestion?.imageUrl]);
   const qMaxTime = activeQuestion ? getQuestionDuration(activeQuestion.type) : maxTime || 10.0;


   const isP1 = role === "player1";
   const myScore = isP1 ? (matchData?.p1_score || 0) : (matchData?.p2_score || 0);
   const oppScore = isP1 ? (matchData?.p2_score || 0) : (matchData?.p1_score || 0);

   // Track per-round baseline scores so each player's live score for the current round starts at 0
   // and persists under their avatar until the next round starts.
   const [roundBaseline, setRoundBaseline] = useState({
      idx: currentIdx,
      my: myScore,
      opp: oppScore,
   });
   if (roundBaseline.idx !== currentIdx) {
      setRoundBaseline({ idx: currentIdx, my: myScore, opp: oppScore });
   }
   const myRoundPoints = roundBaseline.idx === currentIdx ? Math.max(0, myScore - roundBaseline.my) : 0;
   const oppRoundPoints = roundBaseline.idx === currentIdx ? Math.max(0, oppScore - roundBaseline.opp) : 0;

   if (!activeQuestion) return null;

   const categoryName = CATEGORIES.find(c => c.id === matchData?.category)?.name || matchData?.category?.replace(/_/g, " ") || "Trivia";
   const opponentName = opponentStats?.username || (matchData?.is_bot_match ? ((matchData.bot_profile && BOT_PROFILES[matchData.bot_profile]?.name) || "Opponent") : "Opponent");


   // Resolve opponent choice & answered states for per-round score badges
   const oppAnswers = isP1 ? matchData?.p2_answers : matchData?.p1_answers;
   const oppChoiceFromAnswers = oppAnswers?.[currentIdx]?.choice;
   const oppChoiceFromStore = useLiveStore((s) => s.opponentChoice);
   const oppChoice = oppChoiceFromAnswers || (isP1 ? oppChoiceFromStore : selectedAnswer);

   const myHasAnswered =
      myRoundPoints > 0 ||
      selectedAnswer !== null ||
      revealAnswers ||
      Boolean(isP1 ? matchData?.p1_answered : matchData?.p2_answered);
   const oppHasAnswered =
      oppRoundPoints > 0 ||
      Boolean(oppChoiceFromAnswers) ||
      Boolean(oppChoiceFromStore) ||
      revealAnswers ||
      Boolean(isP1 ? matchData?.p2_answered : matchData?.p1_answered);

   const onChoiceSelect = (choice: string) => {
      handleAnswerSelect(choice);
      if (choice === activeQuestion.answer) {
         const newParticles = Array.from({ length: CONFETTI.PARTICLE_COUNT }).map((_, i) => {
            const angle = (i / CONFETTI.PARTICLE_COUNT) * 360 + (Math.random() * 20 - 10);
            const distance = CONFETTI.MIN_DISTANCE + Math.random() * CONFETTI.MAX_DISTANCE;
            const rad = (angle * Math.PI) / 180;
            const targetX = Math.cos(rad) * distance;
            const targetY = Math.sin(rad) * distance;
            const size = CONFETTI.MIN_SIZE + Math.random() * CONFETTI.MAX_SIZE;
            const color = CONFETTI.COLORS[Math.floor(Math.random() * CONFETTI.COLORS.length)];
            const rotation = Math.random() * 360;
            const shape = CONFETTI.SHAPES[Math.floor(Math.random() * CONFETTI.SHAPES.length)];
            const duration = CONFETTI.MIN_DURATION + Math.random() * CONFETTI.MAX_DURATION;

            return {
               id: i,
               targetX,
               targetY,
               size,
               color,
               rotation,
               shape,
               duration
            };
         });
         setParticles(newParticles);
      }
   };

   const promptLen = activeQuestion.prompt.length;
   const promptSizeClass = promptLen > PROMPT_FONT_SIZE.LONG_THRESHOLD ? "text-lg sm:text-xl md:text-lg" : promptLen > PROMPT_FONT_SIZE.MEDIUM_THRESHOLD ? "text-xl sm:text-2xl md:text-xl" : "text-2xl sm:text-3xl md:text-2xl";

   const maxChoiceLen = Math.max(...activeQuestion.choices.map((c) => c.length), 0);
   const longChoice = maxChoiceLen > CHOICE_FONT_SIZE.LONG_THRESHOLD;
   const medChoice = maxChoiceLen > CHOICE_FONT_SIZE.MEDIUM_THRESHOLD;
   const choiceBase = longChoice ? "a" : medChoice ? "b" : "c";
   const choiceLUT: Record<string, Record<string, string>> = {
      a: { "2": "text-xs sm:text-sm md:text-xs", "4": "text-[11px] sm:text-xs md:text-[11px]" },
      b: { "2": "text-sm sm:text-base md:text-sm", "4": "text-xs sm:text-sm md:text-xs" },
      c: { "2": "text-base sm:text-lg md:text-base", "4": "text-sm sm:text-base md:text-sm" },
   };
   const isFewChoices = activeQuestion.choices.length <= 2;
   const choiceSizeClass = choiceLUT[choiceBase][isFewChoices ? "2" : "4"];

   const choicesGapClass = activeQuestion.choices.length <= 2 ? "gap-4 sm:gap-6" : "gap-1 sm:gap-2 md:gap-3";

   return (
      <motion.div
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         className="flex flex-col flex-1 justify-between h-full pt-0 pb-0 relative overflow-hidden bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.03)_0%,transparent_70%)]"
      >
         <GameStatusToast />
         {lastRoundPopup && (
            <motion.div
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               exit={{ opacity: 0 }}
               transition={{ duration: 0.4 }}
               className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-dark pointer-events-none select-none"
            >
               <motion.p
                  initial={{ scale: 2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="text-3xl sm:text-4xl font-black text-white tracking-widest drop-shadow-[0_0_20px_rgba(255,255,255,0.6)]"
               >
                  ⚡ LAST ROUND ⚡
               </motion.p>
               <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.4 }}
                  className="text-sm sm:text-base font-black text-[#E85151] mt-2 animate-pulse tracking-wider"
               >
                  DOUBLE POINTS
               </motion.p>
            </motion.div>
         )}
         {waitingForOpponent && (
            <motion.div
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-dark/90 backdrop-blur-sm pointer-events-none select-none"
            >
               <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="flex flex-col items-center text-center max-w-xs px-6"
               >
                  <div className="w-12 h-12 border-4 border-correct/30 border-t-correct rounded-full animate-spin mb-4" />
                  <p className="text-lg font-black text-white tracking-wider">Waiting for opponent...</p>
                  <p className="text-[11px] text-white/60 mt-2 leading-relaxed">
                     Your answer is locked in. The match will auto-finalize shortly if the opponent doesn't respond.
                  </p>
                  <p className="text-[10px] text-white/40 mt-3 font-bold">
                     Your score is safe — opponent keeps their last score.
                  </p>
               </motion.div>
            </motion.div>
         )}
         {/* Top Bar: Player | Timer | Opponent */}
         <div className="flex items-center justify-between gap-1 sm:gap-2 px-1 shrink-0 z-40 pt-3">
            <div className="flex items-center gap-2 min-w-0 relative">
               <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <WordUpAvatar
                     userId={playerProfile?.id || undefined}
                     src={playerProfile?.avatar_url || undefined}
                     username={playerProfile?.username || "You"}
                     className="w-10 h-10 rounded-full border border-correct/30 shrink-0"
                  />
                  <motion.span
                     key={`my-round-${currentIdx}-${myRoundPoints}-${myHasAnswered ? 1 : 0}`}
                     initial={myRoundPoints > 0 ? { scale: 0.75, opacity: 0.6 } : false}
                     animate={{ scale: 1, opacity: 1 }}
                     transition={{ type: "spring", stiffness: 420, damping: 22 }}
                     className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none font-black tabular-nums border ${
                        myRoundPoints > 0
                           ? "bg-correct/20 text-correct border-correct/40 shadow-[0_0_8px_rgba(106,170,100,0.35)]"
                           : myHasAnswered
                              ? "bg-[#E85151]/15 text-[#E85151]/85 border-[#E85151]/30"
                              : "bg-white/5 text-white/45 border-white/10"
                     }`}
                  >
                     {myRoundPoints > 0 ? `+${myRoundPoints}` : myHasAnswered ? "+0" : "0"}
                  </motion.span>
               </div>
               <div className="truncate max-w-[100px]">
                  <p className="text-[9px] text-white/40 font-bold uppercase truncate">{playerProfile?.username || "You"}</p>
                  <p className="text-base font-black text-white">{myScore} pts</p>
               </div>
               {typeof playerSignalLevel === 'number' && <SignalBar level={playerSignalLevel as 0 | 1 | 2 | 3 | 4} className="ml-1" />}
            </div>

            <CircularTimer maxTime={qMaxTime} currentIdx={currentIdx} paused={revealAnswers} />

            <div className="flex items-center gap-2 min-w-0 justify-end text-right relative">
               <div className="truncate max-w-[100px]">
                  <p className="text-[9px] text-white/40 font-bold uppercase truncate">{opponentName}</p>
                  <p className="text-base font-black text-white">{oppScore} pts</p>
               </div>
               {typeof opponentSignalLevel === 'number' && <SignalBar level={opponentSignalLevel as 0 | 1 | 2 | 3 | 4} className="ml-1" />}
               <div className="flex flex-col items-center gap-0.5 shrink-0">
                  <WordUpAvatar
                     userId={matchData?.is_bot_match ? undefined : ((isP1 ? matchData?.player2_id : matchData?.player1_id) || undefined)}
                     src={opponentStats?.avatar_url || undefined}
                     username={opponentName}
                     className="w-10 h-10 rounded-full border border-[#E85151]/30 shrink-0"
                  />
                  <motion.span
                     key={`opp-round-${currentIdx}-${oppRoundPoints}-${oppHasAnswered ? 1 : 0}`}
                     initial={oppRoundPoints > 0 ? { scale: 0.75, opacity: 0.6 } : false}
                     animate={{ scale: 1, opacity: 1 }}
                     transition={{ type: "spring", stiffness: 420, damping: 22 }}
                     className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none font-black tabular-nums border ${
                        oppRoundPoints > 0
                           ? "bg-correct/20 text-correct border-correct/40 shadow-[0_0_8px_rgba(106,170,100,0.35)]"
                           : oppHasAnswered
                              ? "bg-[#E85151]/15 text-[#E85151]/85 border-[#E85151]/30"
                              : "bg-white/5 text-white/45 border-white/10"
                     }`}
                  >
                     {oppRoundPoints > 0 ? `+${oppRoundPoints}` : oppHasAnswered ? "+0" : "0"}
                  </motion.span>
               </div>
            </div>
         </div>

         {/* Floating Actions: Sound, Pause & Abort */}
         <div className="absolute bottom-3 right-3 z-40 flex items-center gap-2">
            {onToggleSound && (
               <button
                  onClick={onToggleSound}
                  className="flex items-center gap-1 bg-black/40 border border-white/10 text-gray-300 hover:text-white hover:bg-black/60 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-xl text-[8px] sm:text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-sm"
                  title="Toggle Sound"
               >
                  {soundEnabled ? <Volume2 size={12} /> : <VolumeX size={12} />}
                  <span>{soundEnabled ? "Mute" : "Sound"}</span>
               </button>
            )}
             {matchData?.allow_pause && onPause && (
                <button
                   disabled={isSavingPause}
                   onClick={async () => {
                      if (isSavingPause) return;
                      setIsSavingPause(true);
                      try {
                         await onPause();
                      } catch (e) {
                         console.warn("[BattleView] Pause error:", e);
                         setIsSavingPause(false);
                      }
                   }}
                   className="flex items-center gap-1 bg-amber-950/40 border border-amber-500/30 text-amber-400 hover:bg-amber-950/60 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-xl text-[8px] sm:text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-sm disabled:opacity-50"
                >
                   <PauseCircle size={12} className={isSavingPause ? "animate-spin" : ""} />
                   <span>{isSavingPause ? "Saving..." : "Pause"}</span>
                </button>
             )}
            <button
               onClick={async () => {
                  const confirmed = await ask({
                     title: "Forfeit Match",
                     message: "Are you sure you want to forfeit and abort this match? This will count as a loss.",
                     confirmLabel: "Forfeit",
                     type: "danger"
                  });
                  if (confirmed) {
                     onAbort();
                  }
               }}
               className="flex items-center gap-1 bg-red-950/40 border border-red-500/20 text-red-400 hover:bg-red-950/60 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-xl text-[8px] sm:text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer shadow-sm"
            >
               <AlertTriangle size={12} />
               <span>Abort</span>
            </button>
         </div>

         {/* Question Container */}
         <div className={`relative flex-1 flex flex-col justify-center ${choicesGapClass} py-0 sm:py-2 md:py-3 pb-14 md:pb-16 overflow-y-auto scrollbar-hide min-h-0`}>
            <div className="text-center space-y-1.5 sm:space-y-2">
               <div className="flex items-center justify-center gap-1.5 shrink-0 pb-2 mb-2 sm:py-0">
                  <span className="text-[12px] font-black uppercase tracking-wider bg-white/10 px-2 py-0.5 rounded text-white/90">
                     {categoryName}
                  </span>
                  <span className="text-white/20">•</span>
                  <span className="text-[12px] font-black uppercase text-correct tracking-widest">
                     {questions.length > 7 ? (
                        `Game ${Math.floor(currentIdx / 7) + 1}/${Math.ceil(questions.length / 7)} • Q${(currentIdx % 7) + 1}/7 (Round ${currentIdx + 1}/${questions.length})`
                     ) : (
                        `Round ${currentIdx + 1}/7`
                     )}
                  </span>
               </div>
               <p className={`text-[12px] sm:text-[12px] font-black uppercase tracking-widest flex items-center justify-center gap-1 ${getQuestionBadgeToneClass(activeQuestion.type)}`}>
                  {(currentIdx + 1) % WORDUP_GAME.TOTAL_ROUNDS === 0 && <span className="text-[#E85151] animate-pulse font-black">⚡ DOUBLE POINTS -</span>}
                  {formatQuestionTypeBadge(activeQuestion.type)}
               </p>
               <h2 className={`${promptSizeClass} text-white whitespace-pre-line leading-relaxed`}>
                  <QuestionPromptContent
                     question={activeQuestion}
                     category={matchData?.category || useLiveStore.getState().category}
                     revealAnswer={revealAnswers ? activeQuestion.answer : null}
                  />
               </h2>
               {activeQuestion.subPrompt && (
                  <p className="text-[10px] sm:text-xs text-white/60 bg-white/5 px-2.5 py-0.5 sm:py-1 rounded-lg inline-block">
                     {activeQuestion.subPrompt}
                  </p>
               )}
            </div>

            {activeQuestion.imageUrl && !imgErrorMap[activeQuestion.imageUrl] && (
               <div className="w-full flex justify-center shrink-0 my-0.5 sm:my-1">
                  <motion.div
                     initial={{ opacity: 0, scale: 0.95 }}
                     animate={{ opacity: 1, scale: 1 }}
                     className={
                        activeQuestion.imageUrl.startsWith("emoji:") ||
                        activeQuestion.imageUrl.startsWith("swatch:") ||
                        activeQuestion.imageUrl.startsWith("landmark:") ||
                        activeQuestion.imageUrl.startsWith("map:")
                           ? "w-[220px] h-[124px] sm:w-[244px] sm:h-[132px] rounded-2xl overflow-hidden border border-white/15 bg-slate-950/55 flex items-center justify-center p-1.5 shadow-lg"
                           : isLocalVisualToken(activeQuestion.imageUrl)
                             ? "w-[142px] h-[118px] sm:w-[152px] sm:h-[124px] rounded-2xl overflow-hidden border border-white/15 bg-slate-950/45 flex items-center justify-center p-1.5 shadow-lg"
                             : "w-full max-w-[240px] h-[110px] sm:max-w-[180px] sm:h-[90px] md:max-w-[160px] md:h-[80px] rounded-xl overflow-hidden border border-white/10 bg-slate-950/45 flex items-center justify-center p-1 shadow-inner"
                     }
                  >
                     <QuestionMediaTile
                        media={activeQuestion.imageUrl}
                        variant="clue"
                        alt="Question Clue"
                        onError={() => {
                           if (activeQuestion.imageUrl) {
                              setImgErrorMap((prev) => ({ ...prev, [activeQuestion.imageUrl!]: true }));
                           }
                        }}
                     />
                  </motion.div>
               </div>
            )}

            {/* Choices Grid */}
            {activeQuestion.imageUrls && activeQuestion.imageUrls.length > 0 ? (
               <div className="relative grid grid-cols-2 gap-2 sm:gap-4 shrink-0 sm:max-w-[300px] sm:mx-auto px-5 min-h-[160px]">
                  <div className="absolute inset-y-0 -left-3 flex items-center z-10 pointer-events-none">
                     <ScoreBar score={myScore} latestCorrect={revealAnswers ? selectedAnswer === activeQuestion.answer : undefined} side="left" themeColor="bg-correct" />
                  </div>
                  <div className="absolute inset-y-0 -right-3 flex items-center z-10 pointer-events-none">
                     <ScoreBar score={oppScore} latestCorrect={revealAnswers ? oppChoice === activeQuestion.answer : undefined} side="right" themeColor="bg-[#E85151]" />
                  </div>
                  {activeQuestion.choices.slice(0, 4).map((choice, index) => {
                     const isSelected = selectedAnswer === choice;
                     const isCorrect = choice === activeQuestion.answer;
                     const isOppSelected = revealAnswers && oppChoice === choice;
                     const mediaEntry = activeQuestion.imageUrls?.[index] || choice;
                     const isLogoGrid = isLocalVisualToken(mediaEntry);
                     const optionLetter = String.fromCharCode(65 + index);

                     let cardClass = isLogoGrid
                        ? "relative w-full aspect-[1.55/1] sm:aspect-[1.45/1] rounded-xl border-2 overflow-hidden flex flex-col items-center justify-center p-1.5 transition-all shadow-md select-none shrink-0 "
                        : "relative w-full aspect-[2.4/1] xs:aspect-[2.2/1] sm:aspect-[2.2/1] md:aspect-[2.5/1] rounded-xl border-2 overflow-hidden flex flex-col items-center justify-center p-2 transition-all shadow-md select-none shrink-0 ";
                     if (selectedAnswer === null) {
                        cardClass += isLogoGrid
                           ? " cursor-pointer bg-slate-900/90 border-white/15 hover:border-cyan-400"
                           : " cursor-pointer bg-white border-gray-200 hover:border-cyan-400 hover:bg-gray-50";
                     } else {
                        cardClass += " cursor-default";
                        if (isCorrect) {
                           cardClass += " border-correct shadow-[0_0_20px_rgba(106,170,100,0.6)] bg-correct/10";
                        } else if (isSelected) {
                           cardClass += " border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.6)] bg-red-500/10";
                        } else {
                           cardClass += isLogoGrid
                              ? " border-white/10 bg-slate-900/50 opacity-40"
                              : " border-gray-200 bg-gray-100 opacity-40";
                        }
                     }

                     if (isOppSelected) {
                        cardClass += " ring-2 ring-[#E85151] ring-offset-2 ring-offset-dark animate-pulse";
                     }

                     let buttonAnimate: TargetAndTransition | undefined = undefined;
                     let buttonTransition: Transition | undefined = undefined;

                     if (selectedAnswer !== null) {
                        if (isSelected && isCorrect) {
                           buttonAnimate = {
                              scale: [1, 1.1, 0.98, 1.02, 1],
                              rotate: [0, -2, 2, -1, 1, 0]
                           };
                           buttonTransition = { duration: 0.5, ease: "easeInOut" };
                        } else if (isSelected && !isCorrect) {
                           buttonAnimate = {
                              x: [0, -6, 6, -6, 6, 0]
                           };
                           buttonTransition = { duration: 0.4, ease: "linear" };
                        }
                     }

                     return (
                        <motion.button
                           key={`${currentIdx}-${index}-${choice}`}
                           disabled={selectedAnswer !== null || revealAnswers}
                           onClick={() => onChoiceSelect(choice)}
                           animate={buttonAnimate}
                           transition={buttonTransition}
                           className={cardClass}
                        >
                           <QuestionMediaTile
                              media={mediaEntry}
                              variant="grid"
                              alt={`Option ${optionLetter}`}
                           />

                           <div className="absolute top-1.5 left-1.5 bg-black/70 backdrop-blur-sm border border-white/10 text-white font-extrabold text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 rounded-md select-none">
                              {optionLetter}
                           </div>

                           <div className="absolute right-1.5 bottom-1.5 flex gap-1 items-center z-10">
                              {isSelected && (
                                 <span className="bg-correct text-black text-[8px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 shadow">YOU</span>
                              )}
                              {isOppSelected && (
                                 <span className="bg-[#E85151] text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 shadow animate-bounce">
                                    {opponentName.slice(0, 5)}
                                 </span>
                              )}
                           </div>
                        </motion.button>
                     );
                  })}
               </div>
            ) : (
               <div className="relative flex flex-col gap-2 sm:gap-3 w-full max-w-md mx-auto shrink-0 px-5 min-h-[180px]">
                  <div className="absolute inset-y-0 -left-3 flex items-center z-10 pointer-events-none">
                     <ScoreBar score={myScore} latestCorrect={revealAnswers ? selectedAnswer === activeQuestion.answer : undefined} side="left" themeColor="bg-correct" />
                  </div>
                  <div className="absolute inset-y-0 -right-3 flex items-center z-10 pointer-events-none">
                     <ScoreBar score={oppScore} latestCorrect={revealAnswers ? oppChoice === activeQuestion.answer : undefined} side="right" themeColor="bg-[#E85151]" />
                  </div>
                  {activeQuestion.choices.slice(0, 4).map((choice, index) => {
                     const isSelected = selectedAnswer === choice;
                     const isCorrect = choice === activeQuestion.answer;
                     const isOppSelected = revealAnswers && oppChoice === choice;
                     const hasImage = !!activeQuestion.imageUrl;
                     const preserveCase = shouldPreserveChoiceCase(
                        activeQuestion,
                        matchData?.category || useLiveStore.getState().category,
                     );

                     let btnClass = `${hasImage ? "p-3.5 sm:p-3.5 md:p-2.5 min-h-[38px] sm:min-h-[44px] md:min-h-[38px]" : "p-4 sm:p-4 md:p-3 min-h-[48px] sm:min-h-[52px] md:min-h-[44px]"} rounded-xl sm:rounded-xl border-2 text-center font-black ${preserveCase ? "tracking-normal" : "uppercase tracking-wider"} ${choiceSizeClass} flex items-center justify-center text-center relative overflow-hidden`;
                     if (selectedAnswer === null) {
                        btnClass += " cursor-pointer bg-white border-gray-200 text-gray-900 hover:bg-gray-100";
                     } else {
                        btnClass += " cursor-default";
                        if (isCorrect) {
                           btnClass += " bg-gradient-to-r from-correct/40 to-correct/60 border-correct text-white font-extrabold shadow-[0_0_25px_rgba(106,170,100,0.65)]";
                        } else if (isSelected) {
                           btnClass += " bg-gradient-to-r from-red-500/40 to-red-500/60 border-red-500 text-white font-extrabold shadow-[0_0_25px_rgba(239,68,68,0.65)]";
                        } else {
                           btnClass += " bg-white/5 border-white/10 text-white/40 opacity-60";
                        }
                     }

                     if (isOppSelected) {
                        btnClass += " ring-2 ring-[#E85151] ring-offset-2 ring-offset-dark animate-pulse";
                     }

                     let buttonAnimate: TargetAndTransition | undefined = undefined;
                     let buttonTransition: Transition | undefined = undefined;

                     if (selectedAnswer !== null) {
                        if (isSelected && isCorrect) {
                           buttonAnimate = {
                              scale: [1, 1.15, 0.95, 1.05, 1],
                              rotate: [0, -3, 3, -2, 2, 0],
                              boxShadow: [
                                 "0 0 0px rgba(106,170,100,0)",
                                 "0 0 45px rgba(106,170,100,0.95)",
                                 "0 0 20px rgba(106,170,100,0.5)",
                                 "0 0 0px rgba(106,170,100,0)"
                              ]
                           };
                           buttonTransition = { duration: 0.65, ease: "easeInOut" };
                        } else if (isSelected && !isCorrect) {
                           buttonAnimate = {
                              x: [0, -10, 10, -10, 10, -8, 8, -4, 4, 0],
                              scale: [1, 0.95, 1.02, 1],
                              boxShadow: [
                                 "0 0 0px rgba(239,68,68,0)",
                                 "0 0 35px rgba(239,68,68,0.95)",
                                 "0 0 10px rgba(239,68,68,0.4)",
                                 "0 0 0px rgba(239,68,68,0)"
                              ]
                           };
                           buttonTransition = { duration: 0.5, ease: "linear" };
                        }
                     }

                     return (
                        <motion.button
                           key={`${currentIdx}-${index}-${choice}`}
                           disabled={selectedAnswer !== null || revealAnswers}
                           onClick={() => onChoiceSelect(choice)}
                           animate={buttonAnimate}
                           transition={buttonTransition}
                           className={btnClass}
                        >
                           <span className="text-center">
                              {isComputerScienceQuestion(
                                 activeQuestion,
                                 matchData?.category || useLiveStore.getState().category,
                              ) ? (
                                 <InlineCodeText
                                    text={choice}
                                    tone={selectedAnswer === null ? "light" : "dark"}
                                 />
                              ) : (
                                 <FormulaRenderer text={choice} category={matchData?.category || useLiveStore.getState().category} />
                              )}
                           </span>

                           <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 items-center z-10">
                              {isSelected && (
                                 <span className="bg-correct text-black text-[8px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 shadow">YOU</span>
                              )}
                              {isOppSelected && (
                                 <span className="bg-[#E85151] text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded-full shrink-0 shadow animate-bounce">
                                    {opponentName.slice(0, 5)}
                                 </span>
                              )}
                           </div>
                        </motion.button>
                     );
                  })}
               </div>
            )}

            {/* Instant Post-Round Micro-Rule / Worked-Step / Insight Pill */}
            {revealAnswers &&
               activeQuestion.explanation &&
               supportsPostRoundInsight(
                  activeQuestion,
                  matchData?.category || useLiveStore.getState().category,
               ) && (
                  <motion.div
                     initial={{ opacity: 0, y: 6 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ duration: 0.2 }}
                     className={`w-full max-w-md mx-auto px-5 mt-1 shrink-0`}
                  >
                     <div
                        className={`rounded-xl border px-3 py-2 text-left text-[11px] sm:text-xs leading-snug backdrop-blur-xs ${
                           selectedAnswer === activeQuestion.answer
                              ? "bg-correct/10 border-correct/30 text-white/90"
                              : "bg-amber-500/12 border-amber-400/40 text-amber-100"
                        }`}
                     >
                        <span className="font-black mr-1">💡</span>
                        {isComputerScienceQuestion(
                           activeQuestion,
                           matchData?.category || useLiveStore.getState().category,
                        ) ? (
                           <InlineCodeText text={activeQuestion.explanation} compact />
                        ) : isFormulaQuestion(
                           activeQuestion,
                           matchData?.category || useLiveStore.getState().category,
                        ) ? (
                           <FormulaRenderer
                              text={activeQuestion.explanation}
                              category={matchData?.category || useLiveStore.getState().category}
                           />
                        ) : (
                           <span>{activeQuestion.explanation}</span>
                        )}
                     </div>
                  </motion.div>
               )}

         </div>

         {/* Celebratory Confetti Splash */}
         {particles.length > 0 && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-50">
               {particles.map((p) => (
                  <motion.div
                     key={p.id}
                     initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                     animate={{
                        x: p.targetX,
                        y: p.targetY,
                        scale: [0, 1.2, 0.8, 0],
                        opacity: [1, 1, 0.8, 0],
                        rotate: p.rotation + 360
                     }}
                     transition={{
                        duration: p.duration,
                        ease: "easeOut"
                     }}
                     style={{
                        position: "absolute",
                        width: p.size,
                        height: p.size,
                        backgroundColor: p.color,
                        borderRadius: p.shape === "circle" ? "50%" : p.shape === "triangle" ? "0" : "2px",
                        clipPath: p.shape === "triangle" ? "polygon(50% 0%, 0% 100%, 100% 100%)" : undefined
                     }}
                  />
               ))}
            </div>
         )}

         {/* Pre-render upcoming round images to keep decoded bitmaps ready */}
         <div aria-hidden="true" className="absolute inset-0 pointer-events-none opacity-0 -z-10">
            {questions.map((q, idx) => {
               if (idx <= currentIdx) return null;
               return (
                  <Fragment key={idx}>
                     {q.imageUrl && !isLocalVisualToken(q.imageUrl) && (
                        <img src={q.imageUrl.length === 2 ? getCachedFlagUrl(q.imageUrl) : q.imageUrl} alt="" />
                     )}
                     {q.imageUrls
                        ?.filter((url) => url && !isLocalVisualToken(url))
                        .map((url, i) => (
                           <img key={`${idx}-${i}`} src={getCachedFlagUrl(url)} alt="" />
                        ))}
                  </Fragment>
               );
            })}
         </div>

         {/* Saving / Transition Overlay on Pause */}
         <AnimatePresence>
            {isSavingPause && (
               <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md text-white text-center"
               >
                  <motion.div
                     initial={{ scale: 0.9, opacity: 0, y: 10 }}
                     animate={{ scale: 1, opacity: 1, y: 0 }}
                     className="bg-[#18181b] border border-amber-500/40 rounded-3xl p-8 max-w-xs w-full shadow-2xl space-y-4 flex flex-col items-center relative overflow-hidden"
                  >
                     <div className="absolute -top-12 -right-12 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

                     <div className="relative w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                        <PauseCircle className="w-8 h-8 animate-pulse" />
                        <div className="absolute inset-0 rounded-2xl border-2 border-amber-400/40 animate-ping" />
                     </div>

                     <div className="space-y-1">
                        <h3 className="text-lg font-black uppercase tracking-wider text-amber-400">
                           Match Paused
                        </h3>
                        <p className="text-xs text-white/70 font-semibold leading-relaxed">
                           Saving match snapshot & updating database...
                        </p>
                     </div>

                     <div className="flex items-center gap-2 pt-2 text-[10px] font-black uppercase tracking-widest text-amber-300/80">
                        <div className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                        <span>Returning to lobby...</span>
                     </div>
                  </motion.div>
               </motion.div>
            )}
         </AnimatePresence>
      </motion.div>
   );
};