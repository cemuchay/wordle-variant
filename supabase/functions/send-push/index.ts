import { createClient } from "jsr:@supabase/supabase-js@2";
import * as webpush from "npm:web-push";

const corsHeaders = {
   "Access-Control-Allow-Origin": "*",
   "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type, x-internal-secret",
};


Deno.serve(async (req) => {
   if (req.method === "OPTIONS") {
      return new Response("ok", { headers: corsHeaders });
   }

   // Security Check
   const internalSecret = req.headers.get("x-internal-secret");
   if (internalSecret !== Deno.env.get("INTERNAL_SECRET")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { 
         status: 401,
         headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
   }

   try {
      const body = await req.json();
      let payload: {
         user_id: string;
         notification_id?: string;
         title: string;
         body: string;
         url: string;
         tag?: string;
         renotify?: boolean;
      };

      const appendPushSource = (rawUrl: string): string => {
         try {
            const parsed = new URL(rawUrl, "https://wordle-variant.xyz");
            if (!parsed.searchParams.has("source")) {
               parsed.searchParams.set("source", "push_notification");
            }
            return `${parsed.pathname}${parsed.search}${parsed.hash}`;
         } catch {
            return rawUrl.includes("?")
               ? `${rawUrl}&source=push_notification`
               : `${rawUrl}?source=push_notification`;
         }
      };

      // Handle Supabase Webhook format
      if (body.record && body.table === "notifications") {
         const record = body.record;

         // Skip sending push notifications for DM_MESSAGE and CHAT_MENTION to avoid spamming
         if (["DM_MESSAGE", "CHAT_MENTION"].includes(record.type)) {
            return new Response(
               JSON.stringify({ sent: 0, message: `Skipped push notification for type ${record.type}` }),
               { headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
         }

         let targetUrl = "/";

         // Move URL logic from SQL to TypeScript
         if (['CHALLENGE_INVITE', 'CHALLENGE_STARTED', 'CHALLENGE_COMPLETED', 'MARATHON_GAME_COMPLETED', 'BOT_MARATHON_NEW', 'BOT_MARATHON_OVERTAKEN', 'BOT_MARATHON_FINALE'].includes(record.type)) {
            if (record.data?.challenge_id) {
               targetUrl = `/?challenge=${record.data.challenge_id}`;
            } else if (record.data?.mode === "wordgrid") {
               targetUrl = "/wordgrid";
            } else if (record.data?.mode === "wordup" || record.data?.mode === "wordup_async") {
               targetUrl = "/wordup";
            }
         } else if (record.type === 'DM_MESSAGE' || record.type === 'DM_REMINDER') {
            if (record.data?.group_id) {
               targetUrl = `/?open=chat&group_id=${record.data.group_id}`;
            }
         } else if (record.type === 'LEADERBOARD_OVERTAKEN' || record.type === 'NEW_COMMENT' || record.type === 'FOLLOWEE_STARTED_PLAYING' || record.type === 'FOLLOWEE_FINISHED_PLAYING') {
            targetUrl = '/?open=leaderboard';
         } else if (record.type === 'NEW_FOLLOWER') {
            if (record.data?.follower_id) {
               targetUrl = `/?open=profile&user_id=${record.data.follower_id}`;
            }
         } else if (record.type === 'ADMIN_BROADCAST' || record.type === 'SYSTEM') {
            targetUrl = record.data?.url || record.data?.action_url || '/';
         }

         payload = {
            user_id: record.user_id,
            notification_id: record.id,
            title: record.title || "New Notification",
            body: record.message || "You have a new update.",
            url: appendPushSource(targetUrl),
            tag: record.data?.tag || undefined,
            renotify: Boolean(record.data?.renotify),
         };
      } else {
         // Handle manual/legacy format
         payload = {
            user_id: body.user_id,
            notification_id: body.notification_id,
            title: body.title || "New Notification",
            body: body.body || "You have a new update.",
            url: appendPushSource(body.url || "/"),
            tag: body.tag || undefined,
            renotify: Boolean(body.renotify),
         };
      }

      if (!payload.user_id) {
         throw new Error("Missing user_id in payload");
      }

      const supabaseAdmin = createClient(
         Deno.env.get("SUPABASE_URL")!,
         Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      );

      webpush.setVapidDetails(
         Deno.env.get("VAPID_SUBJECT")!,
         Deno.env.get("VAPID_PUBLIC_KEY")!,
         Deno.env.get("VAPID_PRIVATE_KEY")!,
      );

      const { data: subs, error } = await supabaseAdmin
         .from("push_subscriptions")
         .select("id, subscription")
         .eq("user_id", payload.user_id);

      if (error) throw error;
      
      if (!subs || subs.length === 0) {
         return new Response(JSON.stringify({ sent: 0, message: "No subscriptions found" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
         });
      }

      const results = await Promise.allSettled(
         subs.map((s) =>
            webpush.sendNotification(
               s.subscription,
               JSON.stringify({ 
                  title: payload.title, 
                  body: payload.body, 
                  url: payload.url,
                  renotify: Boolean(payload.renotify),
                  ...(payload.tag ? { tag: payload.tag } : {}),
               }),
            )
         )
      );

      let successfulCount = 0;
      const staleIds: string[] = [];

      results.forEach((res, i) => {
         if (res.status === "fulfilled") {
            successfulCount++;
         } else {
            const error = res.reason;
            if (error?.statusCode === 410 || error?.statusCode === 404) {
               staleIds.push(subs[i].id);
            }
         }
      });

      if (staleIds.length > 0) {
         await supabaseAdmin.from("push_subscriptions").delete().in("id", staleIds);
      }

      if (successfulCount > 0 && payload.notification_id) {
         await supabaseAdmin
            .from("notifications")
            .update({ delivered_via_push: true })
            .eq("id", payload.notification_id);
      }

      return new Response(
         JSON.stringify({ sent: subs.length, successful: successfulCount }),
         { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
   } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Internal error";
      console.error("[Push Fatal Error]", err);
      return new Response(JSON.stringify({ error: errorMessage }), {
         headers: { ...corsHeaders, "Content-Type": "application/json" },
         status: 400,
      });
   }

});
