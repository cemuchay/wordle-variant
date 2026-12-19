/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import { type WordUpQuestion } from "../../../utils/wordupQuestionGenerator";
import { type ProfileStats, type RecordedMatchReward } from "../../shared/types";
import { safeLocalStorage, safeSessionStorage } from "../../../utils/storage";
import { postProcessQuestions } from "../../../utils/wordupQuestionPostProcessor";

type LiveTab = "play" | "rankings" | "history";

interface LiveState {
   isBattlePlaying: boolean;
   activeTab: LiveTab;
   view:
      | "menu"
      | "connecting"
      | "matchmaking"
      | "countdown"
      | "battle"
      | "gameover"
      | "loading";
   category: string;
   matchId: string | null;
   role: "player1" | "player2" | null;
   questions: WordUpQuestion[];
   currentIdx: number;
   matchData: any;
   opponentStats: ProfileStats | null;
   countdownSecs: number;
   timeLeft: number;
   maxTime: number;
    selectedAnswer: string | null;
    opponentChoice: string | null;
    revealAnswers: boolean;
    autoStartMatchmaking: boolean;
    vsBotOnly: boolean;
    lastMatchReward: RecordedMatchReward | null;

    setIsBattlePlaying: (playing: boolean) => void;
   setView: (view: "menu" | "connecting" | "matchmaking" | "countdown" | "battle" | "gameover" | "loading") => void;
   setCategory: (category: string) => void;
   setMatchId: (matchId: string | null) => void;
   setRole: (role: "player1" | "player2" | null) => void;
   setQuestions: (questions: WordUpQuestion[]) => void;
   setCurrentIdx: (idx: number) => void;
   setMatchData: (matchData: any) => void;
   setOpponentStats: (stats: ProfileStats | null) => void;
   setCountdownSecs: (secs: number) => void;
   setTimeLeft: (time: number) => void;
   setMaxTime: (time: number) => void;
    setSelectedAnswer: (ans: string | null) => void;
    setOpponentChoice: (choice: string | null) => void;
    setRevealAnswers: (reveal: boolean) => void;
   setActiveTab: (tab: LiveTab) => void;
   setAutoStartMatchmaking: (val: boolean) => void;
   setVsBotOnly: (val: boolean) => void;
   setLastMatchReward: (reward: RecordedMatchReward | null) => void;
   resetGame: () => void;
}

export const useLiveStore = create<LiveState>((set) => ({
   isBattlePlaying: false,
   activeTab: (safeSessionStorage.getItem("wordup_live_tab") as LiveTab) || "play",
   view: "menu",
   category: safeLocalStorage.getItem("wordup_selected_category") || "mixed",
   matchId: null,
   role: null,
   questions: [],
   currentIdx: 0,
   matchData: null,
   opponentStats: null,
   countdownSecs: 1,
   timeLeft: 10.0,
   maxTime: 10.0,
    selectedAnswer: null,
    opponentChoice: null,
    revealAnswers: false,
    autoStartMatchmaking: false,
    vsBotOnly: false,
    lastMatchReward: null,

   setIsBattlePlaying: (playing) => set({ isBattlePlaying: playing }),
   setView: (view) => set({ view }),
   setCategory: (category) => {
      safeLocalStorage.setItem("wordup_selected_category", category);
      set({ category });
   },
   setMatchId: (matchId) => set({ matchId }),
   setRole: (role) => set({ role }),
   setQuestions: (questions) => {
      const category = useLiveStore.getState().category;
      const processed = postProcessQuestions(questions, category);
      set({ questions: processed });
   },
   setCurrentIdx: (currentIdx) => set({ currentIdx }),
   setMatchData: (matchData) => set({ matchData }),
   setOpponentStats: (opponentStats) => set({ opponentStats }),
   setCountdownSecs: (countdownSecs) => set({ countdownSecs }),
   setTimeLeft: (timeLeft) => set({ timeLeft }),
   setMaxTime: (maxTime) => set({ maxTime }),
    setSelectedAnswer: (selectedAnswer) => set({ selectedAnswer }),
    setOpponentChoice: (opponentChoice) => set({ opponentChoice }),
    setRevealAnswers: (revealAnswers) => set({ revealAnswers }),
   setActiveTab: (activeTab) => {
      safeSessionStorage.setItem("wordup_live_tab", activeTab);
      set({ activeTab });
   },
   setAutoStartMatchmaking: (autoStartMatchmaking) => set({ autoStartMatchmaking }),
   setVsBotOnly: (vsBotOnly) => set({ vsBotOnly }),
   setLastMatchReward: (lastMatchReward) => set({ lastMatchReward }),
   resetGame: () => {
      safeLocalStorage.removeItem("wordup_active_game");
      const state = useLiveStore.getState();
      set({
         isBattlePlaying: false,
         view: "menu",
         matchId: null,
         role: null,
         questions: state.questions.length > 0 ? [] : state.questions,
         currentIdx: 0,
         matchData: null,
         opponentStats: null,
         countdownSecs: 1,
         timeLeft: 10.0,
         maxTime: 10.0,
          selectedAnswer: null,
          opponentChoice: null,
          revealAnswers: false,
          autoStartMatchmaking: false,
          vsBotOnly: false,
          lastMatchReward: null,
      });
   },
}));

// Expose for E2E tests (dev only)
if (import.meta.env.DEV) {
   (window as any).__liveStore = useLiveStore;

   // E2E game dispatch — queues actions for the engine to process on mount
   (window as any).__pendingEngineActions = [];
   (window as any).__gameDispatch = (action: any) => {
      (window as any).__pendingEngineActions.push(action);
      // Also immediately apply store-level side effects
      if (action.type === "SET_INITIAL") {
         const { matchId, role, questions, matchData, opponentStats } = action.payload;
         useLiveStore.getState().setView("battle");
         useLiveStore.getState().setMatchId(matchId);
         useLiveStore.getState().setRole(role);
         useLiveStore.getState().setQuestions(questions || []);
         useLiveStore.getState().setCurrentIdx(0);
         useLiveStore.getState().setMatchData(matchData || null);
         useLiveStore.getState().setOpponentStats(opponentStats || null);
      }
   };
}
