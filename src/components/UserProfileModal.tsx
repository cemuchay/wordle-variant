import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Phone, X, Calendar, Clock, Trophy, Flame, Zap, Target, CalendarDays, MessageCircle, UserPlus, UserMinus, MessageSquare, MessageSquareOff, Users, Star, Timer, Info } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useApp } from '../context/AppContext';
import { useAuth } from '../hooks/useAuth';
import { ProtectedAvatar } from './chat/ProtectedAvatar';
import { WeeklyWrappedModal } from './WeeklyWrappedModal';
import { ProfileSkeleton } from './common/Skeletons';
import formatLastSeen from '../utils/formatLastSeen';
import type { UserAward } from '../types/awards';
import { calculateStreak } from '../utils/streak';
import { TIMEOUT } from '../constants/game';
import { TOAST_DURATION } from '../constants/ui';
import { ModalLayout } from './layout/ModalLayout';
import { useUserFollowers, useUserFollowing, useIsFollowing, useToggleFollowMutation, type FollowUser } from '../hooks/queries/useFollows';
import { useAppStore } from '../store/useAppStore';
import { TrophyCabinet } from './awards/TrophyCabinet';
import { TrophyCabinetExplorer } from './awards/TrophyCabinetExplorer';
import { ActivityStarBadge } from './common/ActivityStarBadge';
import { ReigningBadge } from './common/ReigningBadge';
import { BadgeInfoModal } from './common/BadgeInfoModal';
import { readPendingActivityBuffer } from '../hooks/queries/useActivityLevels';
import { computeEffectiveSeconds, evaluateActivity, formatActiveDuration, formatCompactHours } from '../utils/activityLevel';
import { getTierConfigById } from '../constants/activityLevels';

interface UserProfileModalProps {
    userId: string;
    onClose: () => void;
}


interface ProfileData {
    id: string;
    username: string;
    full_name?: string;
    avatar_url: string;
    updated_at: string;
    last_seen_at: string;
    daily_wins?: number;
    weekly_wins?: number;
    monthly_wins?: number;
}

interface DailyScore {
    game_date: string;
    status: string;
    skill_score: number;
    attempts: number;
}

