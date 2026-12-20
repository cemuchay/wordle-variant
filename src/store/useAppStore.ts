/* eslint-disable no-empty */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { type GameStats } from "../types/game";
import { safeLocalStorage, asyncStorage } from "../utils/storage";
import { TOAST_DURATION } from "../constants/ui";

export type TileRevealStyle = "normal" | "slow" | "instant";

interface UserPreferences {
   allowRoasts: boolean;
   theme: "dark" | "light";
   compactMode: boolean;
   navOrder: string[];
   rememberLastView: boolean;
   tileRevealStyle?: TileRevealStyle;
}

const defaultPreferences: UserPreferences = {
   allowRoasts: true,
   theme: "dark",
   compactMode: false,
   navOrder: ["play", "chat", "leaderboard", "challenges", "wordup"],
   rememberLastView: false,
   tileRevealStyle: "normal",
};

const INITIAL_STATS: GameStats = {
   gamesPlayed: 0,
   gamesWon: 0,
   currentStreak: 0,
   maxStreak: 0,
   guesses: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, X: 0 },
};

export interface VoiceCallState {
   channelId: string;
   type: "private" | "group";
   role: "caller" | "receiver" | "participant";
   targetUser?: { id: string; username: string; avatar_url: string };
   status:
      | "idle"
      | "calling"
      | "ringing"
      | "connecting"
      | "connected"
      | "disconnected"
      | "rejected"
      | "busy"
      | "failed";
}

export interface ChallengePreset {
   id: string;
   name: string;
   config: any;
}

interface AppState {
   // UI State
   toast: { show: boolean; message: string; duration?: number; isLarge?: boolean };
   isChallengeOpen: boolean;
   isNotificationsOpen: boolean;
   isChatOpen: boolean;
   isChatConversationOpen: boolean;
   isStatsOpen: boolean;
   isSettingsOpen: boolean;
   isInfoOpen: boolean;
   isWordUpOpen: boolean;
   isWeeklyWrappedOpen: boolean;
   showNotifications: boolean;
   statsActiveTab: "stats" | "leaderboard";
   isLoadingDate: boolean;
   isHeaderMenuOpen: boolean;
   isSidebarOpen: boolean;
   isPreviousWordsOpen: boolean;
   isWordLookupOpen: boolean;
   dailyGameFinishedDate: string | null;

   // Auth-related Local State
   preferences: UserPreferences;
   stats: GameStats;
   myParticipations: string[];

   // Social / Real-time State
   unreadCount: number;
   challengeUnreadCount: number;
   activeCall: VoiceCallState | null;
   globalMessages: any[];
   isGlobalMessagesLoaded: boolean;
   readReceipts: Record<string, string>;
   failedMessageIds: string[];
   pendingReadReceipts: Record<string, string>;
   joinedGroupIds: string[];
   pendingDMUserId: string | null;
   pendingChatGroupId: string | null;
   pendingChallengeUserId: string | null;
   previewImage: string | null;
   challengePresets: ChallengePreset[];
   isPWAInstalled: boolean;
    wordupMode: "live" | "async" | null;
    pendingAsyncMatchId: string | null;
    pendingWordUpCategory: string | null;
    pendingArchiveDate: string | null;
    hasHydrated: boolean;

