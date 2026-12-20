import { createClient } from "jsr:@supabase/supabase-js@2";
import { decryptEngagementJson } from "../_shared/engagementCrypto.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface DecryptedDailyMetrics {
  date: string;
  appOpens: number;
  timeSpentSeconds: number;
  clicksPerSection: Record<string, number>;
  timeSpentPerSection: Record<string, number>;
  totalInteractions: number;
  isBounce: boolean;
  isGhostSuspect: boolean;
  dailyCompleted: boolean;
  opensBeforeCompletion: number;
  opensAfterCompletion: number;
  openedViaNotification: boolean;
  notificationOpensCount: number;
  gamesCompleted: Record<string, number>;
  hourOpens?: number[];
  postGameExitMs?: number | null;
  nudgeImpressions?: number;
  nudgeClicks?: number;
  nudgeCompletions?: number;
  nudgeDismissals?: number;
  primaryArchetype?: string;
}

interface DecryptedUserProfile {
  modeCounts?: Record<string, number>;
  modeDwellSec?: Record<string, number>;
  hourHistogram?: number[];
  dowHistogram?: number[];
  activeDays?: string[];
  postGameExitSecSamples?: number[];
  totalSessions?: number;
  sameDayReturns?: number;
  lastActiveDate?: string | null;
  updatedAt?: number;
}

function inferPrimaryArchetype(prof: DecryptedUserProfile): string {
  const counts = prof.modeCounts || {};
  const exitSamples = prof.postGameExitSecSamples || [];
  const avgExit =
    exitSamples.length > 0
      ? exitSamples.reduce((a, b) => a + b, 0) / exitSamples.length
      : 60;

  const secondaryCount =
    (counts.marathon || 0) +
    (counts.challenge || 0) +
    (counts.wordup || 0) +
    (counts.wordgrid || 0) +
    (counts.archive || 0) +
    (counts.upscramble || 0);

  const distinctModes = Object.entries(counts).filter(([, v]) => (v || 0) > 0).length;

  if (avgExit < 25 && secondaryCount <= 1) return "sprinter";
  if ((counts.challenge || 0) + (counts.wordup || 0) >= 3 && (counts.challenge || 0) >= (counts.wordgrid || 0)) {
    return "duelist";
  }
  if ((counts.wordgrid || 0) >= 2 || ((counts.archive || 0) >= 2 && (counts.wordgrid || 0) >= 1)) {
    return "strategist";
  }
  if ((counts.chat || 0) >= 3) return "socializer";
  if (distinctModes >= 3) return "explorer";
  if ((counts.marathon || 0) + (counts.archive || 0) >= 2 || (prof.activeDays?.length || 0) >= 4) {
    return "grinder";
  }
  return "sprinter";
}

