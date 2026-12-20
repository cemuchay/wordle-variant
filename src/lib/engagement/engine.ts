import { supabase } from "../supabaseClient";
import { safeLocalStorage } from "../../utils/storage";
import { computeArchetypeProfile } from "./profiler";
import { rankRecommendations } from "./bandit";
import type {
  ArchetypeProfile,
  ArmPosterior,
  DeviceDailySlice,
  EngagementArmId,
  EngagementSurface,
  GameModeKey,
  GlobalArmPrior,
  LiveEngagementContext,
  PendingArmEvent,
  PendingModeEvent,
  RankedRecommendation,
  StoredEngagementProfile,
} from "./types";

const PROFILE_STORAGE_KEY = "variant_pulse_profile_v1";
const DAILY_STORAGE_KEY = "variant_pulse_daily_v1";
const DEVICE_SLICE_ID_KEY = "variant_pulse_device_slice_id_v1";
const PRIORS_STORAGE_KEY = "variant_pulse_global_priors_v1";
const QUEUE_STORAGE_KEY = "variant_pulse_event_queue_v1";

// Legacy anonymous keys to retire cleanly
const LEGACY_TELEMETRY_KEY = "variant_telemetry_v1";
const LEGACY_CLIENT_HASH_KEY = "variant_telemetry_client_hash";

const IDLE_THRESHOLD_MS = 45_000;
const ATTRIBUTION_WINDOW_MS = 20 * 60 * 1000; // 20 min window to attribute game completion to a nudge/card
const CLOUD_SYNC_INTERVAL_MS = 5 * 60 * 1000; // 5 min periodic sync when dirty
const MIN_SYNC_COOLDOWN_MS = 4_000;

interface QueuedEvents {
  armEvents: PendingArmEvent[];
  modeEvents: PendingModeEvent[];
}

interface ActiveAttribution {
  armId: EngagementArmId;
  mode: GameModeKey | "leaderboard";
  surface: EngagementSurface;
  clickedAt: number;
  engagedReported: boolean;
  completedCount: number;
}

interface StoredDailyState {
  date: string;
  slice: DeviceDailySlice;
  dirty: boolean;
}

function getLocalDateStr(d: Date = new Date()): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function makeEventId(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function getOrCreateDeviceSliceId(): string {
  if (typeof window === "undefined") return "srv";
  let id = safeLocalStorage.getItem(DEVICE_SLICE_ID_KEY);
  if (!id) {
    const bytes = new Uint8Array(6);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    }
    id =
      "dev_" +
      Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    safeLocalStorage.setItem(DEVICE_SLICE_ID_KEY, id);
  }
  return id;
}

