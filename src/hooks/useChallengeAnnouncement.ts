/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
   hasSeenChallengeAnnouncementToday,
   hasVisitedChallengesRecently,
   markChallengeAnnouncementSeenToday,
   recordChallengesTabVisit,
} from "../utils/challengePromptStorage";
import { computeMarathonGamesState } from "../utils/marathon";
import { supabase } from "@/lib/supabaseClient";

const PROMPT_DELAY_MS = 8000;
const POST_GAME_DELAY_MS = 1200;

interface UseChallengeAnnouncementOptions {
   userId?: string;
   activeNavigationItem?: string;
   isChallengeModalOpen?: boolean;
   isOtherModalOpen?: boolean;
   isDailyGameOver?: boolean;
   isTypingDaily?: boolean;
   appDate?: string | null;
}

/**
 * Manages the non-blocking interactive Daily Marathon prompt.
 *
 * - Fetches the active bot marathon including the user's participation & marathon_progress.
 * - Suppresses the prompt when the user has already completed all unlocked games.
 * - Supports instant in-place joining via `join_challenge_safely`.
 * - Respects active typing (never interrupts mid-word) and triggers smoothly after daily solve.
 */
export function useChallengeAnnouncement({
   userId,
   activeNavigationItem,
   isChallengeModalOpen = false,
   isOtherModalOpen = false,
   isDailyGameOver = false,
   isTypingDaily = false,
   appDate = null,
}: UseChallengeAnnouncementOptions) {
   const queryClient = useQueryClient();
   const [isOpen, setIsOpen] = useState(false);
   const [marathonChallenge, setMarathonChallenge] = useState<any | null>(null);
   const [joinedParticipation, setJoinedParticipation] = useState<any | null>(null);
   const [isJoining, setIsJoining] = useState(false);
   const [joinError, setJoinError] = useState<string | null>(null);

   const isTypingRef = useRef(isTypingDaily);
   useEffect(() => {
      isTypingRef.current = isTypingDaily;
   }, [isTypingDaily]);

   // Fetch the active marathon challenge with participant marathon_progress
   useEffect(() => {
      if (!userId) return;

      let cancelled = false;
      const fetchActiveMarathon = async () => {
         try {
            const nowIso = new Date().toISOString();
            const { data, error } = await supabase
               .from("challenges")
               .select(
                  `*, participants:challenge_participants(
                     id, challenge_id, user_id, guest_id, status, score, attempts, hints_used, time_taken, started_at, completed_at,
                     profiles(id, username, avatar_url),
                     marathon_progress:challenge_participants_marathon(
                        id, participation_id, game_index, word_length, status, score, attempts, hints_used, time_taken, started_at, completed_at
                     )
                  )`,
               )
               .eq("is_bot_marathon", true)
               .gt("expires_at", nowIso)
               .order("created_at", { ascending: false })
               .limit(1)
               .maybeSingle();

            if (!cancelled && !error && data) {
               setMarathonChallenge({
                  ...data,
                  challenge: data,
               });
               setJoinedParticipation(null);
            }
         } catch {
            // Ignore fetch errors silently
         }
      };

      fetchActiveMarathon();
      return () => {
         cancelled = true;
      };
   }, [userId]);

   const activeMarathonChallenge = userId ? marathonChallenge : null;
   const activeJoinedParticipation = userId ? joinedParticipation : null;

   // Locate the current user's participation record (fetched or freshly joined in-place)
   const myParticipation = useMemo(() => {
      if (activeJoinedParticipation) return activeJoinedParticipation;
      if (!userId || !activeMarathonChallenge) return null;
      const participants = activeMarathonChallenge?.challenge?.participants || [];
      return (
         participants.find(
            (p: any) => p?.user_id === userId || p?.profiles?.id === userId,
         ) ?? null
      );
   }, [activeJoinedParticipation, userId, activeMarathonChallenge]);

   const hasJoined = Boolean(myParticipation);

   const marathonGamesState = useMemo(() => {
      const rawChallenge = activeMarathonChallenge?.challenge || activeMarathonChallenge;
      if (!rawChallenge) return null;
      return computeMarathonGamesState(
         rawChallenge,
         myParticipation?.marathon_progress,
         appDate,
      );
   }, [activeMarathonChallenge, myParticipation, appDate]);

   const hasUnlockedUnplayed = Boolean(
      !hasJoined || marathonGamesState?.hasUnlockedUnplayed,
   );

   // Record visits whenever the user opens the Challenges tab or ChallengeModal
   useEffect(() => {
      if (activeNavigationItem === "challenges" || isChallengeModalOpen) {
         recordChallengesTabVisit();
      }
   }, [activeNavigationItem, isChallengeModalOpen]);

   const effectiveIsOpen =
      isOpen &&
      Boolean(userId) &&
      activeNavigationItem !== "challenges" &&
      !isChallengeModalOpen;

   // Schedule the non-blocking prompt respectfully
   useEffect(() => {
      if (!userId || !marathonChallenge) return;
      if (activeNavigationItem === "challenges" || isChallengeModalOpen) return;
      if (isOtherModalOpen) return;
      // Never nag players who have already completed every unlocked marathon game
      if (hasJoined && !hasUnlockedUnplayed) return;
      if (hasVisitedChallengesRecently() || hasSeenChallengeAnnouncementToday()) {
         return;
      }
      // Do not schedule while user is actively mid-word
      if (!isDailyGameOver && isTypingDaily) return;

      const delay = isDailyGameOver ? POST_GAME_DELAY_MS : PROMPT_DELAY_MS;
      const timer = setTimeout(() => {
         if (
            hasVisitedChallengesRecently() ||
            hasSeenChallengeAnnouncementToday()
         ) {
            return;
         }
         if (!isDailyGameOver && isTypingRef.current) {
            return;
         }
         markChallengeAnnouncementSeenToday();
         setIsOpen(true);
      }, delay);

      return () => clearTimeout(timer);
   }, [
      userId,
      marathonChallenge,
      activeNavigationItem,
      isChallengeModalOpen,
      isOtherModalOpen,
      hasJoined,
      hasUnlockedUnplayed,
      isDailyGameOver,
      isTypingDaily,
   ]);

   const joinMarathonNow = useCallback(async () => {
      const rawChallenge = marathonChallenge?.challenge || marathonChallenge;
      if (!userId || !rawChallenge?.id || isJoining) return null;

      setIsJoining(true);
      setJoinError(null);
      try {
         const { data, error } = await supabase
            .rpc("join_challenge_safely", {
               p_challenge_id: rawChallenge.id,
               p_user_id: userId,
               p_is_guest: false,
            })
            .select(
               `
               id, challenge_id, user_id, guest_id, status, score, attempts, hints_used, time_taken, started_at, completed_at,
               challenge:challenges(*),
               marathon_progress:challenge_participants_marathon(
                  id, participation_id, game_index, word_length, status, score, attempts, hints_used, time_taken, started_at, completed_at
               )
            `,
            )
            .single();

         if (error) throw new Error(error.message);
         if (data) {
            setJoinedParticipation(data);
            setMarathonChallenge((prev: any) => {
               if (!prev) return prev;
               const existingParticipants = prev.challenge?.participants || [];
               const alreadyPresent = existingParticipants.some(
                  (p: any) => p?.user_id === userId,
               );
               const nextParticipants = alreadyPresent
                  ? existingParticipants
                  : [...existingParticipants, data];
               const updatedChallenge = {
                  ...prev.challenge,
                  participants: nextParticipants,
               };
               return {
                  ...prev,
                  participants: nextParticipants,
                  challenge: updatedChallenge,
               };
            });
            queryClient.invalidateQueries({ queryKey: ["my-challenges"] });
            return data;
         }
         return null;
      } catch (err: any) {
         setJoinError(err?.message || "Could not join right now.");
         return null;
      } finally {
         setIsJoining(false);
      }
   }, [marathonChallenge, userId, isJoining, queryClient]);

   const dismiss = useCallback(() => {
      markChallengeAnnouncementSeenToday();
      setIsOpen(false);
   }, []);

   return {
      isOpen: effectiveIsOpen,
      marathonChallenge: activeMarathonChallenge,
      myParticipation,
      marathonGamesState,
      hasJoined,
      hasUnlockedUnplayed,
      isJoining,
      joinError,
      joinMarathonNow,
      dismiss,
   };
}
