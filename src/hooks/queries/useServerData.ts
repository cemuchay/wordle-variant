import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabaseClient";
import { getServerDate } from "../../lib/time";
import { safeLocalStorage } from "../../utils/storage";
import {
   getLagosDateSync,
   getTrustedDeviceStamp,
   saveTrustedDeviceStamp,
} from "../../utils/trustedDevice";

/**
 * Hook to fetch the authoritative server date.
 * Provides instant synchronous placeholderData on Trusted Devices (<24h) or when cached.
 */
export const useAuthoritativeDate = () => {
   return useQuery({
      queryKey: ["server-date"],
      queryFn: async () => {
         const date = await getServerDate();
         safeLocalStorage.setItem("cached-server-date", JSON.stringify(date));
         saveTrustedDeviceStamp({ date: date.formatted });
         return date;
      },
      placeholderData: () => {
         const todayLagos = getLagosDateSync();
         const trusted = getTrustedDeviceStamp();
         if (trusted) {
            return {
               raw: new Date(),
               formatted: todayLagos,
            };
         }
         try {
            const cached = safeLocalStorage.getItem("cached-server-date");
            if (cached) {
               const parsed = JSON.parse(cached as string);
               if (parsed?.formatted === todayLagos) {
                  return parsed;
               }
               return {
                  raw: new Date(),
                  formatted: todayLagos,
               };
            }
         } catch {
            // Fall through
         }
         return undefined;
      },
      staleTime: 1000 * 60 * 60, // 1 hour
   });
};

/**
 * Hook to fetch and sync the user's profile.
 */
export const useProfile = (userId: string | undefined) => {
   return useQuery({
      queryKey: ["profile", userId],
      queryFn: async () => {
         if (!userId) return null;
         const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .single();
         if (error) throw error;

         safeLocalStorage.setItem(
            `cached-profile-${userId}`,
            JSON.stringify(data),
         );
         return data;
      },
      staleTime: 60 * 1000, // 1 minute
      placeholderData: (previousData) => {
         if (previousData) return previousData;
         if (!userId) return null;
         try {
            const cached = safeLocalStorage.getItem(`cached-profile-${userId}`);
            return cached ? JSON.parse(cached) : undefined;
         } catch {
            return undefined;
         }
      },
      enabled: !!userId,
   });
};

/**
 * Hook to fetch challenge unread counts.
 */
export const useChallengeStatus = (userId: string | undefined) => {
   return useQuery({
      queryKey: ["challenge-unread", userId],
      queryFn: async () => {
         if (!userId) return { unreadCount: 0, participations: [] };

         const { data, error } = await supabase
            .from("challenge_participants")
            .select(
               "challenge_id, status, started_at, challenge:challenges(expires_at, mode, max_time)",
            )
            .eq("user_id", userId);

         if (error) throw error;

         const nowMs = Date.now();
         const unread = data.filter(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (c: any) => {
               if (c.status !== "pending" && c.status !== "playing") return false;
               const ch = c.challenge;
               if (!ch) return false;
               if (ch.expires_at && Date.parse(ch.expires_at) <= nowMs) return false;
               if (
                  c.status === "playing" &&
                  ch.mode === "LIVE" &&
                  Number(ch.max_time) > 0 &&
                  c.started_at &&
                  nowMs - Date.parse(c.started_at) >= Number(ch.max_time) * 60 * 1000
               ) {
                  return false;
               }
               return true;
            },
         ).length;

         const result = {
            unreadCount: unread,
            participations: data.map((p) => p.challenge_id),
         };

         safeLocalStorage.setItem(
            `cached-challenge-status-${userId}`,
            JSON.stringify(result),
         );
         return result;
      },
      placeholderData: (previousData) => {
         if (previousData) return previousData;
         if (!userId) return null;
         try {
            const cached = safeLocalStorage.getItem(
               `cached-challenge-status-${userId}`,
            );
            return cached ? JSON.parse(cached) : undefined;
         } catch {
            return undefined;
         }
      },
      enabled: !!userId,
   });
};
