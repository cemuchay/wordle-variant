import { useMemo, useState } from "react";
import { Calendar, ChevronRight, Gamepad2, Home, Swords } from "lucide-react";
import { MarathonBanner } from "../common/MarathonBanner";
import { useApp } from "../../context/AppContext";
import { getLocalDateString, getUserMarathonDailyStatus } from "../../utils/marathon";
import { safeLocalStorage } from "../../utils/storage";

interface NextActionCardProps {
  onOpenArchive: () => void;
  onOpenGuestGame: () => void;
  onNavigateWordUp: () => void;
  onNavigateChallenges: () => void;
  isGuestGame?: boolean;
  onReturnHome?: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activeDailyMarathons?: any[];
  isMarathonLoading?: boolean;
  isMarathonError?: boolean;
  setSelectedChallengeId?: (id: string | null) => void;
  setIsChallengeOpen?: (open: boolean) => void;
}

export const NextActionCard: React.FC<NextActionCardProps> = ({
  onOpenArchive,
  onOpenGuestGame,
  onNavigateWordUp,
  onNavigateChallenges,
  isGuestGame = false,
  onReturnHome,
  activeDailyMarathons = [],
  isMarathonLoading = false,
  isMarathonError = false,
  setSelectedChallengeId,
  setIsChallengeOpen,
}) => {
  const { profile } = useApp();
  const [wordupVideoFailed, setWordupVideoFailed] = useState(false);

  const currentUserId = profile?.id || safeLocalStorage.getItem("wordle_anon_id");
  const todayDate = getLocalDateString();

  const hasCompletedDailyMarathon = useMemo(() => {
    if (!activeDailyMarathons || activeDailyMarathons.length === 0) return false;
    const sorted = [...activeDailyMarathons].sort((a, b) => {
      const dateA = new Date(a.expires_at || a.challenge?.expires_at).getTime();
      const dateB = new Date(b.expires_at || b.challenge?.expires_at).getTime();
      return dateA - dateB;
    });
    const primary = sorted[0];
    if (!primary) return false;
    return getUserMarathonDailyStatus(primary, currentUserId, todayDate).isCompletedToday;
  }, [activeDailyMarathons, currentUserId, todayDate]);

  return (
    <div className="w-full space-y-4">
      {/* Daily Bot Marathon Banner — retains exact structure while loading */}
      {(activeDailyMarathons && activeDailyMarathons.length > 0) || (isMarathonLoading && !isMarathonError) ? (
        <div className="w-full border border-white/5 rounded-2xl overflow-hidden shadow-xl">
          <MarathonBanner
            challenges={activeDailyMarathons}
            allowFallbackShell={isMarathonLoading}
            compactWhenCompleted={true}
            currentUserId={currentUserId}
            todayDate={todayDate}
            onClick={(challenge) => {
              const targetId = challenge.challenge_id || challenge.challenge?.id;
              if (targetId && targetId !== "daily-marathon-shell" && setSelectedChallengeId && setIsChallengeOpen) {
                setSelectedChallengeId(targetId);
                setIsChallengeOpen(true);
              } else {
                onNavigateChallenges();
              }
            }}
          />
        </div>
      ) : (
        <div
          onClick={onNavigateChallenges}
          className="w-full flex items-center justify-between bg-red-800 rounded-2xl p-4 transition-all duration-300 shadow-md cursor-pointer group"
        >
          <div className="flex items-center gap-2 md:gap-3 text-left">

            <div className="p-4">
              <span className="text-[14px] font-black uppercase tracking-widest text-white">Marathons & Challenges</span>
              <p className="text-[12px] text-white leading-tight">Compete in player lobbies and custom word rooms.</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-indigo-400 group-hover:translate-x-0.5 transition-transform" />
        </div>
      )}

      {/* Secondary Quick Action Launchpads */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Play Archive */}
        <button
          onClick={onOpenArchive}
          className="p-2.5 sm:p-3.5 bg-linear-to-br from-indigo-950/70 via-slate-900 to-slate-950 border border-indigo-500/30 hover:border-indigo-400 rounded-2xl flex items-center gap-3 transition-all duration-300 shadow-lg group cursor-pointer active:scale-98 text-left"
        >
          <div className="p-2.5 bg-indigo-500/20 rounded-xl border border-indigo-500/40 text-indigo-400 group-hover:scale-110 transition-transform shrink-0">
            <Calendar size={18} />
          </div>
          <div className="flex-1 min-w-0">
            <h5 className="text-xs font-black uppercase tracking-wide text-white group-hover:text-indigo-300 transition-colors truncate">
              Daily Archive
            </h5>
            <p className="text-[10px] text-gray-400 leading-tight truncate">Play any old puzzle</p>
          </div>
        </button>

        {/* Play WordUp — Promoted in red/white (with taller hero height + faded gameplay preview) once daily marathon is completed */}
        <button
          onClick={onNavigateWordUp}
          className={
            hasCompletedDailyMarathon
              ? "order-first sm:order-none relative overflow-hidden min-h-[104px] sm:min-h-[112px] p-4 sm:p-5 bg-linear-to-r from-red-600 via-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 border border-red-400/50 hover:border-red-300 rounded-2xl flex items-center gap-3.5 transition-all duration-300 shadow-lg shadow-red-600/25 group cursor-pointer active:scale-98 text-left"
              : "p-2.5 sm:p-3.5 bg-linear-to-br from-purple-950/70 via-slate-900 to-slate-950 border border-purple-500/30 hover:border-purple-400 rounded-2xl flex items-center gap-3 transition-all duration-300 shadow-lg group cursor-pointer active:scale-98 text-left"
          }
        >
          {hasCompletedDailyMarathon && !wordupVideoFailed && (
            <div className="absolute inset-y-0 right-0 w-3/5 pointer-events-none overflow-hidden motion-reduce:hidden">
              <video
                src="/media/wordup-preview.mp4"
                poster="/media/wordup-preview-poster.webp"
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                onError={() => setWordupVideoFailed(true)}
                className="w-full h-full object-cover opacity-95"
              />
              <div className="absolute inset-0 bg-linear-to-r from-red-600 via-red-600/25 to-transparent" />
            </div>
          )}

          <div
            className={
              hasCompletedDailyMarathon
                ? "relative z-10 p-2.5 bg-white/15 rounded-xl border border-white/25 text-white group-hover:scale-110 transition-transform shrink-0"
                : "p-2.5 bg-purple-500/20 rounded-xl border border-purple-500/40 text-purple-400 group-hover:scale-110 transition-transform shrink-0"
            }
          >
            <Swords size={18} />
          </div>
          <div className="relative z-10 flex-1 min-w-0">
            <h5
              className={
                hasCompletedDailyMarathon
                  ? "text-xs font-black uppercase tracking-wide text-white truncate"
                  : "text-xs font-black uppercase tracking-wide text-white group-hover:text-purple-300 transition-colors truncate"
              }
            >
              Play WordUp
            </h5>
            <p
              className={
                hasCompletedDailyMarathon
                  ? "text-[10px] text-white/90 leading-tight truncate"
                  : "text-[10px] text-gray-400 leading-tight truncate"
              }
            >
              Fast trivia word battle
            </p>
          </div>
          {hasCompletedDailyMarathon && (
            <ChevronRight
              size={16}
              className="relative z-10 text-white/90 group-hover:translate-x-0.5 transition-transform shrink-0"
            />
          )}
        </button>

        {/* Practice / Guest Mode OR Return to Home */}
        {isGuestGame ? (
          <button
            onClick={onReturnHome}
            className="p-2.5 sm:p-3.5 bg-linear-to-br from-indigo-950/70 via-slate-900 to-slate-950 border border-indigo-500/30 hover:border-indigo-400 rounded-2xl flex items-center gap-3 transition-all duration-300 shadow-lg group cursor-pointer active:scale-98 text-left"
          >
            <div className="p-2.5 bg-indigo-500/20 rounded-xl border border-indigo-500/40 text-indigo-400 group-hover:scale-110 transition-transform shrink-0">
              <Home size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[8px] font-black uppercase tracking-wider text-indigo-400">Exit Mode</span>
              <h5 className="text-xs font-black uppercase tracking-wide text-white group-hover:text-indigo-300 transition-colors truncate">
                Return to Home
              </h5>
              <p className="text-[10px] text-gray-400 leading-tight truncate">Back to main menu</p>
            </div>
          </button>
        ) : (
          <button
            onClick={onOpenGuestGame}
            className="p-3.5 bg-linear-to-br from-emerald-950/70 via-slate-900 to-slate-950 border border-emerald-500/30 hover:border-emerald-400 rounded-2xl flex items-center gap-3 transition-all duration-300 shadow-lg group cursor-pointer active:scale-98 text-left"
          >
            <div className="p-2.5 bg-emerald-500/20 rounded-xl border border-emerald-500/40 text-emerald-400 group-hover:scale-110 transition-transform shrink-0">
              <Gamepad2 size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <h5 className="text-xs font-black uppercase tracking-wide text-white group-hover:text-emerald-300 transition-colors truncate">
                Guest Game
              </h5>
              <p className="text-[10px] text-gray-400 leading-tight truncate">Practice without stats</p>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};
