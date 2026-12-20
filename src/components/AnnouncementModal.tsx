import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    X,
    Bell,
    Info,
    BarChart3,
    Trophy,
    Play,
    Check,
    Lock,
    Loader2,
    ChevronDown,
    ChevronUp,
    ArrowUpRight,
    Clock,
} from 'lucide-react';
import type { Announcement } from '../data/announcements';
import type { Poll } from '../types/poll';
import { ModalLayout } from './layout/ModalLayout';
import { ChatPollCard } from './chat/poll/ChatPollCard';
import {
    computeMarathonGamesState,
    type MarathonGamesState,
} from '../utils/marathon';
import { MAX_ATTEMPTS, SHAPESHIFTER_MAX_ATTEMPTS } from '../constants/game';

interface AnnouncementModalProps {
    isOpen: boolean;
    onClose: () => void;
    announcement: Announcement | null;
    activePoll?: Poll | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    marathonChallenge?: any | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    marathonParticipation?: any | null;
    marathonGamesState?: MarathonGamesState | null;
    hasJoinedChallenge?: boolean;
    isJoiningChallenge?: boolean;
    joinChallengeError?: string | null;
    isDailyGameOver?: boolean;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onJoinChallenge?: () => Promise<any>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onLaunchMarathonGame?: (challenge: any, participation: any, gameIndex: number) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onPlayChallenge?: (challenge: any) => void;
    currentUserId?: string;
    currentUserProfile?: { id: string; username: string; avatar_url: string };
}

