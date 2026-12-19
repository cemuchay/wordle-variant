/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Swords, Activity, Loader2, Crown } from "lucide-react";
import { supabase } from "../../lib/supabaseClient";
import { WordUpAvatar } from "./WordUpAvatar";
import { BOT_PROFILES } from "../../utils/wordupQuestionGenerator";
import { CATEGORIES } from "./constants";
import { CATEGORY_STYLE_MAP, DEFAULT_STYLE } from "./categorySelectConstants";
import {
   getCurrentRankingMonthWat,
   getLevelFromXp,
   getLevelTierClasses,
   getQuizUpTopicTitle,
} from "./quizupRanking";

interface VSPreviewProps {
   currentUser: any;
   opponentStats: any;
   matchData: any;
   categoryId: string;
   getRankColor?: (rankName: string) => string;
   onCancel?: () => void;
   message?: string;
}

interface PlayerTopicBadge {
   level: number;
   xp: number;
   monthlyRank: number | null;
}

export const VSPreview = ({
   currentUser,
   opponentStats,
   matchData,
   categoryId,
   onCancel,
   message,
}: VSPreviewProps) => {
   const [myForm, setMyForm] = useState<string[]>(["W", "W", "L", "W", "W"]);
   const [oppForm, setOppForm] = useState<string[]>(["W", "L", "W", "L", "W"]);
   const [myBadge, setMyBadge] = useState<PlayerTopicBadge>({ level: 1, xp: 0, monthlyRank: null });
   const [oppBadge, setOppBadge] = useState<PlayerTopicBadge>({
      level: Math.max(1, opponentStats?.level ?? getLevelFromXp(opponentStats?.xp ?? 0)),
      xp: opponentStats?.xp ?? 0,
      monthlyRank: null,
   });

   useEffect(() => {
      let active = true;
      if (!currentUser) return;

      const resolvedCategory = categoryId || "mixed";
      const currentMonth = getCurrentRankingMonthWat();

      const fetchTopicBadge = async (uid: string): Promise<PlayerTopicBadge> => {
         try {
            const [{ data: catRow }, { data: monthRow }] = await Promise.all([
               supabase
                  .from("wordup_category_profiles")
                  .select("xp, level")
                  .eq("user_id", uid)
                  .eq("category", resolvedCategory)
                  .maybeSingle(),
               supabase
                  .from("wordup_monthly_rankings")
                  .select("monthly_xp")
                  .eq("period_month", currentMonth)
                  .eq("user_id", uid)
                  .eq("category", resolvedCategory)
                  .maybeSingle(),
            ]);

            const xp = Number(catRow?.xp) || 0;
            const level = Math.max(1, Number(catRow?.level) || getLevelFromXp(xp));

            let monthlyRank: number | null = null;
            if (monthRow && Number(monthRow.monthly_xp) > 0) {
               const { count } = await supabase
                  .from("wordup_monthly_rankings")
                  .select("user_id", { count: "exact", head: true })
                  .eq("period_month", currentMonth)
                  .eq("category", resolvedCategory)
                  .gt("monthly_xp", Number(monthRow.monthly_xp));
               if (count !== null) monthlyRank = count + 1;
            }
            return { level, xp, monthlyRank };
         } catch {
            return { level: 1, xp: 0, monthlyRank: null };
         }
      };

      const fetchPlayerDetails = async () => {
         const myInfo = await fetchTopicBadge(currentUser.id);
         if (active) setMyBadge(myInfo);

         const oppUserId = opponentStats?.id || matchData?.player2_id;
         if (oppUserId && oppUserId !== "00000000-0000-0000-0000-000000000b0b") {
            const oppInfo = await fetchTopicBadge(oppUserId);
            if (active) {
               setOppBadge({
                  level: Math.max(oppInfo.level, opponentStats?.level ?? 1),
                  xp: Math.max(oppInfo.xp, opponentStats?.xp ?? 0),
                  monthlyRank: oppInfo.monthlyRank,
               });
            }
         }

         const buildSeededForm = (seedStr: string) => {
            const outcomes = ["W", "L", "W", "W", "D", "L", "W"];
            const res: string[] = [];
            let acc = 0;
            for (let i = 0; i < seedStr.length; i++) acc += seedStr.charCodeAt(i);
            for (let i = 0; i < 5; i++) {
               res.push(outcomes[(acc + i * 3) % outcomes.length]);
            }
            return res;
         };

         const getForm = async (uid: string) => {
            try {
               const { data } = await supabase
                  .from("wordup_matches")
                  .select("player1_id, player2_id, p1_score, p2_score")
                  .eq("status", "completed")
                  .or(`player1_id.eq.${uid},player2_id.eq.${uid}`)
                  .order("completed_at", { ascending: false })
                  .limit(5);

               if (!data || data.length === 0) return buildSeededForm(uid);

               const actual = data.map((m) => {
                  const isP1 = m.player1_id === uid;
                  const myScore = isP1 ? m.p1_score || 0 : m.p2_score || 0;
                  const oppScore = isP1 ? m.p2_score || 0 : m.p1_score || 0;
                  if (myScore > oppScore) return "W";
                  if (myScore < oppScore) return "L";
                  return "D";
               });
               if (actual.length < 5) {
                  const seeded = buildSeededForm(uid);
                  return [...actual, ...seeded.slice(0, 5 - actual.length)];
               }
               return actual;
            } catch {
               return buildSeededForm(uid);
            }
         };

         const myRecentForm = await getForm(currentUser.id);
         if (active) setMyForm(myRecentForm);

         if (oppUserId && oppUserId !== "00000000-0000-0000-0000-000000000b0b") {
            const oppRecentForm = await getForm(oppUserId);
            if (active) setOppForm(oppRecentForm);
         } else if (matchData?.is_bot_match) {
            if (active) setOppForm(["W", "L", "W", "W", "L"]);
         }
      };

      void fetchPlayerDetails();

      return () => {
         active = false;
      };
   }, [currentUser, opponentStats?.id, opponentStats?.level, opponentStats?.xp, matchData?.player2_id, matchData?.is_bot_match, categoryId]);

   const myName = currentUser?.user_metadata?.username || currentUser?.user_metadata?.full_name || "You";
   const myTitle = getQuizUpTopicTitle(categoryId, myBadge.level);

   const isBot = matchData?.is_bot_match;
   const botProfileKey = matchData?.bot_profile;

   const oppName =
      opponentStats?.username ||
      (isBot ? (BOT_PROFILES[botProfileKey]?.name || "Opponent") : "Opponent");

   const oppTitle = getQuizUpTopicTitle(categoryId, oppBadge.level);

   const myAvatarUrl = currentUser?.user_metadata?.avatar_url;
   const oppAvatarUrl =
      opponentStats?.avatar_url ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(oppName)}`;

   const getFormColor = (f: string) => {
      if (f === "W") return "bg-correct text-black";
      if (f === "L") return "bg-red-500 text-white";
      return "bg-white/20 text-white";
   };

   const categoryObj = CATEGORIES.find((c) => c.id === categoryId) || CATEGORIES[0];
   const catStyle = CATEGORY_STYLE_MAP[categoryObj.id] || DEFAULT_STYLE;

   return (
      <motion.div
         initial={{ opacity: 0 }}
         animate={{ opacity: 1 }}
         exit={{ opacity: 0 }}
         className="flex flex-col flex-1 min-h-[460px] relative overflow-hidden bg-[#121212] select-none rounded-3xl border border-white/10"
      >
         {/* Category Label Pill */}
         <div className="pt-4 px-5 flex flex-col items-center z-10 shrink-0">
            <span className="text-[9px] font-black uppercase tracking-widest text-[#E85151]">Match Topic</span>
            <div className="flex items-center gap-1.5 mt-1 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
               <span className="text-xs">{catStyle.emoji}</span>
               <span className="text-xs font-black uppercase text-white tracking-wider">{categoryObj.name}</span>
            </div>
         </div>

         {/* Top Half: Player 1 (You) */}
         <div className="flex-1 flex flex-col items-center justify-center p-5 bg-linear-to-b from-[#E85151]/10 to-[#121212] relative">
            <motion.div
               initial={{ y: -20, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               transition={{ delay: 0.1 }}
               className="flex flex-col items-center text-center space-y-2.5"
            >
               <div className="w-16 h-16 rounded-full border-2 border-[#E85151] overflow-hidden bg-black/40 flex items-center justify-center shadow-lg shadow-[#E85151]/20">
                  <WordUpAvatar
                     userId={currentUser?.id}
                     src={myAvatarUrl}
                     username={myName}
                     className="w-full h-full"
                  />
               </div>
               <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">{myName}</h3>
                  <div className="flex items-center gap-1.5 justify-center mt-1 flex-wrap">
                     <span className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded-md border ${getLevelTierClasses(myBadge.level)}`}>
                        Lv {myBadge.level}
                     </span>
                     <span className="text-[10px] text-white/85 font-black uppercase tracking-wider">
                        {myTitle}
                     </span>
                     {myBadge.monthlyRank !== null && myBadge.monthlyRank <= 10 && (
                        <span className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-300 inline-flex items-center gap-0.5">
                           <Crown size={9} />
                           #{myBadge.monthlyRank}
                        </span>
                     )}
                  </div>
               </div>

               {/* Form */}
               <div className="flex items-center gap-1 mt-1">
                  <span className="text-[8px] font-black text-white/50 uppercase mr-1 flex items-center gap-0.5">
                     <Activity size={9} /> Form:
                  </span>
                  {myForm.map((f, i) => (
                     <span
                        key={i}
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black ${getFormColor(f)}`}
                     >
                        {f}
                     </span>
                  ))}
               </div>
            </motion.div>
         </div>

         {/* Middle Splitter Badge */}
         <div className="relative h-12 flex items-center justify-center z-10">
            <div className="absolute w-full h-px bg-white/10" />
            <motion.div
               initial={{ scale: 0 }}
               animate={{ scale: 1 }}
               transition={{ type: "spring", stiffness: 200, damping: 15 }}
               className="w-12 h-12 rounded-full bg-[#E85151] border-2 border-[#121212] flex items-center justify-center text-white font-black shadow-lg shadow-[#E85151]/30 relative"
            >
               <Swords size={18} className="stroke-3 animate-pulse" />
               <div className="absolute -inset-1 rounded-full border border-[#E85151]/40 animate-ping opacity-45" />
            </motion.div>
         </div>

         {/* Bottom Half: Player 2 (Opponent / Bot) */}
         <div className="flex-1 flex flex-col items-center justify-center p-5 bg-linear-to-t from-[#E85151]/5 to-[#121212] relative">
            <motion.div
               initial={{ y: 20, opacity: 0 }}
               animate={{ y: 0, opacity: 1 }}
               transition={{ delay: 0.2 }}
               className="flex flex-col items-center text-center space-y-2.5"
            >
               <div className="w-16 h-16 rounded-full border-2 border-white/20 overflow-hidden bg-black/40 flex items-center justify-center shadow-lg">
                  <WordUpAvatar
                     userId={matchData?.is_bot_match ? undefined : opponentStats?.id}
                     src={oppAvatarUrl}
                     username={oppName}
                     className="w-full h-full"
                  />
               </div>
               <div>
                  <h3 className="text-sm font-black text-white uppercase tracking-wider">{oppName}</h3>
                  <div className="flex items-center gap-1.5 justify-center mt-1 flex-wrap">
                     <span className={`text-[8.5px] font-black uppercase px-2 py-0.5 rounded-md border ${getLevelTierClasses(oppBadge.level)}`}>
                        Lv {oppBadge.level}
                     </span>
                     <span className="text-[10px] text-white/85 font-black uppercase tracking-wider">
                        {oppTitle}
                     </span>
                     {oppBadge.monthlyRank !== null && oppBadge.monthlyRank <= 10 && (
                        <span className="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/35 text-amber-300 inline-flex items-center gap-0.5">
                           <Crown size={9} />
                           #{oppBadge.monthlyRank}
                        </span>
                     )}
                  </div>
               </div>

               {/* Form */}
               <div className="flex items-center gap-1 mt-1">
                  <span className="text-[8px] font-black text-white/50 uppercase mr-1 flex items-center gap-0.5">
                     <Activity size={9} /> Form:
                  </span>
                  {oppForm.map((f, i) => (
                     <span
                        key={i}
                        className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black ${getFormColor(f)}`}
                     >
                        {f}
                     </span>
                  ))}
               </div>
            </motion.div>
         </div>

         {/* Bottom Loading Bar indicator */}
         <div className="px-5 pb-5 pt-2 flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-2 text-white/70">
               <Loader2 size={13} className="text-[#E85151] animate-spin" />
               <span className="text-[9px] font-black uppercase tracking-widest animate-pulse">
                  {message || "Loading Arena Questions..."}
               </span>
            </div>
            {onCancel && (
               <button
                  onClick={onCancel}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
               >
                  Cancel Match
               </button>
            )}
         </div>
      </motion.div>
   );
};

export default VSPreview;
