import { useCallback, useMemo } from "react";
import {
  Archive,
  BarChart2,
  CalendarDays,
  Gamepad2,
  History,
  MessageSquare,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useApp } from "../../context/AppContext";
import { useAuth } from "../../hooks/useAuth";
import { useAppStore } from "../../store/useAppStore";
import { prefetchPreviousWords } from "../../services/previousWordsService";
import { ProtectedAvatar } from "../chat/ProtectedAvatar";
import type { AppLayoutNavigationProps } from "./AppLayout";

interface DesktopSidebarProps extends AppLayoutNavigationProps {
  collapsed: boolean;
}

export const DesktopSidebar = ({
  activeItem,
  onNavigate,
  onPrefetch,
  challengeUnreadCount,
  chatUnreadCount,
  wordupUnreadCount,
  userId,
  collapsed,
}: DesktopSidebarProps) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { onlineUsers, date } = useApp();
  const setPreviousWordsOpen = useAppStore((s) => s.setPreviousWordsOpen);

  const otherOnline = useMemo(
    () => onlineUsers.filter((u) => u.id && u.id !== user?.id),
    [onlineUsers, user?.id],
  );

  const primaryItems = useMemo(
    () => [
      { id: "play" as const, label: "Play", icon: Gamepad2 },
      { id: "chat" as const, label: "Chat", icon: MessageSquare, badge: chatUnreadCount, badgeTone: "red" as const },
      { id: "leaderboard" as const, label: "Leaderboard", icon: BarChart2 },
      { id: "challenges" as const, label: "Challenges", icon: Trophy, badge: challengeUnreadCount, badgeTone: "green" as const },
      { id: "more" as const, label: "More Games", icon: Sparkles, badge: wordupUnreadCount, badgeTone: "green" as const },
    ],
    [chatUnreadCount, challengeUnreadCount, wordupUnreadCount],
  );

  const handleOpenArchive = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-free-play", { detail: { mode: "archive" } }));
  }, []);

  const handleOpenDailyEvent = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-challenges"));
  }, []);

  const handleOpenGuestDaily = useCallback(() => {
    window.dispatchEvent(new CustomEvent("open-free-play", { detail: { mode: "guest" } }));
  }, []);

  const handleOpenPreviousWords = useCallback(() => {
    setPreviousWordsOpen(true);
  }, [setPreviousWordsOpen]);

  const handlePrefetchPreviousWords = useCallback(() => {
    void import("../tools/PreviousWordsModal");
    prefetchPreviousWords(!!user, date);
  }, [user, date]);

  return (
    <aside
      aria-label="Desktop navigation"
      className={`h-full shrink-0 flex flex-col bg-[#141416]/80 backdrop-blur-xl border-r border-white/[0.07] transition-[width] duration-200 ease-out overflow-y-auto overflow-x-hidden scrollbar-hide select-none ${
        collapsed ? "w-[68px] px-2 py-3" : "w-[224px] xl:w-[244px] px-3 py-4"
      }`}
    >
      {/* Primary Navigation */}
      <nav className="space-y-1 shrink-0" aria-label="Main sections">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeItem === item.id || (item.id === "more" && activeItem === "wordup");
          const hasBadge = item.badge !== undefined && item.badge > 0;

          return (
            <button
              key={item.id}
              type="button"
              title={collapsed ? item.label : undefined}
              onClick={() => onNavigate(item.id)}
              onPointerEnter={() => {
                onPrefetch?.(item.id);
                if (item.id === "challenges" && userId) {
                  queryClient.prefetchQuery({ queryKey: ["my-challenges", userId] });
                }
              }}
              className={`w-full relative flex items-center ${
                collapsed ? "justify-center px-0 h-10" : "gap-3 px-3 h-10"
              } rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer group ${
                isActive
                  ? "bg-white/[0.1] text-white border border-white/[0.1] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "text-white/65 hover:text-white hover:bg-white/[0.05] border border-transparent"
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-correct"
                />
              )}

              <Icon
                size={17}
                className={`shrink-0 transition-colors ${
                  isActive ? "text-correct" : "text-white/55 group-hover:text-white/90"
                }`}
              />

              {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}

              {hasBadge && !collapsed && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold tabular-nums flex items-center justify-center shrink-0 ${
                    item.badgeTone === "red"
                      ? "bg-rose-500 text-white"
                      : "bg-correct text-black"
                  }`}
                >
                  {item.badge! > 99 ? "99+" : item.badge}
                </span>
              )}

              {hasBadge && collapsed && (
                <span
                  className={`absolute top-1 right-1.5 min-w-[15px] h-[15px] px-1 rounded-full text-[8px] font-black flex items-center justify-center border border-[#141416] ${
                    item.badgeTone === "red"
                      ? "bg-rose-500 text-white"
                      : "bg-correct text-black"
                  }`}
                >
                  {item.badge! > 9 ? "9+" : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Divider */}
      <div className="my-4 border-t border-white/[0.06] shrink-0" />

      {/* Daily Modes */}
      <div className="space-y-1 shrink-0">
        {!collapsed && (
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35 text-left">
            Modes
          </p>
        )}

        <button
          type="button"
          onClick={handleOpenArchive}
          title={collapsed ? "Archive" : undefined}
          className={`w-full flex items-center ${
            collapsed ? "justify-center px-0 h-9" : "gap-3 px-3 h-9"
          } rounded-xl text-[12.5px] font-medium text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer`}
        >
          <Archive size={15} className="text-indigo-300/85 shrink-0" />
          {!collapsed && <span className="truncate text-left">Archive</span>}
        </button>

        <button
          type="button"
          onClick={handleOpenDailyEvent}
          title={collapsed ? "Daily Event" : undefined}
          className={`w-full flex items-center ${
            collapsed ? "justify-center px-0 h-9" : "gap-3 px-3 h-9"
          } rounded-xl text-[12.5px] font-medium text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer`}
        >
          <CalendarDays size={15} className="text-emerald-300/85 shrink-0" />
          {!collapsed && <span className="truncate text-left">Daily Event</span>}
        </button>

        <button
          type="button"
          onClick={handleOpenGuestDaily}
          title={collapsed ? "Guest Daily" : undefined}
          className={`w-full flex items-center ${
            collapsed ? "justify-center px-0 h-9" : "gap-3 px-3 h-9"
          } rounded-xl text-[12.5px] font-medium text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer`}
        >
          <Gamepad2 size={15} className="text-pink-300/85 shrink-0" />
          {!collapsed && <span className="truncate text-left">Guest Daily</span>}
        </button>
      </div>

      {/* Divider */}
      <div className="my-4 border-t border-white/[0.06] shrink-0" />

      {/* Tools */}
      <div className="space-y-1 shrink-0">
        {!collapsed && (
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/35 text-left">
            Tools
          </p>
        )}

        <button
          type="button"
          onClick={handleOpenPreviousWords}
          onPointerEnter={handlePrefetchPreviousWords}
          title={collapsed ? "Previous Words" : undefined}
          className={`w-full flex items-center ${
            collapsed ? "justify-center px-0 h-9" : "gap-3 px-3 h-9"
          } rounded-xl text-[12.5px] font-medium text-white/65 hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer`}
        >
          <History size={15} className="text-emerald-400/85 shrink-0" />
          {!collapsed && <span className="truncate text-left">Previous Words</span>}
        </button>
      </div>

      {/* Footer: Online Presence & Minimal Legal Links */}
      <div className="mt-auto pt-4 space-y-3 shrink-0">
        {user && (
          <button
            type="button"
            onClick={() => onNavigate("chat")}
            title={
              collapsed
                ? `${otherOnline.length} online`
                : undefined
            }
            className={`w-full rounded-xl bg-white/[0.035] hover:bg-white/[0.07] border border-white/[0.07] transition-colors cursor-pointer flex items-center ${
              collapsed ? "justify-center p-2" : "justify-between gap-2 px-3 py-2"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  otherOnline.length > 0 ? "bg-emerald-400" : "bg-white/25"
                }`}
              />
              {!collapsed && (
                <span className="text-[11px] font-medium text-white/65 truncate">
                  {otherOnline.length > 0 ? `${otherOnline.length} online` : "Community"}
                </span>
              )}
            </div>

            {!collapsed && otherOnline.length > 0 && (
              <div className="flex -space-x-1.5 shrink-0">
                {otherOnline.slice(0, 3).map((u) => (
                  <ProtectedAvatar
                    key={u.id}
                    userId={u.id}
                    src={u.avatar_url}
                    username={u.username}
                    className="w-4.5 h-4.5 rounded-full border border-[#141416]"
                  />
                ))}
              </div>
            )}
          </button>
        )}

        {!collapsed && (
          <div className="px-2 flex items-center justify-center gap-1.5 text-[10px] text-white/30">
            <a href="/privacy" className="hover:text-white/65 transition-colors">
              Privacy
            </a>
            <span>·</span>
            <a href="/tos" className="hover:text-white/65 transition-colors">
              Terms
            </a>
            <span>·</span>
            <a href="/deletion" className="hover:text-white/65 transition-colors">
              Data
            </a>
          </div>
        )}
      </div>
    </aside>
  );
};
