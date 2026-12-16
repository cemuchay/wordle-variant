import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Bot, Crown, Star, X } from 'lucide-react';
import { ACTIVITY_TIERS, type ActivityTierConfig } from '../../constants/activityLevels';

export type BadgeInfoType = 'weekly' | 'bot_marathon' | 'activity_star';

interface BadgeInfoModalProps {
    badgeType: BadgeInfoType;
    activityTier?: ActivityTierConfig;
    effectiveSeconds?: number;
    onClose: () => void;
}

export const BadgeInfoModal: React.FC<BadgeInfoModalProps> = ({
    badgeType,
    activityTier,
    onClose,
}) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    const handleBackdropClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        onClose();
    };

    const handleCardClick = (e: React.MouseEvent) => {
        e.stopPropagation();
    };

    const starTiers = ACTIVITY_TIERS.filter((t) => t.hasStar);

    const content = (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-in fade-in duration-150"
            onClick={handleBackdropClick}
            role="dialog"
            aria-modal="true"
            aria-label="Badge Information"
        >
            <div
                className="relative w-full max-w-xs sm:max-w-sm rounded-3xl bg-gray-950/95 border border-white/12 shadow-2xl p-6 text-center space-y-5 animate-in zoom-in-95 duration-150"
                onClick={handleCardClick}
            >
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1.5 rounded-full bg-white/8 hover:bg-white/15 text-gray-400 hover:text-white transition-colors cursor-pointer"
                    aria-label="Close"
                >
                    <X size={14} />
                </button>

                {badgeType === 'weekly' && (
                    <>
                        <div className="flex flex-col items-center gap-2.5 pt-1">
                            <div className="w-12 h-12 rounded-2xl bg-yellow-500/15 border border-yellow-500/25 flex items-center justify-center">
                                <Crown
                                    size={24}
                                    className="text-yellow-400 drop-shadow-[0_0_6px_rgba(234,179,8,0.5)]"
                                />
                            </div>
                            <div className="space-y-0.5">
                                <h3 className="text-base font-bold text-white tracking-tight">
                                    Weekly Champion
                                </h3>
                                <p className="text-xs text-gray-400">
                                    #1 player from last week
                                </p>
                            </div>
                        </div>

                        <p className="text-[13px] text-gray-300 leading-relaxed">
                            Play the daily game and finish the week on top of the leaderboard. The crown stays next to your name all week long.
                        </p>
                    </>
                )}

                {badgeType === 'bot_marathon' && (
                    <>
                        <div className="flex flex-col items-center gap-2.5 pt-1">
                            <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/25 flex items-center justify-center">
                                <Bot
                                    size={24}
                                    className="text-purple-400 drop-shadow-[0_0_6px_rgba(168,85,247,0.5)]"
                                />
                            </div>
                            <div className="space-y-0.5">
                                <h3 className="text-base font-bold text-white tracking-tight">
                                    Bot Marathon Champion
                                </h3>
                                <p className="text-xs text-gray-400">
                                    #1 in last week&apos;s Bot Marathon
                                </p>
                            </div>
                        </div>

                        <p className="text-[13px] text-gray-300 leading-relaxed">
                            Take on the daily Bot Marathon and finish the week in first place. Your badge stays next to your name all week long.
                        </p>
                    </>
                )}

                {badgeType === 'activity_star' && (
                    <>
                        <div className="flex flex-col items-center gap-2.5 pt-1">
                            <div className="w-12 h-12 rounded-2xl bg-white/8 border border-white/12 flex items-center justify-center">
                                <Star
                                    size={24}
                                    className={`${activityTier?.hasStar ? activityTier.starColorClass : 'text-amber-400'} fill-current`}
                                    style={{ filter: 'drop-shadow(0 0 4px currentColor)' }}
                                />
                            </div>
                            <div className="space-y-0.5">
                                <h3 className="text-base font-bold text-white tracking-tight">
                                    {activityTier?.hasStar ? `${activityTier.name} Star` : 'Activity Stars'}
                                </h3>
                                <p className="text-xs text-gray-400">
                                    Earned just by spending time on Variant
                                </p>
                            </div>
                        </div>

                        <p className="text-[13px] text-gray-300 leading-relaxed">
                            Play, chat, and hang out to grow your star. Your time follows you across all your devices.
                        </p>

                        <div className="grid grid-cols-2 gap-2 text-left">
                            {starTiers.map((t) => {
                                const isCurrent = activityTier?.tier === t.tier;
                                return (
                                    <div
                                        key={t.tier}
                                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${
                                            isCurrent
                                                ? `${t.pillClass} ring-1 ring-white/20`
                                                : 'bg-white/5 border-white/8 text-gray-300'
                                        }`}
                                    >
                                        <span className="flex items-center gap-1.5">
                                            <Star size={12} className={`${t.starColorClass} fill-current`} />
                                            <span>{t.name}</span>
                                        </span>
                                        <span className="text-[11px] opacity-70">
                                            {t.minHours === 1 ? '1 hr' : `${t.minHours} hrs`}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>

                        <p className="text-xs text-gray-400 leading-relaxed">
                            Take a day off anytime. Stay away longer and your star slowly fades — drop back in to keep it shining.
                        </p>
                    </>
                )}

                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-2xl bg-white text-black text-xs font-bold hover:bg-gray-200 transition-colors cursor-pointer"
                >
                    Got it
                </button>
            </div>
        </div>
    );

    if (typeof document === 'undefined') return null;
    return createPortal(content, document.body);
};
