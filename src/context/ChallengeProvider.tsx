/* eslint-disable @typescript-eslint/no-explicit-any */
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAvailableProfiles, useChallengeMutations, useMyChallenges, mapChallenge, useDiscoverChallenges, useBulkChallengeParticipants, CHALLENGE_DETAILS_SELECT } from '../hooks/queries/useChallengeQueries';
import { useChallenge, type Challenge } from '../hooks/useChallenge';
import { supabase } from '../lib/supabaseClient';
import { useChallengeStore } from '../store/useChallengeStore';
import { useApp } from './AppContext';
import { parseMarathonGames } from '../utils/marathon';
import { DEFAULT_WORD_LENGTH } from '../constants/game';
import { safeLocalStorage } from '../utils/storage';
import { saveChallengeView, loadChallengeView } from '../utils/challengeViewPersistence';
import { useAppStore } from '../store/useAppStore';
import { TOAST_DURATION } from '../constants/ui';
import { ChallengeFiltersProvider } from './ChallengeFiltersContext';
import { ChallengeContext, type ChallengeContextType } from './ChallengeContext';

const addRecentChallenge = (id: string) => {
    try {
        const stored = safeLocalStorage.getItem('wordle_recent_challenges');
        let ids: string[] = [];
        if (stored) {
            ids = JSON.parse(stored);
        }
        ids = ids.filter(i => i !== id);
        ids.unshift(id);
        if (ids.length > 20) {
            ids = ids.slice(0, 20);
        }
        safeLocalStorage.setItem('wordle_recent_challenges', JSON.stringify(ids));
    } catch (e) {
        console.error('Failed to add recent challenge', e);
    }
};

