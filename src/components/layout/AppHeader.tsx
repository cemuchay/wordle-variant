import { HelpCircle, PanelLeft, RotateCcw, SettingsIcon } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useConfirmation } from '../../hooks/useConfirmation';
import { useAppStore } from '../../store/useAppStore';
import type { SyncStatus } from '../../types/game';
import { ProtectedAvatar } from '../chat/ProtectedAvatar';
import { NotificationBell } from '../notifications/NotificationBell';
import { CloudSyncMenu } from '../SyncCloudModal';
import formatUsername from '../../utils/formatUsername';
import { ReigningBadge } from '../common/ReigningBadge';
import { ActivityStarBadge } from '../common/ActivityStarBadge';

interface AppHeaderProps {
    onOpenSettings: () => void;
    onOpenSidebar?: () => void;
    onOpenSearch?: () => void;
    onOpenInfo?: () => void;
    onOpenWeeklyWrapped?: () => void;
    onOpenMoreGames?: () => void;
    moreGamesUnreadCount?: number;
    onHint?: () => void;
    onReset: () => void;
    onShare: () => void;
    onRetrySync: () => void;
    isGameOver: boolean;
    isRevealing?: boolean;
    usedHint?: boolean;
    canShowHint?: boolean;
    isHintLocked?: boolean;
    syncStatus: SyncStatus;
    isMonday?: boolean;
    hideGameplayActions?: boolean;
}

const ICON_SIZE = 20;

export const AppHeader = ({
    onOpenSettings,
    onOpenSidebar,
    onOpenInfo,
    onOpenWeeklyWrapped,
    onReset,
    // onShare,
    onRetrySync,
    // isGameOver,
    syncStatus,
    isMonday = false,
    hideGameplayActions = false
}: AppHeaderProps) => {
    const { user, signOut } = useAuth();
    const { ask } = useConfirmation();
    const isSidebarOpen = useAppStore((s) => s.isSidebarOpen);
    const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
    const setHeaderMenuOpen = useAppStore((s) => s.setHeaderMenuOpen);

    const handleOpenSidebar = () => {
        setHeaderMenuOpen(false);
        if (onOpenSidebar) {
            onOpenSidebar();
        } else {
            setSidebarOpen(true);
        }
    };

    const handleSignOut = async () => {
        const confirmed = await ask({
            title: 'Sign Out',
            message: 'Are you sure you want to sign out? Your local game state and statistics will be cleared.',
            confirmLabel: 'Sign Out',
            type: 'danger'
        });

        if (confirmed) {
            signOut();
        }
    };

    return (
        <header className="w-full max-w-lg mx-auto flex flex-col gap-2 mb-2 shrink-0 pt-2">
            <div className="w-full flex items-center justify-between gap-1 h-10 py-1 px-2 bg-white/5 rounded-2xl border border-white/10">
                {/* Left Side: Sidebar Trigger & Sync Status */}
                <div className="flex items-center gap-1.5 min-w-0">
                    <button
                        type="button"
                        onClick={handleOpenSidebar}
                        aria-label="Open sidebar menu"
                        aria-expanded={isSidebarOpen}
                        title="Menu"
                        className="flex items-center justify-center h-7 w-7 sm:w-auto sm:px-2 sm:gap-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] active:scale-95 border border-white/[0.12] text-white/90 hover:text-white transition-all duration-150 shrink-0 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    >
                        <PanelLeft size={15} className="shrink-0" />
                        <span className="hidden sm:inline text-[11px] font-semibold tracking-tight text-white/90">
                            Menu
                        </span>
                    </button>
                    <CloudSyncMenu status={syncStatus} onRetry={onRetrySync} />
                </div>

                {/* Right Side: Gameplay & App controls & Profile */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    {/* Gameplay Actions */}
                    {!hideGameplayActions && (
                        <>
                            <div className="flex items-center gap-0.5">
                                <button
                                    onClick={onReset}
                                    className="p-1.5 text-white hover:text-white rounded-lg hover:bg-white/5 transition-all active:rotate-180 duration-500 cursor-pointer"
                                    title="Reset"
                                >
                                    <RotateCcw size={ICON_SIZE} />
                                </button>
                            </div>

                            {/* Divider */}
                            <div className="w-px h-3.5 bg-white/10 mx-0.5" />
                        </>
                    )}

                    {/* App Controls */}
                    <div className="flex items-center gap-0.5">

                        {user && isMonday && (
                            <button
                                onClick={onOpenWeeklyWrapped}
                                className="text-[8px] sm:text-[9px] font-black bg-linear-to-r from-pink-500 to-indigo-600 text-white px-2 py-1 rounded-lg uppercase tracking-wider hover:scale-105 active:scale-95 transition-all shadow-[0_0_10px_rgba(236,72,153,0.3)] shrink-0 flex items-center justify-center gap-1 cursor-pointer"
                                title="See your Weekly Wrapped"
                            >
                                🎁
                            </button>
                        )}

                        {user && <NotificationBell />}

                        <button onClick={onOpenInfo} className="text-white hover:text-white transition-colors p-1.5 shrink-0 cursor-pointer" title="Rules & How to Play">
                            <HelpCircle size={ICON_SIZE} />
                        </button>

                        <button onClick={onOpenSettings} className="text-white hover:text-white transition-colors p-1.5 shrink-0 cursor-pointer" title="Settings">
                            <SettingsIcon size={ICON_SIZE} />
                        </button>
                    </div>

                    {/* Divider */}
                    <div className="w-px h-3.5 bg-white/10 mx-0.5" />

                    {/* Profile Area */}
                    {user ? (
                        <div className="flex items-center gap-1 bg-white/5 pl-0.5 pr-2 py-0.5 rounded-full border border-white/10 group relative sm:max-w-none cursor-pointer">
                            {user.user_metadata.avatar_url ? (
                                <ProtectedAvatar
                                    userId={user.id}
                                    src={user.user_metadata.avatar_url}
                                    username={user.user_metadata.username || formatUsername(user.user_metadata.full_name) || user.email}
                                    className="w-4 h-4 rounded-full border border-white/10"
                                />
                            ) : (
                                <div className="w-4 h-4 rounded-full border border-white/10 flex items-center justify-center bg-white/10 text-[7px] font-black uppercase text-white shrink-0">
                                    {(user.user_metadata.username || formatUsername(user.user_metadata.full_name) || user.email || '?').substring(0, 2)}
                                </div>
                            )}
                            <span className="text-[8px] font-black uppercase text-gray-400 truncate max-w-[30px] min-[360px]:max-w-[50px] min-[400px]:max-w-[70px] sm:max-w-none hidden sm:inline">
                                {user.user_metadata.username || formatUsername(user.user_metadata.full_name) || user.email?.split('@')[0]}
                            </span>
                            <ReigningBadge userId={user.id} type="weekly" className="hidden sm:inline-flex" />
                            <ReigningBadge userId={user.id} type="bot_marathon" className="hidden sm:inline-flex" />
                            <ActivityStarBadge userId={user.id} className="hidden sm:inline-flex" />
                            <button
                                onClick={handleSignOut}
                                className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-red-500 text-[8px] font-black px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap cursor-pointer"
                            >
                                LOGOUT
                            </button>
                        </div>
                    ) : (
                        <button
                            onClick={() => window.dispatchEvent(new CustomEvent('open-auth-modal'))}
                            className="text-[8px] sm:text-[9px] font-black bg-white text-black px-2 py-1 rounded-lg uppercase tracking-wider hover:bg-gray-200 transition-colors cursor-pointer"
                        >
                            Login
                        </button>
                    )}
                </div>
            </div>
        </header>
    );
};