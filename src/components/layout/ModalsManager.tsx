/* eslint-disable @typescript-eslint/no-explicit-any */
import { Suspense, useEffect } from 'react';
import type { AppUser, GuessResult } from '../../types/game';
import { safeLazy } from '../../utils/safeLazy';
import { TIMEOUT } from '../../constants/game';

const ChallengeModal = safeLazy(() => import('../ChallengeModal').then(m => ({ default: m.ChallengeModal })));
const InfoModal = safeLazy(() => import('../InfoModal').then(m => ({ default: m.InfoModal })));
const SettingsModal = safeLazy(() => import('../SettingsModal').then(m => ({ default: m.SettingsModal })));
const StatsModal = safeLazy(() => import('../social-leaderboard').then(m => ({ default: m.SocialStatsModal })));
const AnnouncementModal = safeLazy(() => import('../AnnouncementModal').then(m => ({ default: m.AnnouncementModal })));
const NotificationModal = safeLazy(() => import('../notifications/NotificationModal').then(m => ({ default: m.NotificationModal })));
const AuthModal = safeLazy(() => import('../AuthModal').then(m => ({ default: m.AuthModal })));
const UserProfileModal = safeLazy(() => import('../UserProfileModal').then(m => ({ default: m.UserProfileModal })));
const PreviousWordsModal = safeLazy(() => import('../tools/PreviousWordsModal').then(m => ({ default: m.PreviousWordsModal })));
const WordLookupModal = safeLazy(() => import('../tools/WordLookupModal').then(m => ({ default: m.WordLookupModal })));
const EngagementNudgeHost = safeLazy(() => import('../engagement/EngagementNudgeHost').then(m => ({ default: m.EngagementNudgeHost })));

import { useAnnouncements } from '../../hooks/useAnnouncements';
import { usePollAnnouncements } from '../../hooks/usePollAnnouncements';
import { useChallengeAnnouncement } from '../../hooks/useChallengeAnnouncement';
import { useEngagementNudge } from '../../hooks/useEngagementNudge';
import { useChallengeStore } from '../../store/useChallengeStore';
import { setActiveSection } from '../../lib/telemetry';
import { StreakMilestoneModal } from '../StreakMilestoneModal';
import { LazyErrorBoundary } from '../common/LazyErrorBoundary';
import type { LiveEngagementContext, RankedRecommendation } from '../../lib/engagement/types';

interface ModalsManagerProps {
    modals: {
        isSettingsOpen: boolean;
        isInfoOpen: boolean;
        isStatsOpen: boolean;
        isChallengeOpen: boolean;
        isNotificationsOpen: boolean;
        isAuthOpen: boolean;
        isPreviousWordsOpen?: boolean;
        isWordLookupOpen?: boolean;
    };
    actions: {
        setSettingsOpen: (open: boolean) => void;
        setInfoOpen: (open: boolean) => void;
        setStatsOpen: (open: boolean) => void;
        setChallengeOpen: (open: boolean) => void;
        setNotificationsOpen: (open: boolean) => void;
        setAuthOpen: (open: boolean) => void;
        setPreviousWordsOpen?: (open: boolean) => void;
        setWordLookupOpen?: (open: boolean) => void;
        onSelectLookupWord?: (word: string) => void;
        setSelectedChallengeId?: (id: string | null) => void;
    };
    gameContext: {
        isGameOver: boolean;
        user: AppUser | null;
        date: string;
        guesses: GuessResult[][];
        currentGuess?: string;
        config: any;
        usedHint: boolean;
        hintRecord?: { index: number; letter: string; row?: number } | null;
        gameMessage: string;
        stats: any;
    };
    statsActiveTab?: 'stats' | 'leaderboard';
    initialCommentTarget?: any | null;
    onChallengeCreated: (challenge: any, invitedUsernames: string[], invitedIds: string[]) => void;
    viewedProfileId: string | null;
    setViewedProfileId: (id: string | null) => void;
    initialChallengeId?: string | null;
    activeNavigationItem?: string;
    moreGameMode?: string | null;
    liveEngagementContext?: LiveEngagementContext | null;
    isVictorySplashOpen?: boolean;
    isPlayingSubgame?: boolean;
    onLaunchRecommendation?: (rec: RankedRecommendation, surface?: 'gameover' | 'victory_cta' | 'active_popup') => void;
}

