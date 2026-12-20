/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, useCallback } from "react";
import { LiveView } from "./live";
import { AsyncView } from "./async";
import { UnifiedLobby } from "./unified/UnifiedLobby";
import { useAuth } from "../hooks/useAuth";
import { useApp } from "../context/AppContext";
import { useWordUpProfile } from "./shared/useWordUpProfile";
import { useAsyncMatchmaking } from "./async/hooks/useMatchmaking";
import { useLiveStore } from "./live/store/useLiveStore";
import { useAsyncStore } from "./async/store/useAsyncStore";
import { decryptMatchQuestions } from "../utils/wordupQuestionGenerator";
import { wordupAudio } from "../utils/wordupAudio";
import { useWordUpStore } from "../store/useWordUpStore";
import { useAppStore } from "../store/useAppStore";
import { TOAST_DURATION } from "../constants/ui";
import { MarathonConfigModal } from "./shared/MarathonConfigModal";
import { type PausedMatch, getPausedGames, removePausedGame } from "./shared/pauseStorage";
import { safeLocalStorage } from "../utils/storage";
import { supabase } from "../lib/supabaseClient";

import { useTheme } from "../hooks/useTheme";

interface WordUpContainerProps {
   wordupMode: "live" | "async" | null;
   setWordupMode: (mode: "live" | "async" | null) => void;
   onTutorial: () => void;
   onBackToClassic?: () => void;
}

