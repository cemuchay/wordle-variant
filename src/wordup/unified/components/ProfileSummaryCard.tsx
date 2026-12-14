import { WordUpAvatar } from "../../shared/WordUpAvatar";
import formatUsername from "@/utils/formatUsername";
import { Crown, Flame, Trophy } from "lucide-react";
import type { ProfileStats } from "../../shared/types";

interface ProfileSummaryCardProps {
    userStats: ProfileStats | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    currentUser: any;
    getRankColor: (rankName: string) => string;
}

const ProfileSummaryCard = ({ userStats, currentUser, getRankColor }: ProfileSummaryCardProps) => {
    if (!userStats) return null;

    const currentStreak = Math.max(0, userStats.current_win_streak ?? 0);
    const maxStreak = Math.max(currentStreak, userStats.max_win_streak ?? 0);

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
            {/* Top Row: Identity + ELO */}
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
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-md border inline-block ${getRankColor(userStats.rank_name)}`}>
                            {userStats.rank_name}
                        </span>
                    </div>
                </div>
                <div className="text-right shrink-0">
                    <p className="text-[9px] text-white/75 font-black uppercase tracking-wider">ELO rating</p>
                    <p className="text-lg font-black text-white flex items-center gap-1 justify-end leading-tight mt-0.5">
                        <Trophy size={15} className="text-amber-400" />
                        {userStats.rating}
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
