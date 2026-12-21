import { OPTIMAL_STARTERS_BY_LENGTH } from "../data/researchInsights";
import { supabase } from "../lib/supabaseClient";
import { safeLocalStorage } from "../utils/storage";

const STARTER_COUNT = 3;
const STORAGE_PREFIX = "variant_popular_starters_v1_";
const FETCH_TIMEOUT_MS = 4500;

const memoryCache = new Map<string, string[]>();
const inflightRequests = new Map<string, Promise<string[]>>();

function normalizeStarters(words: unknown, wordLength: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  if (Array.isArray(words)) {
    for (const raw of words) {
      if (typeof raw !== "string") continue;
      const w = raw.trim().toUpperCase();
      if (w.length === wordLength && /^[A-Z]+$/.test(w) && !seen.has(w)) {
        seen.add(w);
        result.push(w);
        if (result.length >= STARTER_COUNT) return result;
      }
    }
  }

  const fallbacks = OPTIMAL_STARTERS_BY_LENGTH[wordLength] || [];
  for (const raw of fallbacks) {
    const w = raw.toUpperCase();
    if (w.length === wordLength && !seen.has(w)) {
      seen.add(w);
      result.push(w);
      if (result.length >= STARTER_COUNT) return result;
    }
  }

  return result;
}

function getCacheKey(wordLength: number, date?: string | null): string {
  const effectiveDate = date || new Date().toISOString().split("T")[0];
  return `${effectiveDate}_${wordLength}`;
}

function pruneStaleStorageKeys(activeDatePrefix: string): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(STORAGE_PREFIX) && !k.startsWith(`${STORAGE_PREFIX}${activeDatePrefix}_`)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => safeLocalStorage.removeItem(k));
  } catch {
    // Non-fatal
  }
}

/**
 * Synchronous cache-only lookup: returns cached starters if already fetched for
 * this date + wordLength (in memory or localStorage), or `null` on a cache miss
 * so the UI can show a clean pulsing loader instead of flashing hardcoded fallbacks.
 */
export function getCachedStartersSync(wordLength: number, date?: string | null): string[] | null {
  const cacheKey = getCacheKey(wordLength, date);
  const mem = memoryCache.get(cacheKey);
  if (mem && mem.length > 0) return mem;

  try {
    const raw = safeLocalStorage.getItem(`${STORAGE_PREFIX}${cacheKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      const normalized = normalizeStarters(parsed, wordLength);
      if (normalized.length > 0) {
        memoryCache.set(cacheKey, normalized);
        return normalized;
      }
    }
  } catch {
    // Ignore corrupt cache entries
  }

  return null;
}

/**
 * Synchronous lookup with fallback to curated research starters.
 */
export function getInitialStartersSync(wordLength: number, date?: string | null): string[] {
  return getCachedStartersSync(wordLength, date) ?? normalizeStarters([], wordLength);
}

/**
 * Fetches community top starters (cached daily in Redis) with deduplication,
 * local persistence on success, and fallback ONLY after the fetch finishes or fails.
 */
export async function fetchPopularStarters(
  wordLength: number,
  date?: string | null,
): Promise<string[]> {
  const cached = getCachedStartersSync(wordLength, date);
  if (cached) return cached;

  const cacheKey = getCacheKey(wordLength, date);
  const effectiveDate = cacheKey.split("_")[0];

  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = (async (): Promise<string[]> => {
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    try {
      const invokePromise = supabase.functions.invoke("redis-cache", {
        body: {
          action: "get-popular-starters",
          wordLength,
          date: date || undefined,
        },
      });

      const timeoutPromise = new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), FETCH_TIMEOUT_MS);
      });

      const response = await Promise.race([invokePromise, timeoutPromise]);

      if (response && !response.error && Array.isArray(response.data?.data)) {
        const normalized = normalizeStarters(response.data.data, wordLength);
        memoryCache.set(cacheKey, normalized);
        try {
          pruneStaleStorageKeys(effectiveDate);
          safeLocalStorage.setItem(`${STORAGE_PREFIX}${cacheKey}`, JSON.stringify(normalized));
        } catch {
          // Ignore storage quota error
        }
        return normalized;
      }
    } catch {
      // Network failure gracefully uses curated starters below
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
    }

    // Fallback only after network request fails/times out (cached in memory for this session
    // without locking out a fresh DB fetch on next reload)
    const fallback = normalizeStarters([], wordLength);
    memoryCache.set(cacheKey, fallback);
    return fallback;
  })();

  inflightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

export function clearPopularStartersMemoryCache(): void {
  memoryCache.clear();
  inflightRequests.clear();
}