   // Actions
   setHasHydrated: (val: boolean) => void;
   triggerToast: (message: string, duration?: number, isLarge?: boolean) => void;
   setToast: (toast: {
      show: boolean;
      message: string;
      duration?: number;
      isLarge?: boolean;
   }) => void;
   setChallengeOpen: (val: boolean) => void;
   setNotificationsOpen: (val: boolean) => void;
   setChatOpen: (val: boolean) => void;
   setChatConversationOpen: (val: boolean) => void;
   setStatsOpen: (val: boolean) => void;
   setSettingsOpen: (val: boolean) => void;
   setInfoOpen: (val: boolean) => void;
   setWordUpOpen: (val: boolean) => void;
   setWeeklyWrappedOpen: (val: boolean) => void;
   setShowNotifications: (val: boolean) => void;
   setStatsActiveTab: (val: "stats" | "leaderboard") => void;
   setUnreadCount: (val: number) => void;
   setChallengeUnreadCount: (val: number) => void;
   setActiveCall: (call: VoiceCallState | null) => void;
   setPreferences: (prefs: UserPreferences) => void;
   setStats: (stats: GameStats) => void;
   setMyParticipations: (ids: string[]) => void;
   setIsLoadingDate: (loading: boolean) => void;
   setGlobalMessages: (messages: any[]) => void;
   addGlobalMessage: (message: any) => void;
   updateGlobalMessage: (message: any) => void;
   setReadReceipts: (receipts: Record<string, string>) => void;
   updateReadReceipt: (groupId: string, timestamp: string) => void;
   addFailedMessageId: (id: string) => void;
   removeFailedMessageId: (id: string) => void;
   setPendingReadReceipts: (receipts: Record<string, string>) => void;
   updatePendingReadReceipt: (groupId: string, timestamp: string) => void;
   removePendingReadReceipt: (groupId: string) => void;
   setJoinedGroupIds: (ids: string[]) => void;
   setPendingDMUserId: (id: string | null) => void;
   setPendingChatGroupId: (id: string | null) => void;
   setPendingChallengeUserId: (id: string | null) => void;
   setPreviewImage: (url: string | null) => void;
   addChallengePreset: (preset: ChallengePreset) => void;
   removeChallengePreset: (id: string) => void;
   setIsPWAInstalled: (val: boolean) => void;
    setWordupMode: (mode: "live" | "async" | null) => void;
    setPendingAsyncMatchId: (id: string | null) => void;
    setPendingWordUpCategory: (cat: string | null) => void;
    setPendingArchiveDate: (date: string | null) => void;
    setHeaderMenuOpen: (val: boolean) => void;
    setSidebarOpen: (val: boolean) => void;
    setPreviousWordsOpen: (val: boolean) => void;
    setWordLookupOpen: (val: boolean) => void;
    setDailyGameFinishedDate: (date: string | null) => void;
    }

   export const useAppStore = create<AppState>()(
   persist(
      (set) => ({
         // Initial State
         toast: { show: false, message: "" },
         isChallengeOpen: new URLSearchParams(window.location.search).has(
            "challenge",
         ),
         isNotificationsOpen: false,
         isChatOpen: false,
         isChatConversationOpen: false,
         isStatsOpen: false,
         isSettingsOpen: false,
         isInfoOpen: false,
         isWordUpOpen: false,
         isWeeklyWrappedOpen: false,
         showNotifications: false,
         statsActiveTab: "leaderboard",
         isLoadingDate: true,
         preferences: defaultPreferences,
         stats: INITIAL_STATS,
         myParticipations: [],
         unreadCount: 0,
         challengeUnreadCount: 0,
         activeCall: null,
         globalMessages: [],
         isGlobalMessagesLoaded: false,
         readReceipts: {},
         failedMessageIds: [],
         joinedGroupIds: [],
         pendingReadReceipts: (() => {
            try {
               const val = safeLocalStorage.getItem("pendingReadReceipts");
               return val ? JSON.parse(val) : {};
            } catch {
               return {};
            }
         })(),
         pendingDMUserId: null,
         pendingChatGroupId: null,
         pendingChallengeUserId: null,
         previewImage: null,
         challengePresets: [],
         isPWAInstalled: false,
         wordupMode: (safeLocalStorage.getItem("wordup_mode") as "live" | "async" | null) || null,
         pendingAsyncMatchId: null,
         pendingWordUpCategory: null,
         pendingArchiveDate: null,
         hasHydrated: false,
         isHeaderMenuOpen: false,
         isSidebarOpen: false,
         isPreviousWordsOpen: false,
         isWordLookupOpen: false,
         dailyGameFinishedDate: null,

         // Actions
         setHeaderMenuOpen: (isHeaderMenuOpen) => set({ isHeaderMenuOpen }),
         setSidebarOpen: (isSidebarOpen) => set({ isSidebarOpen }),
         setPreviousWordsOpen: (isPreviousWordsOpen) => set({ isPreviousWordsOpen }),
         setWordLookupOpen: (isWordLookupOpen) => set({ isWordLookupOpen }),
         setDailyGameFinishedDate: (dailyGameFinishedDate) => set({ dailyGameFinishedDate }),
         setHasHydrated: (hasHydrated) => set({ hasHydrated }),
         triggerToast: (message, duration = TOAST_DURATION.DEFAULT, isLarge = false) =>
            set({ toast: { show: true, message, duration, isLarge } }),
         setToast: (toast) => set({ toast }),
         setChallengeOpen: (isChallengeOpen) => set({ isChallengeOpen }),
         setNotificationsOpen: (isNotificationsOpen) =>
            set({ isNotificationsOpen }),
         setChatOpen: (isChatOpen) => set({ isChatOpen }),
         setChatConversationOpen: (isChatConversationOpen) =>
            set({ isChatConversationOpen }),
         setStatsOpen: (isStatsOpen) => set({ isStatsOpen }),
         setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
         setInfoOpen: (isInfoOpen) => set({ isInfoOpen }),
         setWordUpOpen: (isWordUpOpen) => set({ isWordUpOpen }),
         setWeeklyWrappedOpen: (isWeeklyWrappedOpen) => set({ isWeeklyWrappedOpen }),
         setShowNotifications: (showNotifications) => set({ showNotifications }),
         setStatsActiveTab: (statsActiveTab) => set({ statsActiveTab }),
         setUnreadCount: (unreadCount) => set({ unreadCount }),
         setChallengeUnreadCount: (challengeUnreadCount) =>
            set({ challengeUnreadCount }),
         setActiveCall: (activeCall) => set({ activeCall }),
         setPreferences: (preferences) => set({ preferences }),
         setStats: (stats) => set({ stats }),
         setMyParticipations: (myParticipations) => set({ myParticipations }),
         setIsLoadingDate: (isLoadingDate) => set({ isLoadingDate }),
         setGlobalMessages: (globalMessages) =>
            set({ globalMessages, isGlobalMessagesLoaded: true }),
         addGlobalMessage: (msg) =>
            set((state) => {
               const exists = state.globalMessages.some((m) => m.id === msg.id);
               if (exists)
                  return {
                     globalMessages: state.globalMessages.map((m) =>
                        m.id === msg.id ? { ...m, ...msg } : m,
                     ),
                  };
               return { globalMessages: [...state.globalMessages, msg] };
            }),
         updateGlobalMessage: (msg) =>
            set((state) => ({
               globalMessages: state.globalMessages.map((m) =>
                  m.id === msg.id ? { ...m, ...msg } : m,
               ),
            })),
         setReadReceipts: (readReceipts) => set({ readReceipts }),
         updateReadReceipt: (groupId, timestamp) =>
            set((state) => ({
               readReceipts: { ...state.readReceipts, [groupId]: timestamp },
            })),
         addFailedMessageId: (id) =>
            set((state) => ({
               failedMessageIds: [...state.failedMessageIds, id],
            })),
         removeFailedMessageId: (id) =>
            set((state) => ({
               failedMessageIds: state.failedMessageIds.filter(
                  (mid) => mid !== id,
               ),
            })),
         setPendingReadReceipts: (pendingReadReceipts) => {
            try {
               safeLocalStorage.setItem(
                  "pendingReadReceipts",
                  JSON.stringify(pendingReadReceipts),
               );
            } catch {}
            set({ pendingReadReceipts });
         },
         updatePendingReadReceipt: (groupId, timestamp) =>
            set((state) => {
               const next = {
                  ...state.pendingReadReceipts,
                  [groupId]: timestamp,
               };
               try {
                  safeLocalStorage.setItem(
                     "pendingReadReceipts",
                     JSON.stringify(next),
                  );
               } catch {}
               return { pendingReadReceipts: next };
            }),
         removePendingReadReceipt: (groupId) =>
            set((state) => {
               const next = { ...state.pendingReadReceipts };
               delete next[groupId];
               try {
                  safeLocalStorage.setItem(
                     "pendingReadReceipts",
                     JSON.stringify(next),
                  );
               } catch {}
               return { pendingReadReceipts: next };
            }),
         setJoinedGroupIds: (joinedGroupIds) => set({ joinedGroupIds }),
         setPendingDMUserId: (pendingDMUserId) => set({ pendingDMUserId }),
         setPendingChatGroupId: (pendingChatGroupId) =>
            set({ pendingChatGroupId }),
         setPendingChallengeUserId: (pendingChallengeUserId) =>
            set({ pendingChallengeUserId }),
         setPreviewImage: (previewImage) => set({ previewImage }),
         addChallengePreset: (preset) =>
            set((state) => ({
               challengePresets: [...state.challengePresets.slice(-4), preset],
            })),
         removeChallengePreset: (id) =>
            set((state) => ({
               challengePresets: state.challengePresets.filter(
                  (p) => p.id !== id,
               ),
            })),
         setIsPWAInstalled: (isPWAInstalled) => set({ isPWAInstalled }),
         setWordupMode: (wordupMode) => {
            safeLocalStorage.setItem("wordup_mode", wordupMode ?? "");
            set({ wordupMode });
         },
         setPendingAsyncMatchId: (pendingAsyncMatchId) => set({ pendingAsyncMatchId }),
         setPendingWordUpCategory: (pendingWordUpCategory) => set({ pendingWordUpCategory }),
         setPendingArchiveDate: (pendingArchiveDate) => set({ pendingArchiveDate }),

      }),
      {
         name: "variant-app-storage",
         storage: createJSONStorage(() => asyncStorage),
         onRehydrateStorage: () => (state) => {
            state?.setHasHydrated(true);
         },
         // Only persist specific keys to keep it lightweight
         partialize: (state) => ({
            preferences: state.preferences,
            stats: state.stats,
            myParticipations: state.myParticipations,
            readReceipts: state.readReceipts,
            joinedGroupIds: state.joinedGroupIds,
            challengePresets: state.challengePresets,
            failedMessageIds: state.failedMessageIds,
         }),
      },
   ),
);

if (import.meta.env.DEV) {
   (window as any).__appStore = useAppStore;
}
