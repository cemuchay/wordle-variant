import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Clock, Play, RefreshCw, Swords } from "lucide-react";
import { WordUpAvatar } from "../../shared/WordUpAvatar";
import { CATEGORIES } from "../../shared/constants";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE } from "../../shared/categorySelectConstants";
import {
    formatRelativeMatchTime,
    isMyTurnInPendingMatch,
    sortPendingMatches,
} from "../../shared/streakUtils";

interface PendingGamesSectionProps {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pendingMatches: any[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    currentUser: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onPlayAsyncTurn: (match: any) => void;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onSelectHistoryMatch?: (match: any) => void;
    onRefreshPending?: () => void | Promise<void>;
    /**
     * - "all": combined view (Your Turn pinned above Waiting)
     * - "actionable": top-of-lobby urgent "Your Turn" card
     * - "waiting": calm below-topics "Waiting on Opponent" card
     */
    variant?: "all" | "actionable" | "waiting";
}

const DEFAULT_VISIBLE_COUNT = 3;

const PendingGamesSection = ({
    pendingMatches,
    currentUser,
    onPlayAsyncTurn,
    onSelectHistoryMatch,
    onRefreshPending,
    variant = "all",
}: PendingGamesSectionProps) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const sortedMatches = useMemo(
        () => sortPendingMatches(pendingMatches || [], currentUser?.id),
        [pendingMatches, currentUser?.id],
    );

    if (sortedMatches.length === 0) {
        return null;
    }

    const yourTurnCount = sortedMatches.filter((m) =>
        isMyTurnInPendingMatch(m, currentUser?.id),
    ).length;

    const visibleMatches = isExpanded
        ? sortedMatches
        : sortedMatches.slice(0, DEFAULT_VISIBLE_COUNT);
    const hiddenCount = sortedMatches.length - visibleMatches.length;

    const isWaitingVariant = variant === "waiting";
    const sectionTitle = isWaitingVariant
        ? "Waiting on Opponent"
        : variant === "actionable"
          ? "Your Turn"
          : "Pending Games";

    const containerClasses = isWaitingVariant
        ? "space-y-2.5 bg-white/4 border border-white/10 rounded-2xl p-3.5 shadow-sm"
        : "space-y-2.5 bg-linear-to-br from-[#E85151]/12 via-white/5 to-white/3 border border-[#E85151]/30 rounded-2xl p-3.5 shadow-lg";

    const iconBoxClasses = isWaitingVariant
        ? "w-6 h-6 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300 shrink-0"
        : "w-6 h-6 rounded-lg bg-[#E85151]/20 border border-[#E85151]/35 flex items-center justify-center text-[#E85151] shrink-0";

    const handleRefresh = async () => {
        if (!onRefreshPending || isRefreshing) return;
        setIsRefreshing(true);
        try {
            await onRefreshPending();
        } finally {
            setTimeout(() => setIsRefreshing(false), 350);
        }
    };

