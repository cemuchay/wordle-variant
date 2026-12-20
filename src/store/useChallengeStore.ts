import { create } from 'zustand';
import { type Challenge, type ChallengeParticipant } from '../hooks/useChallenge';
import { MAX_ATTEMPTS, DEFAULT_WORD_LENGTH } from '../constants/game';
import { safeLocalStorage } from '../utils/storage';

const LEGACY_OPEN_CHALLENGE_SNAPSHOT_KEY = 'wordle_open_challenge_snapshot';
const LAST_VISITED_CHALLENGE_KEY = 'wordle_challenge_last_visited_id';

function loadLastVisitedChallengeId(): string | null {
    try {
        // Remove legacy auto-reopen snapshot key if present
        if (safeLocalStorage.getItem(LEGACY_OPEN_CHALLENGE_SNAPSHOT_KEY)) {
            safeLocalStorage.removeItem(LEGACY_OPEN_CHALLENGE_SNAPSHOT_KEY);
        }
        const stored = safeLocalStorage.getItem(LAST_VISITED_CHALLENGE_KEY);
        return stored && stored !== 'null' && stored !== 'undefined' ? stored : null;
    } catch {
        return null;
    }
}

function saveLastVisitedChallengeId(id: string | null): void {
    try {
        if (!id) {
            safeLocalStorage.removeItem(LAST_VISITED_CHALLENGE_KEY);
        } else {
            safeLocalStorage.setItem(LAST_VISITED_CHALLENGE_KEY, id);
        }
    } catch {
        // Ignore storage error
    }
}

export type ChallengeViewType = 'list' | 'lobby' | 'gameplay';

export interface SavedChallengeView {
    type: ChallengeViewType;
    challengeId: string | null;
    listColumn: 'unplayed' | 'played';
    marathonGameIndex: number | null;
    previewParticipantId: string | null;
    previewMarathonGameIndex: number | null;
    searchQuery: string;
    statusFilter: 'ALL' | 'ACTIVE' | 'COMPLETED';
    modeFilter: 'ALL' | 'LIVE' | 'ANYTIME';
    lengthFilter: 'ALL' | number;
    activeTab: 'my' | 'create' | 'join';
}

interface ChallengeState {
    // UI & Navigation
    activeTab: 'my' | 'create' | 'join';
    isPlaying: boolean;
    joinId: string;
    previewParticipant: ChallengeParticipant | null;
    previewMarathonLength: number | null;
    previewMarathonGameIndex: number | null;
    pendingMarathonGameIndex: number | null;
    timeLeft: number | null;
    activeGameLength: number | null;
    backAction: (() => void) | null;

    // Form State
    mode: 'LIVE' | 'ANYTIME';
    length: number;
    maxAttempts: number;
    maxTime: number | null;
    invitedIds: string[];

    // Selection State
    selectedChallenge: Challenge | null;
    myParticipation: ChallengeParticipant | null;
    lastVisitedChallengeId: string | null;

    // Search & Filter State
    searchQuery: string;
    statusFilter: 'ALL' | 'ACTIVE' | 'COMPLETED';
    modeFilter: 'ALL' | 'LIVE' | 'ANYTIME';
    lengthFilter: 'ALL' | number;
    listColumn: 'unplayed' | 'played';

    // Actions
    setActiveTab: (tab: 'my' | 'create' | 'join') => void;
    setIsPlaying: (playing: boolean) => void;
    setJoinId: (id: string) => void;
    setPreviewParticipant: (p: ChallengeParticipant | null) => void;
    setPreviewMarathonLength: (l: number | null) => void;
    setPreviewMarathonGameIndex: (idx: number | null) => void;
    setPendingMarathonGameIndex: (idx: number | null) => void;
    launchMarathonGame: (payload: {
        challenge: Challenge;
        participation: ChallengeParticipant;
        gameIndex: number;
    }) => void;
    setTimeLeft: (t: number | null) => void;
    setActiveGameLength: (l: number | null) => void;
    setBackAction: (fn: (() => void) | null) => void;
    setMode: (mode: 'LIVE' | 'ANYTIME') => void;
    setLength: (length: number) => void;
    setMaxAttempts: (attempts: number) => void;
    setMaxTime: (time: number | null) => void;
    setInvitedIds: (ids: string[]) => void;
    toggleInvite: (id: string) => void;
    setSelectedChallenge: (c: Challenge | null) => void;
    setMyParticipation: (p: ChallengeParticipant | null) => void;
    setLastVisitedChallengeId: (id: string | null) => void;
    returnToHomeLobby: () => void;
    setSearchQuery: (q: string) => void;
    setStatusFilter: (f: 'ALL' | 'ACTIVE' | 'COMPLETED') => void;
    setModeFilter: (m: 'ALL' | 'LIVE' | 'ANYTIME') => void;
    setLengthFilter: (l: 'ALL' | number) => void;
    setListColumn: (col: 'unplayed' | 'played') => void;
    clearFilters: () => void;
    resetForm: () => void;
}

