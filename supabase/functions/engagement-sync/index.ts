import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  decryptEngagementJson,
  deriveMaskedUserId,
  encryptEngagementJson,
} from "../_shared/engagementCrypto.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ArmPosterior {
  alpha: number;
  beta: number;
  impressions: number;
  clicks: number;
  completions: number;
  dismissals: number;
  unclickedStreak: number;
  lastShownAt: number;
  lastClickedAt: number;
  lastCompletedAt: number;
  cooldownUntil: number;
  dismissCount: number;
}

interface PendingArmEvent {
  eventId: string;
  armId: string;
  surface: string;
  kind: "impression" | "click" | "bounce" | "engage" | "complete" | "deep_retain" | "dismiss";
  reward?: number;
  ts: number;
}

interface PendingModeEvent {
  eventId: string;
  mode: string;
  kind: "open" | "start" | "complete";
  won?: boolean;
  dwellSec?: number;
  hour?: number;
  dow?: number;
  ts: number;
}

interface StoredCloudProfile {
  version: number;
  arms: Record<string, ArmPosterior>;
  modeCounts: Record<string, number>;
  modeDwellSec: Record<string, number>;
  hourHistogram: number[]; // 24 buckets
  dowHistogram: number[];  // 7 buckets
  activeDays: string[];    // up to last 45 YYYY-MM-DD dates
  postGameExitSecSamples: number[]; // last 20 samples
  recentModes: string[];   // last 30 played modes
  nudgeMeta: {
    lastPopupAt: number;
    popupsTodayDate: string;
    popupsTodayCount: number;
    consecutivePopupDismissals: number;
  };
  processedEventIds: string[]; // rolling cap 250 for idempotent multi-device sync
  totalSessions: number;
  sameDayReturns: number;
  lastActiveDate: string | null;
  updatedAt: number;
}

interface DeviceDailySlice {
  appOpens: number;
  timeSpentSeconds: number;
  clicksPerSection: Record<string, number>;
  timeSpentPerSection: Record<string, number>;
  totalInteractions: number;
  dailyCompleted: boolean;
  opensBeforeCompletion: number;
  opensAfterCompletion: number;
  openedViaNotification: boolean;
  notificationOpensCount: number;
  gamesCompleted: Record<string, number>;
  hourOpens: number[];
  postGameExitMs: number | null;
  nudgeImpressions: number;
  nudgeClicks: number;
  nudgeCompletions: number;
  nudgeDismissals: number;
  updatedAt: number;
}

interface StoredCloudDailyLog {
  date: string;
  devices: Record<string, DeviceDailySlice>;
  // Computed rollups across all devices for this user & date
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
  hourOpens: number[];
  postGameExitMs: number | null;
  nudgeImpressions: number;
  nudgeClicks: number;
  nudgeCompletions: number;
  nudgeDismissals: number;
  primaryArchetype?: string;
}

function emptyProfile(): StoredCloudProfile {
  return {
    version: 1,
    arms: {},
    modeCounts: {},
    modeDwellSec: {},
    hourHistogram: new Array(24).fill(0),
    dowHistogram: new Array(7).fill(0),
    activeDays: [],
    postGameExitSecSamples: [],
    recentModes: [],
    nudgeMeta: {
      lastPopupAt: 0,
      popupsTodayDate: "",
      popupsTodayCount: 0,
      consecutivePopupDismissals: 0,
    },
    processedEventIds: [],
    totalSessions: 0,
    sameDayReturns: 0,
    lastActiveDate: null,
    updatedAt: Date.now(),
  };
}

function defaultArm(): ArmPosterior {
  return {
    alpha: 0,
    beta: 0,
    impressions: 0,
    clicks: 0,
    completions: 0,
    dismissals: 0,
    unclickedStreak: 0,
    lastShownAt: 0,
    lastClickedAt: 0,
    lastCompletedAt: 0,
    cooldownUntil: 0,
    dismissCount: 0,
  };
}

function dismissBackoffMs(dismissCount: number): number {
  if (dismissCount <= 1) return 6 * 60 * 60 * 1000;      // 6h
  if (dismissCount === 2) return 24 * 60 * 60 * 1000;    // 24h
  if (dismissCount === 3) return 72 * 60 * 60 * 1000;    // 72h
  return 7 * 24 * 60 * 60 * 1000;                        // 7d
}