    return (
        <div className={containerClasses}>
            {/* Section Header */}
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <div className={iconBoxClasses}>
                        {isWaitingVariant ? <Clock size={13} /> : <Swords size={13} />}
                    </div>
                    <h3 className="text-xs font-black uppercase tracking-wider text-white truncate">
                        {sectionTitle}
                    </h3>
                    {!isWaitingVariant && yourTurnCount > 0 ? (
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E85151] text-white shadow-sm shadow-[#E85151]/30 shrink-0 animate-pulse">
                            {yourTurnCount} {variant === "actionable" ? "Ready" : "Your Turn"}
                        </span>
                    ) : (
                        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 shrink-0">
                            {sortedMatches.length} Waiting
                        </span>
                    )}
                </div>

                {onRefreshPending && (
                    <button
                        type="button"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="text-white/60 hover:text-white transition-all cursor-pointer p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-50 shrink-0"
                        title="Refresh Pending Games"
                    >
                        <RefreshCw size={12} className={isRefreshing ? "animate-spin" : ""} />
                    </button>
                )}
            </div>

            {/* Pending Match List */}
            <div className="space-y-2">
                {visibleMatches.map((match) => {
                    const isP1 = match.player1_id === currentUser?.id;
                    const oppProfile = isP1 ? match.player2 : match.player1;
                    const oppId = isP1 ? match.player2_id : match.player1_id;
                    const oppName = oppProfile?.username || "Opponent";
                    const myTurn = isMyTurnInPendingMatch(match, currentUser?.id);

                    const catObj = CATEGORIES.find((c) => c.id === match.category);
                    const catStyle = CATEGORY_STYLE_MAP[match.category] || DEFAULT_STYLE;
                    const relativeTime = formatRelativeMatchTime(match.updated_at || match.created_at);

                    return (
                        <div
                            key={match.id}
                            className={`flex items-center justify-between gap-2.5 rounded-xl p-2.5 border transition-all ${
                                myTurn
                                    ? "bg-black/45 border-[#E85151]/35 shadow-sm"
                                    : "bg-black/25 border-white/10"
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="relative shrink-0">
                                    <WordUpAvatar
                                        userId={oppId}
                                        src={oppProfile?.avatar_url}
                                        username={oppName}
                                        className={`w-9 h-9 rounded-full border ${
                                            myTurn ? "border-[#E85151]/70" : "border-white/15"
                                        }`}
                                    />
                                    <span
                                        className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full bg-[#1a1a1a] border border-white/15 flex items-center justify-center text-[10px] leading-none"
                                        title={catObj?.name || match.category}
                                    >
                                        {catStyle.emoji}
                                    </span>
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <p className="text-xs font-black text-white truncate">
                                            vs {oppName}
                                        </p>
                                        {myTurn && (
                                            <span className="text-[7.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#E85151]/20 border border-[#E85151]/35 text-[#ff8585] shrink-0">
                                                Your Turn
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[10px] text-white/65 font-bold uppercase tracking-wide truncate mt-0.5 flex items-center gap-1">
                                        <span className="truncate">{catObj?.name || match.category?.replace(/_/g, " ") || "Trivia"}</span>
                                        {relativeTime && (
                                            <>
                                                <span className="text-white/30">•</span>
                                                <span className="inline-flex items-center gap-0.5 text-white/50 normal-case font-semibold shrink-0">
                                                    <Clock size={9} />
                                                    {relativeTime}
                                                </span>
                                            </>
                                        )}
                                    </p>
                                </div>
                            </div>

                            {myTurn ? (
                                <button
                                    type="button"
                                    onClick={() => onPlayAsyncTurn(match)}
                                    className="bg-[#E85151] hover:bg-[#d44343] text-white text-[9.5px] font-black uppercase tracking-wider px-3 py-2 rounded-xl shadow-md shadow-[#E85151]/25 cursor-pointer transition-all active:scale-95 flex items-center gap-1 shrink-0"
                                >
                                    <Play size={10} fill="white" />
                                    <span>Play</span>
                                </button>
                            ) : onSelectHistoryMatch ? (
                                <button
                                    type="button"
                                    onClick={() => onSelectHistoryMatch(match)}
                                    className="text-[8.5px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
                                >
                                    Waiting
                                </button>
                            ) : (
                                <span className="text-[8.5px] font-black uppercase tracking-wider text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-1.5 rounded-lg shrink-0">
                                    Waiting
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Expand / Collapse Toggle */}
            {sortedMatches.length > DEFAULT_VISIBLE_COUNT && (
                <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    className="w-full py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-widest text-white/75 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                    {isExpanded ? (
                        <>
                            <span>Show Less</span>
                            <ChevronUp size={13} />
                        </>
                    ) : (
                        <>
                            <span>Show {hiddenCount} More {isWaitingVariant ? "Waiting" : "Pending"}</span>
                            <ChevronDown size={13} />
                        </>
                    )}
                </button>
            )}
        </div>
    );
};

export default PendingGamesSection;
