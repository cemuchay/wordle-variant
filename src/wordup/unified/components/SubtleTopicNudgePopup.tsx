import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Play, X } from "lucide-react";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE } from "../../shared/categorySelectConstants";
import {
   pickLobbyNudge,
   recordNudgeFeedback,
   type TopicNudgeSuggestion,
} from "../../shared/topicAffinityService";
import type { PlayHabitsState, TopicCategoryProgress } from "../../shared/types";

interface SubtleTopicNudgePopupProps {
   active: boolean;
   userId?: string | null;
   topicProgressMap?: Record<string, TopicCategoryProgress>;
   playHabits?: PlayHabitsState | null;
   onPlayTopic: (categoryId: string) => void;
   /** Delay before subtly sliding in (ms). */
   delayMs?: number;
   /** Auto-dismiss timeout once visible (ms). */
   autoHideMs?: number;
}

/**
 * Lightweight, frequency-capped floating mini-popup in the WordUp lobby.
 * Surfaces a high-confidence feel-good topic naturally with zero explanation of *why*
 * and starts a match in a single tap.
 */
export const SubtleTopicNudgePopup = ({
   active,
   userId,
   topicProgressMap,
   playHabits,
   onPlayTopic,
   delayMs = 1200,
   autoHideMs = 9000,
}: SubtleTopicNudgePopupProps) => {
   const [suggestion, setSuggestion] = useState<TopicNudgeSuggestion | null>(null);
   const shownInMountRef = useRef(false);

   useEffect(() => {
      if (!active || shownInMountRef.current) return;

      const candidate = pickLobbyNudge({
         topicProgressMap,
         playHabits,
      });
      if (!candidate) return;

      const showTimer = window.setTimeout(() => {
         if (shownInMountRef.current) return;
         shownInMountRef.current = true;
         setSuggestion(candidate);
         recordNudgeFeedback(candidate.categoryId, "shown", userId);
      }, delayMs);

      return () => {
         clearTimeout(showTimer);
      };
   }, [active, topicProgressMap, playHabits, userId, delayMs]);

   useEffect(() => {
      if (!suggestion) return;
      const hideTimer = window.setTimeout(() => {
         setSuggestion(null);
      }, autoHideMs);
      return () => clearTimeout(hideTimer);
   }, [suggestion, autoHideMs]);

   const style = suggestion
      ? CATEGORY_STYLE_MAP[suggestion.categoryId] || DEFAULT_STYLE
      : DEFAULT_STYLE;

   return (
      <AnimatePresence>
         {active && suggestion && (
            <motion.div
               initial={{ opacity: 0, y: 18, scale: 0.96 }}
               animate={{ opacity: 1, y: 0, scale: 1 }}
               exit={{ opacity: 0, y: 14, scale: 0.96 }}
               transition={{ duration: 0.22, ease: "easeOut" }}
               data-testid="subtle-topic-nudge-popup"
               className="fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-sm pointer-events-auto"
            >
               <div
                  className={`flex items-center justify-between gap-2.5 bg-[#18181b]/95 border ${style.border.split(" ")[0]} backdrop-blur-md rounded-2xl px-3 py-2.5 shadow-2xl`}
               >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                     <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center shrink-0 p-1.5 text-white overflow-hidden">
                        {style.svg ? (
                           <div
                              className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full"
                              dangerouslySetInnerHTML={{ __html: style.svg }}
                           />
                        ) : (
                           <span className="text-base">{style.emoji}</span>
                        )}
                     </div>
                     <p className="text-xs font-black text-white truncate tracking-wide">
                        {suggestion.promptText}
                     </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                     <button
                        type="button"
                        onClick={() => {
                           const catId = suggestion.categoryId;
                           setSuggestion(null);
                           recordNudgeFeedback(catId, "accepted", userId);
                           onPlayTopic(catId);
                        }}
                        className="inline-flex items-center gap-1 bg-[#E85151] hover:bg-[#d44343] text-white text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl shadow-md shadow-[#E85151]/30 cursor-pointer active:scale-96 transition-all"
                     >
                        <Play size={10} fill="currentColor" />
                        <span>{suggestion.ctaText}</span>
                     </button>
                     <button
                        type="button"
                        aria-label="Dismiss suggestion"
                        onClick={() => {
                           const catId = suggestion.categoryId;
                           setSuggestion(null);
                           recordNudgeFeedback(catId, "dismissed", userId);
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-white/50 hover:text-white transition-colors cursor-pointer"
                     >
                        <X size={13} />
                     </button>
                  </div>
               </div>
            </motion.div>
         )}
      </AnimatePresence>
   );
};

export default SubtleTopicNudgePopup;
