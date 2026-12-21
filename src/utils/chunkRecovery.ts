import { safeLocalStorage, safeSessionStorage } from './storage';

const CHUNK_RELOAD_KEY = 'last-chunk-reload';
const CHUNK_RELOAD_COOLDOWN_MS = 30_000;
const CACHE_PURGE_TIMEOUT_MS = 1_000;

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'failed to load module script',
  'error loading dynamically imported module',
  'loading chunk',
  'loading css chunk',
  'unable to preload css',
  'chunkloaderror',
];

let reloadInFlight = false;

/**
 * Detects whether an error is a dynamic import / Vite chunk load failure
 * across Chrome, Android WebView, Safari/WebKit, and Firefox.
 */
export function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;

  const name =
    typeof error === 'object' && 'name' in error && typeof (error as { name?: unknown }).name === 'string'
      ? (error as { name: string }).name.toLowerCase()
      : '';

  const message =
    typeof error === 'string'
      ? error.toLowerCase()
      : typeof error === 'object' && 'message' in error && typeof (error as { message?: unknown }).message === 'string'
        ? (error as { message: string }).message.toLowerCase()
        : '';

  if (name === 'chunkloaderror') return true;

  return CHUNK_ERROR_PATTERNS.some((pattern) => message.includes(pattern) || name.includes(pattern));
}

/**
 * Purges Cache Storage entries (including stale cached index.html shells) and
 * nudges the active Service Worker to check for updates. Bounded by a short
 * timeout so a slow/unresponsive SW never blocks recovery.
 */
export async function purgeAppCaches(): Promise<void> {
  const work = (async () => {
    try {
      if (typeof caches !== 'undefined') {
        const names = await caches.keys();
        await Promise.all(names.map((name) => caches.delete(name)));
      }
    } catch {
      // Ignore Cache Storage errors in restricted environments
    }

    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((reg) => reg.update().catch(() => {})));
      }
    } catch {
      // Ignore SW update errors
    }
  })();

  await Promise.race([
    work,
    new Promise<void>((resolve) => setTimeout(resolve, CACHE_PURGE_TIMEOUT_MS)),
  ]);
}

/**
 * Clears stale app/SW caches and triggers a fresh page reload.
 */
export async function clearAppCachesAndReload(): Promise<void> {
  await purgeAppCaches();
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

function getLastReloadTimestamp(): number | null {
  const raw =
    safeSessionStorage.getItem(CHUNK_RELOAD_KEY) ??
    safeLocalStorage.getItem(CHUNK_RELOAD_KEY);
  if (!raw) return null;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function recordReloadTimestamp(ts: number): void {
  const val = String(ts);
  safeSessionStorage.setItem(CHUNK_RELOAD_KEY, val);
  safeLocalStorage.setItem(CHUNK_RELOAD_KEY, val);
}

/**
 * Attempts safe, loop-protected recovery from a dynamic chunk load error.
 * Returns `true` if a cache-clearing reload has been initiated (or is already
 * in flight from a concurrent chunk failure), meaning callers should suppress
 * surfacing a fatal crash while the page reloads.
 */
export function recoverFromChunkError(error: unknown): boolean {
  if (!isChunkLoadError(error)) return false;

  // If another concurrent lazy import already started reloading, stay quiet
  if (reloadInFlight) return true;

  // Never reload when the device is offline — let the user keep playing offline
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  const now = Date.now();
  const lastReload = getLastReloadTimestamp();
  if (lastReload !== null && now - lastReload < CHUNK_RELOAD_COOLDOWN_MS) {
    return false;
  }

  reloadInFlight = true;
  recordReloadTimestamp(now);
  console.warn('[ChunkRecovery] Dynamic chunk failed to load; purging stale caches and reloading...', error);
  void clearAppCachesAndReload();
  return true;
}

export function isChunkReloadInFlight(): boolean {
  return reloadInFlight;
}

/**
 * Test-only helper to reset module-level reload guard.
 */
export function __resetChunkRecoveryStateForTests(): void {
  reloadInFlight = false;
  safeSessionStorage.removeItem(CHUNK_RELOAD_KEY);
  safeLocalStorage.removeItem(CHUNK_RELOAD_KEY);
}