export const ChallengeProvider = ({ children, user, onChallengeCreated, initialChallengeId }: {
    children: ReactNode,
    user: any,
    onChallengeCreated?: (challenge: Challenge, invitedUsernames: string[], invitedIds: string[]) => void,
    initialChallengeId?: string | null
}) => {
    const { triggerToast, setChallengeUnreadCount } = useApp();
    const queryClient = useQueryClient();

    // Anonymous / Guest User Support
    const [anonUser, setAnonUser] = useState<any>(() => {
        const id = safeLocalStorage.getItem('wordle_anon_id');
        const username = safeLocalStorage.getItem('wordle_anon_username');
        if (id && username) {
            return { id, username, user_metadata: { full_name: username } };
        }
        return null;
    });

    const effectiveUser = useMemo(() => {
        if (user) return user;
        return anonUser;
    }, [user, anonUser]);

    // 1. Store State & Actions (Destructured for stability)
    const activeTab = useChallengeStore(s => s.activeTab);
    const setActiveTab = useChallengeStore(s => s.setActiveTab);
    const isPlaying = useChallengeStore(s => s.isPlaying);
    const setIsPlaying = useChallengeStore(s => s.setIsPlaying);
    const mode = useChallengeStore(s => s.mode);
    const setMode = useChallengeStore(s => s.setMode);
    const length = useChallengeStore(s => s.length);
    const setLength = useChallengeStore(s => s.setLength);
    const maxAttempts = useChallengeStore(s => s.maxAttempts);
    const setMaxAttempts = useChallengeStore(s => s.setMaxAttempts);
    const maxTime = useChallengeStore(s => s.maxTime);
    const setMaxTime = useChallengeStore(s => s.setMaxTime);
    const selectedChallenge = useChallengeStore(s => s.selectedChallenge);
    const setSelectedChallenge = useChallengeStore(s => s.setSelectedChallenge);
    const myParticipation = useChallengeStore(s => s.myParticipation);
    const setMyParticipation = useChallengeStore(s => s.setMyParticipation);
    const lastVisitedChallengeId = useChallengeStore(s => s.lastVisitedChallengeId);
    const setLastVisitedChallengeId = useChallengeStore(s => s.setLastVisitedChallengeId);
    const invitedIds = useChallengeStore(s => s.invitedIds);
    const setInvitedIds = useChallengeStore(s => s.setInvitedIds);
    const toggleInvite = useChallengeStore(s => s.toggleInvite);
    const listColumn = useChallengeStore(s => s.listColumn);
    const setListColumn = useChallengeStore(s => s.setListColumn);
    const resetForm = useChallengeStore(s => s.resetForm);
    const joinId = useChallengeStore(s => s.joinId);
    const setJoinId = useChallengeStore(s => s.setJoinId);
    const previewParticipant = useChallengeStore(s => s.previewParticipant);
    const setPreviewParticipant = useChallengeStore(s => s.setPreviewParticipant);
    const previewMarathonLength = useChallengeStore(s => s.previewMarathonLength);
    const setPreviewMarathonLength = useChallengeStore(s => s.setPreviewMarathonLength);
    const previewMarathonGameIndex = useChallengeStore(s => s.previewMarathonGameIndex);
    const setPreviewMarathonGameIndex = useChallengeStore(s => s.setPreviewMarathonGameIndex);
    const backAction = useChallengeStore(s => s.backAction);
    const setBackAction = useChallengeStore(s => s.setBackAction);
    const activeGameLength = useChallengeStore(s => s.activeGameLength);
    const [isEditingChallenge, setIsEditingChallenge] = useState(false);
    const [bootstrappingMessage, setBootstrappingMessage] = useState<string | null>(null);

    // Date/Time utilities
    const getLagosDate = useCallback(() => {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "Africa/Lagos",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }).format(new Date());
    }, []);

    const playDate = useMemo(() => getLagosDate(), [getLagosDate]);

    // 1. Server Data (TanStack Query)
    const myChallengesQuery = useMyChallenges(effectiveUser?.id);
    const { data: myChallengesData, isLoading: isChallengesLoading, refetch: refetchChallenges, isFetching: isChallengesFetching, error: myChallengesError, failureCount: myChallengesFailureCount } = myChallengesQuery;

    const discoverChallengesQuery = useDiscoverChallenges();
    const { data: discoverChallengesData, isLoading: isDiscoverLoading, isFetching: isDiscoverFetching, error: discoverChallengesError, failureCount: discoverChallengesFailureCount } = discoverChallengesQuery;

    // Parallel fetch for all participants in the visible challenges list
    const challengeIds = useMemo(() => {
        const myIds = myChallengesData?.map((item: any) => item.challenge_id) || [];
        const discoverIds = discoverChallengesData?.map((c: any) => c.id) || [];
        return Array.from(new Set([...myIds, ...discoverIds]));
    }, [myChallengesData, discoverChallengesData]);

    const participantsBulkQuery = useBulkChallengeParticipants(challengeIds);
    const { data: participantsMap, isFetching: isParticipantsBulkFetching, failureCount: participantsBulkFailureCount } = participantsBulkQuery;

    const { data: profilesData } = useAvailableProfiles(effectiveUser?.id);
    const {
        createChallenge: createMutation,
        submitResult: submitMutation,
        joinChallenge: joinMutation,
        startChallenge: startMutation,
        submitMarathonResult: marathonMutation,
        updateChallenge: updateMutation,
        deleteChallenge: deleteMutation
    } = useChallengeMutations();

    // 2. Legacy Hook (Keep for real-time logic only)
    const challengeApi = useChallenge(user);
    const { subscribeToParticipants, participants, loadingParticipants, participantsError, retryFetchParticipants } = challengeApi;

    const isRetrying = myChallengesFailureCount > 0 || discoverChallengesFailureCount > 0 || participantsBulkFailureCount > 0;

    const isBackgroundFetching =
        ((isChallengesFetching && !isChallengesLoading) ||
            (listColumn === 'unplayed' && isDiscoverFetching && !isDiscoverLoading) ||
            isParticipantsBulkFetching) && isRetrying;

    const error = (listColumn === 'unplayed' ? (discoverChallengesError || myChallengesError) : myChallengesError)
        ? ((listColumn === 'unplayed' ? (discoverChallengesError || myChallengesError) : myChallengesError) as any)?.message || "Failed to load challenges."
        : null;

    const channelRef = useRef<any>(null);
    const participantsCleanupRef = useRef<(() => void) | null>(null);
    const initialProcessed = useRef(false);

    // 3. Computed State (Merged with participants)
    const myChallenges = useMemo(() => {
        if (!myChallengesData) return [];
        if (!participantsMap) return myChallengesData;
        return myChallengesData.map((item: any) => ({
            ...item,
            challenge: {
                ...item.challenge,
                participants: participantsMap[item.challenge_id] || []
            }
        }));
    }, [myChallengesData, participantsMap]);

    const discoverChallenges = useMemo(() => {
        if (!discoverChallengesData) return [];
        if (!participantsMap) return discoverChallengesData;
        return discoverChallengesData.map((c: any) => ({
            ...c,
            participants: participantsMap[c.id] || []
        }));
    }, [discoverChallengesData, participantsMap]);

    const availableProfiles = useMemo(() => profilesData || [], [profilesData]);

    const myChallengesRef = useRef(myChallenges);
    const effectiveUserRef = useRef(effectiveUser);
    const userRef = useRef(user);

    useEffect(() => {
        myChallengesRef.current = myChallenges;
    }, [myChallenges]);

    useEffect(() => {
        effectiveUserRef.current = effectiveUser;
    }, [effectiveUser]);

    useEffect(() => {
        userRef.current = user;
    }, [user]);

    const openChallenges = useMemo(() => {
        if (!effectiveUser) return discoverChallenges;
        return discoverChallenges.filter((challenge: any) => {
            const isCreator = challenge.creator_id === effectiveUser.id;
            const isParticipant = challenge.participants?.some(
                (p: any) => p.user_id === effectiveUser.id || p.guest_id === effectiveUser.id
            );
            return !isCreator && !isParticipant;
        });
    }, [discoverChallenges, effectiveUser]);

    const openChallengeItems = useMemo(() => {
        return openChallenges.map((c: any) => ({
            id: `open-${c.id}`,
            challenge_id: c.id,
            challenge: c,
            status: 'open',
            score: 0,
            attempts: 0,
            guesses: []
        }));
    }, [openChallenges]);

    const dailyMarathonChallenges = useMemo(() => {
        // Find all in openChallenges
        const openDailies = discoverChallenges.filter((c: any) => c.is_bot_marathon).map((c: any) => ({
            id: `open-${c.id}`,
            challenge_id: c.id,
            challenge: c,
            status: 'open',
            score: 0,
            attempts: 0,
            guesses: []
        }));

        // Find in myChallenges (pending status, not expired)
        const pendingDailies = myChallenges.filter((item: any) => item.challenge?.is_bot_marathon && item.status === 'pending' && new Date(item.challenge?.expires_at) > new Date());

        const combined = [...openDailies, ...pendingDailies];

        // Remove duplicates if same challenge is in both
        const unique = combined.reduce((acc: any[], curr: any) => {
            const id = curr.challenge_id || curr.challenge?.id;
            if (!acc.find(item => (item.challenge_id || item.challenge?.id) === id)) {
                acc.push(curr);
            }
            return acc;
        }, []);

        // Sort by earliest to expire, filter expired, up to 2
        return unique.sort((a, b) => {
            const dateA = new Date(a.challenge?.expires_at).getTime();
            const dateB = new Date(b.challenge?.expires_at).getTime();
            return dateA - dateB;
        }).filter((c: any) => new Date(c.challenge?.expires_at) > new Date())
            .slice(0, 2);
    }, [discoverChallenges, myChallenges]);

    const unplayedCount = useMemo(() =>
        myChallenges.filter((c: any) => {
            const isBotMarathon = c.challenge?.is_bot_marathon;
            if (isBotMarathon && c.status === 'pending') return false;
            return (c.status === 'pending' || c.status === 'playing') && new Date(c.challenge.expires_at) > new Date();
        }).length,
        [myChallenges]
    );

    useEffect(() => {
        setChallengeUnreadCount(unplayedCount);
    }, [unplayedCount, setChallengeUnreadCount]);

    // 4. Action Wrappers
    const cleanupSubscription = useCallback(() => {
        // Call the participants cleanup function if it exists
        if (participantsCleanupRef.current) {
            participantsCleanupRef.current();
            participantsCleanupRef.current = null;
        }
        if (channelRef.current) {
            supabase.removeChannel(channelRef.current);
            channelRef.current = null;
        }
    }, []);

    useEffect(() => cleanupSubscription, [cleanupSubscription]);

    // Real-time user challenges list sync
    useEffect(() => {
        const userId = effectiveUser?.id;
        if (!userId) return;

        const channelName = `user_challenges_realtime_${userId}`;
        const existingChannel = supabase
            .getChannels()
            .find((c) => (c as any).topic === `realtime:${channelName}`);
        if (existingChannel) {
            supabase.removeChannel(existingChannel);
        }

        // Optimize performance by filtering at the database level.
        // Since we want to match user_id or guest_id, we register two separate postgres_changes filters on the same channel.
        const channel = supabase
            .channel(channelName)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'challenge_participants',
                    filter: `user_id=eq.${userId}`,
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: ['my-challenges', userId] });
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'challenge_participants',
                    filter: `guest_id=eq.${userId}`,
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: ['my-challenges', userId] });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [effectiveUser?.id, queryClient]);

    const normalizeParticipation = useCallback((p: any, challenge: any) => {
        if (!p || !challenge) return p;
        if (p.status === 'host') return p;
        // Marathon mode uses per-word timers, bypass global LIVE timeout
        if (challenge.word_length === 1) return p;

        if (challenge.mode !== 'LIVE' || !challenge.max_time || p.status !== 'playing' || !p.started_at) return p;

        const start = new Date(p.started_at).getTime();
        const now = Date.now();
        const limitMs = (challenge.max_time * 60 * 1000) + (2 * 60 * 1000); // 2 min buffer

        if (now - start > limitMs) {
            return { ...p, status: 'timed_out' as const };
        }
        return p;
    }, []);

    const discoverChallengesRef = useRef(discoverChallenges);
    useEffect(() => {
        discoverChallengesRef.current = discoverChallenges;
    }, [discoverChallenges]);

    const handleViewChallenge = useCallback(async (id: string | null | undefined) => {
        if (!id || id === "null" || id === "undefined") {
            return;
        }

        // 1. Check all local caches for immediate 0ms display (zero loading screen)
        const localMatch = myChallengesRef.current.find((item: any) => item.challenge_id === id || item.challenge?.id === id);
        const discoverMatch = discoverChallengesRef.current.find((c: any) => c.id === id);
        const currentSelected = useChallengeStore.getState().selectedChallenge;
        const currentMyPart = useChallengeStore.getState().myParticipation;

        let cachedChallenge: any =
            localMatch?.challenge ||
            discoverMatch ||
            (currentSelected?.id === id ? currentSelected : null);

        if (!cachedChallenge) {
            try {
                const rawCached = safeLocalStorage.getItem(`wordle_challenge_cache_${id}`);
                if (rawCached) {
                    cachedChallenge = JSON.parse(rawCached);
                }
            } catch {
                // Ignore parse error
            }
        }

        if (cachedChallenge) {
            const populatedChallenge = { ...cachedChallenge };
            populatedChallenge.participants =
                populatedChallenge.participants?.map((p: any) =>
                    normalizeParticipation(p, populatedChallenge),
                ) || [];

            setSelectedChallenge(populatedChallenge);
            let cachedParticipation: any = null;
            const isSyntheticLocal = localMatch?.id?.startsWith?.("host-") || localMatch?.id?.startsWith?.("viewed-");
            if (localMatch && !isSyntheticLocal) {
                cachedParticipation = localMatch;
            } else if (currentSelected?.id === id && currentMyPart) {
                cachedParticipation = currentMyPart;
            } else {
                try {
                    const rawPartCache = safeLocalStorage.getItem(`wordle_challenge_part_cache_${id}`);
                    if (rawPartCache) {
                        const parsedPart = JSON.parse(rawPartCache);
                        const activeUid = effectiveUserRef.current?.id;
                        if (
                            parsedPart &&
                            (!activeUid || parsedPart.user_id === activeUid || parsedPart.guest_id === activeUid)
                        ) {
                            cachedParticipation = parsedPart;
                        }
                    }
                } catch {
                    // Ignore parse error
                }
                if (!cachedParticipation && effectiveUserRef.current?.id) {
                    const uid = effectiveUserRef.current.id;
                    cachedParticipation = populatedChallenge.participants.find(
                        (p: any) => p.user_id === uid || p.guest_id === uid,
                    ) || null;
                }
            }
            if (cachedParticipation) {
                setMyParticipation(normalizeParticipation(cachedParticipation, populatedChallenge));
            } else {
                setMyParticipation(null);
            }
            setActiveTab('join');

            // Immediately seed participants into ChallengeLobby so there is zero participant skeleton
            cleanupSubscription();
            const earlyCleanup = subscribeToParticipants(
                populatedChallenge.id,
                populatedChallenge.participants,
            );
            participantsCleanupRef.current = earlyCleanup;
        } else {
            setBootstrappingMessage("Entering lobby...");
            setSelectedChallenge(null);
            setMyParticipation(null);
        }

        // 2. Silent Background Refresh / Fetch Detailed Data
        try {
            const challengePromise = queryClient.fetchQuery({
                queryKey: ['challenge', id],
                queryFn: async () => {
                    const { data, error } = await supabase
                        .from('challenges')
                        .select(CHALLENGE_DETAILS_SELECT)
                        .eq('id', id)
                        .maybeSingle();

                    if (error) throw error;
                    if (data) {
                        const c = mapChallenge(data) as any;
                        return c as Challenge;
                    }
                    return null;
                }
            });

            let challenge = cachedChallenge;

            // Run challenge fetch and my-challenges refetch in parallel
            const [fetchedChallenge] = await Promise.all([
                challenge ? challengePromise.catch(() => challenge) : challengePromise,
                queryClient.refetchQueries({ queryKey: ['my-challenges'] })
            ]);

            if (fetchedChallenge) {
                challenge = {
                    ...cachedChallenge,
                    ...fetchedChallenge,
                    participants:
                        fetchedChallenge.participants?.length
                            ? fetchedChallenge.participants
                            : cachedChallenge?.participants || [],
                };
            }

            if (challenge) {
                try {
                    safeLocalStorage.setItem(
                        `wordle_challenge_cache_${challenge.id}`,
                        JSON.stringify(challenge),
                    );
                } catch {
                    // Ignore storage error
                }

                const isExpired = new Date(challenge.expires_at) < new Date();
                if (isExpired && !cachedChallenge) {
                    triggerToast("This challenge has expired. Viewing results.", TOAST_DURATION.LONG);
                }

                // Add to recent challenges in localStorage
                addRecentChallenge(challenge.id);

                setSelectedChallenge(challenge);
                setActiveTab('join');

                // Initialize form state with challenge data
                if (challenge.mode) setMode(challenge.mode as any);
                if (challenge.word_length) setLength(challenge.word_length);
                if (challenge.max_attempts) setMaxAttempts(challenge.max_attempts);
                if (challenge.max_time) setMaxTime(challenge.max_time);

                const currentUser = effectiveUserRef.current;
                // If user is authenticated or has guest ID, load/join participation
                if (currentUser) {
                    const isCreatorOfCustom = challenge.creator_id === currentUser.id && challenge.is_custom_word;
                    if (!isCreatorOfCustom) {
                        const participationPromise = !isExpired
                            ? joinMutation.mutateAsync({ challengeId: challenge.id, userId: currentUser.id, isGuest: !userRef.current })
                            : Promise.resolve(localMatch || null);

                        // Synthetic "host" or "viewed" entries have no real
                        // participation data (no marathon_progress, guesses, etc.).
                        // Skip them so we fetch the real record instead.
                        const isSynthetic = localMatch?.id?.startsWith?.("host-") || localMatch?.id?.startsWith?.("viewed-");
                        let participation = isSynthetic ? null : localMatch;
                        if (!participation && !isExpired) {
                            participation = await participationPromise;
                        } else if (isExpired) {
                            participation = challenge.participants?.find((p: any) => p.user_id === currentUser.id || p.guest_id === currentUser.id) || null;
                        }

                        // Override with fresh data from refetched my-challenges if available
                        const freshData = queryClient.getQueryData(['my-challenges', currentUser.id]) as any[];
                        if (freshData) {
                            const freshMatch = freshData.find(
                                (item: any) => item.challenge_id === id || item.challenge?.id === id
                            );
                            if (freshMatch && freshMatch.marathon_progress?.length >= (participation?.marathon_progress?.length || 0)) {
                                participation = freshMatch;
                                myChallengesRef.current = freshData;
                            }
                        }

                        const normalizedPart = normalizeParticipation(participation, challenge);
                        setMyParticipation(normalizedPart);
                        try {
                            if (normalizedPart) {
                                safeLocalStorage.setItem(
                                    `wordle_challenge_part_cache_${challenge.id}`,
                                    JSON.stringify(normalizedPart),
                                );
                            } else {
                                safeLocalStorage.removeItem(`wordle_challenge_part_cache_${challenge.id}`);
                            }
                        } catch {
                            // Ignore storage error
                        }
                    } else {
                        setMyParticipation(null);
                    }
                } else {
                    setMyParticipation(null);
                }

                // Ensure participants subscription is active
                if (!participantsCleanupRef.current) {
                    const cleanup = subscribeToParticipants(
                        challenge.id,
                        challenge.participants,
                    );
                    participantsCleanupRef.current = cleanup;
                }
                // Keep channelRef for backward compatibility (used elsewhere)
                const existingChannels = supabase.getChannels().filter(
                    (c) => (c as any).topic === `realtime:challenge_participants_${challenge.id}` ||
                        (c as any).topic === `realtime:challenge_participants_marathon_${challenge.id}`
                );
                channelRef.current = existingChannels[0] || null;
            } else if (!cachedChallenge) {
                setSelectedChallenge(null);
                setMyParticipation(null);
                triggerToast("Challenge not found.", TOAST_DURATION.LONG);
            }
        } catch (err: any) {
            console.error("Error viewing challenge:", err);
            if (!cachedChallenge) {
                triggerToast(err?.message || "Failed to load challenge details.", TOAST_DURATION.LONG);
                setSelectedChallenge(null);
                setMyParticipation(null);
            }
        } finally {
            setBootstrappingMessage(null);
        }
    }, [effectiveUser, subscribeToParticipants, normalizeParticipation, triggerToast, queryClient, joinMutation, setSelectedChallenge, setMyParticipation, setActiveTab, setMode, setLength, setMaxAttempts, setMaxTime, cleanupSubscription]);

    const joinSelectedChallenge = useCallback(async () => {
        if (!selectedChallenge || !effectiveUser) return;
        const isExpired = new Date(selectedChallenge.expires_at) < new Date();
        if (isExpired) return;
        try {
            const isCreatorOfCustom = selectedChallenge.creator_id === effectiveUser.id && selectedChallenge.is_custom_word;
            if (isCreatorOfCustom) {
                setMyParticipation(null);
                return;
            }

            const participation = await joinMutation.mutateAsync({
                challengeId: selectedChallenge.id,
                userId: effectiveUser.id,
                isGuest: !user
            });
            const normalizedPart = normalizeParticipation(participation, selectedChallenge);
            setMyParticipation(normalizedPart);
            if (normalizedPart) {
                try {
                    safeLocalStorage.setItem(
                        `wordle_challenge_part_cache_${selectedChallenge.id}`,
                        JSON.stringify(normalizedPart),
                    );
                } catch {
                    // Ignore storage error
                }
            }
        } catch (err: any) {
            console.error("Failed to join challenge:", err);
            triggerToast(err?.message || "Failed to join challenge.", TOAST_DURATION.LONG);
        }
    }, [selectedChallenge, effectiveUser, joinMutation, normalizeParticipation, triggerToast, setMyParticipation, user]);

    const registerAnonymousUser = useCallback(async (nickname: string) => {
        let anonId = safeLocalStorage.getItem('wordle_anon_id');
        if (!anonId) {
            anonId = crypto.randomUUID();
            safeLocalStorage.setItem('wordle_anon_id', anonId);
        }
        safeLocalStorage.setItem('wordle_anon_username', nickname);

        // Insert/update guest profile in database
        const { error } = await supabase.from('guest_profiles').upsert({
            id: anonId,
            username: nickname,
            avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${anonId}`
        });

        if (error) {
            console.error("Error creating guest profile:", error);
            triggerToast("Failed to create guest profile. Please try again.", TOAST_DURATION.LONG);
            return null;
        }

        const newUser = { id: anonId, username: nickname, user_metadata: { full_name: nickname } };
        setAnonUser(newUser);
        return newUser;
    }, [triggerToast]);

    // Auto-join when selectedChallenge is active and effectiveUser becomes available
    useEffect(() => {
        if (selectedChallenge && effectiveUser && !myParticipation && !joinMutation.isPending && !loadingParticipants) {
            const isCreatorOfCustom = selectedChallenge.creator_id === effectiveUser.id && selectedChallenge.is_custom_word;
            const isExpired = new Date(selectedChallenge.expires_at) < new Date();
            if (!isCreatorOfCustom) {
                // Use the participants array from context (which is synced via subscribeToParticipants)
                const alreadyParticipant = participants.find((p: any) => p.user_id === effectiveUser.id || p.guest_id === effectiveUser.id);
                if (alreadyParticipant) {
                    setMyParticipation(normalizeParticipation(alreadyParticipant, selectedChallenge));
                } else if (!isExpired) {
                    joinSelectedChallenge();
                }
            }
        }
    }, [selectedChallenge, effectiveUser, myParticipation, joinSelectedChallenge, normalizeParticipation, joinMutation.isPending, setMyParticipation, participants, loadingParticipants]);

    // Reset open challenge selection on unmount so returning always lands on the Challenges Home Lobby
    useEffect(() => {
        return () => {
            setSelectedChallenge(null);
            setMyParticipation(null);
            setIsPlaying(false);
            setPreviewParticipant(null);
            setPreviewMarathonLength(null);
            setPreviewMarathonGameIndex(null);
        };
    }, [setSelectedChallenge, setMyParticipation, setIsPlaying, setPreviewParticipant, setPreviewMarathonLength, setPreviewMarathonGameIndex]);

    const handleCreate = useCallback(async (customParams?: any, viewAfterCreate = true) => {
        if (!effectiveUser) return;
        setBootstrappingMessage("Creating challenge...");
        try {
            const isBotMarathon = !!customParams?.is_bot_marathon || !!customParams?.isBotMarathon;
            const creatorId = isBotMarathon ? '00000000-0000-0000-0000-000000000b0b' : effectiveUser.id;

            const challenge = await createMutation.mutateAsync({
                creatorId: creatorId,
                mode: mode,
                length: length,
                max_attempts: maxAttempts,
                maxTime: mode === 'LIVE' ? maxTime : null,
                invitedIds: invitedIds,
                ...customParams
            });

            if (challenge) {
                const invitedUsernames = availableProfiles
                    .filter(p => invitedIds.includes(p.id))
                    .map(p => p.username);

                if (onChallengeCreated) onChallengeCreated(challenge, invitedUsernames, invitedIds);

                resetForm();

                if (viewAfterCreate) {
                    await handleViewChallenge(challenge.id);
                } else {
                    await refetchChallenges();
                }
            }
        } catch (err: any) {
            console.error("Failed to create challenge:", err);
            triggerToast(err?.message || "Failed to create challenge.", TOAST_DURATION.LONG);
        } finally {
            setBootstrappingMessage(null);
        }
    }, [mode, length, maxAttempts, maxTime, invitedIds, effectiveUser, createMutation, availableProfiles, onChallengeCreated, resetForm, handleViewChallenge, triggerToast, refetchChallenges]);

    const handleEdit = useCallback(async (challengeId: string, params: any) => {
        try {
            await updateMutation.mutateAsync({
                challengeId,
                params: {
                    ...params,
                    max_attempts: maxAttempts
                }
            });
            triggerToast("Challenge updated successfully!", TOAST_DURATION.DEFAULT);
            setIsEditingChallenge(false);
        } catch (err: any) {
            console.error("Failed to update challenge:", err);
            triggerToast(err?.message || "Failed to update challenge.", TOAST_DURATION.LONG);
            throw err;
        }
    }, [updateMutation, triggerToast, maxAttempts]);

    const handleDelete = useCallback(async (challengeId: string) => {
        try {
            await deleteMutation.mutateAsync(challengeId);
            setSelectedChallenge(null);
            if (useChallengeStore.getState().lastVisitedChallengeId === challengeId) {
                setLastVisitedChallengeId(null);
            }
            try {
                safeLocalStorage.removeItem(`wordle_challenge_cache_${challengeId}`);
                safeLocalStorage.removeItem(`wordle_challenge_part_cache_${challengeId}`);
            } catch {
                // Ignore storage error
            }
            triggerToast("Challenge deleted successfully.", TOAST_DURATION.DEFAULT);
        } catch (err: any) {
            console.error("Failed to delete challenge:", err);
            triggerToast(err?.message || "Failed to delete challenge.", TOAST_DURATION.LONG);
            throw err;
        }
    }, [deleteMutation, setSelectedChallenge, setLastVisitedChallengeId, triggerToast]);

    const handleStartGame = useCallback(async () => {
        if (!selectedChallenge || !myParticipation) return;
        setBootstrappingMessage("Starting challenge...");
        try {
            if (myParticipation.status === 'pending') {
                await startMutation.mutateAsync(myParticipation.id);
            }
            setIsPlaying(true);
        } catch (err: any) {
            console.error("Failed to start challenge game:", err);
            triggerToast(err?.message || "Failed to start challenge.", TOAST_DURATION.LONG);
        } finally {
            setBootstrappingMessage(null);
        }
    }, [selectedChallenge, myParticipation, startMutation, setIsPlaying, triggerToast]);

    const submitResult = useCallback(async (result: any, wordLength?: number, gameIndex?: number) => {
        if (!myParticipation) return false;

        const isMarathon = selectedChallenge?.word_length === 1;
        const isBotMarathon = selectedChallenge?.is_bot_marathon;

        try {
            if (isMarathon && (wordLength || gameIndex !== undefined)) {
                const isWordFinished = result.status !== 'playing';
                const games = parseMarathonGames(selectedChallenge?.target_word, selectedChallenge?.salt);
                const resolvedGameIndex = gameIndex !== undefined ? gameIndex : (wordLength ? games.findIndex(g => g.wordLength === wordLength) : 0);

                // 1. Always update the specific word progress
                const marathonPromise = marathonMutation.mutateAsync({
                    participationId: myParticipation.id,
                    challengeId: selectedChallenge!.id,
                    gameIndex: resolvedGameIndex,
                    wordLength: wordLength || games[resolvedGameIndex]?.wordLength || DEFAULT_WORD_LENGTH,
                    result,
                    playDate: isBotMarathon ? playDate : undefined
                });

                // If not finishing the word, we can just wait for the marathon update
                if (!isWordFinished) {
                    const success = await marathonPromise;
                    if (!success) return false;

                    // Update local state for immediate UI feedback without full re-fetch
                    const currentMarathon = myParticipation.marathon_progress || [];
                    const updatedMarathon = [...currentMarathon];
                    const idx = updatedMarathon.findIndex(p => p.game_index === resolvedGameIndex || (p.game_index === undefined && p.word_length === wordLength));
                    if (idx > -1) updatedMarathon[idx] = { ...updatedMarathon[idx], game_index: resolvedGameIndex, ...result };
                    else updatedMarathon.push({ game_index: resolvedGameIndex, word_length: wordLength || DEFAULT_WORD_LENGTH, ...result } as any);

                    const updatedPart = { ...myParticipation, marathon_progress: updatedMarathon };
                    setMyParticipation(updatedPart);
                    if (selectedChallenge?.id) {
                        try {
                            safeLocalStorage.setItem(
                                `wordle_challenge_part_cache_${selectedChallenge.id}`,
                                JSON.stringify(updatedPart),
                            );
                        } catch {
                            // Ignore storage error
                        }
                    }
                    return true;
                }

                // 2. Word finished: Calculate aggregates and update main participation
                const currentMarathon = myParticipation.marathon_progress || [];
                const updatedMarathon = [...currentMarathon];
                const idx = updatedMarathon.findIndex(p => p.game_index === resolvedGameIndex || (p.game_index === undefined && p.word_length === wordLength));

                if (idx > -1) {
                    updatedMarathon[idx] = { ...updatedMarathon[idx], game_index: resolvedGameIndex, ...result };
                } else {
                    updatedMarathon.push({ game_index: resolvedGameIndex, word_length: wordLength || DEFAULT_WORD_LENGTH, ...result } as any);
                }

                let totalScore = 0;
                let totalAttempts = 0;
                let totalTimeTaken = 0;
                let completedCount = 0;

                games.forEach(g => {
                    const prog = updatedMarathon.find(p => p.game_index === g.gameIndex || (p.game_index === undefined && p.word_length === g.wordLength));
                    if (prog) {
                        totalAttempts += prog.attempts || 0;
                        totalTimeTaken += prog.time_taken || 0;
                        if (prog.status === 'completed' || prog.status === 'timed_out') {
                            totalScore += prog.score || 0;
                            completedCount++;
                        }
                    }
                });

                const allCompleted = completedCount === games.length;
                const finalUpdateData = {
                    score: totalScore,
                    attempts: totalAttempts,
                    time_taken: totalTimeTaken,
                    status: (allCompleted ? 'completed' : 'playing') as 'completed' | 'playing',
                    hints_used: updatedMarathon.some(p => p.hints_used)
                };

                // Run both updates in parallel for better performance
                const [mSuccess, sSuccess] = await Promise.all([
                    marathonPromise,
                    submitMutation.mutateAsync({ participationId: myParticipation.id, result: finalUpdateData })
                ]);

                if (mSuccess && sSuccess) {
                    const updatedPart = {
                        ...myParticipation,
                        ...finalUpdateData,
                        marathon_progress: updatedMarathon
                    };
                    setMyParticipation(updatedPart);
                    if (selectedChallenge?.id) {
                        try {
                            safeLocalStorage.setItem(
                                `wordle_challenge_part_cache_${selectedChallenge.id}`,
                                JSON.stringify(updatedPart),
                            );
                        } catch {
                            // Ignore storage error
                        }
                    }
                    return true;
                }
                return false;
            } else {
                // Regular Challenge Mode
                const success = await submitMutation.mutateAsync({ participationId: myParticipation.id, result });
                if (success) {
                    const updatedPart = myParticipation ? { ...myParticipation, ...result } : null;
                    setMyParticipation(updatedPart);
                    if (selectedChallenge?.id && updatedPart) {
                        try {
                            safeLocalStorage.setItem(
                                `wordle_challenge_part_cache_${selectedChallenge.id}`,
                                JSON.stringify(updatedPart),
                            );
                        } catch {
                            // Ignore storage error
                        }
                    }
                }
                return success;
            }
        } catch (err: any) {
            console.error("Failed to submit challenge result:", err);
            return false;
        }
    }, [myParticipation, selectedChallenge, marathonMutation, submitMutation, setMyParticipation]);

    // Initial Load Logic: open explicit deep links; otherwise always land on the main Challenges Home Lobby
    useEffect(() => {
        if (initialProcessed.current) return;
        initialProcessed.current = true;

        if (initialChallengeId && initialChallengeId !== "null" && initialChallengeId !== "undefined") {
            handleViewChallenge(initialChallengeId).then(() => {
                // Clear the URL parameter after successful load to keep the URL clean
                const url = new URL(window.location.href);
                if (url.searchParams.has('challenge')) {
                    url.searchParams.delete('challenge');
                    window.history.replaceState({}, '', url.pathname + url.search);
                }
            });
        } else {
            setSelectedChallenge(null);
            setMyParticipation(null);
            setActiveTab('my');
        }
    }, [initialChallengeId, handleViewChallenge, setSelectedChallenge, setMyParticipation, setActiveTab]);

    // Refresh challenge, participants, and user status when finishing/exiting gameplay
    const wasPlayingRef = useRef(isPlaying);
    useEffect(() => {
        if (wasPlayingRef.current && !isPlaying && selectedChallenge) {
            queryClient.invalidateQueries({ queryKey: ['challenge', selectedChallenge.id] });
            queryClient.invalidateQueries({ queryKey: ['my-challenges'] });
            retryFetchParticipants();
        }
        wasPlayingRef.current = isPlaying;
    }, [isPlaying, selectedChallenge, queryClient, retryFetchParticipants]);

    const hasSetDefaultTab = useRef(false);

    // Dynamic Default View Priority Auto-Selection on Open
    useEffect(() => {
        if (isChallengesLoading || hasSetDefaultTab.current) return;
        if (myChallengesData) {
            hasSetDefaultTab.current = true;

            const activeChallenges = myChallengesData.filter((item: any) => {
                const isExpired = new Date(item.challenge?.expires_at) < new Date();
                const isCompleted = item.status === 'completed' || item.status === 'timed_out' || item.status === 'declined';
                return !isExpired && !isCompleted && item.status !== 'viewed';
            });

            const isAnyUnplayed = activeChallenges.length > 0 || openChallenges.length > 0;
            setListColumn(isAnyUnplayed ? 'unplayed' : 'played');
        }
    }, [isChallengesLoading, myChallengesData, openChallenges.length, setListColumn]);

    // Restore saved list-level filters/column when opening the Challenge modal (never auto-open a specific challenge)
    const hasRestoredView = useRef(false);

    useEffect(() => {
        if (isChallengesLoading || hasRestoredView.current) return;
        const remember = useAppStore.getState().preferences.rememberLastView;
        if (!remember) return;

        if (!initialChallengeId || initialChallengeId === "null" || initialChallengeId === "undefined") {
            const saved = loadChallengeView();
            if (saved) {
                hasRestoredView.current = true;
                const migratedColumn = ({ active: 'unplayed', open: 'unplayed', expired: 'played', played: 'played' } as Record<string, 'unplayed' | 'played'>)[saved.listColumn] || 'unplayed';
                setListColumn(migratedColumn);
                const store = useChallengeStore.getState();
                store.setSearchQuery(saved.searchQuery || '');
                store.setStatusFilter(saved.statusFilter || 'ALL');
                store.setModeFilter(saved.modeFilter || 'ALL');
                store.setLengthFilter(saved.lengthFilter !== undefined ? saved.lengthFilter : 'ALL');
                setActiveTab('my');
            }
        }
    }, [isChallengesLoading, initialChallengeId, setListColumn, setActiveTab]);

    // Persist list-level view state when rememberLastView is enabled (always as 'list', never auto-reopening a challenge)
    const lastSavedViewRef = useRef<string | null>(null);
    const saveViewTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        const remember = useAppStore.getState().preferences.rememberLastView;
        if (!remember) return;

        const storeState = useChallengeStore.getState();
        const view = {
            type: 'list' as const,
            challengeId: null,
            listColumn,
            marathonGameIndex: null,
            previewParticipantId: null,
            previewMarathonGameIndex: null,
            searchQuery: storeState.searchQuery,
            statusFilter: storeState.statusFilter,
            modeFilter: storeState.modeFilter,
            lengthFilter: storeState.lengthFilter,
            activeTab: 'my' as const,
        };

        const serialized = JSON.stringify(view);
        if (serialized === lastSavedViewRef.current) return;
        lastSavedViewRef.current = serialized;

        if (saveViewTimerRef.current) clearTimeout(saveViewTimerRef.current);
        saveViewTimerRef.current = setTimeout(() => {
            saveChallengeView(view);
        }, 500);

        return () => {
            if (saveViewTimerRef.current) clearTimeout(saveViewTimerRef.current);
        };
    }, [listColumn]);

    // Context Value (Bridge)
    const contextValue: ChallengeContextType = useMemo(() => ({
        activeTab,
        setActiveTab,
        isPlaying,
        setIsPlaying,
        mode,
        setMode,
        length,
        setLength,
        maxAttempts,
        setMaxAttempts,
        maxTime,
        setMaxTime,
        selectedChallenge,
        setSelectedChallenge,
        myParticipation,
        setMyParticipation,
        lastVisitedChallengeId,
        setLastVisitedChallengeId,
        participants,
        myChallenges,
        availableProfiles,
        invitedIds,
        setInvitedIds,
        handleViewChallenge,
        handleCreate,
        handleEdit,
        handleDelete,
        handleStartGame,
        toggleInvite,
        copyLink: (c: Challenge) => {
            const url = `${window.location.origin}${window.location.pathname}?challenge=${c.id}`;
            const text = `Hey! I challenge you to a ${c.word_length === 1 ? 'Marathon' : c.word_length + '-letter'} match (${c.mode} mode)! 🏆\n\nJoin here: ${url}`;
            navigator.clipboard.writeText(text);
            triggerToast('Challenge link copied to clipboard!', TOAST_DURATION.SHORT);
        },
        shareLink: async (c: Challenge) => {
            const url = `${window.location.origin}${window.location.pathname}?challenge=${c.id}`;
            const title = `Variant Challenge`;
            const text = `Hey! I challenge you to a ${c.word_length === 1 ? 'Marathon' : c.word_length + '-letter'} match (${c.mode} mode)! 🏆`;
            if (navigator.share) {
                try {
                    await navigator.share({
                        title,
                        text,
                        url
                    });
                } catch (err: any) {
                    if (err.name !== 'AbortError') {
                        console.error('Error sharing:', err);
                        navigator.clipboard.writeText(`${text}\n\nJoin here: ${url}`);
                        triggerToast('Copied to clipboard instead!', TOAST_DURATION.SHORT);
                    }
                }
            } else {
                navigator.clipboard.writeText(`${text}\n\nJoin here: ${url}`);
                triggerToast('Copied to clipboard!', TOAST_DURATION.SHORT);
            }
        },
        loadMyChallenges: async () => { await refetchChallenges(); },
        submitResult,
        listColumn,
        setListColumn,
        loading: isChallengesLoading || (listColumn === 'unplayed' && isDiscoverLoading) || createMutation.isPending || submitMutation.isPending || joinMutation.isPending || startMutation.isPending || marathonMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
        isBackgroundFetching,
        error,
        joinId,
        setJoinId,
        previewParticipant,
        setPreviewParticipant,
        previewMarathonLength,
        setPreviewMarathonLength,
        previewMarathonGameIndex,
        setPreviewMarathonGameIndex,
        backAction,
        setBackAction,
        activeGameLength,
        registerAnonymousUser,
        effectiveUser,
        isEditingChallenge,
        setIsEditingChallenge,
        loadingParticipants,
        participantsError,
        retryFetchParticipants,
        dailyMarathonChallenges,
        bootstrappingMessage,
        setBootstrappingMessage,
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }), [activeTab, setActiveTab, isPlaying, setIsPlaying, mode, setMode, length, setLength, maxTime, setMaxTime, selectedChallenge, setSelectedChallenge, myParticipation, setMyParticipation, lastVisitedChallengeId, setLastVisitedChallengeId, participants, myChallenges, availableProfiles, invitedIds, setInvitedIds, handleViewChallenge, handleCreate, handleEdit, handleDelete, handleStartGame, toggleInvite, triggerToast, refetchChallenges, submitResult, isChallengesLoading, isDiscoverLoading, createMutation.isPending, submitMutation.isPending, joinMutation.isPending, startMutation.isPending, marathonMutation.isPending, updateMutation.isPending, deleteMutation.isPending, joinId, setJoinId, previewParticipant, setPreviewParticipant, previewMarathonLength, setPreviewMarathonLength, previewMarathonGameIndex, setPreviewMarathonGameIndex, backAction, setBackAction, activeGameLength, registerAnonymousUser, effectiveUser, isEditingChallenge, setIsEditingChallenge, loadingParticipants, participantsError, retryFetchParticipants, isBackgroundFetching, dailyMarathonChallenges, initialChallengeId, bootstrappingMessage]);

    return (
        <ChallengeContext.Provider value={contextValue}>
            <ChallengeFiltersProvider
                myChallenges={myChallenges}
                openChallengeItems={openChallengeItems}
                effectiveUserId={effectiveUser?.id}
            >
                {children}
            </ChallengeFiltersProvider>
        </ChallengeContext.Provider>
    );
};
