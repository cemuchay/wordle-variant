/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useCallback, useEffect, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { Swords, Volume2, VolumeX } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useApp } from "../../context/AppContext";
import { useServerTime } from "../shared/useServerTime";
import { useWordUpProfile } from "../shared/useWordUpProfile";
import { useAsyncMatchmaking } from "./hooks/useMatchmaking";
import { useGameEngine as useAsyncGameEngine } from "./hooks/useGameEngine";
import { decryptMatchQuestions } from "../../utils/wordupQuestionGenerator";
import { wordupAudio } from "../../utils/wordupAudio";
import { supabase } from "../../lib/supabaseClient";
import { useAppStore } from "../../store/useAppStore";
import { useAsyncStore } from "./store/useAsyncStore";
import { LobbyView } from "./components/LobbyView";
import { PlayNowLaterPopup } from "./components/PlayNowLaterPopup";
import { BattleView } from "./components/BattleView";
import { GameOverView } from "./components/GameOverView";
import { VSPreview } from "../shared/VSPreview";
import { CountdownView } from "./components/CountdownView";
import { WORDUP_LIMITS, WORDUP_TIMEOUT } from "../../constants/wordup";
import { RATING, XP } from "../../constants/wordup";
import { safeLocalStorage } from "../../utils/storage";
import formatUsername from '../../utils/formatUsername';
import { TOAST_DURATION } from '../../constants/ui';
import { recordHumanTopicTelemetry } from "../shared/topicTelemetryService";

interface AsyncViewProps {
   onBack?: () => void;
   onSwitchMode?: (mode: "live" | "async") => void;
   onTutorial?: () => void;
   onBackToClassic?: () => void;
}