export const useChallengeStore = create<ChallengeState>((set) => ({
    // Initial State — always start at the Challenges Home Lobby
    activeTab: 'my',
    isPlaying: false,
    joinId: '',
    previewParticipant: null,
    previewMarathonLength: null,
    previewMarathonGameIndex: null,
    pendingMarathonGameIndex: null,
    timeLeft: null,
    activeGameLength: null,
    backAction: null,
    mode: 'ANYTIME',
    length: DEFAULT_WORD_LENGTH,
    maxAttempts: MAX_ATTEMPTS,
    maxTime: null,
    invitedIds: [],
    selectedChallenge: null,
    myParticipation: null,
    lastVisitedChallengeId: loadLastVisitedChallengeId(),
    searchQuery: '',
    statusFilter: 'ALL',
    modeFilter: 'ALL',
    lengthFilter: 'ALL',
    listColumn: 'unplayed',

    // Actions
    setActiveTab: (activeTab) => set({ activeTab }),
    setIsPlaying: (isPlaying) => set({ isPlaying }),
    setJoinId: (joinId) => set({ joinId }),
    setPreviewParticipant: (previewParticipant) => set({ previewParticipant }),
    setPreviewMarathonLength: (previewMarathonLength) => set({ previewMarathonLength }),
    setPreviewMarathonGameIndex: (previewMarathonGameIndex) => set({ previewMarathonGameIndex }),
    setPendingMarathonGameIndex: (pendingMarathonGameIndex) => set({ pendingMarathonGameIndex }),
    launchMarathonGame: ({ challenge, participation, gameIndex }) => {
        if (challenge?.id) {
            saveLastVisitedChallengeId(challenge.id);
        }
        set({
            selectedChallenge: challenge,
            myParticipation: participation,
            isPlaying: true,
            pendingMarathonGameIndex: gameIndex,
            lastVisitedChallengeId: challenge?.id ?? null,
            previewParticipant: null,
            previewMarathonGameIndex: null,
        });
    },
    setTimeLeft: (timeLeft) => set({ timeLeft }),
    setActiveGameLength: (activeGameLength) => set({ activeGameLength }),
    setBackAction: (fn) => set((state) => ({
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        backAction: typeof fn === 'function' ? (fn as any)(state.backAction) : fn
    })),
    setMode: (mode) => set({ mode, maxTime: mode === 'LIVE' ? 5 : null }),
    setLength: (length) => set({ length }),
    setMaxAttempts: (maxAttempts) => set({ maxAttempts }),
    setMaxTime: (maxTime) => set({ maxTime }),
    setInvitedIds: (invitedIds) => set({ invitedIds }),
    toggleInvite: (id) => set((state) => ({
        invitedIds: state.invitedIds.includes(id)
            ? state.invitedIds.filter(i => i !== id)
            : [...state.invitedIds, id]
    })),
    setSelectedChallenge: (selectedChallenge) => set((state) => {
        if (selectedChallenge?.id) {
            saveLastVisitedChallengeId(selectedChallenge.id);
            return { selectedChallenge, lastVisitedChallengeId: selectedChallenge.id };
        }
        return { selectedChallenge, lastVisitedChallengeId: state.lastVisitedChallengeId };
    }),
    setMyParticipation: (myParticipation) => set({ myParticipation }),
    setLastVisitedChallengeId: (lastVisitedChallengeId) => {
        saveLastVisitedChallengeId(lastVisitedChallengeId);
        set({ lastVisitedChallengeId });
    },
    returnToHomeLobby: () => set({
        selectedChallenge: null,
        myParticipation: null,
        isPlaying: false,
        previewParticipant: null,
        previewMarathonLength: null,
        previewMarathonGameIndex: null,
        pendingMarathonGameIndex: null,
        activeTab: 'my',
    }),
    setSearchQuery: (searchQuery) => set({ searchQuery }),
    setStatusFilter: (statusFilter) => set({ statusFilter }),
    setModeFilter: (modeFilter) => set({ modeFilter }),
    setLengthFilter: (lengthFilter) => set({ lengthFilter }),
    setListColumn: (listColumn) => set({ listColumn }),
    clearFilters: () => set({
        searchQuery: '',
        statusFilter: 'ALL',
        modeFilter: 'ALL',
        lengthFilter: 'ALL'
    }),
    resetForm: () => set({
        mode: 'ANYTIME',
        length: DEFAULT_WORD_LENGTH,
        maxAttempts: MAX_ATTEMPTS,
        maxTime: null,
        invitedIds: []
    })
}));
