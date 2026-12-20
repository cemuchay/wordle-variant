import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  initTelemetry,
  syncTelemetryUser,
  trackDailyGameCompleted,
  trackGameCompleted,
  trackSectionClick,
  trackSectionTime,
  flushTelemetry,
  resetTelemetryState,
} from "../lib/telemetry";
import { supabase } from "../lib/supabaseClient";

vi.mock("../lib/supabaseClient", () => ({
  supabase: {
    functions: {
      invoke: vi.fn(async () => ({
        data: { priors: [], acceptedEventIds: [] },
        error: null,
      })),
    },
  },
}));

describe("Variant Pulse Telemetry & Engagement Engine Facade", () => {
  beforeEach(() => {
    resetTelemetryState();
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("retires legacy anonymous client_hash & telemetry keys on boot", async () => {
    localStorage.setItem("variant_telemetry_client_hash", "legacy-anon-hash");
    localStorage.setItem("variant_telemetry_v1", JSON.stringify({ appOpens: 1 }));

    await initTelemetry();

    expect(localStorage.getItem("variant_telemetry_client_hash")).toBeNull();
    expect(localStorage.getItem("variant_telemetry_v1")).toBeNull();
    expect(localStorage.getItem("variant_pulse_daily_v1")).not.toBeNull();
  });

  it("tracks section clicks and dwell time cleanly", async () => {
    await initTelemetry();
    trackSectionClick("wordgrid");
    trackSectionClick("wordgrid");
    trackSectionClick("leaderboard");
    trackSectionTime("wordgrid", 45);
    trackSectionTime("wordgrid", 15);

    const daily = JSON.parse(localStorage.getItem("variant_pulse_daily_v1")!);
    expect(daily.slice.clicksPerSection["wordgrid"]).toBe(2);
    expect(daily.slice.clicksPerSection["leaderboard"]).toBe(1);
    expect(daily.slice.timeSpentPerSection["wordgrid"]).toBe(60);
    expect(daily.slice.totalInteractions).toBe(3);
  });

  it("tracks cross-mode completions across all 8 game systems including WordGrid & Archive", async () => {
    await initTelemetry();
    trackDailyGameCompleted(true);
    trackGameCompleted("wordup");
    trackGameCompleted("wordgrid");
    trackGameCompleted("challenge");
    trackGameCompleted("marathon");
    trackGameCompleted("archive");
    trackGameCompleted("upscramble");
    trackGameCompleted("wordgrid");

    const daily = JSON.parse(localStorage.getItem("variant_pulse_daily_v1")!);
    expect(daily.slice.dailyCompleted).toBe(true);
    expect(daily.slice.gamesCompleted.main_daily).toBe(1);
    expect(daily.slice.gamesCompleted.wordup).toBe(1);
    expect(daily.slice.gamesCompleted.wordgrid).toBe(2);
    expect(daily.slice.gamesCompleted.challenge).toBe(1);
    expect(daily.slice.gamesCompleted.marathon).toBe(1);
    expect(daily.slice.gamesCompleted.archive).toBe(1);
    expect(daily.slice.gamesCompleted.upscramble).toBe(1);
  });

  it("syncs encrypted profile deltas to engagement-sync Edge Function for signed-in users", async () => {
    const invokeSpy = vi.spyOn(supabase.functions, "invoke");
    await initTelemetry("user-uuid-123");
    syncTelemetryUser("user-uuid-123");
    trackGameCompleted("wordgrid", { won: true });

    const ok = await flushTelemetry();
    expect(ok).toBe(true);
    expect(invokeSpy).toHaveBeenCalledWith(
      "engagement-sync",
      expect.objectContaining({
        body: expect.objectContaining({
          action: "sync",
        }),
      }),
    );
  });
});