function mergeDailySlices(date: string, devices: Record<string, DeviceDailySlice>, primaryArchetype?: string): StoredCloudDailyLog {
  const clicksPerSection: Record<string, number> = {};
  const timeSpentPerSection: Record<string, number> = {};
  const gamesCompleted: Record<string, number> = {
    main_daily: 0,
    marathon: 0,
    challenge: 0,
    wordup: 0,
    wordgrid: 0,
    archive: 0,
    practice: 0,
    upscramble: 0,
  };
  const hourOpens = new Array(24).fill(0);

  let appOpens = 0;
  let timeSpentSeconds = 0;
  let totalInteractions = 0;
  let dailyCompleted = false;
  let opensBeforeCompletion = 0;
  let opensAfterCompletion = 0;
  let openedViaNotification = false;
  let notificationOpensCount = 0;
  let postGameExitMs: number | null = null;
  let nudgeImpressions = 0;
  let nudgeClicks = 0;
  let nudgeCompletions = 0;
  let nudgeDismissals = 0;

  for (const slice of Object.values(devices)) {
    appOpens += Math.max(0, Number(slice.appOpens) || 0);
    timeSpentSeconds += Math.max(0, Number(slice.timeSpentSeconds) || 0);
    totalInteractions += Math.max(0, Number(slice.totalInteractions) || 0);
    if (slice.dailyCompleted) dailyCompleted = true;
    opensBeforeCompletion += Math.max(0, Number(slice.opensBeforeCompletion) || 0);
    opensAfterCompletion += Math.max(0, Number(slice.opensAfterCompletion) || 0);
    if (slice.openedViaNotification) openedViaNotification = true;
    notificationOpensCount += Math.max(0, Number(slice.notificationOpensCount) || 0);
    nudgeImpressions += Math.max(0, Number(slice.nudgeImpressions) || 0);
    nudgeClicks += Math.max(0, Number(slice.nudgeClicks) || 0);
    nudgeCompletions += Math.max(0, Number(slice.nudgeCompletions) || 0);
    nudgeDismissals += Math.max(0, Number(slice.nudgeDismissals) || 0);

    if (typeof slice.postGameExitMs === "number" && slice.postGameExitMs >= 0) {
      postGameExitMs = postGameExitMs === null ? slice.postGameExitMs : Math.min(postGameExitMs, slice.postGameExitMs);
    }

    for (const [k, v] of Object.entries(slice.clicksPerSection || {})) {
      clicksPerSection[k] = (clicksPerSection[k] || 0) + Math.max(0, Number(v) || 0);
    }
    for (const [k, v] of Object.entries(slice.timeSpentPerSection || {})) {
      timeSpentPerSection[k] = (timeSpentPerSection[k] || 0) + Math.max(0, Number(v) || 0);
    }
    for (const [k, v] of Object.entries(slice.gamesCompleted || {})) {
      gamesCompleted[k] = (gamesCompleted[k] || 0) + Math.max(0, Number(v) || 0);
    }
    if (Array.isArray(slice.hourOpens)) {
      for (let h = 0; h < 24; h++) {
        hourOpens[h] += Math.max(0, Number(slice.hourOpens[h]) || 0);
      }
    }
  }

  const isBounce = timeSpentSeconds < 10 && totalInteractions <= 1;
  const isGhostSuspect = timeSpentSeconds < 3 && totalInteractions === 0;

  return {
    date,
    devices,
    appOpens,
    timeSpentSeconds,
    clicksPerSection,
    timeSpentPerSection,
    totalInteractions,
    isBounce,
    isGhostSuspect,
    dailyCompleted,
    opensBeforeCompletion,
    opensAfterCompletion,
    openedViaNotification,
    notificationOpensCount,
    gamesCompleted,
    hourOpens,
    postGameExitMs,
    nudgeImpressions,
    nudgeClicks,
    nudgeCompletions,
    nudgeDismissals,
    primaryArchetype,
  };
}