function formatCompactTimeLeft(expiresAtStr?: string | null): string {
    if (!expiresAtStr) return '';
    const diff = new Date(expiresAtStr).getTime() - Date.now();
    if (Number.isNaN(diff) || diff <= 0) return 'Ending soon';
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h ${mins}m left`;
    return `${Math.max(1, mins)}m left`;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
    isOpen,
    onClose,
    announcement,
    activePoll,
    marathonChallenge,
    marathonParticipation,
    marathonGamesState,
    hasJoinedChallenge = false,
    isJoiningChallenge = false,
    joinChallengeError = null,
    isDailyGameOver = false,
    onJoinChallenge,
    onLaunchMarathonGame,
    onPlayChallenge,
    currentUserId,
    currentUserProfile,
}) => {
    const [isMinimized, setIsMinimized] = useState(false);

    const isMarathonOnly = !announcement && !activePoll && Boolean(marathonChallenge);

    const rawChallenge = marathonChallenge?.challenge || marathonChallenge;
    const computedState = useMemo(() => {
        if (!isMarathonOnly || !rawChallenge) return null;
        if (marathonGamesState) return marathonGamesState;
        return computeMarathonGamesState(rawChallenge, marathonParticipation?.marathon_progress);
    }, [isMarathonOnly, rawChallenge, marathonGamesState, marathonParticipation?.marathon_progress]);

    if (!isOpen || (!announcement && !activePoll && !marathonChallenge)) return null;

    // Non-blocking interactive floating Marathon widget (never blocks the main Daily board)
    if (isMarathonOnly && rawChallenge) {
        const participantsCount = rawChallenge.participants?.length ?? 0;
        const timeLeftLabel = formatCompactTimeLeft(rawChallenge.expires_at);
        const displayGames = (computedState?.activeDayGames || []).slice(0, 5);
        const remainingCount = displayGames.filter((g) => g.isUnlocked && !g.isFinished).length;
        const nextUp = computedState?.globalNextUp ?? null;
        const effectiveMaxAttempts = rawChallenge.is_shapeshifter
            ? SHAPESHIFTER_MAX_ATTEMPTS
            : MAX_ATTEMPTS;

        const gridColsClass =
            displayGames.length >= 5
                ? 'grid-cols-5'
                : displayGames.length === 4
                    ? 'grid-cols-4'
                    : displayGames.length === 3
                        ? 'grid-cols-3'
                        : 'grid-cols-2';

        const widget = (
            <div
                className="fixed z-[115] pointer-events-none bottom-[76px] inset-x-3 lg:bottom-5 lg:right-5 lg:left-auto lg:w-[356px] flex justify-end"
                role="region"
                aria-label="Daily Marathon quick play"
            >
                {isMinimized ? (
                    <div className="pointer-events-auto flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full bg-[#161619]/94 backdrop-blur-2xl border border-white/[0.13] shadow-[0_12px_36px_rgba(0,0,0,0.55)] animate-in fade-in zoom-in-95 duration-150">
                        <button
                            type="button"
                            onClick={() => setIsMinimized(false)}
                            className="flex items-center gap-2 text-left cursor-pointer"
                            aria-label="Expand Daily Marathon"
                        >
                            <span className="w-6 h-6 rounded-full bg-emerald-500/18 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
                                <Trophy size={12} />
                            </span>
                            <span className="text-[12px] font-semibold text-white tracking-tight">
                                Daily Marathon
                            </span>
                            <span className="text-[11px] font-medium text-emerald-300/90 tabular-nums">
                                {hasJoinedChallenge
                                    ? `${remainingCount} left`
                                    : 'Join'}
                            </span>
                            <ChevronUp size={13} className="text-white/45" />
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Dismiss marathon prompt"
                            className="w-6 h-6 rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-white/50 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                            <X size={12} />
                        </button>
                    </div>
                ) : (
                    <div className="pointer-events-auto w-full max-w-[400px] lg:max-w-none rounded-2xl bg-[#161619]/95 backdrop-blur-2xl border border-white/[0.12] shadow-[0_16px_48px_rgba(0,0,0,0.65)] p-3.5 space-y-3 text-left animate-in fade-in slide-in-from-bottom-3 duration-200">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-400 flex items-center justify-center shrink-0">
                                    <Trophy size={15} />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-[13px] font-semibold text-white tracking-tight truncate">
                                        {isDailyGameOver
                                            ? hasJoinedChallenge
                                                ? 'Ready for the Marathon?'
                                                : 'Play Today’s Marathon'
                                            : rawChallenge.title || 'Daily Marathon'}
                                    </h3>
                                    <div className="flex items-center gap-1.5 text-[11px] text-white/50 truncate">
                                        {hasJoinedChallenge && computedState ? (
                                            <>
                                                {rawChallenge.is_bot_marathon && (
                                                    <span>Day {computedState.activeDay}</span>
                                                )}
                                                {rawChallenge.is_bot_marathon && <span>·</span>}
                                                <span className="text-emerald-300/90 font-medium">
                                                    {remainingCount > 0
                                                        ? `${remainingCount} ready`
                                                        : 'All caught up'}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <span>
                                                    {participantsCount > 0
                                                        ? `${participantsCount} playing`
                                                        : 'Live event'}
                                                </span>
                                                {timeLeftLabel && (
                                                    <>
                                                        <span>·</span>
                                                        <span className="inline-flex items-center gap-1">
                                                            <Clock size={10} />
                                                            {timeLeftLabel}
                                                        </span>
                                                    </>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setIsMinimized(true)}
                                    aria-label="Minimize marathon prompt"
                                    title="Minimize"
                                    className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.13] text-white/55 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    <ChevronDown size={14} />
                                </button>
                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Dismiss marathon prompt"
                                    title="Dismiss"
                                    className="w-7 h-7 rounded-full bg-white/[0.06] hover:bg-white/[0.13] text-white/55 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                                >
                                    <X size={13} />
                                </button>
                            </div>
                        </div>

                        {/* Body: State A (Not Joined) vs State B (Interactive Next Games Grid) */}
                        {!hasJoinedChallenge ? (
                            <div className="space-y-2.5">
                                {displayGames.length > 0 && (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        {displayGames.map((g) => (
                                            <span
                                                key={g.idx}
                                                className="px-2 py-0.5 rounded-lg bg-white/[0.05] border border-white/[0.08] text-[10.5px] font-semibold font-mono text-white/65 tabular-nums"
                                            >
                                                {g.wordLength}L
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {joinChallengeError && (
                                    <p className="text-[11px] text-rose-300 leading-snug">
                                        {joinChallengeError}
                                    </p>
                                )}

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={isJoiningChallenge}
                                        onClick={() => {
                                            if (onJoinChallenge) {
                                                void onJoinChallenge();
                                            } else {
                                                onPlayChallenge?.(marathonChallenge);
                                                onClose();
                                            }
                                        }}
                                        className="flex-1 h-9 rounded-xl bg-correct hover:brightness-110 active:scale-[0.98] disabled:opacity-60 text-black text-[12px] font-bold tracking-tight flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-[0_4px_16px_rgba(106,170,100,0.3)]"
                                    >
                                        {isJoiningChallenge ? (
                                            <>
                                                <Loader2 size={14} className="animate-spin" />
                                                <span>Joining…</span>
                                            </>
                                        ) : (
                                            <>
                                                <Play size={13} fill="currentColor" />
                                                <span>Join Now</span>
                                            </>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onPlayChallenge?.(marathonChallenge);
                                            onClose();
                                        }}
                                        className="h-9 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[11.5px] font-medium text-white/75 hover:text-white transition-colors cursor-pointer"
                                    >
                                        View
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {/* Tactile Next-Available Games Grid */}
                                <div className={`grid ${gridColsClass} gap-1.5`}>
                                    {displayGames.map((g) => {
                                        const isNext = nextUp?.idx === g.idx;
                                        const canPlay = g.isUnlocked && !g.isFinished;
                                        const inProgressAttempts =
                                            !g.isFinished && g.prog?.attempts > 0
                                                ? g.prog.attempts
                                                : null;

                                        return (
                                            <button
                                                key={g.idx}
                                                type="button"
                                                disabled={!canPlay}
                                                aria-label={
                                                    canPlay
                                                        ? `Play Game ${g.idx + 1} (${g.wordLength} letters)`
                                                        : g.isCompleted
                                                            ? `Game ${g.idx + 1} completed`
                                                            : g.isFailed
                                                                ? `Game ${g.idx + 1} finished`
                                                                : `Game ${g.idx + 1} locked`
                                                }
                                                title={
                                                    canPlay
                                                        ? `Play ${g.wordLength}-letter word`
                                                        : g.lockReason || undefined
                                                }
                                                onClick={() => {
                                                    if (!canPlay) return;
                                                    if (onLaunchMarathonGame && marathonParticipation) {
                                                        onLaunchMarathonGame(
                                                            marathonChallenge,
                                                            marathonParticipation,
                                                            g.idx,
                                                        );
                                                    } else {
                                                        onPlayChallenge?.(marathonChallenge);
                                                        onClose();
                                                    }
                                                }}
                                                className={`relative h-[58px] rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all duration-150 ${
                                                    isNext
                                                        ? 'bg-emerald-500/18 border-emerald-400/55 text-white shadow-[0_0_16px_rgba(52,211,153,0.22)] hover:bg-emerald-500/28 active:scale-95 cursor-pointer'
                                                        : canPlay
                                                            ? 'bg-white/[0.06] border-white/[0.11] text-white/90 hover:bg-white/[0.13] hover:border-white/[0.2] active:scale-95 cursor-pointer'
                                                            : g.isCompleted
                                                                ? 'bg-emerald-500/[0.08] border-emerald-500/20 text-emerald-300/70 cursor-default'
                                                                : g.isFailed
                                                                    ? 'bg-rose-500/[0.08] border-rose-500/20 text-rose-300/65 cursor-default'
                                                                    : 'bg-white/[0.025] border-white/[0.06] text-white/25 cursor-not-allowed'
                                                }`}
                                            >
                                                <span className="text-[13px] font-bold font-mono leading-none tabular-nums">
                                                    {g.wordLength}L
                                                </span>
                                                <span className="text-[9.5px] font-semibold leading-none flex items-center gap-0.5 mt-0.5">
                                                    {isNext ? (
                                                        <span className="text-emerald-300 flex items-center gap-0.5">
                                                            <Play size={8} fill="currentColor" />
                                                            {inProgressAttempts
                                                                ? `${inProgressAttempts}/${effectiveMaxAttempts}`
                                                                : 'Next'}
                                                        </span>
                                                    ) : canPlay ? (
                                                        <span className="text-white/55">
                                                            {inProgressAttempts
                                                                ? `${inProgressAttempts}/${effectiveMaxAttempts}`
                                                                : 'Play'}
                                                        </span>
                                                    ) : g.isCompleted ? (
                                                        <Check size={10} strokeWidth={3} />
                                                    ) : g.isFailed ? (
                                                        <span>X</span>
                                                    ) : (
                                                        <Lock size={9} />
                                                    )}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Subtle footer strip */}
                                <div className="flex items-center justify-between pt-0.5 text-[11px] text-white/45">
                                    <span>Tap a tile to play</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onPlayChallenge?.(marathonChallenge);
                                            onClose();
                                        }}
                                        className="inline-flex items-center gap-0.5 text-white/65 hover:text-white font-medium transition-colors cursor-pointer"
                                    >
                                        <span>Lobby</span>
                                        <ArrowUpRight size={12} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        );

        return typeof document !== 'undefined' ? createPortal(widget, document.body) : widget;
    }

    const isPollOnly = !announcement && Boolean(activePoll);

    return (
        <ModalLayout isOpen={isOpen} onClose={onClose} maxWidth="full" showCloseButton={false} containerClassName="p-0!">
            <div className="flex flex-col h-full min-h-0 w-full max-w-lg mx-auto">
                {/* Header */}
                <div className="bg-primary/20 p-6 border-b border-white/10 flex items-center gap-4 shrink-0 relative">
                    <div className="bg-primary/20 p-3 rounded-xl text-primary">
                        {isPollOnly ? <BarChart3 size={24} /> : <Bell size={24} />}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded-full font-bold uppercase tracking-widest">
                                {isPollOnly ? 'Community Poll' : announcement?.type}
                            </span>
                            {!isPollOnly && announcement?.date && (
                                <span className="text-[10px] text-gray-500 font-mono italic">
                                    {announcement.date}
                                </span>
                            )}
                        </div>
                        <h2 className="text-xl font-black text-gray-100 uppercase tracking-tighter leading-tight mt-1">
                            {isPollOnly ? 'Share Your Vote' : announcement?.title}
                        </h2>
                    </div>
                    <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors cursor-pointer">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto custom-scrollbar prose prose-invert prose-sm max-w-none flex-1 min-h-0 space-y-4">
                    {announcement && (
                        <div
                            className="announcement-content text-gray-300 space-y-4"
                            dangerouslySetInnerHTML={{ __html: announcement.content }}
                        />
                    )}
                    {activePoll && (
                        <ChatPollCard
                            pollId={activePoll.id}
                            currentUserId={currentUserId}
                            currentUserProfile={currentUserProfile}
                            compact
                        />
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-white/10 shrink-0 space-y-2.5">
                    <button
                        onClick={onClose}
                        className="w-full bg-white text-black font-black py-4 rounded-xl hover:bg-gray-200 transition-colors uppercase tracking-tighter shadow-lg active:scale-[0.98] transform cursor-pointer"
                    >
                        {isPollOnly ? 'Remind me tomorrow' : "I've read and understood"}
                    </button>
                    <p className="text-center text-[10px] text-gray-500 mt-4 flex items-center justify-center gap-1 uppercase tracking-widest font-bold">
                        <Info size={12} />{' '}
                        {isPollOnly
                            ? 'Shown once per day until you vote'
                            : 'This will not be shown again'}
                    </p>
                </div>
            </div>
        </ModalLayout>
    );
};