export const ModalsManager = ({
    modals,
    actions,
    gameContext,
    statsActiveTab = 'leaderboard',
    initialCommentTarget,
    onChallengeCreated,
    viewedProfileId,
    setViewedProfileId,
    initialChallengeId,
    activeNavigationItem,
    moreGameMode,
    liveEngagementContext = null,
    isVictorySplashOpen = false,
    isPlayingSubgame = false,
    onLaunchRecommendation,
}: ModalsManagerProps) => {
    const { currentAnnouncement, isOpen: isAnnouncementOpen, markAsRead } = useAnnouncements(!!gameContext.user);

    // Telemetry: Auto-track open modals and section time spent (including wordup and wordgrid)
    useEffect(() => {
        if (modals.isSettingsOpen) setActiveSection('settings-modal');
        else if (modals.isInfoOpen) setActiveSection('info-modal');
        else if (modals.isWordLookupOpen) setActiveSection('word-lookup-modal');
        else if (modals.isPreviousWordsOpen) setActiveSection('previous-words-modal');
        else if (modals.isStatsOpen) setActiveSection('stats-modal');
        else if (modals.isChallengeOpen) setActiveSection('challenge-modal');
        else if (modals.isNotificationsOpen) setActiveSection('notifications-modal');
        else if (modals.isAuthOpen) setActiveSection('auth-modal');
        else if (viewedProfileId) setActiveSection('user-profile-modal');
        else if (activeNavigationItem === 'more' && (moreGameMode === 'upscramble' || moreGameMode === 'wordscramble')) setActiveSection('upscramble');
        else if (activeNavigationItem === 'more' && moreGameMode === 'wordgrid') setActiveSection('wordgrid');
        else if (activeNavigationItem === 'wordup' || (activeNavigationItem === 'more' && moreGameMode === 'wordup')) setActiveSection('wordup');
        else if (activeNavigationItem === 'challenges') setActiveSection('challenges');
        else if (activeNavigationItem === 'leaderboard') setActiveSection('leaderboard');
        else if (activeNavigationItem === 'chat') setActiveSection('chat');
        else if (activeNavigationItem === 'more' && moreGameMode === 'select') setActiveSection('more-games-menu');
        else setActiveSection('main-dashboard');
    }, [
        modals.isSettingsOpen,
        modals.isInfoOpen,
        modals.isWordLookupOpen,
        modals.isPreviousWordsOpen,
        modals.isStatsOpen,
        modals.isChallengeOpen,
        modals.isNotificationsOpen,
        modals.isAuthOpen,
        viewedProfileId,
        activeNavigationItem,
        moreGameMode,
    ]);

    const {
        activePoll,
        isOpen: isPollAnnouncementOpen,
        markPollSeenToday,
    } = usePollAnnouncements(gameContext.user?.id);

    const isAnyModalOpen = Boolean(
        isAnnouncementOpen ||
            isPollAnnouncementOpen ||
            modals.isSettingsOpen ||
            modals.isInfoOpen ||
            modals.isWordLookupOpen ||
            modals.isPreviousWordsOpen ||
            modals.isStatsOpen ||
            modals.isChallengeOpen ||
            modals.isNotificationsOpen ||
            modals.isAuthOpen ||
            viewedProfileId
    );

    const isTypingDaily = Boolean(
        gameContext.currentGuess && gameContext.currentGuess.replace(/\0/g, '').length > 0,
    );

    const {
        isOpen: isChallengeAnnouncementOpen,
        marathonChallenge,
        myParticipation: marathonParticipation,
        marathonGamesState,
        hasJoined: hasJoinedChallenge,
        isJoining: isJoiningMarathon,
        joinError: marathonJoinError,
        joinMarathonNow,
        dismiss: dismissChallengeAnnouncement,
    } = useChallengeAnnouncement({
        userId: gameContext.user?.id,
        activeNavigationItem,
        isChallengeModalOpen: modals.isChallengeOpen,
        isOtherModalOpen: isAnyModalOpen || Boolean(liveEngagementContext),
        isDailyGameOver: gameContext.isGameOver,
        isTypingDaily,
        appDate: gameContext.date,
    });

    const {
        nudge: activeEngagementNudge,
        dismissNudge: dismissEngagementNudge,
        acceptNudge: acceptEngagementNudge,
    } = useEngagementNudge({
        liveContext: liveEngagementContext,
        activeNavigationItem,
        isTypingDaily,
        isVictorySplashOpen,
        isAnyBlockingModalOpen: isAnyModalOpen,
        isPlayingSubgame,
    });

    // Merge fresh in-place joined marathon participation into the active marathon item for EngagementNudgeHost
    const nudgeMarathonItem = liveEngagementContext?.activeMarathon
        ? {
            ...liveEngagementContext.activeMarathon,
            hasJoined: liveEngagementContext.activeMarathon.hasJoined || hasJoinedChallenge,
            participation: liveEngagementContext.activeMarathon.participation || marathonParticipation,
        }
        : null;

    useEffect(() => {
        const preloadComponents = () => {
            StatsModal.preload?.();
            ChallengeModal.preload?.();
        };

        if ('requestIdleCallback' in window) {
            (window as any).requestIdleCallback(preloadComponents);
        } else {
            // 1.5 seconds
            const timer = setTimeout(preloadComponents, TIMEOUT.PRELOAD);
            return () => clearTimeout(timer);
        }
    }, []);

    const shouldShowAnnouncementModal = Boolean(
        (isAnnouncementOpen && currentAnnouncement) ||
        (isPollAnnouncementOpen && activePoll) ||
        (isChallengeAnnouncementOpen && marathonChallenge)
    );

    const activeUserModalKey = [
        gameContext.user && modals.isSettingsOpen ? 'settings' : '',
        modals.isInfoOpen ? 'info' : '',
        modals.isStatsOpen ? 'stats' : '',
        modals.isChallengeOpen ? 'challenge' : '',
        modals.isNotificationsOpen ? 'notifications' : '',
        modals.isAuthOpen ? 'auth' : '',
        modals.isPreviousWordsOpen ? 'prev-words' : '',
        modals.isWordLookupOpen ? 'word-lookup' : '',
        viewedProfileId ? `profile:${viewedProfileId}` : '',
    ].filter(Boolean).join('|');

    const closeAllUserModals = () => {
        if (modals.isSettingsOpen) actions.setSettingsOpen(false);
        if (modals.isInfoOpen) actions.setInfoOpen(false);
        if (modals.isStatsOpen) actions.setStatsOpen(false);
        if (modals.isChallengeOpen) actions.setChallengeOpen(false);
        if (modals.isNotificationsOpen) actions.setNotificationsOpen(false);
        if (modals.isAuthOpen) actions.setAuthOpen(false);
        if (modals.isPreviousWordsOpen) actions.setPreviousWordsOpen?.(false);
        if (modals.isWordLookupOpen) actions.setWordLookupOpen?.(false);
        if (viewedProfileId) setViewedProfileId(null);
    };

    return (
        <>
            <LazyErrorBoundary
                name="AnnouncementModal"
                silent
                resetKey={shouldShowAnnouncementModal ? `${currentAnnouncement?.id ?? ''}:${activePoll?.id ?? ''}:${marathonChallenge?.id ?? ''}` : 'closed'}
            >
                <Suspense fallback={null}>
                    {shouldShowAnnouncementModal && (
                        <AnnouncementModal
                            isOpen={true}
                            announcement={currentAnnouncement}
                            activePoll={activePoll}
                            marathonChallenge={marathonChallenge}
                            marathonParticipation={marathonParticipation}
                            marathonGamesState={marathonGamesState}
                            hasJoinedChallenge={hasJoinedChallenge}
                            isJoiningChallenge={isJoiningMarathon}
                            joinChallengeError={marathonJoinError}
                            isDailyGameOver={gameContext.isGameOver}
                            onJoinChallenge={joinMarathonNow}
                            onLaunchMarathonGame={(challengeObj: any, participationObj: any, gameIndex: number) => {
                                const rawChallenge = challengeObj?.challenge || challengeObj;
                                if (rawChallenge && participationObj) {
                                    useChallengeStore.getState().launchMarathonGame({
                                        challenge: rawChallenge,
                                        participation: participationObj,
                                        gameIndex,
                                    });
                                    actions.setSelectedChallengeId?.(rawChallenge.id);
                                }
                                dismissChallengeAnnouncement();
                                actions.setChallengeOpen(true);
                            }}
                            onPlayChallenge={(challengeObj: any) => {
                                const rawChallenge = challengeObj?.challenge || challengeObj;
                                if (rawChallenge?.id) {
                                    actions.setSelectedChallengeId?.(rawChallenge.id);
                                }
                                dismissChallengeAnnouncement();
                                actions.setChallengeOpen(true);
                            }}
                            currentUserId={gameContext.user?.id}
                            currentUserProfile={gameContext.user ? {
                                id: gameContext.user.id,
                                username: gameContext.user.user_metadata?.username || 'Player',
                                avatar_url: gameContext.user.user_metadata?.avatar_url || '',
                            } : undefined}
                            onClose={() => {
                                if (isAnnouncementOpen) markAsRead();
                                if (isPollAnnouncementOpen) markPollSeenToday();
                                if (isChallengeAnnouncementOpen) dismissChallengeAnnouncement();
                            }}
                        />
                    )}
                </Suspense>
            </LazyErrorBoundary>

            <LazyErrorBoundary
                name="EngagementNudgeHost"
                silent
                resetKey={activeEngagementNudge ? `${activeEngagementNudge.armId}:${activeEngagementNudge.mode}` : 'closed'}
            >
                <Suspense fallback={null}>
                    {activeEngagementNudge && (
                        <EngagementNudgeHost
                            nudge={activeEngagementNudge}
                            activeMarathon={nudgeMarathonItem}
                            todayDate={gameContext.date}
                            isJoiningMarathon={isJoiningMarathon}
                            joinMarathonError={marathonJoinError}
                            onJoinMarathon={joinMarathonNow}
                            onAcceptRecommendation={(rec: RankedRecommendation) => {
                                acceptEngagementNudge(rec);
                                onLaunchRecommendation?.(rec, 'active_popup');
                            }}
                            onLaunchMarathonGame={(challengeObj: any, participationObj: any, gameIndex: number) => {
                                const rawChallenge = challengeObj?.challenge || challengeObj;
                                if (rawChallenge && participationObj) {
                                    useChallengeStore.getState().launchMarathonGame({
                                        challenge: rawChallenge,
                                        participation: participationObj,
                                        gameIndex,
                                    });
                                    actions.setSelectedChallengeId?.(rawChallenge.id);
                                }
                                actions.setChallengeOpen(true);
                            }}
                            onOpenMarathonLobby={(challengeId: string) => {
                                actions.setSelectedChallengeId?.(challengeId);
                                actions.setChallengeOpen(true);
                            }}
                            onDismiss={dismissEngagementNudge}
                        />
                    )}
                </Suspense>
            </LazyErrorBoundary>

            <LazyErrorBoundary
                name="UserModals"
                resetKey={activeUserModalKey}
                onDismiss={closeAllUserModals}
            >
                <Suspense fallback={null}>
                    {gameContext.user && modals.isSettingsOpen && (
                        <SettingsModal
                            isOpen={modals.isSettingsOpen}
                            onClose={() => actions.setSettingsOpen(false)}
                        />
                    )}

                    {modals.isInfoOpen && (
                        <InfoModal
                            isOpen={modals.isInfoOpen}
                            onClose={() => actions.setInfoOpen(false)}
                        />
                    )}

                    {modals.isStatsOpen && (
                        <StatsModal
                            isOpen={modals.isStatsOpen}
                            stats={gameContext.stats}
                            onClose={() => actions.setStatsOpen(false)}
                            user={gameContext.user}
                            isGameOver={gameContext.isGameOver}
                            initialTab={statsActiveTab}
                            initialCommentTarget={initialCommentTarget}
                        />
                    )}

                    {modals.isChallengeOpen && (
                        <ChallengeModal
                            isOpen={modals.isChallengeOpen}
                            onClose={() => actions.setChallengeOpen(false)}
                            user={gameContext.user}
                            onChallengeCreated={onChallengeCreated}
                            initialChallengeId={initialChallengeId || new URLSearchParams(window.location.search).get('challenge')}
                        />
                    )}

                    {modals.isNotificationsOpen && (
                        <NotificationModal />
                    )}

                    {modals.isAuthOpen && (
                        <AuthModal
                            isOpen={modals.isAuthOpen}
                            onClose={() => actions.setAuthOpen(false)}
                        />
                    )}

                    {modals.isPreviousWordsOpen && actions.setPreviousWordsOpen && (
                        <PreviousWordsModal
                            isOpen={modals.isPreviousWordsOpen}
                            onClose={() => actions.setPreviousWordsOpen?.(false)}
                            isAuthenticated={!!gameContext.user}
                            gameDate={gameContext.date}
                        />
                    )}

                    {modals.isWordLookupOpen && actions.setWordLookupOpen && (
                        <WordLookupModal
                            isOpen={modals.isWordLookupOpen}
                            onClose={() => actions.setWordLookupOpen?.(false)}
                            wordLength={gameContext.config?.length || 5}
                            guesses={gameContext.guesses}
                            hintRecord={gameContext.hintRecord}
                            onSelectWord={actions.onSelectLookupWord}
                            onOpenPreviousWords={
                                actions.setPreviousWordsOpen
                                    ? () => actions.setPreviousWordsOpen?.(true)
                                    : undefined
                            }
                        />
                    )}

                    {viewedProfileId && (
                        <UserProfileModal
                            userId={viewedProfileId}
                            onClose={() => setViewedProfileId(null)}
                        />
                    )}
                </Suspense>
            </LazyErrorBoundary>

            <StreakMilestoneModal />
        </>
    );
};
