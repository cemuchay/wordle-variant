import {
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  SettingsIcon,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useConfirmation } from "../../hooks/useConfirmation";
import type { AppLayoutHeaderProps } from "./AppLayout";
import { ProtectedAvatar } from "../chat/ProtectedAvatar";
import { NotificationBell } from "../notifications/NotificationBell";
import { CloudSyncMenu } from "../SyncCloudModal";
import formatUsername from "../../utils/formatUsername";
import { ReigningBadge } from "../common/ReigningBadge";
import { ActivityStarBadge } from "../common/ActivityStarBadge";

interface DesktopTopBarProps extends AppLayoutHeaderProps {
  isSidebarCollapsed: boolean;
  onToggleSidebarCollapse: () => void;
  showSidebarToggle: boolean;
}

export const DesktopTopBar = ({
  onOpenSettings,
  onOpenInfo,
  onOpenWeeklyWrapped,
  onReset,
  onRetrySync,
  isGameOver,
  syncStatus,
  isMonday = false,
  hideGameplayActions = false,
  isSidebarCollapsed,
  onToggleSidebarCollapse,
  showSidebarToggle,
}: DesktopTopBarProps) => {
  const { user, signOut } = useAuth();
  const { ask } = useConfirmation();

  const handleSignOut = async () => {
    const confirmed = await ask({
      title: "Sign Out",
      message:
        "Are you sure you want to sign out? Your local game state and statistics will be cleared.",
      confirmLabel: "Sign Out",
      type: "danger",
    });

    if (confirmed) {
      signOut();
    }
  };

  return (
    <header className="w-full h-[52px] shrink-0 px-4 flex items-center justify-between gap-4 bg-[#141416]/85 backdrop-blur-xl border-b border-white/[0.07] z-40">
      {/* Left: Brand + Sidebar Collapse Toggle + Sync Indicator */}
      <div className="flex items-center gap-2.5 min-w-0">
        {showSidebarToggle && (
          <button
            type="button"
            onClick={onToggleSidebarCollapse}
            aria-label={isSidebarCollapsed ? "Expand navigation sidebar" : "Collapse navigation sidebar"}
            title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-white/[0.11] active:scale-95 border border-white/[0.08] text-white/70 hover:text-white flex items-center justify-center transition-all duration-150 cursor-pointer shrink-0"
          >
            {isSidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
          </button>
        )}

        <div className="flex items-center gap-2 select-none">
          <div className="bg-correct/12 px-2.5 py-1 rounded-xl border border-correct/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <span className="text-xs font-black uppercase tracking-[0.14em] text-white">
              Variant<span className="text-correct">.</span>
            </span>
          </div>
        </div>

        <div className="w-px h-4 bg-white/[0.08] mx-0.5" />

        <CloudSyncMenu status={syncStatus} onRetry={onRetrySync} />
      </div>

      {/* Center: Dedicated breathing space for the fixed centered DynamicIslandStatus pill */}
      <div className="flex-1 min-w-[200px] pointer-events-none" aria-hidden="true" />

      {/* Right: Clean Desktop Controls & Profile */}
      <div className="flex items-center gap-1.5 shrink-0">
        {!hideGameplayActions && (
          <>
            <button
              type="button"
              onClick={onReset}
              className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.07] text-white/75 hover:text-white flex items-center justify-center transition-all active:rotate-180 duration-500 cursor-pointer"
              title="Refresh"
              aria-label="Refresh"
            >
              <RotateCcw size={15} />
            </button>
            <div className="w-px h-4 bg-white/[0.08] mx-0.5" />
          </>
        )}

        {user && isMonday && (
          <button
            type="button"
            onClick={onOpenWeeklyWrapped}
            className="h-8 text-[10px] font-bold bg-linear-to-r from-pink-500 to-indigo-600 text-white px-2.5 rounded-xl tracking-wide hover:brightness-110 active:scale-95 transition-all shadow-[0_0_12px_rgba(236,72,153,0.28)] shrink-0 flex items-center gap-1 cursor-pointer"
            title="See your Weekly Wrapped"
          >
            <span>🎁</span>
            <span>Wrapped</span>
          </button>
        )}

        {user && <NotificationBell />}

        {(hideGameplayActions || isGameOver) && (
          <button
            type="button"
            onClick={onOpenInfo}
            className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.07] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Rules & How to Play"
            aria-label="Rules & How to Play"
          >
            <HelpCircle size={16} />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-8 h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.07] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          title="Settings"
          aria-label="Settings"
        >
          <SettingsIcon size={16} />
        </button>

        <div className="w-px h-4 bg-white/[0.08] mx-0.5" />

        {user ? (
          <div className="flex items-center gap-1.5 bg-white/[0.05] hover:bg-white/[0.08] pl-1 pr-2.5 py-1 rounded-full border border-white/[0.1] group relative cursor-pointer transition-colors">
            {user.user_metadata.avatar_url ? (
              <ProtectedAvatar
                userId={user.id}
                src={user.user_metadata.avatar_url}
                username={
                  user.user_metadata.username ||
                  formatUsername(user.user_metadata.full_name) ||
                  user.email
                }
                className="w-5 h-5 rounded-full border border-white/15"
              />
            ) : (
              <div className="w-5 h-5 rounded-full border border-white/15 flex items-center justify-center bg-white/10 text-[8px] font-black uppercase text-white shrink-0">
                {(
                  user.user_metadata.username ||
                  formatUsername(user.user_metadata.full_name) ||
                  user.email ||
                  "?"
                ).substring(0, 2)}
              </div>
            )}
            <span className="text-[11px] font-semibold text-white/85 truncate max-w-[110px]">
              {user.user_metadata.username ||
                formatUsername(user.user_metadata.full_name) ||
                user.email?.split("@")[0]}
            </span>
            <ReigningBadge userId={user.id} type="weekly" className="inline-flex" />
            <ReigningBadge userId={user.id} type="bot_marathon" className="inline-flex" />
            <ActivityStarBadge userId={user.id} className="inline-flex" />
            <button
              type="button"
              onClick={handleSignOut}
              className="absolute -bottom-8 right-0 bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity z-50 whitespace-nowrap cursor-pointer shadow-lg"
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent("open-auth-modal"))}
            className="h-8 text-[11px] font-semibold bg-white text-black px-3 rounded-xl hover:bg-white/90 active:scale-95 transition-all cursor-pointer"
          >
            Sign in
          </button>
        )}
      </div>
    </header>
  );
};