export const AsyncView = ({ onBack, onSwitchMode, onTutorial, onBackToClassic }: AsyncViewProps) => {
   const { user: authUser, loading: authLoading } = useAuth();
   const { triggerToast, onlineUsers, profile, allProfiles } = useApp();

   const [guestUser, setGuestUser] = useState<any>(() => {
      const id = localStorage.getItem('wordle_anon_id');
      const username = localStorage.getItem('wordle_anon_username');
      if (id && username) return { id, username, user_metadata: { full_name: username } };
      return null;
   });

   const effectiveUser = authUser || guestUser;
   const [showGuestInput, setShowGuestInput] = useState(false);
   const [nicknameInput, setNicknameInput] = useState("");

   const view = useAsyncStore((s) => s.view);
   const setView = useAsyncStore((s) => s.setView);
   const setIsBattlePlaying = useAsyncStore((s) => s.setIsBattlePlaying);
   const category = useAsyncStore((s) => s.category);
   const setCategory = useAsyncStore((s) => s.setCategory);
   const matchId = useAsyncStore((s) => s.matchId);
   const setMatchId = useAsyncStore((s) => s.setMatchId);
   const role = useAsyncStore((s) => s.role);
   const setRole = useAsyncStore((s) => s.setRole);
   const resetGame = useAsyncStore((s) => s.resetGame);
   const setMatchData = useAsyncStore((s) => s.setMatchData);
   const questions = useAsyncStore((s) => s.questions);
   const setQuestions = useAsyncStore((s) => s.setQuestions);
   const currentIdx = useAsyncStore((s) => s.currentIdx);
   const matchData = useAsyncStore((s) => s.matchData);
   const opponentStats = useAsyncStore((s) => s.opponentStats);
   const maxTime = useAsyncStore((s) => s.maxTime);
   const selectedAnswer = useAsyncStore((s) => s.selectedAnswer);
   const revealAnswers = useAsyncStore((s) => s.revealAnswers);

   const [pendingMatches, setPendingMatches] = useState<any[]>([]);
   const [historyMatches, setHistoryMatches] = useState<any[]>([]);
   const [isLoadingData, setIsLoadingData] = useState(false);
   const [soundEnabled, setSoundEnabled] = useState(wordupAudio.isEnabled());
   const [pendingChallenge, setPendingChallenge] = useState<{ matchId: string; targetUser: any } | null>(null);
   const [connectingMsg, setConnectingMsg] = useState("Loading...");
   const challengeResolvedRef = useRef(false);
   const challengeChannelsRef = useRef<any[]>([]);
   const challengeTimersRef = useRef<number[]>([]);

   const { getSyncedNow } = useServerTime();
   const { userStats, getRankColor, updateStats } = useWordUpProfile(effectiveUser);

   const handleToggleSound = useCallback(() => {
      const newVal = !soundEnabled;
      setSoundEnabled(newVal);
      wordupAudio.setEnabled(newVal);
   }, [soundEnabled]);

   const engine = useAsyncGameEngine({
      gameType: "async",
      matchId,
      role,
      getSyncedNow,
      triggerToast,
      onGameOver: useCallback(async (match: any) => {
         if (useAsyncStore.getState().view === "gameover") return;
         setView("gameover");
         if (!effectiveUser) return;
         const isP1 = role === "player1";
         const myScore = isP1 ? match.p1_score : match.p2_score;
         const oppScore = isP1 ? match.p2_score : match.p1_score;
         const won = myScore > oppScore;
         const tied = myScore === oppScore;

         if (won) {
            wordupAudio.playVictory();
         } else if (tied) {
            wordupAudio.playDraw();
         } else {
            wordupAudio.playDefeat();
         }

         const myAnswers = isP1 ? match.p1_answers : match.p2_answers;
         const oppAnswers = isP1 ? match.p2_answers : match.p1_answers;

         const isMarathon = !!match.is_marathon || (match.total_rounds && match.total_rounds > 7);
         const totalRounds = match.total_rounds || match.questions?.length || 7;
         const gameMultiplier = Math.max(1, Math.round(totalRounds / 7));

         let xpReward = 0;
         let eloGain = 0;
         let netWon = false;
         let netTied = false;
         let totalGamesWon = 0;
         let totalGamesLost = 0;
         let totalGamesTied = 0;
         const chunkOutcomes: ("win" | "loss" | "tie")[] = [];

         if (isMarathon && gameMultiplier > 1) {
            for (let g = 0; g < gameMultiplier; g++) {
               const startRound = g * 7;
               const endRound = startRound + 7;
               const chunkMyAnswers = (myAnswers || []).filter((a: any) => a.question_idx >= startRound && a.question_idx < endRound);
               const chunkOppAnswers = (oppAnswers || []).filter((a: any) => a.question_idx >= startRound && a.question_idx < endRound);

               const chunkMyPoints = chunkMyAnswers.reduce((sum: number, a: any) => sum + (a.points || 0), 0);
               const chunkOppPoints = chunkOppAnswers.reduce((sum: number, a: any) => sum + (a.points || 0), 0);

               const chunkWon = chunkMyPoints > chunkOppPoints;
               const chunkTied = chunkMyPoints === chunkOppPoints;
               const chunkCorrectCount = chunkMyAnswers.filter((a: any) => a.correct).length;

               if (chunkWon) {
                  totalGamesWon++;
                  chunkOutcomes.push("win");
               } else if (chunkTied) {
                  totalGamesTied++;
                  chunkOutcomes.push("tie");
               } else {
                  totalGamesLost++;
                  chunkOutcomes.push("loss");
               }

               const chunkXp = XP.BASE_REWARD + (chunkWon ? XP.WIN_BONUS : 0) + (chunkCorrectCount * XP.PER_CORRECT);
               xpReward += chunkXp;

               const myRating = userStats?.rating || RATING.DEFAULT;
               const storeOppStats = useAsyncStore.getState().opponentStats;
               const oppRating = storeOppStats?.rating || RATING.DEFAULT_OPPONENT;

               const expected = 1 / (1 + Math.pow(10, (oppRating - myRating) / RATING.DIVISOR));
               const actual = chunkWon ? 1 : chunkTied ? 0.5 : 0;
               const chunkBaseElo = Math.round(RATING.K_FACTOR * (actual - expected));
               const chunkAccBonus = chunkWon ? chunkCorrectCount : 0;

               let chunkElo = chunkBaseElo + chunkAccBonus;
               if (chunkWon && chunkElo < RATING.MIN_GAIN_ON_WIN) chunkElo = RATING.MIN_GAIN_ON_WIN;
               if (!chunkWon && !chunkTied && chunkElo < RATING.MAX_LOSS_ON_LOSS) chunkElo = RATING.MAX_LOSS_ON_LOSS;

               eloGain += chunkElo;
            }

            netWon = totalGamesWon > totalGamesLost;
            netTied = totalGamesWon === totalGamesLost;
         } else {
            const correctCount = myAnswers?.filter((a: any) => a.correct).length || 0;
            xpReward = XP.BASE_REWARD + (won ? XP.WIN_BONUS : 0) + (correctCount * XP.PER_CORRECT);

            const myRating = userStats?.rating || RATING.DEFAULT;
            const storeOppStats = useAsyncStore.getState().opponentStats;
            const oppRating = storeOppStats?.rating || RATING.DEFAULT_OPPONENT;

            const expected = 1 / (1 + Math.pow(10, (oppRating - myRating) / RATING.DIVISOR));
            const actual = won ? 1 : tied ? 0.5 : 0;
            const baseEloChange = Math.round(RATING.K_FACTOR * (actual - expected));
            const accuracyBonus = won ? correctCount : 0;

            eloGain = baseEloChange + accuracyBonus;
            if (won && eloGain < RATING.MIN_GAIN_ON_WIN) eloGain = RATING.MIN_GAIN_ON_WIN;
            if (!won && !tied && eloGain < RATING.MAX_LOSS_ON_LOSS) eloGain = RATING.MAX_LOSS_ON_LOSS;

            netWon = won;
            netTied = tied;
            if (won) totalGamesWon = 1; else if (tied) totalGamesTied = 1; else totalGamesLost = 1;
         }

         try { await updateStats(eloGain, xpReward, netWon, netTied, match.category, isMarathon ? { gamesWon: totalGamesWon, gamesLost: totalGamesLost, gamesTied: totalGamesTied, outcomes: chunkOutcomes } : undefined); }
         catch { triggerToast("Rating update delayed. Syncing...", WORDUP_TIMEOUT.TOAST_DURATION); }

         // Fire-and-forget: record human response-time telemetry per topic
         void recordHumanTopicTelemetry(match.category || "mixed", myAnswers || []);

         // Fire-and-forget: record handcrafted question answers for difficulty tracking
         try {
            const questions = useAsyncStore.getState().questions;
            const userAnswers = isP1 ? match.p1_answers : match.p2_answers;
            if (questions?.length > 0 && userAnswers?.length > 0) {
               const hcIds: string[] = [];
               const corrects: boolean[] = [];
               const timesTaken: number[] = [];
               for (const a of userAnswers) {
                  const q = questions[a.question_idx];
                  const hcId = q && (q as any).id;
                  if (hcId) {
                     hcIds.push(hcId);
                     corrects.push(!!a.correct);
                     timesTaken.push(a.time_taken ?? 0);
                  }
               }
               if (hcIds.length > 0) {
                  await supabase.rpc("record_match_answers", {
                     p_user_id: effectiveUser.id,
                     p_topic_slug: match.category || "general_knowledge",
                     p_question_ids: hcIds,
                     p_corrects: corrects,
                     p_times_taken: timesTaken,
                  });
               }
            }
         } catch { /* best-effort difficulty tracking */ }
      }, [effectiveUser, updateStats, triggerToast, role, userStats, setView]),
   });

   const { handleAnswerSelect, startMatch } = engine;
   const countdownText = engine.state.countdownText;

   const { loadPendingMatches, loadHistoryMatches, createMatch } = useAsyncMatchmaking(effectiveUser, category, triggerToast);

   const clearChallengeResources = useCallback(() => {
      challengeResolvedRef.current = true;
      challengeChannelsRef.current.forEach((ch) => supabase.removeChannel(ch));
      challengeChannelsRef.current = [];
      challengeTimersRef.current.forEach((t) => clearTimeout(t));
      challengeTimersRef.current = [];
   }, []);

   const handleCancelChallenge = useCallback(() => {
      clearChallengeResources();
      challengeResolvedRef.current = true;
      setView("menu");
      triggerToast("Challenge cancelled.", WORDUP_TIMEOUT.TOAST_DURATION);
   }, [clearChallengeResources, setView, triggerToast]);

   const handleChallengePlayer = useCallback(async (targetUser: any) => {
      if (!effectiveUser) return;
      resetGame();
      clearChallengeResources();
      challengeResolvedRef.current = false;

      setConnectingMsg("Creating challenge...");
      setView("loading");

      const mId = await createMatch(targetUser);
      if (!mId) {
         setView("menu");
         triggerToast("Failed to create challenge.", TOAST_DURATION.LONG);
         return;
      }

      const isOnline = onlineUsers.some((u: any) => u.id === targetUser.id);

      if (!isOnline) {
         setPendingChallenge({ matchId: mId, targetUser });
         setView("menu");
         return;
      }

      const targetChannel = supabase.channel(`user_signals_${targetUser.id}`);
      challengeChannelsRef.current.push(targetChannel);
      const myName = formatUsername(effectiveUser.user_metadata?.username) || effectiveUser.username || effectiveUser.email?.split("@")[0] || "Someone";
      targetChannel.subscribe((status) => {
         if (status === "SUBSCRIBED") {
            targetChannel.send({
               type: "broadcast",
               event: "wordup_async_invite",
               payload: {
                  senderId: effectiveUser.id,
                  senderName: myName,
                  category,
                  matchId: mId,
               },
            });
            setTimeout(() => supabase.removeChannel(targetChannel), 1000);
         }
      });

      const responseChannel = supabase.channel(`wordup_async_match_signals_${mId}`);
      challengeChannelsRef.current.push(responseChannel);
      responseChannel
         .on("broadcast", { event: "wordup_async_invite_accepted" }, async ({ payload }: any) => {
            if (challengeResolvedRef.current) return;
            challengeResolvedRef.current = true;
            clearChallengeResources();
            const acceptedMId = payload?.matchId || mId;
            if (effectiveUser) {
               setMatchId(acceptedMId);
               setRole("player1");
               setView("loading");
               startMatch?.(acceptedMId, "player1");
            } else {
               setView("menu");
               triggerToast("Failed to start match.", TOAST_DURATION.LONG);
            }
         })
         .on("broadcast", { event: "wordup_async_invite_later" }, () => {
            if (challengeResolvedRef.current) return;
            challengeResolvedRef.current = true;
            clearChallengeResources();
            setPendingChallenge({ matchId: mId, targetUser });
            setView("menu");
         })
         .on("broadcast", { event: "wordup_async_invite_declined" }, async ({ payload }: any) => {
            if (challengeResolvedRef.current) return;
            challengeResolvedRef.current = true;
            clearChallengeResources();
            setView("menu");
            triggerToast(`${payload?.senderName || "They"} declined your challenge.`, TOAST_DURATION.DEFAULT);
            try {
               await supabase.from("wordup_async_matches").update({ status: "declined" }).eq("id", mId);
            } catch (err) {
               console.warn("Failed to set match status to declined:", err);
            }
         })
         .subscribe();

      setConnectingMsg("Waiting for response...");

      challengeTimersRef.current.push(window.setTimeout(() => {
         if (challengeResolvedRef.current) return;
         challengeResolvedRef.current = true;
         clearChallengeResources();
         setPendingChallenge({ matchId: mId, targetUser });
         setView("menu");
      }, 15000));
   }, [effectiveUser, onlineUsers, category, createMatch, setView, setMatchId, setRole, startMatch, triggerToast, clearChallengeResources, resetGame]);

   // Hide global headers during battle
   useEffect(() => {
      setIsBattlePlaying(view === "battle");
   }, [view, setIsBattlePlaying]);

   // Auto-trigger startMatch when store is set externally (e.g., invite accept)
   useEffect(() => {
      if (matchData?.status === "completed") return;
      if (view === "loading" && matchId && role && engine.state.phase === "idle") {
         startMatch?.(matchId, role);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [view, matchId, role, startMatch, matchData?.status]);

   const pendingChallengePlayer = useAsyncStore((s) => s.pendingChallengePlayer);
   const setPendingChallengePlayer = useAsyncStore((s) => s.setPendingChallengePlayer);
   const processingPlayerRef = useRef<string | null>(null);
   const [isProcessingChallenge, setIsProcessingChallenge] = useState(false);

   useEffect(() => {
      if (pendingChallengePlayer && effectiveUser && view === "menu") {
         const player = pendingChallengePlayer;
         if (processingPlayerRef.current === player.id) return;
         processingPlayerRef.current = player.id;

         setIsProcessingChallenge(true);
         setTimeout(() => {
            setPendingChallengePlayer(null);
            processingPlayerRef.current = null;
            handleChallengePlayer(player).finally(() => {
               setIsProcessingChallenge(false);
            });
         }, 0);
      }
   }, [pendingChallengePlayer, effectiveUser, view, handleChallengePlayer, setPendingChallengePlayer]);

   useEffect(() => {
      if (view === "menu" && !pendingChallengePlayer && !pendingChallenge && !isProcessingChallenge) {
         onBack?.();
      }
   }, [view, pendingChallengePlayer, pendingChallenge, isProcessingChallenge, onBack]);

   // Load pending and history matches
   const refreshPending = useCallback(async () => {
      setIsLoadingData(true);
      const pending = await loadPendingMatches();
      setPendingMatches(pending);
      setIsLoadingData(false);
   }, [loadPendingMatches]);

   const refreshHistory = useCallback(async () => {
      setIsLoadingData(true);
      const history = await loadHistoryMatches();
      setHistoryMatches(history);
      setIsLoadingData(false);
   }, [loadHistoryMatches]);

   useEffect(() => {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (effectiveUser) refreshPending();
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [effectiveUser?.id, refreshPending]);

   // Recovery from refresh
   useEffect(() => {
      const activeGameStr = safeLocalStorage.getItem("wordup_async_active_game");
      if (!activeGameStr) return;
      let mounted = true;
      let recoveryTimer: number | null = null;
      try {
         const activeGame = JSON.parse(activeGameStr);
         if (!activeGame || !activeGame.matchId || activeGame.matchData?.status === "completed") return;
         if (activeGame.role && !["player1", "player2"].includes(activeGame.role)) {
            safeLocalStorage.removeItem("wordup_async_active_game");
            return;
         }
         console.log("[WordUp Logs] Restoring active async game from localStorage:", activeGame.matchId);

         const store = useAsyncStore.getState();
         store.setMatchId(activeGame.matchId);
         store.setRole(activeGame.role);
         store.setCategory(activeGame.matchData?.category || "mixed");
         store.setQuestions(activeGame.questions || []);
         store.setCurrentIdx(activeGame.currentRound ?? activeGame.currentIdx ?? 0);
         store.setMatchData(activeGame.matchData);
         store.setOpponentStats(activeGame.opponentStats);
         store.setRevealAnswers(activeGame.revealAnswers || false);
         store.setSelectedAnswer(activeGame.selectedAnswer || null);

         recoveryTimer = window.setTimeout(async () => {
            if (!mounted) return;
            await startMatch?.(activeGame.matchId, activeGame.role);
         }, 100);
      } catch (err) {
         console.error("[WordUp Logs] Failed to restore active async game:", err);
      }
      return () => {
         mounted = false;
         if (recoveryTimer !== null) clearTimeout(recoveryTimer);
      };
   }, [startMatch]);

   // Realtime listener for async match updates
   useEffect(() => {
      if (!effectiveUser?.id) return;
      const channel = supabase
         .channel(`wordup_async_lobby_${effectiveUser.id}`)
         .on("postgres_changes", { event: "*", schema: "public", table: "wordup_async_matches", filter: `player1_id=eq.${effectiveUser.id}` }, refreshPending)
         .on("postgres_changes", { event: "*", schema: "public", table: "wordup_async_matches", filter: `player2_id=eq.${effectiveUser.id}` }, refreshPending)
         .subscribe();
      return () => { supabase.removeChannel(channel); };
   }, [effectiveUser?.id, refreshPending]);



   const handlePlayTurn = useCallback((match: any) => {
      resetGame();
      const mRole = match.player1_id === effectiveUser?.id ? "player1" : "player2";
      setMatchId(match.id);
      setRole(mRole);
      setCategory(match.category);
      setView("loading");
      startMatch?.(match.id, mRole);
   }, [effectiveUser, setMatchId, setRole, setCategory, setView, startMatch, resetGame]);

   // Auto-load match from notification click (pendingAsyncMatchId)
   const pendingAsyncMatchId = useAppStore((s) => s.pendingAsyncMatchId);
   const setPendingAsyncMatchId = useAppStore((s) => s.setPendingAsyncMatchId);
   useEffect(() => {
      if (!effectiveUser?.id || view !== "menu" || !pendingAsyncMatchId) return;
      const mId = pendingAsyncMatchId;
      setPendingAsyncMatchId(null);
      supabase.from("wordup_async_matches").select("*").eq("id", mId).single().then(({ data }) => {
         if (data) handlePlayTurn(data);
      });
   }, [pendingAsyncMatchId, effectiveUser?.id, view, handlePlayTurn, setPendingAsyncMatchId]);

   const handleSelectHistoryMatch = useCallback(async (match: any) => {
      if (!effectiveUser) return;
      const myRole = match.player1_id === effectiveUser.id ? "player1" : "player2";
      setMatchId(match.id);
      setRole(myRole);
      setCategory(match.category);
      setMatchData(match);
      try {
         const decrypted = await decryptMatchQuestions(match);
         setQuestions(decrypted);
      } catch (e) {
         console.warn("Failed to decrypt history match questions:", e);
      }
      setView("gameover");
   }, [effectiveUser, setMatchId, setRole, setCategory, setMatchData, setQuestions, setView]);

   const handlePurgeAndReset = useCallback(() => {
      resetGame();
   }, [resetGame]);

   if (authLoading) {
      return (
         <div className="w-full max-w-md mx-auto h-full flex flex-col justify-center items-center bg-linear-to-b from-indigo-950/40 to-dark p-6 text-center">
            <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            <p className="text-xs text-gray-400 mt-4 font-bold uppercase tracking-widest">Loading Session...</p>
         </div>
      );
   }

   if (!effectiveUser) {
      return (
         <div className="w-full max-w-md mx-auto h-full flex flex-col justify-center items-center bg-linear-to-b from-indigo-950/40 to-dark px-6 text-center space-y-6">
            <div className="inline-flex p-4 bg-indigo-500/10 rounded-3xl border border-indigo-500/20 text-indigo-400 shadow-[0_0_20px_rgba(99,102,241,0.15)] animate-pulse">
               <Swords size={32} />
            </div>
            <div className="space-y-2">
               <h2 className="text-2xl font-black uppercase tracking-wider text-white">WordUp Challenges</h2>
               <p className="text-xs text-gray-400 max-w-xs mx-auto">Log in to save stats permanently, or enter a nickname to play as a guest!</p>
            </div>
            {!showGuestInput ? (
               <div className="grid grid-cols-1 gap-3 w-full max-w-xs">
                  <button onClick={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
                     className="bg-indigo-500 text-white py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2">
                     Log In / Sign Up
                  </button>
                  <button onClick={() => setShowGuestInput(true)}
                     className="bg-white/10 text-white py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-white/20 active:scale-95 transition-all cursor-pointer flex items-center justify-center border border-white/5">
                     Play as Guest
                  </button>
               </div>
            ) : (
               <div className="space-y-3 w-full max-w-xs">
                  <input type="text" maxLength={WORDUP_LIMITS.MAX_NICKNAME_LENGTH} placeholder="Enter nickname..." value={nicknameInput}
                     onChange={(e) => setNicknameInput(e.target.value.replace(/[^A-Za-z0-9_]/g, ""))}
                     className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm focus:border-indigo-500 outline-none uppercase text-center font-black tracking-widest text-indigo-400" />
                  <div className="grid grid-cols-2 gap-3">
                     <button onClick={() => setShowGuestInput(false)}
                        className="bg-white/5 text-white py-3.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-white/10 transition-all border border-white/5 cursor-pointer">Back</button>
                     <button onClick={async () => {
                        const name = nicknameInput.trim();
                        if (name.length < WORDUP_LIMITS.MIN_NICKNAME_LENGTH) { triggerToast("Nickname must be at least 3 characters.", WORDUP_TIMEOUT.TOAST_DURATION); return; }
                        const anonId = crypto.randomUUID();
                        localStorage.setItem('wordle_anon_id', anonId);
                        localStorage.setItem('wordle_anon_username', name);
                        await supabase.from('guest_profiles').upsert({ id: anonId, username: name, avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${anonId}` });
                        setGuestUser({ id: anonId, username: name, user_metadata: { full_name: name } });
                        triggerToast("Guest profile created! Welcome.", WORDUP_TIMEOUT.TOAST_DURATION);
                     }}
                        className="bg-indigo-500 text-white py-3.5 rounded-xl text-xs font-black uppercase tracking-widest hover:brightness-110 transition-all cursor-pointer">Play</button>
                  </div>
               </div>
            )}
            {view !== "menu" && view !== "battle" && (
               <button
                  onClick={handleToggleSound}
                  className="absolute top-4 right-4 z-10 p-2 rounded-xl bg-black/20 hover:bg-black/40 border border-white/10 text-gray-400 hover:text-white transition-all cursor-pointer"
                  title="Toggle Sound"
               >
                  {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
               </button>
            )}
         </div>
      );
   }

   return (
      <div className="w-full max-w-lg mx-auto h-full flex-1 min-h-0 flex flex-col bg-linear-to-b from-indigo-950/40 to-dark overflow-y-auto scrollbar-hide pt-[calc(2.5rem+env(safe-area-inset-top,0))] px-4 pb-[calc(2rem+env(safe-area-inset-bottom,0))] relative">
         <AnimatePresence mode="wait">
            {view === "menu" && (
               <LobbyView
                  userStats={userStats} category={category} setCategory={setCategory}
                  getRankColor={getRankColor} allProfiles={allProfiles}
                  currentUser={effectiveUser} onSelectHistoryMatch={handleSelectHistoryMatch}
                  soundEnabled={soundEnabled} onToggleSound={handleToggleSound}
                  onPurgeAndReset={handlePurgeAndReset}
                  startChallenge={() => { }}
                  pendingMatches={pendingMatches} historyMatches={historyMatches}
                  isLoadingData={isLoadingData}
                  onPlayTurn={handlePlayTurn}
                  onChallengePlayer={handleChallengePlayer}
                  onRefreshPending={refreshPending}
                  onRefreshHistory={refreshHistory}
                  onSwitchMode={() => onSwitchMode?.("live")}
                  onBack={() => onBack?.()}
                  onTutorial={onTutorial}
                  onBackToClassic={onBackToClassic}
               />
            )}
            {view === "loading" && (
               <VSPreview
                  currentUser={effectiveUser}
                  opponentStats={opponentStats}
                  matchData={matchData}
                  categoryId={category}
                  getRankColor={getRankColor}
                  onCancel={handleCancelChallenge}
                  message={connectingMsg}
               />
            )}
            {view === "countdown" && <CountdownView countdownText={String(countdownText || "1")} />}
            {view === "battle" && (
               <BattleView
                  questions={questions} currentIdx={currentIdx} matchData={matchData}
                  opponentStats={opponentStats} maxTime={maxTime} selectedAnswer={selectedAnswer}
                  revealAnswers={revealAnswers} handleAnswerSelect={handleAnswerSelect}
                  role={role} playerProfile={profile}
                  soundEnabled={soundEnabled}
                  onToggleSound={handleToggleSound}
               />
            )}
            {view === "turn_submitted" && (
               <GameOverView
                  matchData={matchData}
                  setView={(newView) => {
                     if (newView === "menu") resetGame();
                  }}
                  role={role}
               />
            )}
            {view === "gameover" && (
               <GameOverView
                  matchData={matchData}
                  setView={(newView) => {
                     if (newView === "menu") resetGame();
                  }}
                  role={role}
               />
            )}
         </AnimatePresence>

         {pendingChallenge && (
            <PlayNowLaterPopup
               opponentName={formatUsername(pendingChallenge.targetUser?.username || pendingChallenge.targetUser?.user_metadata?.full_name) || "Opponent"}
               category={category}
               onPlayNow={() => {
                  resetGame();
                  const pc = pendingChallenge;
                  setPendingChallenge(null);
                  setView("loading");
                  setMatchId(pc.matchId);
                  setRole("player1");
                  startMatch?.(pc.matchId, "player1");
               }}
               onLater={() => {
                  setPendingChallenge(null);
                  setView("menu");
                  triggerToast("Challenge saved. Play when you're ready!", TOAST_DURATION.DEFAULT);
                  refreshPending();
               }}
            />
         )}
      </div>
   );
};

export default AsyncView;