export function createEmptyProfile(): StoredEngagementProfile {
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

function createEmptyDailySlice(isNotif = false): DeviceDailySlice {
  const hourOpens = new Array(24).fill(0);
  hourOpens[new Date().getHours()] = 1;
  return {
    appOpens: 1,
    timeSpentSeconds: 0,
    clicksPerSection: {},
    timeSpentPerSection: {},
    totalInteractions: 0,
    dailyCompleted: false,
    opensBeforeCompletion: 1,
    opensAfterCompletion: 0,
    openedViaNotification: isNotif,
    notificationOpensCount: isNotif ? 1 : 0,
    gamesCompleted: {
      main_daily: 0,
      marathon: 0,
      challenge: 0,
      wordup: 0,
      wordgrid: 0,
      archive: 0,
      practice: 0,
      upscramble: 0,
    },
    hourOpens,
    postGameExitMs: null,
    nudgeImpressions: 0,
    nudgeClicks: 0,
    nudgeCompletions: 0,
    nudgeDismissals: 0,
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
  if (dismissCount <= 1) return 6 * 60 * 60 * 1000;
  if (dismissCount === 2) return 24 * 60 * 60 * 1000;
  if (dismissCount === 3) return 72 * 60 * 60 * 1000;
  return 7 * 24 * 60 * 60 * 1000;
}

export function checkIsNotificationLaunch(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const url = new URL(window.location.href);
    const source = url.searchParams.get("source");
    const utmMedium = url.searchParams.get("utm_medium");
    return (
      source === "push_notification" ||
      source === "email_reminder" ||
      utmMedium === "push" ||
      utmMedium === "email" ||
      url.searchParams.get("notification") === "true"
    );
  } catch {
    return false;
  }
}

class VariantEngagementEngine {
  private profile: StoredEngagementProfile = createEmptyProfile();
  private daily: StoredDailyState | null = null;
  private previousDirtyDaily: StoredDailyState | null = null;
  private globalPriors: GlobalArmPrior[] = [];
  private queue: QueuedEvents = { armEvents: [], modeEvents: [] };
  private listeners = new Set<() => void>();

  private initialized = false;
  private currentUserId: string | null = null;
  private activeSection: string = "main-dashboard";
  private sectionStartedAt = Date.now();
  private lastInteractionAt = Date.now();
  private postGameEnteredAt: number | null = null;
  private postGameExitLoggedDate: string | null = null;
  private activeAttribution: ActiveAttribution | null = null;

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  private syncTimer: ReturnType<typeof setInterval> | null = null;
  private syncInFlight = false;
  private lastSyncAt = 0;
  private snapshotVersion = 0;

  private boundVisibilityHandler: (() => void) | null = null;
  private boundPageHideHandler: (() => void) | null = null;
  private boundInteractionHandler: (() => void) | null = null;

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshotVersion = (): number => this.snapshotVersion;

  private emit(): void {
    this.snapshotVersion += 1;
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // non-fatal
      }
    });
  }

  private loadFromStorage(): void {
    if (typeof window === "undefined") return;
    try {
      const rawProf = safeLocalStorage.getItem(PROFILE_STORAGE_KEY);
      if (rawProf) {
        const parsed = JSON.parse(rawProf) as Partial<StoredEngagementProfile>;
        this.profile = {
          ...createEmptyProfile(),
          ...parsed,
          arms: parsed.arms || {},
          modeCounts: parsed.modeCounts || {},
          modeDwellSec: parsed.modeDwellSec || {},
          hourHistogram:
            Array.isArray(parsed.hourHistogram) && parsed.hourHistogram.length === 24
              ? parsed.hourHistogram
              : new Array(24).fill(0),
          dowHistogram:
            Array.isArray(parsed.dowHistogram) && parsed.dowHistogram.length === 7
              ? parsed.dowHistogram
              : new Array(7).fill(0),
          activeDays: Array.isArray(parsed.activeDays) ? parsed.activeDays : [],
          postGameExitSecSamples: Array.isArray(parsed.postGameExitSecSamples)
            ? parsed.postGameExitSecSamples
            : [],
          recentModes: Array.isArray(parsed.recentModes) ? parsed.recentModes : [],
          nudgeMeta: {
            ...createEmptyProfile().nudgeMeta,
            ...(parsed.nudgeMeta || {}),
          },
          processedEventIds: Array.isArray(parsed.processedEventIds)
            ? parsed.processedEventIds
            : [],
        };
      }
    } catch {
      this.profile = createEmptyProfile();
    }

    try {
      const rawPriors = safeLocalStorage.getItem(PRIORS_STORAGE_KEY);
      if (rawPriors) {
        const parsed = JSON.parse(rawPriors);
        if (Array.isArray(parsed)) this.globalPriors = parsed;
      }
    } catch {
      this.globalPriors = [];
    }

    try {
      const rawQueue = safeLocalStorage.getItem(QUEUE_STORAGE_KEY);
      if (rawQueue) {
        const parsed = JSON.parse(rawQueue) as Partial<QueuedEvents>;
        this.queue = {
          armEvents: Array.isArray(parsed.armEvents) ? parsed.armEvents : [],
          modeEvents: Array.isArray(parsed.modeEvents) ? parsed.modeEvents : [],
        };
      }
    } catch {
      this.queue = { armEvents: [], modeEvents: [] };
    }

    try {
      const rawDaily = safeLocalStorage.getItem(DAILY_STORAGE_KEY);
      if (rawDaily) {
        const parsed = JSON.parse(rawDaily) as StoredDailyState;
        if (parsed?.date && parsed?.slice) {
          this.daily = parsed;
        }
      }
    } catch {
      this.daily = null;
    }
  }

  private persistToStorage(): void {
    if (typeof window === "undefined") return;
    try {
      safeLocalStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(this.profile));
      if (this.daily) {
        safeLocalStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(this.daily));
      }
      safeLocalStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(this.queue));
    } catch {
      // ignore storage quota issues
    }
  }

  private persistPriors(): void {
    if (typeof window === "undefined") return;
    try {
      safeLocalStorage.setItem(PRIORS_STORAGE_KEY, JSON.stringify(this.globalPriors));
    } catch {
      // ignore
    }
  }

  private ensureTodayDaily(isNewOpen = false): StoredDailyState {
    const today = getLocalDateStr();
    const isNotif = isNewOpen ? checkIsNotificationLaunch() : false;

    if (this.daily && this.daily.date === today) {
      if (isNewOpen) {
        this.daily.slice.appOpens += 1;
        const h = new Date().getHours();
        this.daily.slice.hourOpens[h] = (this.daily.slice.hourOpens[h] || 0) + 1;
        if (this.daily.slice.dailyCompleted) {
          this.daily.slice.opensAfterCompletion += 1;
          this.profile.sameDayReturns = (this.profile.sameDayReturns || 0) + 1;
        } else {
          this.daily.slice.opensBeforeCompletion += 1;
        }
        if (isNotif) {
          this.daily.slice.openedViaNotification = true;
          this.daily.slice.notificationOpensCount += 1;
        }
        this.daily.dirty = true;
      }
      return this.daily;
    }

    // Carry over previous day's dirty slice for next cloud sync
    if (this.daily && this.daily.date !== today && this.daily.dirty) {
      this.previousDirtyDaily = this.daily;
    }

    this.daily = {
      date: today,
      slice: createEmptyDailySlice(isNotif),
      dirty: true,
    };
    return this.daily;
  }

  private flushActiveSectionDwell(): void {
    if (!this.daily || !this.activeSection) return;
    const now = Date.now();
    const elapsedSec = Math.floor((now - this.sectionStartedAt) / 1000);
    if (elapsedSec > 0 && elapsedSec <= 3600) {
      const sec = this.activeSection;
      this.daily.slice.timeSpentPerSection[sec] =
        (this.daily.slice.timeSpentPerSection[sec] || 0) + elapsedSec;
      this.daily.dirty = true;

      // Feed section dwell into modeDwellSec for archetype profiler
      const mappedMode = this.mapSectionToMode(sec);
      if (mappedMode) {
        this.profile.modeDwellSec[mappedMode] =
          (this.profile.modeDwellSec[mappedMode] || 0) + elapsedSec;
      }

      // If user clicked a recommended arm and stayed >= 30s in that mode, record engagement reward!
      if (
        this.activeAttribution &&
        !this.activeAttribution.engagedReported &&
        mappedMode === this.activeAttribution.mode &&
        now - this.activeAttribution.clickedAt >= 30_000
      ) {
        this.activeAttribution.engagedReported = true;
        this.recordArmOutcome(
          this.activeAttribution.armId,
          this.activeAttribution.surface,
          "engage",
          0.55,
        );
      }
    }
    this.sectionStartedAt = now;
  }

  private mapSectionToMode(sectionId: string): GameModeKey | "chat" | "leaderboard" | null {
    if (sectionId === "wordup") return "wordup";
    if (sectionId === "wordgrid") return "wordgrid";
    if (sectionId === "challenges" || sectionId === "challenge-modal") return "challenge";
    if (sectionId === "marathon") return "marathon";
    if (sectionId === "archive") return "archive";
    if (sectionId === "upscramble") return "upscramble";
    if (sectionId === "chat") return "chat";
    if (sectionId === "leaderboard" || sectionId === "stats-modal") return "leaderboard";
    if (sectionId === "main-dashboard") return "main_daily";
    return null;
  }

  /**
   * Initializes the unified cross-device engagement engine on app boot.
   * Removes legacy anonymous client_hash keys cleanly.
   */
  public async init(userId?: string | null): Promise<void> {
    if (typeof window === "undefined") return;

    // Retire legacy anonymous device-only tracking keys
    try {
      safeLocalStorage.removeItem(LEGACY_CLIENT_HASH_KEY);
      safeLocalStorage.removeItem(LEGACY_TELEMETRY_KEY);
    } catch {
      // non-fatal
    }

    if (!this.initialized) {
      this.initialized = true;
      this.loadFromStorage();
      const now = new Date();
      const today = getLocalDateStr(now);

      this.ensureTodayDaily(true);

      // Update circadian open histogram & active days
      const hour = now.getHours();
      const dow = now.getDay();
      this.profile.hourHistogram[hour] = (this.profile.hourHistogram[hour] || 0) + 1;
      this.profile.dowHistogram[dow] = (this.profile.dowHistogram[dow] || 0) + 1;
      this.profile.totalSessions = (this.profile.totalSessions || 0) + 1;

      if (!this.profile.activeDays.includes(today)) {
        // Check for D1 return attribution (if user clicked & completed a recommended arm yesterday!)
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = getLocalDateStr(yesterday);
        if (this.profile.lastActiveDate === yesterdayStr) {
          this.attributeD1Return(now.getTime());
        }
        this.profile.activeDays = [...this.profile.activeDays, today].slice(-45);
        this.profile.lastActiveDate = today;
      }

      this.lastInteractionAt = Date.now();
      this.sectionStartedAt = Date.now();
      this.persistToStorage();

      // Passive interaction tracking (only counts active dwell when genuinely engaged)
      this.boundInteractionHandler = () => {
        this.lastInteractionAt = Date.now();
      };
      for (const evt of ["pointerdown", "keydown", "touchstart", "scroll"]) {
        window.addEventListener(evt, this.boundInteractionHandler, { passive: true });
      }

      // 5s active dwell heartbeat (zero React re-renders)
      this.heartbeatTimer = setInterval(() => {
        if (typeof document === "undefined" || document.visibilityState !== "visible") return;
        const nowMs = Date.now();
        if (nowMs - this.lastInteractionAt <= IDLE_THRESHOLD_MS) {
          const d = this.ensureTodayDaily(false);
          d.slice.timeSpentSeconds += 5;
          d.dirty = true;
          this.persistToStorage();
        }
      }, 5000);

      // Periodic 5-minute cloud sync when dirty
      this.syncTimer = setInterval(() => {
        if (this.hasPendingSyncWork()) {
          void this.syncWithCloud(false);
        }
      }, CLOUD_SYNC_INTERVAL_MS);

      this.boundVisibilityHandler = () => {
        if (document.visibilityState === "hidden") {
          this.recordPostGameExitIfApplicable();
          this.flushActiveSectionDwell();
          this.persistToStorage();
          if (this.currentUserId && this.hasPendingSyncWork()) {
            void this.syncWithCloud(false);
          }
        } else {
          this.lastInteractionAt = Date.now();
          this.sectionStartedAt = Date.now();
          if (this.currentUserId) {
            void this.syncWithCloud(false);
          }
        }
      };

      this.boundPageHideHandler = () => {
        this.recordPostGameExitIfApplicable();
        this.flushActiveSectionDwell();
        this.persistToStorage();
      };

      document.addEventListener("visibilitychange", this.boundVisibilityHandler);
      window.addEventListener("pagehide", this.boundPageHideHandler);
    }

    if (userId !== undefined) {
      await this.setUser(userId);
    } else {
      void this.fetchGlobalPriors();
    }
  }

  public async setUser(userId: string | null): Promise<void> {
    const prev = this.currentUserId;
    this.currentUserId = userId || null;

    if (this.currentUserId) {
      if (prev !== this.currentUserId) {
        await this.syncWithCloud(true);
      }
    } else if (this.globalPriors.length === 0) {
      await this.fetchGlobalPriors();
    }
  }

  private attributeD1Return(nowMs: number): void {
    // Credit any arm completed within the last 36 hours with a D1 retention boost
    const cutoff = nowMs - 36 * 60 * 60 * 1000;
    for (const [armId, state] of Object.entries(this.profile.arms)) {
      if (state.lastCompletedAt >= cutoff) {
        this.recordArmOutcome(armId as EngagementArmId, "gameover", "deep_retain", 1.0);
        break;
      }
    }
  }

  public getProfile(): StoredEngagementProfile {
    return this.profile;
  }

  public getGlobalPriors(): GlobalArmPrior[] {
    return this.globalPriors;
  }

  public getArchetypeProfile(now: Date = new Date()): ArchetypeProfile {
    return computeArchetypeProfile(this.profile, now);
  }

  public getOpensAfterCompletionToday(): number {
    return this.daily?.slice.opensAfterCompletion || 0;
  }

  public getRecommendations(params: {
    liveContext: LiveEngagementContext;
    surface: EngagementSurface;
    excludeArms?: EngagementArmId[];
    strictCooldown?: boolean;
    rng?: () => number;
  }): RankedRecommendation[] {
    return rankRecommendations({
      profile: this.profile,
      globalPriors: this.globalPriors,
      liveContext: params.liveContext,
      surface: params.surface,
      excludeArms: params.excludeArms,
      strictCooldown: params.strictCooldown,
      rng: params.rng,
    });
  }

  /**
   * Marks when the user lands on the Daily Game Over screen so we can measure
   * how fast they exit ("Play & Go Sprinter" detection).
   */
  public markPostGameEntered(): void {
    if (this.postGameEnteredAt === null) {
      this.postGameEnteredAt = Date.now();
    }
  }

  private recordPostGameExitIfApplicable(): void {
    if (this.postGameEnteredAt === null) return;
    const today = getLocalDateStr();
    if (this.postGameExitLoggedDate === today) return;

    const exitMs = Math.max(0, Date.now() - this.postGameEnteredAt);
    const exitSec = Math.min(3600, Math.round(exitMs / 1000));
    this.postGameExitLoggedDate = today;
    this.postGameEnteredAt = null;

    const d = this.ensureTodayDaily(false);
    d.slice.postGameExitMs = exitMs;
    d.dirty = true;

    this.profile.postGameExitSecSamples = [
      ...(this.profile.postGameExitSecSamples || []),
      exitSec,
    ].slice(-20);
    this.profile.updatedAt = Date.now();
  }

  public trackSectionClick(sectionId: string): void {
    if (!sectionId) return;
    this.lastInteractionAt = Date.now();
    const d = this.ensureTodayDaily(false);
    d.slice.clicksPerSection[sectionId] = (d.slice.clicksPerSection[sectionId] || 0) + 1;
    d.slice.totalInteractions += 1;
    d.dirty = true;

    if (sectionId === "chat" || sectionId === "leaderboard") {
      this.profile.modeCounts[sectionId] = (this.profile.modeCounts[sectionId] || 0) + 1;
      const now = new Date();
      this.queue.modeEvents.push({
        eventId: makeEventId("mode"),
        mode: sectionId,
        kind: "open",
        hour: now.getHours(),
        dow: now.getDay(),
        ts: now.getTime(),
      });
    }

    this.persistToStorage();
  }

  public setActiveSection(sectionId: string | null): void {
    const nextSection = sectionId || "main-dashboard";
    if (nextSection === this.activeSection) return;

    // Detect rapid bounce back to main-dashboard after clicking a recommended arm (< 10s)
    if (
      this.activeAttribution &&
      nextSection === "main-dashboard" &&
      Date.now() - this.activeAttribution.clickedAt < 10_000 &&
      this.activeAttribution.completedCount === 0
    ) {
      this.recordArmOutcome(this.activeAttribution.armId, this.activeAttribution.surface, "bounce", 0.15);
      this.activeAttribution = null;
    }

    this.flushActiveSectionDwell();
    this.activeSection = nextSection;
    this.sectionStartedAt = Date.now();
    if (sectionId) {
      this.trackSectionClick(sectionId);
    }
  }

  public trackSectionTime(sectionId: string, durationSeconds: number): void {
    if (!sectionId || durationSeconds <= 0) return;
    const d = this.ensureTodayDaily(false);
    d.slice.timeSpentPerSection[sectionId] =
      (d.slice.timeSpentPerSection[sectionId] || 0) + Math.round(durationSeconds);
    d.dirty = true;
    this.persistToStorage();
  }

  public trackNotificationEngaged(): void {
    const d = this.ensureTodayDaily(false);
    d.slice.openedViaNotification = true;
    d.slice.notificationOpensCount += 1;
    d.dirty = true;
    this.persistToStorage();
  }

  public trackGameStarted(mode: GameModeKey): void {
    const now = new Date();
    const d = this.ensureTodayDaily(false);
    d.slice.totalInteractions += 1;
    d.dirty = true;

    this.queue.modeEvents.push({
      eventId: makeEventId("start"),
      mode,
      kind: "start",
      hour: now.getHours(),
      dow: now.getDay(),
      ts: now.getTime(),
    });

    // If started via an active recommendation attribution, credit engagement (0.55)
    if (
      this.activeAttribution &&
      this.activeAttribution.mode === mode &&
      !this.activeAttribution.engagedReported &&
      now.getTime() - this.activeAttribution.clickedAt <= ATTRIBUTION_WINDOW_MS
    ) {
      this.activeAttribution.engagedReported = true;
      this.recordArmOutcome(
        this.activeAttribution.armId,
        this.activeAttribution.surface,
        "engage",
        0.55,
      );
    }

    this.persistToStorage();
  }

  public trackGameCompleted(mode: GameModeKey, meta?: { won?: boolean }): void {
    const now = new Date();
    const d = this.ensureTodayDaily(false);
    d.slice.gamesCompleted[mode] = (d.slice.gamesCompleted[mode] || 0) + 1;
    d.slice.totalInteractions += 1;
    if (mode === "main_daily") {
      d.slice.dailyCompleted = true;
    }
    d.dirty = true;

    this.profile.modeCounts[mode] = (this.profile.modeCounts[mode] || 0) + 1;
    this.profile.recentModes = [...(this.profile.recentModes || []), mode].slice(-30);
    this.profile.updatedAt = now.getTime();

    this.queue.modeEvents.push({
      eventId: makeEventId("comp"),
      mode,
      kind: "complete",
      won: meta?.won,
      hour: now.getHours(),
      dow: now.getDay(),
      ts: now.getTime(),
    });

    // Closed-loop attribution: if user finished a game launched from a recommendation!
    if (
      this.activeAttribution &&
      this.activeAttribution.mode === mode &&
      now.getTime() - this.activeAttribution.clickedAt <= ATTRIBUTION_WINDOW_MS
    ) {
      this.activeAttribution.completedCount += 1;
      const isMultiRound = this.activeAttribution.completedCount >= 2;
      this.recordArmOutcome(
        this.activeAttribution.armId,
        this.activeAttribution.surface,
        isMultiRound ? "deep_retain" : "complete",
        isMultiRound ? 1.0 : 0.85,
      );
    }

    this.persistToStorage();
    this.emit();

    // Sync immediately on game completion so phone/desktop stay tightly aligned
    if (this.currentUserId) {
      void this.syncWithCloud(false);
    }
  }

  public recordArmImpression(armId: EngagementArmId, surface: EngagementSurface): void {
    const now = Date.now();
    const arm = this.profile.arms[armId] || defaultArm();
    // Deduplicate rapid re-render impressions within 60s for the same arm
    if (now - arm.lastShownAt < 60_000) return;

    arm.impressions += 1;
    arm.unclickedStreak += 1;
    arm.lastShownAt = now;
    this.profile.arms[armId] = arm;

    if (surface === "active_popup") {
      const today = getLocalDateStr();
      this.profile.nudgeMeta.lastPopupAt = now;
      if (this.profile.nudgeMeta.popupsTodayDate === today) {
        this.profile.nudgeMeta.popupsTodayCount += 1;
      } else {
        this.profile.nudgeMeta.popupsTodayDate = today;
        this.profile.nudgeMeta.popupsTodayCount = 1;
      }
      const d = this.ensureTodayDaily(false);
      d.slice.nudgeImpressions += 1;
      d.dirty = true;
    }

    this.queue.armEvents.push({
      eventId: makeEventId("imp"),
      armId,
      surface,
      kind: "impression",
      ts: now,
    });

    this.persistToStorage();
  }

  public recordArmClick(
    armId: EngagementArmId,
    mode: GameModeKey | "leaderboard",
    surface: EngagementSurface,
  ): void {
    const now = Date.now();
    // Clicking a continuation card means the player did NOT bounce off Game Over!
    this.postGameEnteredAt = null;

    const arm = this.profile.arms[armId] || defaultArm();
    arm.clicks += 1;
    arm.unclickedStreak = 0;
    arm.lastClickedAt = now;
    arm.dismissCount = Math.max(0, arm.dismissCount - 1);
    arm.alpha += 0.2;
    this.profile.arms[armId] = arm;

    if (surface === "active_popup") {
      this.profile.nudgeMeta.consecutivePopupDismissals = 0;
      const d = this.ensureTodayDaily(false);
      d.slice.nudgeClicks += 1;
      d.dirty = true;
    }

    this.activeAttribution = {
      armId,
      mode,
      surface,
      clickedAt: now,
      engagedReported: false,
      completedCount: 0,
    };

    this.queue.armEvents.push({
      eventId: makeEventId("clk"),
      armId,
      surface,
      kind: "click",
      reward: 0.2,
      ts: now,
    });

    this.persistToStorage();
    this.emit();
  }

  public recordArmDismiss(armId: EngagementArmId, surface: EngagementSurface): void {
    const now = Date.now();
    const arm = this.profile.arms[armId] || defaultArm();
    arm.dismissals += 1;
    arm.dismissCount += 1;
    arm.unclickedStreak += 2;
    arm.beta += 1.0;
    arm.cooldownUntil = Math.max(arm.cooldownUntil, now + dismissBackoffMs(arm.dismissCount));
    this.profile.arms[armId] = arm;

    if (surface === "active_popup") {
      this.profile.nudgeMeta.consecutivePopupDismissals =
        (this.profile.nudgeMeta.consecutivePopupDismissals || 0) + 1;
      const d = this.ensureTodayDaily(false);
      d.slice.nudgeDismissals += 1;
      d.dirty = true;
    }

    this.queue.armEvents.push({
      eventId: makeEventId("dis"),
      armId,
      surface,
      kind: "dismiss",
      reward: 0,
      ts: now,
    });

    this.persistToStorage();
    this.emit();
  }

  private recordArmOutcome(
    armId: EngagementArmId,
    surface: EngagementSurface,
    kind: "bounce" | "engage" | "complete" | "deep_retain",
    reward: number,
  ): void {
    const now = Date.now();
    const arm = this.profile.arms[armId] || defaultArm();

    if (kind === "bounce") {
      arm.beta += 0.7;
    } else if (kind === "engage") {
      arm.alpha += reward;
      arm.beta += 1 - reward;
    } else if (kind === "complete") {
      arm.completions += 1;
      arm.unclickedStreak = 0;
      arm.dismissCount = 0;
      arm.cooldownUntil = 0;
      arm.lastCompletedAt = now;
      arm.alpha += reward;
      arm.beta += 1 - reward;
      if (surface === "active_popup") {
        const d = this.ensureTodayDaily(false);
        d.slice.nudgeCompletions += 1;
        d.dirty = true;
      }
    } else if (kind === "deep_retain") {
      arm.alpha += 1.0;
    }

    this.profile.arms[armId] = arm;
    this.queue.armEvents.push({
      eventId: makeEventId(kind.slice(0, 3)),
      armId,
      surface,
      kind,
      reward,
      ts: now,
    });
    this.persistToStorage();
  }

  public canShowActivePopupNow(now: number = Date.now()): boolean {
    const meta = this.profile.nudgeMeta;
    const today = getLocalDateStr(new Date(now));
    const archetype = this.getArchetypeProfile(new Date(now));

    const popupsToday = meta.popupsTodayDate === today ? meta.popupsTodayCount : 0;
    const maxPerDay = archetype.primary === "sprinter" && meta.consecutivePopupDismissals >= 2 ? 1 : 3;
    if (popupsToday >= maxPerDay) return false;

    const dismissals = meta.consecutivePopupDismissals || 0;
    const baseCooldownMs =
      dismissals === 0
        ? 6 * 60 * 1000
        : dismissals === 1
          ? 15 * 60 * 1000
          : dismissals === 2
            ? 45 * 60 * 1000
            : 6 * 60 * 60 * 1000;

    if (meta.lastPopupAt > 0 && now - meta.lastPopupAt < baseCooldownMs) {
      return false;
    }
    return true;
  }

  private hasPendingSyncWork(): boolean {
    return (
      this.queue.armEvents.length > 0 ||
      this.queue.modeEvents.length > 0 ||
      Boolean(this.daily?.dirty) ||
      Boolean(this.previousDirtyDaily?.dirty)
    );
  }

  public async fetchGlobalPriors(): Promise<void> {
    try {
      const { data, error } = await supabase.functions.invoke("engagement-sync", {
        body: { action: "get-priors" },
      });
      if (!error && Array.isArray(data?.priors)) {
        this.globalPriors = data.priors;
        this.persistPriors();
        this.emit();
      }
    } catch {
      // Fallback gracefully to DEFAULT_GLOBAL_PRIORS
    }
  }

  public async syncWithCloud(force = false): Promise<boolean> {
    if (!this.currentUserId) return false;
    if (this.syncInFlight) return false;
    const now = Date.now();
    if (!force && now - this.lastSyncAt < MIN_SYNC_COOLDOWN_MS) return false;

    this.syncInFlight = true;
    this.lastSyncAt = now;

    try {
      this.flushActiveSectionDwell();
      const deviceId = getOrCreateDeviceSliceId();
      const archetype = this.getArchetypeProfile();

      const dailySlices: Array<{
        date: string;
        deviceId: string;
        slice: DeviceDailySlice;
        primaryArchetype: string;
      }> = [];

      if (this.previousDirtyDaily?.dirty) {
        dailySlices.push({
          date: this.previousDirtyDaily.date,
          deviceId,
          slice: this.previousDirtyDaily.slice,
          primaryArchetype: archetype.primary,
        });
      }
      if (this.daily && (this.daily.dirty || force)) {
        dailySlices.push({
          date: this.daily.date,
          deviceId,
          slice: this.daily.slice,
          primaryArchetype: archetype.primary,
        });
      }

      const armBatch = this.queue.armEvents.slice(0, 100);
      const modeBatch = this.queue.modeEvents.slice(0, 100);

      const { data, error } = await supabase.functions.invoke("engagement-sync", {
        body: {
          action: "sync",
          pendingArmEvents: armBatch,
          pendingModeEvents: modeBatch,
          dailySlices,
          profileHints: {
            activeDays: this.profile.activeDays,
            postGameExitSecSamples: this.profile.postGameExitSecSamples.slice(-5),
            nudgeMeta: this.profile.nudgeMeta,
            totalSessions: this.profile.totalSessions,
            sameDayReturns: this.profile.sameDayReturns,
          },
        },
      });

      if (error || !data) {
        return false;
      }

      // Drop accepted events from queue
      const acceptedSet = new Set<string>(Array.isArray(data.acceptedEventIds) ? data.acceptedEventIds : []);
      for (const e of armBatch) acceptedSet.add(e.eventId);
      for (const e of modeBatch) acceptedSet.add(e.eventId);

      this.queue.armEvents = this.queue.armEvents.filter((e) => !acceptedSet.has(e.eventId));
      this.queue.modeEvents = this.queue.modeEvents.filter((e) => !acceptedSet.has(e.eventId));

      if (this.previousDirtyDaily) {
        this.previousDirtyDaily = null;
      }
      if (this.daily) {
        this.daily.dirty = false;
      }

      if (data.profile && typeof data.profile === "object") {
        this.profile = {
          ...createEmptyProfile(),
          ...data.profile,
        };
      }
      if (Array.isArray(data.priors)) {
        this.globalPriors = data.priors;
        this.persistPriors();
      }

      this.persistToStorage();
      this.emit();
      return true;
    } catch {
      return false;
    } finally {
      this.syncInFlight = false;
    }
  }

  public resetForTests(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    if (this.boundVisibilityHandler) {
      document.removeEventListener("visibilitychange", this.boundVisibilityHandler);
      this.boundVisibilityHandler = null;
    }
    if (this.boundPageHideHandler) {
      window.removeEventListener("pagehide", this.boundPageHideHandler);
      this.boundPageHideHandler = null;
    }
    if (this.boundInteractionHandler) {
      for (const evt of ["pointerdown", "keydown", "touchstart", "scroll"]) {
        window.removeEventListener(evt, this.boundInteractionHandler);
      }
      this.boundInteractionHandler = null;
    }
    this.initialized = false;
    this.currentUserId = null;
    this.profile = createEmptyProfile();
    this.daily = null;
    this.previousDirtyDaily = null;
    this.globalPriors = [];
    this.queue = { armEvents: [], modeEvents: [] };
    this.activeSection = "main-dashboard";
    this.postGameEnteredAt = null;
    this.postGameExitLoggedDate = null;
    this.activeAttribution = null;
    this.syncInFlight = false;
    this.lastSyncAt = 0;
  }
}

export const engagementEngine = new VariantEngagementEngine();