function derivePeakLocalHour(hourHistogram: number[]): number | null {
  let bestHour = -1;
  let bestVal = 0;
  let total = 0;
  for (let h = 0; h < 24; h++) {
    const v = Number(hourHistogram[h]) || 0;
    total += v;
    if (v > bestVal) {
      bestVal = v;
      bestHour = h;
    }
  }
  if (total < 5 || bestHour < 0) return null;
  // Clamp to respectful waking notification hours (08:00 - 21:00)
  return Math.max(8, Math.min(21, bestHour));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const maskPepper =
      Deno.env.get("ENGAGEMENT_MASK_PEPPER") || `variant-mask-fallback:${serviceRoleKey}`;
    const encryptionKey =
      Deno.env.get("ENGAGEMENT_ENCRYPTION_KEY") || `variant-enc-fallback:${serviceRoleKey}`;

    const serviceClient = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "sync");

    // Public cold-start endpoint: fetch aggregate global priors ("what works" for new users)
    if (action === "get-priors") {
      const { data: priors, error } = await serviceClient
        .from("engagement_global_priors")
        .select("arm_id, surface, cohort_bucket, alpha_sum, beta_sum, impressions, clicks, completions, dismissals, d1_returns");

      if (error) throw error;
      return new Response(JSON.stringify({ priors: priors || [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Authenticated cross-device encrypted profile & daily telemetry sync
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Authorization required" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userRes, error: authErr } = await userClient.auth.getUser();
    if (authErr || !userRes?.user?.id) {
      return new Response(JSON.stringify({ error: "Invalid user session" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const rawUserId = userRes.user.id;
    const maskedUserId = await deriveMaskedUserId(rawUserId, maskPepper);

    // 1. Load existing encrypted profile (if any)
    const { data: existingRow } = await serviceClient
      .from("user_engagement_profiles")
      .select("encrypted_profile, profile_rev")
      .eq("masked_user_id", maskedUserId)
      .maybeSingle();

    let cloudProfile: StoredCloudProfile = emptyProfile();
    let prevRev = 0;

    if (existingRow?.encrypted_profile) {
      try {
        cloudProfile = await decryptEngagementJson<StoredCloudProfile>(
          existingRow.encrypted_profile,
          encryptionKey,
          maskedUserId,
        );
        prevRev = Number(existingRow.profile_rev) || 0;
      } catch (e) {
        console.warn("[engagement-sync] Failed to decrypt existing profile, initializing clean:", e);
        cloudProfile = emptyProfile();
      }
    }

    // Ensure arrays/objects exist
    cloudProfile.arms = cloudProfile.arms || {};
    cloudProfile.modeCounts = cloudProfile.modeCounts || {};
    cloudProfile.modeDwellSec = cloudProfile.modeDwellSec || {};
    cloudProfile.hourHistogram =
      Array.isArray(cloudProfile.hourHistogram) && cloudProfile.hourHistogram.length === 24
        ? cloudProfile.hourHistogram
        : new Array(24).fill(0);
    cloudProfile.dowHistogram =
      Array.isArray(cloudProfile.dowHistogram) && cloudProfile.dowHistogram.length === 7
        ? cloudProfile.dowHistogram
        : new Array(7).fill(0);
    cloudProfile.activeDays = Array.isArray(cloudProfile.activeDays) ? cloudProfile.activeDays : [];
    cloudProfile.postGameExitSecSamples = Array.isArray(cloudProfile.postGameExitSecSamples)
      ? cloudProfile.postGameExitSecSamples
      : [];
    cloudProfile.recentModes = Array.isArray(cloudProfile.recentModes) ? cloudProfile.recentModes : [];
    cloudProfile.processedEventIds = Array.isArray(cloudProfile.processedEventIds)
      ? cloudProfile.processedEventIds
      : [];
    cloudProfile.nudgeMeta = cloudProfile.nudgeMeta || {
      lastPopupAt: 0,
      popupsTodayDate: "",
      popupsTodayCount: 0,
      consecutivePopupDismissals: 0,
    };

    const processedSet = new Set<string>(cloudProfile.processedEventIds);
    const newlyAcceptedIds: string[] = [];

    // Aggregate global prior deltas to apply atomically after deduplicating
    const globalDeltas = new Map<
      string,
      {
        armId: string;
        surface: string;
        alpha: number;
        beta: number;
        impressions: number;
        clicks: number;
        completions: number;
        dismissals: number;
        d1Returns: number;
      }
    >();

    const bumpGlobal = (
      armId: string,
      surface: string,
      delta: Partial<{
        alpha: number;
        beta: number;
        impressions: number;
        clicks: number;
        completions: number;
        dismissals: number;
        d1Returns: number;
      }>,
    ) => {
      const normalizedSurface =
        surface === "victory_cta" || surface === "active_popup" ? surface : "gameover";
      const key = `${armId}::${normalizedSurface}`;
      const cur = globalDeltas.get(key) || {
        armId,
        surface: normalizedSurface,
        alpha: 0,
        beta: 0,
        impressions: 0,
        clicks: 0,
        completions: 0,
        dismissals: 0,
        d1Returns: 0,
      };
      cur.alpha += delta.alpha || 0;
      cur.beta += delta.beta || 0;
      cur.impressions += delta.impressions || 0;
      cur.clicks += delta.clicks || 0;
      cur.completions += delta.completions || 0;
      cur.dismissals += delta.dismissals || 0;
      cur.d1Returns += delta.d1Returns || 0;
      globalDeltas.set(key, cur);
    };

    // 2. Apply deduplicated arm outcome events (Trial & Error Learning!)
    const pendingArmEvents: PendingArmEvent[] = Array.isArray(body?.pendingArmEvents)
      ? body.pendingArmEvents.slice(0, 120)
      : [];

    for (const evt of pendingArmEvents) {
      if (!evt?.eventId || !evt.armId || processedSet.has(evt.eventId)) continue;
      processedSet.add(evt.eventId);
      newlyAcceptedIds.push(evt.eventId);

      const arm = cloudProfile.arms[evt.armId] || defaultArm();
      const ts = Number(evt.ts) || Date.now();

      if (evt.kind === "impression") {
        arm.impressions += 1;
        arm.unclickedStreak += 1;
        arm.lastShownAt = Math.max(arm.lastShownAt, ts);
        bumpGlobal(evt.armId, evt.surface, { impressions: 1 });
      } else if (evt.kind === "click") {
        arm.clicks += 1;
        arm.unclickedStreak = 0;
        arm.lastClickedAt = Math.max(arm.lastClickedAt, ts);
        arm.dismissCount = Math.max(0, arm.dismissCount - 1);
        arm.alpha += 0.2;
        bumpGlobal(evt.armId, evt.surface, { clicks: 1, alpha: 0.2 });
      } else if (evt.kind === "bounce") {
        arm.beta += 0.7;
        bumpGlobal(evt.armId, evt.surface, { beta: 0.7 });
      } else if (evt.kind === "engage") {
        const r = Math.min(1, Math.max(0, Number(evt.reward ?? 0.55)));
        arm.alpha += r;
        arm.beta += 1 - r;
        bumpGlobal(evt.armId, evt.surface, { alpha: r, beta: 1 - r });
      } else if (evt.kind === "complete") {
        const r = Math.min(1, Math.max(0, Number(evt.reward ?? 0.85)));
        arm.completions += 1;
        arm.unclickedStreak = 0;
        arm.dismissCount = 0;
        arm.cooldownUntil = 0;
        arm.lastCompletedAt = Math.max(arm.lastCompletedAt, ts);
        arm.alpha += r;
        arm.beta += 1 - r;
        bumpGlobal(evt.armId, evt.surface, { completions: 1, alpha: r, beta: 1 - r });
      } else if (evt.kind === "deep_retain") {
        arm.alpha += 1.0;
        bumpGlobal(evt.armId, evt.surface, { d1Returns: 1, alpha: 1.0 });
      } else if (evt.kind === "dismiss") {
        arm.dismissals += 1;
        arm.dismissCount += 1;
        arm.unclickedStreak += 2;
        arm.beta += 1.0;
        arm.cooldownUntil = Math.max(arm.cooldownUntil, ts + dismissBackoffMs(arm.dismissCount));
        bumpGlobal(evt.armId, evt.surface, { dismissals: 1, beta: 1.0 });
      }

      cloudProfile.arms[evt.armId] = arm;
    }

    // 3. Apply deduplicated cross-game mode & circadian events
    const pendingModeEvents: PendingModeEvent[] = Array.isArray(body?.pendingModeEvents)
      ? body.pendingModeEvents.slice(0, 120)
      : [];

    for (const evt of pendingModeEvents) {
      if (!evt?.eventId || !evt.mode || processedSet.has(evt.eventId)) continue;
      processedSet.add(evt.eventId);
      newlyAcceptedIds.push(evt.eventId);

      if (evt.kind === "complete" || evt.kind === "start") {
        cloudProfile.modeCounts[evt.mode] = (cloudProfile.modeCounts[evt.mode] || 0) + 1;
        if (evt.kind === "complete") {
          cloudProfile.recentModes = [...cloudProfile.recentModes, evt.mode].slice(-30);
        }
      }
      if (typeof evt.dwellSec === "number" && evt.dwellSec > 0) {
        cloudProfile.modeDwellSec[evt.mode] =
          (cloudProfile.modeDwellSec[evt.mode] || 0) + Math.min(3600, Math.round(evt.dwellSec));
      }
      if (typeof evt.hour === "number" && evt.hour >= 0 && evt.hour < 24) {
        cloudProfile.hourHistogram[evt.hour] = (cloudProfile.hourHistogram[evt.hour] || 0) + 1;
      }
      if (typeof evt.dow === "number" && evt.dow >= 0 && evt.dow < 7) {
        cloudProfile.dowHistogram[evt.dow] = (cloudProfile.dowHistogram[evt.dow] || 0) + 1;
      }
    }

    // 4. Merge lightweight profile hints (activeDays, postGameExitSecSamples, nudgeMeta)
    const hints = body?.profileHints;
    if (hints && typeof hints === "object") {
      if (Array.isArray(hints.activeDays)) {
        const mergedDays = new Set<string>([...cloudProfile.activeDays, ...hints.activeDays.filter((d: unknown) => typeof d === "string")]);
        cloudProfile.activeDays = Array.from(mergedDays).sort().slice(-45);
        cloudProfile.lastActiveDate = cloudProfile.activeDays[cloudProfile.activeDays.length - 1] || cloudProfile.lastActiveDate;
      }
      if (Array.isArray(hints.postGameExitSecSamples) && hints.postGameExitSecSamples.length > 0) {
        const cleanSamples = hints.postGameExitSecSamples
          .map((n: unknown) => Number(n))
          .filter((n: number) => Number.isFinite(n) && n >= 0 && n <= 3600);
        if (cleanSamples.length > 0) {
          cloudProfile.postGameExitSecSamples = [
            ...cloudProfile.postGameExitSecSamples,
            ...cleanSamples.slice(-5),
          ].slice(-20);
        }
      }
      if (hints.nudgeMeta && typeof hints.nudgeMeta === "object") {
        cloudProfile.nudgeMeta.lastPopupAt = Math.max(
          cloudProfile.nudgeMeta.lastPopupAt || 0,
          Number(hints.nudgeMeta.lastPopupAt) || 0,
        );
        const clientDate = String(hints.nudgeMeta.popupsTodayDate || "");
        if (clientDate && clientDate >= (cloudProfile.nudgeMeta.popupsTodayDate || "")) {
          if (clientDate === cloudProfile.nudgeMeta.popupsTodayDate) {
            cloudProfile.nudgeMeta.popupsTodayCount = Math.max(
              cloudProfile.nudgeMeta.popupsTodayCount || 0,
              Number(hints.nudgeMeta.popupsTodayCount) || 0,
            );
          } else {
            cloudProfile.nudgeMeta.popupsTodayDate = clientDate;
            cloudProfile.nudgeMeta.popupsTodayCount = Number(hints.nudgeMeta.popupsTodayCount) || 0;
          }
          cloudProfile.nudgeMeta.consecutivePopupDismissals = Math.max(
            cloudProfile.nudgeMeta.consecutivePopupDismissals || 0,
            Number(hints.nudgeMeta.consecutivePopupDismissals) || 0,
          );
        }
      }
      if (typeof hints.totalSessions === "number") {
        cloudProfile.totalSessions = Math.max(cloudProfile.totalSessions || 0, hints.totalSessions);
      }
      if (typeof hints.sameDayReturns === "number") {
        cloudProfile.sameDayReturns = Math.max(cloudProfile.sameDayReturns || 0, hints.sameDayReturns);
      }
    }

    cloudProfile.processedEventIds = [...cloudProfile.processedEventIds, ...newlyAcceptedIds].slice(-250);
    cloudProfile.updatedAt = Date.now();

    // 5. Persist encrypted user profile
    const encryptedProfile = await encryptEngagementJson(cloudProfile, encryptionKey, maskedUserId, 1);
    const nextRev = prevRev + 1;

    const { error: upsertProfErr } = await serviceClient.from("user_engagement_profiles").upsert(
      {
        masked_user_id: maskedUserId,
        encrypted_profile: encryptedProfile,
        schema_version: 1,
        key_version: 1,
        profile_rev: nextRev,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "masked_user_id" },
    );
    if (upsertProfErr) throw upsertProfErr;

    // 6. Merge & persist encrypted daily activity slice(s) across devices
    const dailySlices: Array<{ date: string; deviceId: string; slice: DeviceDailySlice; primaryArchetype?: string }> =
      Array.isArray(body?.dailySlices) ? body.dailySlices.slice(0, 7) : [];

    for (const entry of dailySlices) {
      if (!entry?.date || !entry?.deviceId || !entry?.slice) continue;
      const { data: existingDaily } = await serviceClient
        .from("user_engagement_daily_logs")
        .select("encrypted_metrics")
        .eq("date", entry.date)
        .eq("masked_user_id", maskedUserId)
        .maybeSingle();

      let devicesMap: Record<string, DeviceDailySlice> = {};
      if (existingDaily?.encrypted_metrics) {
        try {
          const prevLog = await decryptEngagementJson<StoredCloudDailyLog>(
            existingDaily.encrypted_metrics,
            encryptionKey,
            maskedUserId,
          );
          devicesMap = prevLog.devices || {};
        } catch {
          devicesMap = {};
        }
      }

      devicesMap[entry.deviceId] = {
        ...entry.slice,
        updatedAt: Date.now(),
      };

      const mergedDaily = mergeDailySlices(entry.date, devicesMap, entry.primaryArchetype);
      const encryptedMetrics = await encryptEngagementJson(mergedDaily, encryptionKey, maskedUserId, 1);

      await serviceClient.from("user_engagement_daily_logs").upsert(
        {
          date: entry.date,
          masked_user_id: maskedUserId,
          encrypted_metrics: encryptedMetrics,
          schema_version: 1,
          key_version: 1,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "date,masked_user_id" },
      );
    }

    // 7. Apply deduplicated aggregate global prior deltas (zero user identity!)
    for (const g of globalDeltas.values()) {
      await serviceClient.rpc("record_engagement_prior_delta", {
        p_arm_id: g.armId,
        p_surface: g.surface,
        p_cohort_bucket: "global",
        p_alpha_delta: g.alpha,
        p_beta_delta: g.beta,
        p_impressions_delta: g.impressions,
        p_clicks_delta: g.clicks,
        p_completions_delta: g.completions,
        p_dismissals_delta: g.dismissals,
        p_d1_returns_delta: g.d1Returns,
      });
    }

    // 8. Closed-loop circadian reminder hour sync (updates profiles.preferred_reminder_hour_local in memory without linking tables)
    if (cloudProfile.activeDays.length >= 5) {
      const peakHour = derivePeakLocalHour(cloudProfile.hourHistogram);
      if (peakHour !== null) {
        await serviceClient
          .from("profiles")
          .update({ preferred_reminder_hour_local: peakHour })
          .eq("id", rawUserId);
      }
    }

    // 9. Return freshly merged profile + latest global priors so client updates immediately
    const { data: priors } = await serviceClient
      .from("engagement_global_priors")
      .select("arm_id, surface, cohort_bucket, alpha_sum, beta_sum, impressions, clicks, completions, dismissals, d1_returns");

    return new Response(
      JSON.stringify({
        maskedUserId,
        profileRev: nextRev,
        acceptedEventIds: newlyAcceptedIds,
        profile: cloudProfile,
        priors: priors || [],
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal engagement sync error";
    console.error("[engagement-sync] Error:", message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
