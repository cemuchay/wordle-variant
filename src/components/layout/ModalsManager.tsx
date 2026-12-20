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

import { useAnnouncements } from '../../hooks/useAnnouncements';
import { usePollAnnouncements } from '../../hooks/usePollAnnouncements';
import { useChallengeAnnouncement } from '../../hooks/useChallengeAnnouncement';
import { setActiveSection } from '../../lib/telemetry';
import { StreakMilestoneModal } from '../StreakMilestoneModal';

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
    };
    gameContext: {
        isGameOver: boolean;
        user: AppUser | null;
        date: string;
        guesses: GuessResult[][];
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

    const {
        isOpen: isChallengeAnnouncementOpen,
        marathonChallenge,
        hasJoined: hasJoinedChallenge,
        dismiss: dismissChallengeAnnouncement,
    } = useChallengeAnnouncement({
        userId: gameContext.user?.id,
        activeNavigationItem,
        isChallengeModalOpen: modals.isChallengeOpen,
        isOtherModalOpen: isAnyModalOpen,
    });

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

    return (
        <Suspense fallback={null}>
            {(currentAnnouncement || activePoll || marathonChallenge) && (
                <AnnouncementModal
                    isOpen={isAnnouncementOpen || isPollAnnouncementOpen || isChallengeAnnouncementOpen}
                    announcement={currentAnnouncement}
                    activePoll={activePoll}
                    marathonChallenge={marathonChallenge}
                    hasJoinedChallenge={hasJoinedChallenge}
                    onPlayChallenge={() => {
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
            <StreakMilestoneModal />
        </Suspense>
    );
};
