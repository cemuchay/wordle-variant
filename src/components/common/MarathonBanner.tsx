/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, ChevronRight, History, Sparkles, Trophy, Swords, Users } from 'lucide-react';
import formatUsername from '../../utils/formatUsername';
import { DAILY_CONFIG, URGENT_CONFIG } from '../../constants/marathon';
import { getUserMarathonDailyStatus } from '../../utils/marathon';

interface MarathonBannerProps {
    challenges: any[];
    onClick: (challenge: any) => void;
    className?: string;
    showTimer?: boolean;
    allowFallbackShell?: boolean;
    compactWhenCompleted?: boolean;
    currentUserId?: string | null;
    todayDate?: string;
    lastVisitedChallengeId?: string | null;
}

const BannerItem = ({
    challenge,
    onClick,
    showTimer,
    navigation,
    compactWhenCompleted = false,
    currentUserId,
    todayDate,
    isLastVisited = false,
}: {
    challenge: any;
    onClick: (c: any) => void;
    showTimer: boolean;
    navigation?: React.ReactNode;
    compactWhenCompleted?: boolean;
    currentUserId?: string | null;
    todayDate?: string;
    isLastVisited?: boolean;
}) => {
    const [timeLeft, setTimeLeft] = useState<string>('');
    const [isUrgent, setIsUrgent] = useState(false);
    const dayIndex = new Date().getDay();
    const config = isUrgent ? URGENT_CONFIG : DAILY_CONFIG[dayIndex];

    useEffect(() => {
        const expiresAtStr = challenge?.expires_at || challenge?.challenge?.expires_at;
        if (!expiresAtStr) return;

        const calculateTimeLeft = () => {
            const expiresAt = new Date(expiresAtStr).getTime();
            const now = new Date().getTime();
            const difference = expiresAt - now;

            if (difference <= 0) {
                setTimeLeft('Expired');
                setIsUrgent(false);
                return;
            }

            const hoursLeft = difference / (1000 * 60 * 60);
            setIsUrgent(hoursLeft < 18);

            const days = Math.floor(difference / (1000 * 60 * 60 * 24));
            const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

            const parts = [];
            if (days > 0) parts.push(`${days}d`);
            if (hours > 0 || days > 0) parts.push(`${hours}h`);
            if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);

            setTimeLeft(parts.join(' '));
        };

        calculateTimeLeft();
        const timer = setInterval(calculateTimeLeft, 60000);

        return () => clearInterval(timer);
    }, [challenge]);

    const participants = challenge?.challenge?.participants || [];

    const participantCount = participants.length;
    const gamesPlayed = participants.reduce((sum: number, p: any) => {
        return sum + (p.marathon_progress?.filter((g: any) => g.status === 'completed' || g.status === 'timed_out').length || 0);
    }, 0);
    const leader = [...participants].filter((p: any) => p.profiles?.username).sort((a: any, b: any) => (b.score || 0) - (a.score || 0))[0];

    const dailyStatus = useMemo(
        () => getUserMarathonDailyStatus(challenge, currentUserId, todayDate),
        [challenge, currentUserId, todayDate]
    );

    if (compactWhenCompleted && dailyStatus.isCompletedToday) {
        return (
            <div
                onClick={() => onClick(challenge)}
                className={`w-full text-left bg-linear-to-r ${config.bg} border ${config.border} px-3 py-2.5 rounded-2xl ${config.hoverBorder} transition-all duration-300 relative overflow-hidden flex items-center justify-between gap-2 shadow-lg backdrop-blur-md group cursor-pointer`}
            >
                <div className="flex items-center gap-2 min-w-0 relative z-10">
                    <CheckCircle2 size={17} className="text-emerald-400 shrink-0" />
                    <div className="min-w-0 flex flex-col">
                        <span className="text-xs font-black uppercase tracking-wide text-white leading-tight truncate">
                            Played for today
                        </span>
                        <span className="text-[10px] font-semibold text-white/65 leading-tight truncate">
                            Daily Marathon
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 relative z-10">
                    {leader && leader.score > 0 ? (
                        <span className="flex items-center gap-1 px-2 py-1 rounded-full bg-black/30 border border-white/10 text-[10px] text-white">
                            <Trophy size={11} className={config.textAccent} />
                            <span className="font-semibold uppercase max-w-[85px] truncate">
                                {formatUsername(leader.profiles.username)}
                            </span>
                            <span className="font-black tabular-nums">{leader.score}</span>
                        </span>
                    ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-white/70">
                            Leaderboard
                        </span>
                    )}
                    {navigation}
                    <ChevronRight size={14} className="text-white/60 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>
            </div>
        );
    }

    return (
        <div
            onClick={() => onClick(challenge)}
            data-last-visited={isLastVisited ? "true" : undefined}
            className={`w-full text-left bg-linear-to-r ${config.bg} border ${
                isLastVisited
                    ? 'border-correct/60 ring-1 ring-correct/50 shadow-[0_0_24px_rgba(34,197,94,0.16)]'
                    : `${config.border} shadow-xl`
            } p-2 sm:p-2 sm:px-3 rounded-2xl ${config.hoverBorder} transition-all duration-300 relative overflow-hidden flex flex-col gap-3 backdrop-blur-md group cursor-pointer`}
        >
            <div className={`absolute top-0 right-0 h-14 w-30 bg-white/5 blur-3xl -mr-12 -mt-12 pointer-events-none group-hover:bg-white/10 transition-colors duration-500`} />

            <div className="flex items-center justify-between w-full relative z-10">
                <div className="flex items-center gap-2 flex-wrap">
                    <span className={`flex items-center gap-1.5 px-1.5 py-1 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-widest ${config.accent} text-white border border-white/10 shadow-[0_0_10px_rgba(255,255,255,0.1)]`}>
                        <Sparkles size={12} className="animate-pulse" />
                        Daily Marathon
                    </span>
                    {isLastVisited && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-correct/20 border border-correct/40 text-correct text-[9px] font-black uppercase tracking-widest">
                            <History size={10} />
                            Last Visited
                        </span>
                    )}
                    {showTimer && timeLeft && (
                        <span className="text-[11px] text-white/60 font-medium">
                            {timeLeft !== 'Expired' ? (
                                <>Ends in <span className={`${config.textAccent} font-black tabular-nums`}>{timeLeft}</span></>
                            ) : (
                                <span className="text-rose-400 font-black">Expired</span>
                            )}
                        </span>
                    )}
                </div>
                {navigation ? navigation : (
                    <span className=" text-[8px] sm:text-[10px] font-black text-white uppercase tracking-wider font-mono">
                        Host: Variant Bot
                    </span>
                )}
            </div>

            <div className="relative z-10 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-black text-white uppercase tracking-tight group-hover:translate-x-1 transition-transform duration-300 flex items-center gap-2">
                        {config.title}
                    </h3>
                    {dailyStatus.dailyQuota > 0 && (
                        <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 tabular-nums ${
                                dailyStatus.completedToday > 0
                                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                    : 'bg-white/10 border-white/15 text-white/80'
                            }`}
                        >
                            {dailyStatus.completedToday}/{dailyStatus.dailyQuota} today
                        </span>
                    )}
                </div>
                <div className="flex items-end justify-between gap-4">
                    <p className="text-[11px] text-white mt-0.5 font-medium leading-relaxed">
                        {config.description}
                    </p>
                    <span className={`text-[10px] font-black uppercase tracking-wider ${config.textAccent} flex items-center gap-1 group-hover:gap-2 transition-all shrink-0 mb-0.5`}>
                        Play Now &rarr;
                    </span>
                </div>
                <div className="flex items-center gap-3 text-[10px] text-white/30 mt-1 min-h-[16px]">
                    {participantCount > 0 ? (
                        <>
                            {leader && leader.score > 0 && (
                                <span className="flex items-center gap-1 text-white">
                                    <Trophy size={11} className={config.textAccent} />
                                    <span className="font-medium text-white uppercase">{formatUsername(leader.profiles.username)}</span>
                                    <span className="font-black tabular-nums">{leader.score}</span>
                                </span>
                            )}
                            <span className="flex items-center gap-1 text-white">
                                <Swords size={11} />
                                <span className="font-black tabular-nums">{gamesPlayed}</span>
                                <span className="text-white/20">games</span>
                            </span>
                            <span className="flex items-center gap-1 text-white">
                                <Users size={11} />
                                <span className="font-black tabular-nums">{participantCount}</span>
                            </span>
                        </>
                    ) : (
                        <div className="flex items-center gap-3 opacity-40">
                            <span className="h-2.5 w-20 bg-white/15 rounded animate-pulse inline-block" />
                            <span className="h-2.5 w-14 bg-white/10 rounded animate-pulse inline-block" />
                            <span className="h-2.5 w-8 bg-white/10 rounded animate-pulse inline-block" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export const MarathonBanner = ({
    challenges,
    onClick,
    className,
    showTimer = true,
    allowFallbackShell = false,
    compactWhenCompleted = false,
    currentUserId,
    todayDate,
    lastVisitedChallengeId,
}: MarathonBannerProps) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [direction, setDirection] = useState(0);

    const sortedChallenges = useMemo(() => {
        if (challenges.length === 0 && allowFallbackShell) {
            return [{ id: 'daily-marathon-shell', is_bot_marathon: true, challenge: { id: 'daily-marathon-shell', is_bot_marathon: true, participants: [] } }];
        }
        return [...challenges].sort((a, b) => {
            const dateA = new Date(a.expires_at || a.challenge?.expires_at).getTime();
            const dateB = new Date(b.expires_at || b.challenge?.expires_at).getTime();
            return dateA - dateB;
        });
    }, [challenges, allowFallbackShell]);

    useEffect(() => {
        if (!lastVisitedChallengeId || sortedChallenges.length <= 1) return;
        const matchIdx = sortedChallenges.findIndex(
            (c) => (c.challenge_id || c.challenge?.id || c.id) === lastVisitedChallengeId
        );
        if (matchIdx >= 0) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setCurrentIndex(matchIdx);
        }
    }, [lastVisitedChallengeId, sortedChallenges]);

    const paginate = (newDirection: number) => {
        setDirection(newDirection);
        setCurrentIndex((prev) => (prev + newDirection + sortedChallenges.length) % sortedChallenges.length);
    };

    if (sortedChallenges.length === 0) return null;

    const navigationUI = sortedChallenges.length > 1 ? (
        <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
            <div className="bg-black/40 backdrop-blur-sm px-1.5 py-0.5 rounded-md border border-white/10 flex items-center gap-1">
                <span className="text-[9px] font-black text-white/90">
                    {currentIndex + 1}/{sortedChallenges.length}
                </span>
            </div>
            <div className="flex gap-1">
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        paginate(-1);
                    }}
                    className="w-5 h-5 flex items-center justify-center bg-black/40 backdrop-blur-sm rounded-full border border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                    &larr;
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        paginate(1);
                    }}
                    className="w-5 h-5 flex items-center justify-center bg-black/40 backdrop-blur-sm rounded-full border border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                    &rarr;
                </button>
            </div>
        </div>
    ) : undefined;

    const variants = {
        enter: (direction: number) => ({
            opacity: 0,
            x: direction > 0 ? 100 : -100,
            filter: 'blur(10px)'
        }),
        center: {
            opacity: 1,
            x: 0,
            filter: 'blur(0px)'
        },
        exit: (direction: number) => ({
            opacity: 0,
            x: direction > 0 ? -100 : 100,
            filter: 'blur(10px)'
        })
    };

    return (
        <div className={`relative w-full overflow-hidden ${className}`}>
            <AnimatePresence mode="popLayout" initial={false} custom={direction}>
                <motion.div
                    key={sortedChallenges[currentIndex].id || sortedChallenges[currentIndex].challenge?.id}
                    custom={direction}
                    variants={variants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 30,
                        opacity: { duration: 0.2 }
                    }}
                    drag={sortedChallenges.length > 1 ? "x" : false}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.7}
                    onDragEnd={(_, info) => {
                        if (info.offset.x < -50) {
                            paginate(1);
                        } else if (info.offset.x > 50) {
                            paginate(-1);
                        }
                    }}
                    className="w-full touch-pan-y"
                >
                    <BannerItem
                        challenge={sortedChallenges[currentIndex]}
                        onClick={onClick}
                        showTimer={showTimer}
                        navigation={navigationUI}
                        compactWhenCompleted={compactWhenCompleted}
                        currentUserId={currentUserId}
                        todayDate={todayDate}
                        isLastVisited={
                            Boolean(lastVisitedChallengeId) &&
                            (sortedChallenges[currentIndex].challenge_id ||
                                sortedChallenges[currentIndex].challenge?.id ||
                                sortedChallenges[currentIndex].id) === lastVisitedChallengeId
                        }
                    />
                </motion.div>
            </AnimatePresence>
        </div>
    );
};
