/**
 * Compatibility facade forwarding all telemetry hooks to Variant Pulse's
 * encrypted, ID-masked, cross-device Engagement Engine.
 *
 * Legacy anonymous device-only tracking (`variant_telemetry_client_hash` and
 * `submit_daily_telemetry`) has been retired.
 */

import { engagementEngine, checkIsNotificationLaunch } from "./engagement/engine";
import type { GameModeKey } from "./engagement/types";

export { checkIsNotificationLaunch };

export async function initTelemetry(userId?: string | null): Promise<void> {
  await engagementEngine.init(userId);
}

export function syncTelemetryUser(userId: string | null): void {
  void engagementEngine.setUser(userId);
}

export function trackDailyGameCompleted(won?: boolean): void {
  engagementEngine.trackGameCompleted("main_daily", { won });
}

export function trackGameStarted(mode: GameModeKey): void {
  engagementEngine.trackGameStarted(mode);
}

export function trackGameCompleted(mode: GameModeKey, meta?: { won?: boolean }): void {
  engagementEngine.trackGameCompleted(mode, meta);
}

export function trackNotificationEngaged(): void {
  engagementEngine.trackNotificationEngaged();
}

export function trackSectionClick(sectionId: string): void {
  engagementEngine.trackSectionClick(sectionId);
}

export function setActiveSection(sectionId: string | null): void {
  engagementEngine.setActiveSection(sectionId);
}

export function trackSectionTime(sectionId: string, durationSeconds: number): void {
  engagementEngine.trackSectionTime(sectionId, durationSeconds);
}

export async function flushTelemetry(): Promise<boolean> {
  return engagementEngine.syncWithCloud(true);
}

export function resetTelemetryState(): void {
  engagementEngine.resetForTests();
}
