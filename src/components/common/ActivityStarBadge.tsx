import React, { useState } from 'react';
import { Star, Info } from 'lucide-react';
import { useActivityLevelsMap } from '../../hooks/queries/useActivityLevels';
import { computeEffectiveSeconds, formatCompactHours, getActivityTier } from '../../utils/activityLevel';
import { BadgeInfoModal } from './BadgeInfoModal';

interface ActivityStarBadgeProps {
    userId: string;
    className?: string;
    size?: number;
    showInfoIcon?: boolean;
}

/**
 * App-wide star badge appended to usernames alongside ReigningBadge (weekly crown & bot award).
 * Performs an O(1) lookup against the single cached activity-levels Map (zero per-row queries).
 */
export const ActivityStarBadge: React.FC<ActivityStarBadgeProps> = ({
    userId,
    className = '',
    size = 14,
    showInfoIcon = true,
}) => {
    const { data: activityMap } = useActivityLevelsMap();
    const [infoOpen, setInfoOpen] = useState(false);

    if (!userId || !activityMap) return null;

    const row = activityMap.get(userId);
    if (!row) return null;

    const effectiveSeconds = computeEffectiveSeconds(row.effective_seconds, row.last_active_at);
    const tier = getActivityTier(effectiveSeconds);

    if (!tier.hasStar) return null;

    const tooltip = `${tier.name} ★ • ${formatCompactHours(effectiveSeconds)} active — tap for info`;

    const handleOpenInfo = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setInfoOpen(true);
    };

    return (
        <>
            <button
                type="button"
                onClick={handleOpenInfo}
                className={`group inline-flex items-center gap-0.5 shrink-0 cursor-pointer focus:outline-none ${className}`}
                title={tooltip}
                aria-label={tooltip}
            >
                <Star
                    size={size}
                    className={`${tier.starColorClass} fill-current drop-shadow-[0_0_3px_var(--tw-shadow-color)] ${tier.glowColorClass}`}
                    style={{ filter: 'drop-shadow(0 0 2px currentColor)' }}
                />
                {showInfoIcon && (
                    <Info
                        size={10}
                        className="text-gray-400/75 group-hover:text-white transition-colors"
                    />
                )}
            </button>
            {infoOpen && (
                <BadgeInfoModal
                    badgeType="activity_star"
                    activityTier={tier}
                    effectiveSeconds={effectiveSeconds}
                    onClose={() => setInfoOpen(false)}
                />
            )}
        </>
    );
};