function getPeakHour(hist?: number[]): number | null {
  if (!Array.isArray(hist) || hist.length !== 24) return null;
  let maxVal = 0;
  let best = -1;
  for (let i = 0; i < 24; i++) {
    if ((hist[i] || 0) > maxVal) {
      maxVal = hist[i] || 0;
      best = i;
    }
  }
  return best >= 0 ? best : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const encryptionKey =
      Deno.env.get("ENGAGEMENT_ENCRYPTION_KEY") || `variant-enc-fallback:${serviceRoleKey}`;

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authorization required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Verify caller is an authenticated admin listed in public.admin_profile
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: authData, error: authErr } = await userClient.auth.getUser();
    if (authErr || !authData?.user?.id) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const serviceClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: adminRow } = await serviceClient
      .from("admin_profile")
      .select("id")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (!adminRow) {
      return new Response(JSON.stringify({ error: "Admin privileges required" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const startDate = String(body?.startDate || "");
    const endDate = String(body?.endDate || "");
    const compareStart = body?.compareStart ? String(body.compareStart) : null;
    const compareEnd = body?.compareEnd ? String(body.compareEnd) : null;

    const loadDecryptedRange = async (fromDate: string, toDate: string) => {
      const { data: rows, error } = await serviceClient
        .from("user_engagement_daily_logs")
        .select("date, masked_user_id, encrypted_metrics, updated_at")
        .gte("date", fromDate)
        .lte("date", toDate)
        .order("date", { ascending: true });

      if (error) throw error;

      const logs: Array<Record<string, unknown>> = [];
      for (const row of rows || []) {
        try {
          const m = await decryptEngagementJson<DecryptedDailyMetrics>(
            row.encrypted_metrics,
            encryptionKey,
            row.masked_user_id,
          );
          logs.push({
            id: `${row.date}:${row.masked_user_id}`,
            date: row.date,
            masked_user_id: row.masked_user_id,
            app_opens: m.appOpens || 0,
            time_spent_seconds: m.timeSpentSeconds || 0,
            clicks_per_section: m.clicksPerSection || {},
            time_spent_per_section: m.timeSpentPerSection || {},
            is_bounce: Boolean(m.isBounce),
            is_ghost_suspect: Boolean(m.isGhostSuspect),
            daily_completed: Boolean(m.dailyCompleted),
            opens_before_completion: m.opensBeforeCompletion ?? (m.dailyCompleted ? 1 : m.appOpens || 0),
            opens_after_completion: m.opensAfterCompletion ?? 0,
            opened_via_notification: Boolean(m.openedViaNotification),
            notification_opens_count: m.notificationOpensCount || 0,
            games_completed: m.gamesCompleted || {},
            hour_opens: Array.isArray(m.hourOpens) ? m.hourOpens : new Array(24).fill(0),
            post_game_exit_ms: m.postGameExitMs ?? null,
            nudge_impressions: m.nudgeImpressions || 0,
            nudge_clicks: m.nudgeClicks || 0,
            nudge_completions: m.nudgeCompletions || 0,
            nudge_dismissals: m.nudgeDismissals || 0,
            primary_archetype: m.primaryArchetype || null,
            created_at: row.updated_at,
          });
        } catch {
          // Skip rows that cannot be decrypted with current key
        }
      }
      return logs;
    };

    const [primaryLogs, compareLogs, priorsRes, profilesRes] = await Promise.all([
      loadDecryptedRange(startDate, endDate),
      compareStart && compareEnd ? loadDecryptedRange(compareStart, compareEnd) : Promise.resolve([]),
      serviceClient
        .from("engagement_global_priors")
        .select("arm_id, surface, cohort_bucket, alpha_sum, beta_sum, impressions, clicks, completions, dismissals, d1_returns, updated_at")
        .order("impressions", { ascending: false }),
      serviceClient
        .from("user_engagement_profiles")
        .select("masked_user_id, encrypted_profile, updated_at")
        .order("updated_at", { ascending: false })
        .limit(500),
    ]);

    // Decrypt masked user profiles in memory for Archetype Distribution, Circadian Heatmap & Masked User Explorer
    const archetypeCounts: Record<string, number> = {
      sprinter: 0,
      grinder: 0,
      duelist: 0,
      strategist: 0,
      socializer: 0,
      explorer: 0,
    };
    const circadianHours = new Array(24).fill(0);
    const circadianDays = new Array(7).fill(0);
    const maskedProfiles: Array<Record<string, unknown>> = [];

    for (const pRow of profilesRes.data || []) {
      try {
        const prof = await decryptEngagementJson<DecryptedUserProfile>(
          pRow.encrypted_profile,
          encryptionKey,
          pRow.masked_user_id,
        );
        const primaryArchetype = inferPrimaryArchetype(prof);
        archetypeCounts[primaryArchetype] = (archetypeCounts[primaryArchetype] || 0) + 1;

        if (Array.isArray(prof.hourHistogram)) {
          for (let h = 0; h < 24; h++) circadianHours[h] += Number(prof.hourHistogram[h]) || 0;
        }
        if (Array.isArray(prof.dowHistogram)) {
          for (let d = 0; d < 7; d++) circadianDays[d] += Number(prof.dowHistogram[d]) || 0;
        }

        const modeEntries = Object.entries(prof.modeCounts || {}).sort((a, b) => (b[1] || 0) - (a[1] || 0));
        const totalGames = Object.values(prof.modeCounts || {}).reduce((s, v) => s + (Number(v) || 0), 0);
        const exitSamples = prof.postGameExitSecSamples || [];
        const avgExitSec =
          exitSamples.length > 0
            ? Math.round(exitSamples.reduce((a, b) => a + b, 0) / exitSamples.length)
            : null;

        maskedProfiles.push({
          masked_user_id: pRow.masked_user_id,
          archetype: primaryArchetype,
          active_days: prof.activeDays?.length || 0,
          total_sessions: prof.totalSessions || 0,
          same_day_returns: prof.sameDayReturns || 0,
          total_games: totalGames,
          top_mode: modeEntries[0]?.[0] || "main_daily",
          peak_hour: getPeakHour(prof.hourHistogram),
          avg_postgame_exit_sec: avgExitSec,
          last_active_date: prof.lastActiveDate || null,
          updated_at: pRow.updated_at,
        });
      } catch {
        // Ignore undecryptable row
      }
    }

    return new Response(
      JSON.stringify({
        primaryLogs,
        compareLogs,
        priors: priorsRes.data || [],
        archetypeCounts,
        circadianHours,
        circadianDays,
        maskedProfiles,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load admin engagement analytics";
    console.error("[engagement-admin-analytics] Error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