interface ChallengeParticipation {
    id: string;
    challenge_id: string;
    user_id: string;
    status: string;
    score: number;
    attempts: number;
    completed_at: string;
    challenge?: {
        id: string;
        mode: string;
        word_length: number;
        expires_at: string;
        created_at: string;
    };
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({ userId, onClose }) => {
    const [viewedUserId, setViewedUserId] = useState(userId);
    const { user: currentUser } = useAuth();
    const setPendingDMUserId = useAppStore(s => s.setPendingDMUserId);
    const { onlineUsers, initiatePrivateCall, activeCall, triggerToast, date, setIsChatOpen } = useApp();
    const [isWrappedOpen, setIsWrappedOpen] = useState(false);
    const [avatarClicks, setAvatarClicks] = useState(0);
    const [followListModal, setFollowListModal] = useState<'followers' | 'following' | null>(null);

    useEffect(() => {
        setViewedUserId(userId);
    }, [userId]);

    const handleAvatarClick = () => {
        setAvatarClicks(prev => {
            if (prev + 1 >= 3) {
                setIsWrappedOpen(true);
                return 0;
            }
            return prev + 1;
        });
    };

    useEffect(() => {
        if (avatarClicks > 0) {
            const timer = setTimeout(() => setAvatarClicks(0), TIMEOUT.AVATAR_CLICK_RESET);
            return () => clearTimeout(timer);
        }
    }, [avatarClicks]);

    const [profile, setProfile] = useState<ProfileData | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'daily' | 'challenge'>('daily');
    const [commentsDisabled, setCommentsDisabled] = useState(false);

    // TanStack Query Cache-First Follows Data & Mutations
    const { data: followers = [] } = useUserFollowers(viewedUserId);
    const { data: following = [] } = useUserFollowing(viewedUserId);
    const { data: isFollowingTarget = false } = useIsFollowing(currentUser?.id, viewedUserId);
    const toggleFollowMutation = useToggleFollowMutation();

    // Stats states
    const [dailyScores, setDailyScores] = useState<DailyScore[]>([]);
    const [challengeParticipations, setChallengeParticipations] = useState<ChallengeParticipation[]>([]);
    const [allChallengeParticipations, setAllChallengeParticipations] = useState<{ challenge_id: string; user_id: string; score: number; status: string }[]>([]);
    const [currentUserChallenges, setCurrentUserChallenges] = useState<{ challenge_id: string; score: number; status: string }[]>([]);
    const [awards, setAwards] = useState<UserAward[]>([]);
    const [isCabinetOpen, setIsCabinetOpen] = useState(false);
    const [activityInfoOpen, setActivityInfoOpen] = useState(false);
    const [activityRow, setActivityRow] = useState<{
        lifetime_seconds: number;
        effective_seconds: number;
        peak_tier: number;
        last_active_at: string | null;
    } | null>(null);

    const handleFollowToggle = async () => {
        if (!currentUser || !profile) return;
        try {
            const nextState = await toggleFollowMutation.mutateAsync({
                currentUserId: currentUser.id,
                targetUserId: profile.id,
                isFollowing: isFollowingTarget
            });
            triggerToast(nextState ? `Following @${profile.username}` : `Unfollowed @${profile.username}`, TOAST_DURATION.DEFAULT);
        } catch {
            triggerToast("Failed to update follow status.", TOAST_DURATION.DEFAULT);
        }
    };

    const handleToggleComments = async () => {
        if (!currentUser) return;
        const newValue = !commentsDisabled;
        const { error } = await supabase
            .from('profiles')
            .update({ comments_disabled: newValue })
            .eq('id', currentUser.id);
        if (!error) {
            setCommentsDisabled(newValue);
            triggerToast(newValue ? "Comments disabled on your guesses" : "Comments enabled on your guesses", TOAST_DURATION.DEFAULT);
        } else {
            triggerToast("Failed to update comment settings.", TOAST_DURATION.DEFAULT);
        }
    };


    useEffect(() => {
        let isMounted = true;

        const fetchProfileData = async () => {
            setLoading(true);
            try {
                // 1. Kick off network requests concurrently
                const edgePromise = supabase.functions.invoke('redis-cache', {
                    body: { action: 'get-user-profile', userId: viewedUserId }
                });

                // 2. Fetch pre-aggregated data from view
                const viewPromise = supabase
                    .from('user_dashboard_stats')
                    .select('daily_scores, challenge_participations, all_challenge_participations')
                    .eq('user_id', viewedUserId)
                    .single();

                // 3. Conditional Head-to-Head request
                const h2hPromise = (currentUser && currentUser.id !== viewedUserId)
                    ? supabase
                        .from('challenge_participants')
                        .select('challenge_id, score, status')
                        .eq('user_id', currentUser.id)
                    : Promise.resolve({ data: null, error: null });

                // 4. Fetch awards history
                const awardsPromise = supabase
                    .from('user_awards')
                    .select('*')
                    .eq('user_id', viewedUserId)
                    .order('awarded_at', { ascending: false });

                // 5. Fetch profile comments preference
                const profilePromise = supabase
                    .from('profiles')
                    .select('comments_disabled')
                    .eq('id', viewedUserId)
                    .maybeSingle();

                // 6. Fetch follow status
                const followPromise = (currentUser && currentUser.id !== viewedUserId)
                    ? supabase
                        .from('follows')
                        .select('follower_id')
                        .eq('follower_id', currentUser.id)
                        .eq('following_id', viewedUserId)
                        .maybeSingle()
                    : Promise.resolve({ data: null, error: null });

                // 7. Fetch active time & decaying rank
                const activityPromise = supabase
                    .from('user_activity_time')
                    .select('lifetime_seconds, effective_seconds, peak_tier, last_active_at')
                    .eq('user_id', viewedUserId)
                    .maybeSingle();

                // Fire all requests in parallel
                const [edgeResult, viewResult, h2hResult, awardsResult, profilePrefResult, , activityResult] = await Promise.all([
                    edgePromise,
                    viewPromise,
                    h2hPromise,
                    awardsPromise,
                    profilePromise,
                    followPromise,
                    activityPromise
                ]);

                // Error Handling
                if (edgeResult.error) throw edgeResult.error;
                if (viewResult.error) throw viewResult.error;

                // Commit to state only if component is still mounted
                if (isMounted) {
                    if (edgeResult.data?.data) {
                        setProfile(edgeResult.data.data);
                    }

                    if (viewResult.data) {
                        setDailyScores(viewResult.data.daily_scores);
                        setChallengeParticipations(viewResult.data.challenge_participations);
                        setAllChallengeParticipations(viewResult.data.all_challenge_participations);
                    }

                    if (h2hResult.data) {
                        setCurrentUserChallenges(h2hResult.data);
                    }

                    if (awardsResult.data) {
                        setAwards(awardsResult.data as UserAward[]);
                    }

                    if (profilePrefResult.data) {
                        setCommentsDisabled(!!profilePrefResult.data.comments_disabled);
                    }

                    if (!activityResult.error && activityResult.data) {
                        setActivityRow({
                            lifetime_seconds: Number(activityResult.data.lifetime_seconds) || 0,
                            effective_seconds: Number(activityResult.data.effective_seconds) || 0,
                            peak_tier: activityResult.data.peak_tier ?? 0,
                            last_active_at: activityResult.data.last_active_at ?? null,
                        });
                    } else {
                        setActivityRow(null);
                    }


                }
            } catch (err: any) {
                console.error("Failed to load user profile:", err);
                if (isMounted) triggerToast("Could not load user profile stats.", TOAST_DURATION.LONG);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchProfileData();

        return () => {
            isMounted = false;
        };
    }, [viewedUserId, currentUser]);

    // Helpers
    const isOnline = useMemo(() => {
        return onlineUsers.some(u => u.id === viewedUserId);
    }, [onlineUsers, viewedUserId]);

    const activityStats = useMemo(() => {
        const localUnsynced =
            currentUser && currentUser.id === viewedUserId
                ? readPendingActivityBuffer(viewedUserId)
                : 0;
        const baseLifetime = activityRow?.lifetime_seconds ?? 0;
        const baseEffective = activityRow?.effective_seconds ?? 0;
        // Apply decay to server snapshot first, then add any fresh local unsynced seconds
        const decayedServerEffective = computeEffectiveSeconds(baseEffective, activityRow?.last_active_at ?? null);
        const totalEffective = decayedServerEffective + localUnsynced;
        const effectiveLastActiveAt = localUnsynced > 0 ? new Date().toISOString() : (activityRow?.last_active_at ?? null);
        const evalResult = evaluateActivity(totalEffective, effectiveLastActiveAt);
        const peakTier = Math.max(activityRow?.peak_tier ?? 0, evalResult.tier.tier);

        return {
            lifetimeSeconds: baseLifetime + localUnsynced,
            peakTier,
            peakTierConfig: getTierConfigById(peakTier),
            ...evalResult,
        };
    }, [activityRow, currentUser, viewedUserId]);



    // Computations
    const stats = useMemo(() => {
        // Daily Wordle calculations
        const played = dailyScores.length;
        const won = dailyScores.filter(s => s.status === 'won').length;
        const winPct = played > 0 ? Math.round((won / played) * 100) : 0;

        // Streaks
        const { currentStreak, maxStreak } = calculateStreak(dailyScores);

        // Guess Distribution
        const guessDist = [0, 0, 0, 0, 0, 0];
        dailyScores.forEach(s => {
            if (s.status === 'won' && s.attempts >= 1 && s.attempts <= 6) {
                guessDist[s.attempts - 1]++;
            }
        });

        // Records
        const highestDailyScore = Math.max(...dailyScores.map(s => s.skill_score || 0), 0);

        // Awards (Daily, Weekly, Monthly Leaderboard Wins)
        const dailyWins = profile?.daily_wins || 0;
        const weeklyWins = profile?.weekly_wins || 0;
        const monthlyWins = profile?.monthly_wins || 0;

        // Challenge Calculations
        const completedChallenges = challengeParticipations.filter(p => p.status === 'completed' || p.status === 'timed_out');
        const challengesPlayed = completedChallenges.length;

        // Challenges Won
        let challengesWon = 0;
        if (completedChallenges.length > 0 && allChallengeParticipations.length > 0) {
            completedChallenges.forEach(myPart => {
                const challengeParts = allChallengeParticipations.filter(p => p.challenge_id === myPart.challenge_id && (p.status === 'completed' || p.status === 'timed_out'));
                if (challengeParts.length > 0) {
                    const maxScore = Math.max(...challengeParts.map(p => p.score));
                    const winners = challengeParts.filter(p => p.score === maxScore).map(p => p.user_id);
                    if (winners.includes(userId)) challengesWon++;
                }
            });
        }

        const totalChallengePoints = completedChallenges.reduce((sum, p) => sum + (p.score || 0), 0);

        // Weekly Challenge Points
        const startOfWeek = new Date();
        const currentDay = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - currentDay + (currentDay === 0 ? -6 : 1);
        startOfWeek.setDate(diff);
        startOfWeek.setHours(0, 0, 0, 0);

        const weeklyChallengePoints = completedChallenges
            .filter(p => p.completed_at && new Date(p.completed_at) >= startOfWeek)
            .reduce((sum, p) => sum + (p.score || 0), 0);

        // Head to Head (H2H) comparison
        let h2hPlayed = 0;
        let h2hWins = 0;
        let h2hLosses = 0;
        let h2hTies = 0;

        if (currentUser && currentUser.id !== userId && currentUserChallenges.length > 0 && completedChallenges.length > 0) {
            completedChallenges.forEach(targetPart => {
                const matchingCurrUserPart = currentUserChallenges.find(p => p.challenge_id === targetPart.challenge_id && (p.status === 'completed' || p.status === 'timed_out'));
                if (matchingCurrUserPart) {
                    h2hPlayed++;
                    if (targetPart.score > matchingCurrUserPart.score) {
                        h2hWins++; // target user won
                    } else if (matchingCurrUserPart.score > targetPart.score) {
                        h2hLosses++; // current user won (target user lost)
                    } else {
                        h2hTies++;
                    }
                }
            });
        }

        // Earliest join date proxy
        let memberSince = 'Recently';
        if (dailyScores.length > 0) {
            const dates = dailyScores.map(s => new Date(s.game_date).getTime());
            const earliest = new Date(Math.min(...dates));
            memberSince = earliest.toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
        } else if (profile?.updated_at) {
            memberSince = new Date(profile.updated_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long' });
        }

        return {
            played,
            won,
            winPct,
            currentStreak,
            maxStreak,
            guessDist,
            highestDailyScore,
            dailyWins,
            weeklyWins,
            monthlyWins,
            challengesPlayed,
            challengesWon,
            totalChallengePoints,
            weeklyChallengePoints,
            h2hPlayed,
            h2hWins,
            h2hLosses,
            h2hTies,
            memberSince
        };

    }, [dailyScores, challengeParticipations, allChallengeParticipations, currentUserChallenges, userId, currentUser, profile]);

    return (
        <>
            <ModalLayout
                isOpen
                onClose={onClose}
                maxWidth="full"
                showCloseButton={false}
                containerClassName="p-0!"
            >
                <div className="flex flex-col h-full min-h-0 w-full max-w-lg mx-auto">
                {/* Header Profile Section */}
                <div className="p-4 sm:p-6 border-b border-white/5 relative overflow-hidden bg-white/5 shrink-0 z-10">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-correct/5 blur-3xl -mr-12 -mt-12 pointer-events-none" />

                    <button
                        onClick={onClose}
                        className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 p-2 bg-white/5 hover:bg-white/10 rounded-full border border-white/5 text-gray-400 hover:text-white transition-all cursor-pointer z-20"
                        title="Close Profile"
                    >
                        <X size={16} />
                    </button>

                    {loading ? (
                        <div className="flex items-center gap-4 animate-pulse">
                            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/10" />
                            <div className="space-y-2">
                                <div className="h-4 w-32 bg-white/10 rounded" />
                                <div className="h-3 w-20 bg-white/10 rounded" />
                            </div>
                        </div>
                    ) : (
                        profile && (
                            <div className="flex flex-col gap-4 w-full pr-8">
                                {/* Profile Info */}
                                <div className="flex items-start sm:items-center gap-3.5 sm:gap-5 w-full">
                                    <div className="relative cursor-pointer shrink-0" onClick={handleAvatarClick} title="Triple tap for a surprise!">
                                        <ProtectedAvatar
                                            userId={profile.id}
                                            src={profile.avatar_url}
                                            username={profile.username}
                                            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 ${isOnline ? 'border-emerald-500 ring-4 ring-emerald-500/20' : 'border-white/20'}`}
                                        />
                                        {isOnline && (
                                            <div className="absolute bottom-0 right-0 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-emerald-500 rounded-full border-2 border-gray-950" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <h2 className="text-base sm:text-xl font-black text-white truncate text-left">
                                                @{profile.username}
                                            </h2>
                                            <ReigningBadge userId={profile.id} type="weekly" />
                                            <ReigningBadge userId={profile.id} type="bot_marathon" />
                                            <ActivityStarBadge userId={profile.id} size={16} />
                                        </div>
                                        {profile.full_name && (
                                            <div className="text-[11px] font-bold text-gray-500 mt-0.5 truncate">{profile.full_name}</div>
                                        )}
                                        <div className="flex flex-wrap items-center gap-y-1 gap-x-2 sm:gap-x-3 text-[9px] sm:text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-1">
                                            <span className="flex items-center gap-1">
                                                <Calendar size={11} className="text-correct" />
                                                Joined {stats.memberSince}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock size={11} className="text-correct" />
                                                {isOnline ? (
                                                    <span className="text-emerald-400 font-black">Active Now</span>
                                                ) : (
                                                    <span>Seen {formatLastSeen(profile.last_seen_at)}</span>
                                                )}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Followers / Following + Actions Bar */}
                                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/5">
                                    {/* Followers / Following Counter Pills */}
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setFollowListModal('followers')}
                                            className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex items-center gap-1.5 transition-all text-xs font-bold text-white cursor-pointer hover:border-correct/40"
                                            title="View Followers"
                                        >
                                            <span className="font-black text-correct">{followers.length}</span>
                                            <span className="text-[10px] text-gray-400 uppercase tracking-wider">Followers</span>
                                        </button>
                                        <button
                                            onClick={() => setFollowListModal('following')}
                                            className="px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex items-center gap-1.5 transition-all text-xs font-bold text-white cursor-pointer hover:border-correct/40"
                                            title="View Following"
                                        >
                                            <span className="font-black text-correct">{following.length}</span>
                                            <span className="text-[10px] text-gray-400 uppercase tracking-wider">Following</span>
                                        </button>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2 shrink-0">
                                        {currentUser && currentUser.id === viewedUserId && (
                                            <button
                                                onClick={handleToggleComments}
                                                className={`flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-bold shadow-lg hover:scale-105 transition-all gap-1.5 cursor-pointer ${
                                                    commentsDisabled
                                                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                                                        : 'bg-white/10 text-white border border-white/5 hover:bg-white/20'
                                                }`}
                                                title={commentsDisabled ? "Enable Comments on Guesses" : "Disable Comments on Guesses"}
                                            >
                                                {commentsDisabled ? <MessageSquareOff size={14} /> : <MessageSquare size={14} />}
                                                <span className="text-[10px] uppercase font-black tracking-wider hidden sm:inline">
                                                    {commentsDisabled ? 'Comments Off' : 'Comments On'}
                                                </span>
                                            </button>
                                        )}

                                        {currentUser && currentUser.id !== viewedUserId && (
                                            <>
                                                <button
                                                    onClick={handleFollowToggle}
                                                    disabled={toggleFollowMutation.isPending}
                                                    className={`flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-bold shadow-lg hover:scale-105 transition-all gap-1.5 cursor-pointer ${
                                                        isFollowingTarget
                                                            ? 'bg-correct text-black hover:bg-correct/90 shadow-correct/20 font-black'
                                                            : 'bg-white/10 text-white hover:bg-white/20 border border-white/5'
                                                    }`}
                                                    title={isFollowingTarget ? `Unfollow @${profile.username}` : `Follow @${profile.username}`}
                                                >
                                                    {isFollowingTarget ? <UserMinus size={14} /> : <UserPlus size={14} />}
                                                    <span className="text-[10px] uppercase font-black tracking-wider">
                                                        {isFollowingTarget ? 'Following' : 'Follow'}
                                                    </span>
                                                </button>

                                                <button
                                                    onClick={() => {
                                                        setPendingDMUserId(profile.id);
                                                        setIsChatOpen(true);
                                                        onClose();
                                                    }}
                                                    className="flex items-center justify-center p-2 bg-white/10 hover:bg-white/20 text-white rounded-xl shadow-lg hover:scale-105 transition-all cursor-pointer"
                                                    title={`Message ${profile.username}`}
                                                >
                                                    <MessageCircle size={14} />
                                                </button>

                                                {isOnline && (
                                                    <button
                                                        onClick={() => {
                                                            if (activeCall) {
                                                                triggerToast("You are already in a call.", TOAST_DURATION.LONG);
                                                                return;
                                                            }
                                                            initiatePrivateCall({
                                                                id: profile.id,
                                                                username: profile.username,
                                                                avatar_url: profile.avatar_url
                                                            });
                                                            onClose();
                                                        }}
                                                        className="flex items-center justify-center p-2 bg-emerald-500 hover:bg-emerald-600 text-black rounded-xl shadow-lg shadow-emerald-500/20 hover:scale-105 transition-all cursor-pointer"
                                                        title={`Call ${profile.username}`}
                                                    >
                                                        <Phone size={14} />
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )
                    )}
                </div>

                {/* Tab Selector */}
                <div className="flex border-b border-white/5 bg-gray-900/40 p-1 shrink-0">
                    <button
                        onClick={() => !loading && setActiveTab('daily')}
                        className={`flex-1 py-2.5 sm:py-3 text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all rounded-2xl ${activeTab === 'daily' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-400 hover:text-white'} ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        Daily Stats
                    </button>
                    <button
                        onClick={() => !loading && setActiveTab('challenge')}
                        className={`flex-1 py-2.5 sm:py-3 text-[10px] sm:text-xs font-black uppercase tracking-widest transition-all rounded-2xl ${activeTab === 'challenge' ? 'bg-white/10 text-white shadow-sm' : 'text-gray-400 hover:text-white'} ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        Challenge Stats
                    </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 sm:space-y-6 scrollbar-hide">
                    {loading ? (
                        <ProfileSkeleton />
                    ) : (
                        <>

                            {/* Time Spent & Activity Level Card (2go / Nairaland style) */}
                            <div className="bg-white/5 border border-white/10 rounded-2xl p-3 sm:p-4 space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-black uppercase tracking-wider ${activityStats.tier.pillClass}`}
                                        >
                                            {activityStats.tier.hasStar && (
                                                <Star size={11} className={`${activityStats.tier.starColorClass} fill-current`} />
                                            )}
                                            {activityStats.tier.name}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setActivityInfoOpen(true)}
                                            className="p-0.5 rounded-full text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                            title="How activity levels & stars work"
                                            aria-label="How activity levels and stars work"
                                        >
                                            <Info size={13} />
                                        </button>
                                        {activityStats.isDecaying ? (
                                            <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400/90">
                                                Cooling down
                                            </span>
                                        ) : activityStats.tier.hasStar ? (
                                            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400/80">
                                                Active
                                            </span>
                                        ) : null}
                                    </div>
                                    <div className="flex items-center gap-1 text-[11px] font-black text-white shrink-0" title="Total lifetime time spent on Variant">
                                        <Timer size={12} className="text-correct" />
                                        <span>{formatActiveDuration(activityStats.lifetimeSeconds)}</span>
                                        <span className="text-[9px] font-bold text-gray-500 uppercase">total</span>
                                    </div>
                                </div>

                                <div className="space-y-1">
                                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-500 ${activityStats.tier.barClass}`}
                                            style={{ width: `${Math.max(activityStats.effectiveSeconds > 0 ? 4 : 0, activityStats.progressPct)}%` }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-bold text-gray-400">
                                        <span>
                                            {formatCompactHours(activityStats.effectiveSeconds)} active rank
                                            {activityStats.peakTier > activityStats.tier.tier && (
                                                <span className="text-gray-500 ml-1.5">
                                                    • Peak: {activityStats.peakTierConfig.name}
                                                </span>
                                            )}
                                        </span>
                                        <span>
                                            {activityStats.nextTier
                                                ? `${activityStats.hoursToNextTier < 1 ? `${Math.ceil(activityStats.hoursToNextTier * 60)}m` : `${activityStats.hoursToNextTier.toFixed(1)}h`} to ${activityStats.nextTier.name}`
                                                : 'Max tier — stay active to hold it'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Head to Head (H2H) comparison - show only for other players */}
                            {currentUser && currentUser.id !== userId && stats.h2hPlayed > 0 && (
                                <div className="bg-linear-to-r from-correct/10 to-emerald-950/20 border border-correct/20 rounded-2xl p-3 sm:p-4">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="text-[9px] sm:text-[10px] font-black text-correct uppercase tracking-wider flex items-center gap-1.5">
                                            <Target size={11} className="sm:w-3 sm:h-3" /> H2H Showdown
                                        </span>
                                        <span className="text-[9px] sm:text-[10px] font-bold text-gray-400 uppercase">
                                            {stats.h2hPlayed} Shared Challenge{stats.h2hPlayed > 1 ? 's' : ''}
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2 text-center">
                                        <div className="bg-white/5 rounded-xl p-2 sm:p-2.5">
                                            <div className="text-lg sm:text-xl font-black text-white">{stats.h2hWins}</div>
                                            <div className="text-[8px] sm:text-[9px] font-black uppercase text-gray-500">They won</div>
                                        </div>
                                        <div className="bg-white/5 rounded-xl p-2 sm:p-2.5">
                                            <div className="text-lg sm:text-xl font-black text-gray-400">{stats.h2hTies}</div>
                                            <div className="text-[8px] sm:text-[9px] font-black uppercase text-gray-500">Ties</div>
                                        </div>
                                        <div className="bg-white/5 rounded-xl p-2 sm:p-2.5">
                                            <div className="text-lg sm:text-xl font-black text-green-500">{stats.h2hLosses}</div>
                                            <div className="text-[8px] sm:text-[9px] font-black uppercase text-gray-500">You won</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'daily' ? (
                                <div className="space-y-5 sm:space-y-6">
                                    {/* Daily statistics grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-center">
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-white">{stats.played}</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Played</div>
                                        </div>
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-white">{stats.winPct}%</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Win Rate</div>
                                        </div>
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-correct flex items-center justify-center gap-1">
                                                <Flame size={16} className="fill-correct sm:w-5 sm:h-5" />
                                                {stats.currentStreak}
                                            </div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Streak</div>
                                        </div>
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-yellow-500">{stats.maxStreak}</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Max Streak</div>
                                        </div>
                                    </div>

                                    {/* Guess distribution */}
                                    <div className="space-y-2">
                                        <h3 className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-gray-400">Guess Distribution</h3>
                                        <div className="space-y-1.5 sm:space-y-2">
                                            {stats.guessDist.map((count, index) => {
                                                const maxCount = Math.max(...stats.guessDist, 1);
                                                const pct = (count / maxCount) * 100;
                                                return (
                                                    <div key={index} className="flex items-center gap-2.5 sm:gap-3 text-xs font-bold">
                                                        <span className="w-2 text-gray-500 text-[10px] sm:text-xs">{index + 1}</span>
                                                        <div className="flex-1 bg-white/5 h-5 sm:h-6 rounded-md overflow-hidden relative border border-white/5">
                                                            <motion.div
                                                                initial={{ width: 0 }}
                                                                animate={{ width: `${pct}%` }}
                                                                transition={{ duration: 0.8, ease: 'easeOut' }}
                                                                className={`h-full flex items-center justify-end pr-2 font-mono font-bold text-[11px] sm:text-[12px] text-white ${count > 0 ? 'bg-correct' : 'bg-transparent text-gray-500'}`}
                                                                style={{ minWidth: count > 0 ? '20px' : '0%' }}
                                                            >
                                                                {count}
                                                            </motion.div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <TrophyCabinet
                                       stats={{ 
                                          dailyWins: stats.dailyWins, 
                                          weeklyWins: stats.weeklyWins, 
                                          monthlyWins: stats.monthlyWins,
                                          currentStreak: stats.currentStreak,
                                          maxStreak: stats.maxStreak,
                                       }}
                                       awards={awards}
                                       onExplore={() => setIsCabinetOpen(true)}
                                    />
                                </div>
                            ) : (
                                <div className="space-y-5 sm:space-y-6 animate-in fade-in duration-300">
                                    {/* Challenge stats grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-center">
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-white">{stats.challengesPlayed}</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Played</div>
                                        </div>
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-white">{stats.challengesWon}</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Won</div>
                                        </div>
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-correct">{stats.totalChallengePoints}</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">All-Time PTS</div>
                                        </div>
                                        <div className="bg-white/5 rounded-2xl p-2.5 sm:p-3 border border-white/5">
                                            <div className="text-xl sm:text-2xl font-black text-yellow-500">{stats.weeklyChallengePoints}</div>
                                            <div className="text-[8px] font-black uppercase text-gray-500 mt-1">Weekly PTS</div>
                                        </div>
                                    </div>

                                    {/* Personal records */}
                                    <div className="space-y-3">
                                        <h3 className="text-xs font-black uppercase tracking-widest text-gray-400">Game Records</h3>
                                        <div className="space-y-2">
                                            <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-correct/10 rounded-xl flex items-center justify-center text-correct border border-correct/10">
                                                        <Zap size={18} className="fill-correct" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-white">Highest Daily Score</div>
                                                        <div className="text-[9px] font-bold text-gray-500 uppercase mt-0.5">Classic Single Mode</div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-lg font-black text-correct">{stats.highestDailyScore}</div>
                                                    <div className="text-[8px] font-black uppercase tracking-tighter text-gray-500">Points</div>
                                                </div>
                                            </div>

                                            <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-yellow-500/10 rounded-xl flex items-center justify-center text-yellow-500 border border-yellow-500/10">
                                                        <Trophy size={18} className="fill-yellow-500" />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-white">Best Challenge Score</div>
                                                        <div className="text-[9px] font-bold text-gray-500 uppercase mt-0.5">Custom / Random word lobbies</div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-lg font-black text-yellow-500">
                                                        {challengeParticipations.length > 0
                                                            ? Math.max(...challengeParticipations.filter(p => p.challenge?.word_length !== 1).map(p => p.score || 0), 0)
                                                            : 0
                                                        }
                                                    </div>
                                                    <div className="text-[8px] font-black uppercase tracking-tighter text-gray-500">Points</div>
                                                </div>
                                            </div>

                                            <div className="bg-white/5 rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-500 border border-purple-500/10">
                                                        <CalendarDays size={18} />
                                                    </div>
                                                    <div>
                                                        <div className="text-sm font-bold text-white">Best Marathon Score</div>
                                                        <div className="text-[9px] font-bold text-gray-500 uppercase mt-0.5">Multi-Length Marathon Mode</div>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-lg font-black text-purple-500">
                                                        {challengeParticipations.length > 0
                                                            ? Math.max(...challengeParticipations.filter(p => p.challenge?.word_length === 1).map(p => p.score || 0), 0)
                                                            : 0
                                                        }
                                                    </div>
                                                    <div className="text-[8px] font-black uppercase tracking-tighter text-gray-500">Points</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                        </>
                    )}
                </div>
                </div>
            {activityInfoOpen && (
                <BadgeInfoModal
                    badgeType="activity_star"
                    activityTier={activityStats.tier}
                    effectiveSeconds={activityStats.effectiveSeconds}
                    onClose={() => setActivityInfoOpen(false)}
                />
            )}
            </ModalLayout>
            {isWrappedOpen && (
                <WeeklyWrappedModal
                    isOpen={isWrappedOpen}
                    onClose={() => setIsWrappedOpen(false)}
                    userId={userId}
                    isEasterEgg={true}
                    gameDate={date as string}
                />
            )}
            {followListModal && (
                <FollowListModal
                    title={followListModal === 'followers' ? 'Followers' : 'Following'}
                    users={followListModal === 'followers' ? followers : following}
                    onClose={() => setFollowListModal(null)}
                    onSelectUser={(newId) => setViewedUserId(newId)}
                />
            )}
            {isCabinetOpen && (
                <TrophyCabinetExplorer
                    stats={{
                        dailyWins: stats.dailyWins,
                        weeklyWins: stats.weeklyWins,
                        monthlyWins: stats.monthlyWins,
                        currentStreak: stats.currentStreak,
                        maxStreak: stats.maxStreak,
                    }}
                    awards={awards}
                    username={profile?.username || 'Player'}
                    onClose={() => setIsCabinetOpen(false)}
                />
            )}
        </>
    );
};

const FollowListModal: React.FC<{
    title: string;
    users: FollowUser[];
    onClose: () => void;
    onSelectUser: (id: string) => void;
}> = ({ title, users, onClose, onSelectUser }) => {
    return (
        <ModalLayout
            isOpen
            onClose={onClose}
            maxWidth="full"
            showCloseButton={false}
            containerClassName="p-0!"
        >
            <div className="flex flex-col h-full min-h-0 w-full max-w-md mx-auto">
                <div className="p-4 sm:p-5 border-b border-white/5 flex items-center justify-between bg-white/5 shrink-0">
                    <h3 className="text-sm sm:text-base font-black uppercase text-white tracking-wider flex items-center gap-2">
                        <Users size={16} className="text-correct" />
                        {title} ({users.length})
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-1.5 bg-white/5 hover:bg-white/10 rounded-full border border-white/5 text-gray-400 hover:text-white transition-all cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10">
                    {users.length === 0 ? (
                        <div className="text-center py-8 text-gray-500 text-xs font-bold uppercase tracking-wider">
                            No {title.toLowerCase()} yet.
                        </div>
                    ) : (
                        users.map(u => (
                            <div
                                key={u.id}
                                onClick={() => {
                                    onSelectUser(u.id);
                                    onClose();
                                }}
                                className="flex items-center justify-between p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl cursor-pointer transition-all group"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <ProtectedAvatar
                                        userId={u.id}
                                        src={u.avatar_url || ''}
                                        username={u.username}
                                        className="w-10 h-10 rounded-full border border-white/20"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-xs font-black text-white truncate group-hover:text-correct transition-colors">
                                            @{u.username}
                                        </p>
                                        {u.full_name && (
                                            <p className="text-[10px] text-gray-500 font-medium truncate">
                                                {u.full_name}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </ModalLayout>
    );
};