export const WordUpContainer = ({
   wordupMode,
   setWordupMode,
   onTutorial,
   onBackToClassic,
}: WordUpContainerProps) => {
   useTheme("wordup");
   const { user: authUser } = useAuth();
   const { triggerToast, allProfiles } = useApp();

   const [guestUser] = useState<any>(() => {
      const id = localStorage.getItem("wordle_anon_id");
      const username = localStorage.getItem("wordle_anon_username");
      if (id && username) return { id, username, user_metadata: { full_name: username } };
      return null;
   });

   const effectiveUser = authUser || guestUser;

   const { userStats, topicProgressMap, playHabits, monthlyTotalXp, getRankColor, fetchUserProfile } = useWordUpProfile(effectiveUser);
   const { loadPendingMatches } = useAsyncMatchmaking(effectiveUser, "mixed", triggerToast);

   const [pendingMatches, setPendingMatches] = useState<any[]>([]);
   const [pausedMatches, setPausedMatches] = useState<PausedMatch[]>(() => getPausedGames());
   const [soundEnabled, setSoundEnabled] = useState(() => wordupAudio.isEnabled());
   const [showSoundPrompt, setShowSoundPrompt] = useState(false);
   const [dontAskAgain, setDontAskAgain] = useState(false);
   const [lastCategory, setLastCategory] = useState<string | null>(
      () => safeLocalStorage.getItem("wordup_last_category") || null
   );
   const [marathonConfigModalOpen, setMarathonConfigModalOpen] = useState(false);
   const [marathonConfigCategory, setMarathonConfigCategory] = useState<string>("mixed");

   const updateLastCategory = useCallback((catId: string | null) => {
      setLastCategory(catId);
      if (catId) {
         safeLocalStorage.setItem("wordup_last_category", catId);
      } else {
         safeLocalStorage.removeItem("wordup_last_category");
      }
   }, []);

   const refreshPausedMatches = useCallback(() => {
      setPausedMatches(getPausedGames());
   }, []);

   const refreshPending = useCallback(async () => {
      refreshPausedMatches();
      if (effectiveUser) {
         const pending = await loadPendingMatches();
         setPendingMatches(pending);
      }
   }, [effectiveUser, loadPendingMatches, refreshPausedMatches]);

   useEffect(() => {
      if (wordupMode === null) {
         const timer = setTimeout(() => {
            refreshPausedMatches();
            void fetchUserProfile();
            void refreshPending();
         }, 0);
         return () => clearTimeout(timer);
      }
   }, [wordupMode, refreshPausedMatches, fetchUserProfile, refreshPending]);

   useEffect(() => {
      if (!effectiveUser?.id || (effectiveUser.id || "").startsWith("guest-")) return;
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      const scheduleRefresh = () => {
         if (debounceTimer) clearTimeout(debounceTimer);
         debounceTimer = setTimeout(() => {
            void refreshPending();
            void fetchUserProfile();
         }, 300);
      };

      const channel = supabase
         .channel(`wordup_lobby_pending_${effectiveUser.id}`)
         .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "wordup_async_matches", filter: `player1_id=eq.${effectiveUser.id}` },
            scheduleRefresh
         )
         .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "wordup_async_matches", filter: `player2_id=eq.${effectiveUser.id}` },
            scheduleRefresh
         )
         .subscribe();

      return () => {
         if (debounceTimer) clearTimeout(debounceTimer);
         void supabase.removeChannel(channel);
      };
   }, [effectiveUser?.id, refreshPending, fetchUserProfile]);

   // Background, throttled Open Trivia DB curation while the user is in /wordup
   useEffect(() => {
      const timer = setTimeout(() => {
         import("./shared/otdbClientCurator")
            .then(({ maybeCurateWordUpTrivia }) =>
               maybeCurateWordUpTrivia(safeLocalStorage.getItem("wordup_last_category")),
            )
            .catch(() => { /* non-critical */ });
      }, 4000);
      return () => clearTimeout(timer);
   }, []);

   const handleResumePausedMatch = useCallback((paused: PausedMatch) => {
      updateLastCategory(paused.categoryId);
      const liveStore = useLiveStore.getState();
      liveStore.resetGame();
      liveStore.setCategory(paused.categoryId);
      liveStore.setMatchId(paused.matchId);
      liveStore.setRole(paused.role || "player1");
      liveStore.setMatchData(paused.matchData);
      liveStore.setQuestions(paused.questions);
      liveStore.setCurrentIdx(paused.currentIdx);
      liveStore.setView("countdown");
      setWordupMode("live");
   }, [setWordupMode, updateLastCategory]);

   const handleDiscardPausedMatch = useCallback((matchId: string) => {
      removePausedGame(matchId);
      refreshPausedMatches();
   }, [refreshPausedMatches]);

   const handleConfirmMarathon = useCallback(async (config: {
      totalGames: number;
      allowPause: boolean;
      mode: "live_bot" | "async";
      targetUser?: any;
   }) => {
      if (!effectiveUser) return;
      setMarathonConfigModalOpen(false);

      const cat = marathonConfigCategory || "mixed";
      updateLastCategory(cat);
      const totalRounds = config.totalGames * 7;

      // Instantly switch view to connecting/loading VS preview transition screen
      if (config.mode === "live_bot") {
         const liveStore = useLiveStore.getState();
         liveStore.resetGame();
         liveStore.setCategory(cat);
         liveStore.setView("connecting");
         setWordupMode("live");
      } else {
         if (!config.targetUser?.id) return;
         const asyncStore = useAsyncStore.getState();
         asyncStore.resetGame();
         asyncStore.setCategory(cat);
         asyncStore.setView("loading");
         setWordupMode("async");
      }

      try {
         const { generateWordUpQuestions, generateSecretKey, encryptQuestions, decryptMatchQuestions } = await import("../utils/wordupQuestionGenerator");
         const { isProceduralCategory } = await import("../services/wordup/generatorRegistry");
         const { supabase } = await import("../lib/supabaseClient");
         const rawMatchId = crypto.randomUUID();

         let rawQuestions: any[] = [];
         let secretKey = generateSecretKey();
         let encryptedQ = "";

         if (isProceduralCategory(cat)) {
            const seed = `${rawMatchId}-${cat}`;
            try {
               const { getQuestionRequestContext, recordPlayedQuestions } = await import("./shared/questionHistoryService");
               const { getWeakEnglishArchetypes } = await import("./shared/englishMasteryService");
               const { getWeakMathArchetypes } = await import("./shared/mathMasteryService");
               const { getWeakTopicArchetypes, isRegisteredMasteryTopic } = await import("./shared/topicMasteryService");
               const { userId, excludeQuestionIds, excludeEntityIds, excludePrompts, excludeConceptKeys } = await getQuestionRequestContext(cat);
               const weakArchetypes =
                  config.mode === "live_bot"
                     ? cat === "english_language" || cat === "english_fundamentals"
                        ? getWeakEnglishArchetypes()
                        : cat === "maths" || cat === "advanced_maths" || cat === "math_fundamentals"
                          ? getWeakMathArchetypes(cat)
                          : isRegisteredMasteryTopic(cat)
                            ? getWeakTopicArchetypes(cat)
                            : []
                     : [];
               const { data: edgeData } = await supabase.functions.invoke(
                  "generate-match-questions",
                  {
                     body: {
                        matchId: rawMatchId,
                        category: cat,
                        seed,
                        count: totalRounds,
                        userId,
                        excludeQuestionIds,
                        excludeEntityIds,
                        excludePrompts,
                        excludeConceptKeys,
                        ...(weakArchetypes.length > 0 ? { weakArchetypes } : {}),
                     },
                  }
               );
               if (edgeData?.encryptedQuestions && edgeData?.encryptionKey) {
                  secretKey = edgeData.encryptionKey;
                  encryptedQ = edgeData.encryptedQuestions;
                  rawQuestions = await decryptMatchQuestions({
                     questions: edgeData.encryptedQuestions,
                     encryption_key: edgeData.encryptionKey,
                  });
                  recordPlayedQuestions(
                     cat,
                     rawQuestions,
                     Array.isArray(edgeData?.chosenEntityIds) ? edgeData.chosenEntityIds : [],
                     Array.isArray(edgeData?.chosenConceptKeys) ? edgeData.chosenConceptKeys : [],
                  );
               }
            } catch (err) {
               console.warn("[WordUpContainer] Edge question generation failed for category:", cat, err);
            }
         }

         if (!rawQuestions || rawQuestions.length === 0) {
            rawQuestions = await generateWordUpQuestions(cat, totalRounds);
            secretKey = generateSecretKey();
            encryptedQ = await encryptQuestions(rawQuestions, secretKey);
         }

         if (config.mode === "live_bot") {
            const { getOrSpawnBotOpponent, botToProfileStats } = await import("./shared/botService");
            const topicMmr = topicProgressMap[cat]?.rating ?? userStats?.rating ?? 1000;
            const syntheticBot = await getOrSpawnBotOpponent({
               userRating: Math.max(600, Math.min(1950, topicMmr)),
               category: cat,
            });
            const localMatchId = `bot-marathon-${rawMatchId}`;
            const matchData = {
               id: localMatchId,
               category: cat,
               player1_id: effectiveUser.id,
               player2_id: syntheticBot.id,
               is_bot_match: true,
               bot_profile: syntheticBot.bot_personality.archetype || "average",
               status: "active",
               game_type: "live-bot",
               current_question_index: 0,
               p1_score: 0,
               p2_score: 0,
               p1_answers: [],
               p2_answers: [],
               is_marathon: true,
               total_rounds: totalRounds,
               allow_pause: config.allowPause,
            };

            // Non-blocking optional insert to database (safe against missing schema columns)
            const dbInsertData = {
               id: rawMatchId,
               category: cat,
               player1_id: (effectiveUser.id || "").startsWith("guest-") ? null : effectiveUser.id,
               player2_id: syntheticBot.id,
               is_bot_match: true,
               bot_profile: syntheticBot.bot_personality.archetype || "average",
               status: "active",
               game_type: "live-bot",
               questions: encryptedQ,
               encryption_key: secretKey,
               current_question_index: 0,
               p1_score: 0,
               p2_score: 0,
               p1_answers: [],
               p2_answers: [],
               is_marathon: true,
            };
            supabase.from("wordup_matches").insert(dbInsertData).then(({ error }) => {
               if (error) console.warn("[WordUpContainer] Optional DB insert:", error.message);
            });

            const liveStore = useLiveStore.getState();
            liveStore.resetGame();
            liveStore.setCategory(cat);
            liveStore.setMatchId(localMatchId);
            liveStore.setRole("player1");
            liveStore.setMatchData(matchData);
            liveStore.setOpponentStats(botToProfileStats(syntheticBot));
            liveStore.setQuestions(rawQuestions);
            liveStore.setView("connecting");
            setWordupMode("live");
         } else {
            if (!config.targetUser?.id) return;
            const dbAsyncData = {
               category: cat,
               player1_id: (effectiveUser.id || "").startsWith("guest-") ? null : effectiveUser.id,
               player2_id: config.targetUser.id,
               status: "p1_turn",
               questions: encryptedQ,
               encryption_key: secretKey,
               current_question_index: 0,
               p1_score: 0,
               p2_score: 0,
               p1_answers: [],
               p2_answers: [],
               is_marathon: true,
            };

            const { data: asyncMatch, error } = await supabase
               .from("wordup_async_matches")
               .insert(dbAsyncData)
               .select()
               .single();

            if (error && !asyncMatch) {
               console.warn("Async marathon DB insert:", error.message);
            }

            const storeAsyncMatch = {
               ...(asyncMatch || dbAsyncData),
               id: asyncMatch?.id || crypto.randomUUID(),
               total_rounds: totalRounds,
               allow_pause: config.allowPause,
               is_marathon: true,
            };

            const asyncStore = useAsyncStore.getState();
            asyncStore.resetGame();
            asyncStore.setCategory(cat);
            asyncStore.setMatchId(storeAsyncMatch.id);
            asyncStore.setRole("player1");
            asyncStore.setMatchData(storeAsyncMatch);
            asyncStore.setQuestions(rawQuestions);
            asyncStore.setView("loading");
            setWordupMode("async");
         }
      } catch (err) {
         console.error("Failed to start marathon:", err);
         triggerToast("Error launching marathon match", TOAST_DURATION.DEFAULT);
      }
   }, [effectiveUser, marathonConfigCategory, setWordupMode, topicProgressMap, triggerToast, updateLastCategory, userStats]);

   useEffect(() => {
      const neverAsk = localStorage.getItem("wordup_sound_prompt_never_ask") === "true";
      if (neverAsk) return;

      const todayStr = new Date().toISOString().split("T")[0];
      const lastPromptDate = localStorage.getItem("wordup_sound_prompt_date");
      const isSoundOff = !wordupAudio.isEnabled();
      if (lastPromptDate !== todayStr && isSoundOff) {
         localStorage.setItem("wordup_sound_prompt_date", todayStr);
         // eslint-disable-next-line react-hooks/set-state-in-effect
         setShowSoundPrompt(true);
      } else if (lastPromptDate !== todayStr) {
         localStorage.setItem("wordup_sound_prompt_date", todayStr);
      }
   }, []);

   useEffect(() => {
      Promise.resolve().then(() => {
         refreshPending();
      });
   }, [effectiveUser?.id, refreshPending]);

   // Bridge: Play Live Match from Unified Lobby
   const handlePlayLive = useCallback((catId: string, vsBot = false) => {
      updateLastCategory(catId);
      useLiveStore.getState().setCategory(catId);
      useLiveStore.getState().resetGame();
      useLiveStore.getState().setView("connecting");
      useLiveStore.getState().setAutoStartMatchmaking(!vsBot);
      useLiveStore.getState().setVsBotOnly(vsBot);
      setWordupMode("live");
   }, [setWordupMode, updateLastCategory]);

   // Consume 1-tap deep-launch category requested by any external flow (clear store inside timer so cleanup never cancels it)
   const pendingWordUpCategory = useAppStore((s) => s.pendingWordUpCategory);
   useEffect(() => {
      if (!pendingWordUpCategory) return;
      if (useLiveStore.getState().isBattlePlaying) return;
      const targetCat = pendingWordUpCategory;
      const timer = setTimeout(() => {
         useAppStore.getState().setPendingWordUpCategory(null);
         handlePlayLive(targetCat, false);
      }, 0);
      return () => clearTimeout(timer);
   }, [pendingWordUpCategory, handlePlayLive]);

   // Bridge: Play Async Challenge from Unified Lobby
   const handlePlayAsync = useCallback((targetUser: any, catId: string) => {
      updateLastCategory(catId);
      useAsyncStore.getState().setCategory(catId);
      useAsyncStore.getState().resetGame();
      useAsyncStore.getState().setView("menu");
      useAsyncStore.getState().setPendingChallengePlayer(targetUser);
      setWordupMode("async");
   }, [setWordupMode, updateLastCategory]);

   // Bridge: Play Async Turn from Unified Lobby
   const handlePlayAsyncTurn = useCallback((match: any) => {
      useAsyncStore.getState().resetGame();
      const mRole = match.player1_id === effectiveUser?.id ? "player1" : "player2";
      useAsyncStore.getState().setMatchId(match.id);
      useAsyncStore.getState().setRole(mRole);
      useAsyncStore.getState().setCategory(match.category);
      useAsyncStore.getState().setView("loading");

      // Pre-populate opponent stats from match profile details if available
      const oppProfile = mRole === "player1" ? match.player2 : match.player1;
      const oppId = mRole === "player1" ? match.player2_id : match.player1_id;
      if (oppProfile && oppId) {
         useAsyncStore.getState().setOpponentStats({
            id: oppId,
            username: oppProfile.username || "Opponent",
            avatar_url: oppProfile.avatar_url || null,
            rating: oppProfile.rating || 600,
            rank_name: oppProfile.rank_name || "Bronze",
            xp: oppProfile.xp || 0,
            games_played: oppProfile.games_played || 0,
            games_won: oppProfile.games_won || 0,
            games_lost: oppProfile.games_lost || 0,
            games_tied: oppProfile.games_tied || 0,
         });
      }

      setWordupMode("async");
   }, [effectiveUser?.id, setWordupMode]);

   // Bridge: Review History Match from Unified Lobby
   const handleSelectHistoryMatch = useCallback(async (match: any) => {
      if (!effectiveUser) return;
      const isAsync = match.game_type === "async" || !!match.encrypted_questions;
      const myRole = match.player1_id === effectiveUser.id ? "player1" : "player2";
      const oppProfile = myRole === "player1" ? match.player2 : match.player1;
      const oppId = myRole === "player1" ? match.player2_id : match.player1_id;
      const resolvedOppStats = oppProfile
         ? {
              id: oppId || undefined,
              username: oppProfile.username || "Opponent",
              avatar_url: oppProfile.avatar_url || null,
              rating: oppProfile.rating || 600,
              rank_name: oppProfile.rank_name || "Bronze",
              xp: oppProfile.xp || 0,
              games_played: oppProfile.games_played || 0,
              games_won: oppProfile.games_won || 0,
              games_lost: oppProfile.games_lost || 0,
              games_tied: oppProfile.games_tied || 0,
           }
         : null;

      if (isAsync) {
         useAsyncStore.getState().setMatchId(match.id);
         useAsyncStore.getState().setRole(myRole);
         useAsyncStore.getState().setCategory(match.category);
         useAsyncStore.getState().setMatchData(match);
         useAsyncStore.getState().setOpponentStats(resolvedOppStats);
         try {
            const decrypted = await decryptMatchQuestions(match);
            useAsyncStore.getState().setQuestions(decrypted);
            useAsyncStore.getState().setView("gameover");
            setWordupMode("async");
         } catch (e) {
            console.warn("Failed to decrypt history match questions:", e);
         }
      } else {
         useLiveStore.getState().setMatchId(match.id);
         useLiveStore.getState().setRole(myRole);
         useLiveStore.getState().setCategory(match.category);
         useLiveStore.getState().setMatchData(match);
         useLiveStore.getState().setOpponentStats(resolvedOppStats);
         try {
            const decrypted = await decryptMatchQuestions(match);
            useLiveStore.getState().setQuestions(decrypted);
            useLiveStore.getState().setView("gameover");
            setWordupMode("live");
         } catch (e) {
            console.warn("Failed to decrypt history match questions:", e);
         }
      }
   }, [effectiveUser, setWordupMode]);

   return (
      <>
         {wordupMode === null && (
            <UnifiedLobby
               userStats={userStats}
               topicProgressMap={topicProgressMap}
               playHabits={playHabits}
               monthlyTotalXp={monthlyTotalXp}
               getRankColor={getRankColor}
               allProfiles={allProfiles}
               currentUser={effectiveUser}
               onSelectHistoryMatch={handleSelectHistoryMatch}
               soundEnabled={soundEnabled}
               onToggleSound={() => {
                  const val = !soundEnabled;
                  if (val) {
                     localStorage.removeItem("wordup_sound_prompt_never_ask");
                  }
                  wordupAudio.setEnabled(val);
                  setSoundEnabled(val);
               }}
               onPlayLive={handlePlayLive}
               onPlayAsync={handlePlayAsync}
               onPlayAsyncTurn={handlePlayAsyncTurn}
               pendingMatches={pendingMatches}
               pausedMatches={pausedMatches}
               onResumePausedMatch={handleResumePausedMatch}
               onDiscardPausedMatch={handleDiscardPausedMatch}
               onRefreshPending={refreshPending}
               onBackToClassic={onBackToClassic}
               onTutorial={onTutorial}
               restoreCategory={lastCategory}
               onSelectCategory={updateLastCategory}
               onPlayMarathon={(catId) => {
                  setMarathonConfigCategory(catId);
                  setMarathonConfigModalOpen(true);
               }}
            />
         )}

         <MarathonConfigModal
            isOpen={marathonConfigModalOpen}
            onClose={() => setMarathonConfigModalOpen(false)}
            categoryId={marathonConfigCategory}
            onConfirm={handleConfirmMarathon}
            allProfiles={allProfiles}
         />

         {wordupMode === "live" && (
            <LiveView
               onBack={(goHome, categoryToRestore) => {
                  refreshPausedMatches();
                  if (goHome) {
                     updateLastCategory(null);
                     setWordupMode(null);
                  } else {
                     const targetCategory =
                        categoryToRestore ||
                        useLiveStore.getState().matchData?.category ||
                        useLiveStore.getState().category ||
                        lastCategory ||
                        safeLocalStorage.getItem("wordup_last_category");
                     if (targetCategory) {
                        updateLastCategory(targetCategory);
                     }
                     setWordupMode(null);
                  }
               }}
               onSwitchMode={setWordupMode}
               onTutorial={onTutorial}
               onBackToClassic={onBackToClassic}
            />
         )}

         {wordupMode === "async" && (
            <AsyncView
               onBack={() => setWordupMode(null)}
               onSwitchMode={setWordupMode}
               onTutorial={onTutorial}
               onBackToClassic={onBackToClassic}
            />
         )}

         {showSoundPrompt && wordupMode === null && (
            <div className="fixed inset-0 z-100 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
               <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-5 max-w-xs w-full shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
                  <div className="w-12 h-12 rounded-full bg-[#E85151]/10 border border-[#E85151]/20 flex items-center justify-center mx-auto text-xl">
                     🔊
                  </div>
                  <div className="space-y-1">
                     <h3 className="text-sm font-black uppercase tracking-wider text-white">Enable Game Sounds?</h3>
                     <p className="text-[11px] text-white/60 font-bold leading-normal">
                        Enhance your experience with in-game sound effects for correct answers, timers, and match results.
                     </p>
                  </div>
                  <div className="flex flex-col gap-3 pt-1">
                     <label className="flex items-center justify-center gap-2 cursor-pointer select-none text-xs text-white/70 hover:text-white transition-colors">
                        <input
                           type="checkbox"
                           checked={dontAskAgain}
                           onChange={(e) => setDontAskAgain(e.target.checked)}
                           className="w-3.5 h-3.5 rounded border-white/20 bg-white/5 text-[#E85151] focus:ring-0 focus:ring-offset-0 accent-[#E85151] cursor-pointer"
                        />
                        <span className="text-[11px] font-medium">Don't ask again</span>
                     </label>

                     <div className="flex gap-2">
                        <button
                           onClick={() => {
                              if (dontAskAgain) {
                                 localStorage.setItem("wordup_sound_prompt_never_ask", "true");
                              }
                              setShowSoundPrompt(false);
                           }}
                           className="flex-1 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-[10px] font-black uppercase tracking-wider text-white/60 hover:text-white transition-all cursor-pointer"
                        >
                           Keep Muted
                        </button>
                        <button
                           onClick={() => {
                              if (dontAskAgain) {
                                 localStorage.setItem("wordup_sound_prompt_never_ask", "true");
                              } else {
                                 localStorage.removeItem("wordup_sound_prompt_never_ask");
                              }
                              wordupAudio.setEnabled(true);
                              setSoundEnabled(true);
                              setShowSoundPrompt(false);
                           }}
                           className="flex-1 py-2.5 rounded-xl bg-[#E85151] hover:bg-[#d44343] text-[10px] font-black uppercase tracking-wider text-white shadow-md shadow-[#E85151]/20 transition-all cursor-pointer"
                        >
                           Enable
                        </button>
                     </div>
                  </div>
               </div>
            </div>
         )}
      </>
   );
};

export const WordUpView = () => {
   const s = useWordUpStore();

   // Sync useWordUpStore → useLiveStore synchronously during render,
   // before LiveView reads useLiveStore
   const live = useLiveStore.getState();
   live.setView(s.view as any);
   live.setMatchId(s.matchId);
   live.setRole(s.role);
   live.setQuestions(s.questions);
   live.setCurrentIdx(s.currentIdx);
   live.setMatchData(s.matchData);
   live.setOpponentStats(s.opponentStats);
   live.setCountdownSecs(s.countdownSecs);
   live.setMaxTime(s.maxTime);
   live.setSelectedAnswer(s.selectedAnswer);
   live.setRevealAnswers(s.revealAnswers);

   const [wordupMode, setWordupMode] = useState<"live" | "async" | null>(
      s.view === "menu" ? null : "live"
   );

   return (
      <WordUpContainer
         wordupMode={wordupMode}
         setWordupMode={setWordupMode}
         onTutorial={() => { }}
      />
   );
};

export default WordUpContainer;