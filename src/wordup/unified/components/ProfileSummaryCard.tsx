import { WordUpAvatar } from "../../shared/WordUpAvatar";
import formatUsername from "@/utils/formatUsername";
import { Crown, Flame, Sparkles, Trophy } from "lucide-react";
import type { ProfileStats, TopicCategoryProgress } from "../../shared/types";
import { CATEGORIES } from "../../shared/constants";
import {
    formatXp,
    getLevelFromXp,
    getLevelTierClasses,
    getNextMonthlyResetCountdownWat,
    getQuizUpTopicTitle,
} from "../../shared/quizupRanking";

interface ProfileSummaryCardProps {
    userStats: ProfileStats | null;
    topicProgressMap?: Record<string, TopicCategoryProgress>;
    monthlyTotalXp?: number;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    currentUser: any;
    getRankColor?: (rankName: string) => string;
}

const ProfileSummaryCard = ({
    userStats,
    topicProgressMap = {},
    monthlyTotalXp = 0,
    currentUser,
}: ProfileSummaryCardProps) => {
    if (!userStats) return null;

    const currentStreak = Math.max(0, userStats.current_win_streak ?? 0);
    const maxStreak = Math.max(currentStreak, userStats.max_win_streak ?? 0);

    const topicList = Object.values(topicProgressMap);
    const strongestTopic = topicList.length > 0
        ? topicList.reduce((best, cur) => (cur.xp > best.xp ? cur : best), topicList[0])
        : null;
    const totalLevel = Math.max(
        1,
        userStats.total_level ??
            (topicList.length > 0
                ? topicList.reduce((acc, t) => acc + t.level, 0)
                : getLevelFromXp(userStats.xp)),
    );
    const displayMonthlyXp = monthlyTotalXp || userStats.monthly_xp || 0;
    const countdown = getNextMonthlyResetCountdownWat();

    const strongestTopicName = strongestTopic
        ? CATEGORIES.find((c) => c.id === strongestTopic.category)?.name || strongestTopic.category
        : null;
    const strongestTitle = strongestTopic
        ? getQuizUpTopicTitle(strongestTopic.category, strongestTopic.level)
        : "WordUp Challenger";

    const isHot = currentStreak >= 3;
    const isBlazing = currentStreak >= 5;
    const isNewBest = currentStreak >= 2 && currentStreak === maxStreak;
    const isOneAway = maxStreak >= 2 && currentStreak === maxStreak - 1;

    const streakSubtitle =
        currentStreak === 0
            ? "Win 1 to ignite"
            : currentStreak <= 2
              ? "Heating up"
              : currentStreak <= 4
                ? "On fire!"
                : "Unstoppable";

    const flameColor =
        currentStreak === 0
            ? "text-white/30"
            : currentStreak <= 2
              ? "text-amber-400"
              : isBlazing
                ? "text-amber-300"
                : "text-[#E85151]";

    const flameFill =
        currentStreak === 0
            ? "none"
            : currentStreak <= 2
              ? "#fbbf24"
              : isBlazing
                ? "#fcd34d"
                : "#E85151";

    const streakCardStyle = isBlazing
        ? "bg-linear-to-r from-amber-500/20 via-[#E85151]/20 to-amber-500/10 border-amber-400/40 shadow-sm shadow-amber-500/10"
        : isHot
          ? "bg-[#E85151]/15 border-[#E85151]/35"
          : currentStreak > 0
            ? "bg-amber-500/10 border-amber-500/25"
            : "bg-black/25 border-white/10";

    return (
        <div className="relative overflow-hidden bg-linear-to-r from-[#E85151]/15 to-[#E85151]/5 border border-[#E85151]/20 rounded-2xl p-4 shadow-md space-y-3">
            {/* Top Row: Identity + Level/Title + Monthly XP */}
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full border-2 border-[#E85151] overflow-hidden flex items-center justify-center bg-black/40 shrink-0">
                        <WordUpAvatar
                            userId={currentUser?.id}
                            src={currentUser?.user_metadata?.avatar_url}
                            username={formatUsername(currentUser?.user_metadata?.full_name)}
                            className="w-full h-full"
                        />
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-sm font-black text-white leading-none mb-1.5 truncate">
                            {formatUsername(currentUser?.user_metadata?.full_name) || "Player"}
                        </h3>
                        <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded-md border inline-block ${getLevelTierClasses(totalLevel)}`}>
                                Total Lv {totalLevel}
                            </span>
                            <span className="text-[9.5px] font-bold text-white/70 truncate">
                                {strongestTopicName ? `${strongestTitle} • ${strongestTopicName}` : strongestTitle}
                            </span>
                        </div>
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <p className="text-[8.5px] text-amber-300/90 font-black uppercase tracking-wider">
                        {countdown.shortMonthLabel} XP
                    </p>
                    <p className="text-base font-black text-white flex items-center gap-1 justify-end leading-tight mt-0.5 tabular-nums">
                        <Trophy size={14} className="text-amber-400" />
                        {formatXp(displayMonthlyXp)}
                    </p>
                    <p className="text-[8.5px] text-white/50 font-bold tabular-nums flex items-center justify-end gap-0.5 mt-0.5">
                        <Sparkles size={9} className="text-[#E85151]" />
                        {formatXp(userStats.xp)} All-Time
                    </p>
                </div>
            </div>

            {/* Bottom Row: Win Streak + Max Win Streak */}
            <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-white/10">
                {/* Active Win Streak */}
                <div className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-all ${streakCardStyle}`}>
                    <div className="min-w-0">
                        <p className="text-[8.5px] font-black uppercase tracking-widest text-white/70 leading-none">
                            Win Streak
                        </p>
                        <p className="text-[9.5px] font-bold text-white/85 truncate mt-1 leading-none">
                            {streakSubtitle}
                        </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <Flame
                            size={18}
                            fill={flameFill}
                            className={`${flameColor} ${isHot ? "animate-pulse" : ""}`}
                        />
                        <span className={`text-lg font-black tabular-nums leading-none ${currentStreak > 0 ? "text-white" : "text-white/50"}`}>
                            {currentStreak}
                        </span>
                    </div>
                </div>

                {/* All-Time Max Win Streak */}
                <div className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition-all ${isNewBest ? "bg-amber-500/15 border-amber-400/40" : "bg-black/25 border-white/10"}`}>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1">
                            <p className="text-[8.5px] font-black uppercase tracking-widest text-white/70 leading-none">
                                Best Streak
                            </p>
                            {isNewBest && (
                                <span className="text-[7px] font-black uppercase tracking-wider px-1 py-0.5 rounded bg-amber-400 text-black leading-none">
                                    PB
                                </span>
                            )}
                        </div>
                        <p className={`text-[9.5px] font-bold truncate mt-1 leading-none ${isNewBest ? "text-amber-300" : isOneAway ? "text-[#E85151]" : "text-white/65"}`}>
                            {isNewBest
                                ? "New record!"
                                : isOneAway
                                  ? "1 win from best!"
                                  : maxStreak > 0
                                    ? "All-time best"
                                    : "Set your best"}
                        </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <Crown
                            size={16}
                            className={maxStreak > 0 ? "text-amber-400" : "text-white/30"}
                        />
                        <span className={`text-lg font-black tabular-nums leading-none ${maxStreak > 0 ? "text-white" : "text-white/50"}`}>
                            {maxStreak}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProfileSummaryCard;
