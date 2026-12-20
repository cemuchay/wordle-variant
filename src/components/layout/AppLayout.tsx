import React, { useCallback, useEffect, useState } from 'react';
import { AppHeader } from './AppHeader';
import { AppNavigation } from './AppNavigation';
import { DesktopTopBar } from './DesktopTopBar';
import { DesktopSidebar } from './DesktopSidebar';
import { DynamicIslandStatus } from '../DynamicIslandStatus';
import { useAppStore } from '../../store/useAppStore';
import { useApp } from '../../context/AppContext';
import { useIsResponsive } from '../../hooks/useResponsive';
import { applyTheme } from '../../utils/theme';
import { safeLocalStorage } from '../../utils/storage';
import type { SyncStatus } from '../../types/game';

export interface AppLayoutHeaderProps {
    onOpenSettings: () => void;
    onOpenSidebar?: () => void;
    onOpenSearch?: () => void;
    onOpenInfo?: () => void;
    onOpenWeeklyWrapped?: () => void;
    onOpenMoreGames?: () => void;
    moreGamesUnreadCount?: number;
    onHint: () => void;
    onReset: () => void;
    onShare: () => void;
    onRetrySync: () => void;
    isGameOver: boolean;
    isRevealing?: boolean;
    usedHint: boolean;
    canShowHint: boolean;
    isHintLocked?: boolean;
    syncStatus: SyncStatus;
    isMonday?: boolean;
    hideGameplayActions?: boolean;
}

export interface AppLayoutNavigationProps {
    activeItem: 'play' | 'chat' | 'leaderboard' | 'challenges' | 'wordup' | 'more';
    onNavigate: (item: 'play' | 'chat' | 'leaderboard' | 'challenges' | 'wordup' | 'more') => void;
    onPrefetch?: (item: 'play' | 'chat' | 'leaderboard' | 'challenges' | 'wordup' | 'more') => void;
    challengeUnreadCount: number;
    chatUnreadCount: number;
    wordupUnreadCount?: number;
    userId?: string;
}

export interface AppLayoutProps {
    children: React.ReactNode;
    hideHeader?: boolean;
    hideNavigation?: boolean;
    headerProps?: AppLayoutHeaderProps;
    navigationProps?: AppLayoutNavigationProps;
    theme?: 'dark' | 'light' | 'wordup' | string;
    className?: string;
}

const DESKTOP_SIDEBAR_COLLAPSED_KEY = 'variant_desktop_sidebar_collapsed';

export const AppLayout = ({
    children,
    hideHeader = false,
    hideNavigation = false,
    headerProps,
    navigationProps,
    theme,
    className = '',
}: AppLayoutProps) => {
    const preferences = useAppStore(s => s.preferences);
    const setPreferences = useAppStore(s => s.setPreferences);
    const { isDesktopShell } = useIsResponsive();

    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
        try {
            return safeLocalStorage.getItem(DESKTOP_SIDEBAR_COLLAPSED_KEY) === 'true';
        } catch {
            return false;
        }
    });

    const handleToggleSidebarCollapse = useCallback(() => {
        setIsSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                safeLocalStorage.setItem(DESKTOP_SIDEBAR_COLLAPSED_KEY, String(next));
            } catch {
                // Ignore storage errors
            }
            return next;
        });
    }, []);

    // Dynamic theme updates when prop is provided
    useEffect(() => {
        if (theme) {
            applyTheme(theme);
            if (theme === 'dark' || theme === 'light') {
                if (preferences.theme !== theme) {
                    setPreferences({ ...preferences, theme });
                }
            }
        }
    }, [theme, preferences, setPreferences]);

    const { isDynamicIslandVisible } = useApp();

    if (isDesktopShell) {
        const showDesktopTopBar = !hideHeader && Boolean(headerProps);
        const showDesktopSidebar = !hideNavigation && Boolean(navigationProps);

        return (
            <div
                className={`w-full h-dvh min-h-dvh max-h-dvh flex flex-col flex-1 overflow-hidden bg-dark text-white relative select-none ${className}`}
                style={{
                    backgroundColor: theme && theme.startsWith('#') ? theme : undefined,
                }}
            >
                {/* Built-in Dynamic Island centered in the unified 52px desktop top bar */}
                <DynamicIslandStatus />

                {/* Unified Slim Desktop Top Bar (replaces stacked Island spacer + AppHeader) */}
                {showDesktopTopBar && headerProps ? (
                    <DesktopTopBar
                        {...headerProps}
                        isSidebarCollapsed={isSidebarCollapsed}
                        onToggleSidebarCollapse={handleToggleSidebarCollapse}
                        showSidebarToggle={showDesktopSidebar}
                    />
                ) : (
                    isDynamicIslandVisible && <div className="h-12 shrink-0" aria-hidden="true" />
                )}

                {/* Desktop Body: Left Navigation Rail + Full-Height Workspace */}
                <div className="flex-1 flex min-h-0 w-full relative overflow-hidden">
                    {showDesktopSidebar && navigationProps && (
                        <DesktopSidebar
                            {...navigationProps}
                            collapsed={isSidebarCollapsed}
                        />
                    )}

                    <main className="flex-1 flex flex-col min-w-0 min-h-0 relative overflow-hidden">
                        {children}
                    </main>
                </div>
            </div>
        );
    }

    return (
        <div
            className={`w-full h-dvh min-h-dvh max-h-dvh flex flex-col flex-1 overflow-hidden bg-dark text-white relative select-none ${className}`}
            style={{
                backgroundColor: theme && theme.startsWith('#') ? theme : undefined,
                paddingTop: 'env(safe-area-inset-top, 0px)',
                paddingBottom: '0px',
                paddingLeft: 'env(safe-area-inset-left, 0px)',
                paddingRight: 'env(safe-area-inset-right, 0px)',
            }}
        >
            {/* Built-in Dynamic Island */}
            <DynamicIslandStatus />

            {/* Central Top Clearance Spacer for Dynamic Island */}
            <div className={`flex flex-col flex-1 min-h-0 w-full relative transition-[padding] duration-200 ${isDynamicIslandVisible ? 'pt-10 sm:pt-14' : 'pt-0'}`}>
                {/* Standard App Header */}
                {!hideHeader && headerProps && (
                    <AppHeader {...headerProps} />
                )}

                {/* Main Content Area Slot */}
                <main className="flex-1 flex flex-col min-h-0 w-full relative overflow-hidden">
                    {children}
                </main>
            </div>

            {/* Built-in App Navigation */}
            {!hideNavigation && navigationProps && (
                <AppNavigation {...navigationProps} />
            )}
        </div>
    );
};

export default AppLayout;
