import { OPTIMAL_STARTERS_BY_LENGTH } from "../data/researchInsights";
import { supabase } from "../lib/supabaseClient";
import { safeLocalStorage } from "../utils/storage";

const STARTER_COUNT = 3;
const STORAGE_PREFIX = "variant_popular_starters_v1_";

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

/**
 * Synchronous, zero-CLS starter lookup: reads memory/localStorage cache first,
 * immediately falling back to curated research starters for the length.
 */
export function getInitialStartersSync(wordLength: number, date?: string | null): string[] {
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

  return normalizeStarters([], wordLength);
}

/**
 * Fetches community top starters (cached daily in Redis) with deduplication
 * and guaranteed fallback to 3 clean words of exact `wordLength`.
 */
export async function fetchPopularStarters(
  wordLength: number,
  date?: string | null,
): Promise<string[]> {
  const cacheKey = getCacheKey(wordLength, date);

  // If already persisted in localStorage for today+length, skip network completely
  try {
    const raw = safeLocalStorage.getItem(`${STORAGE_PREFIX}${cacheKey}`);
    if (raw) {
      const normalized = normalizeStarters(JSON.parse(raw), wordLength);
      memoryCache.set(cacheKey, normalized);
      return normalized;
    }
  } catch {
    // Fall through to network
  }

  const existing = inflightRequests.get(cacheKey);
  if (existing) return existing;

  const promise = (async (): Promise<string[]> => {
    try {
      const { data: edgeRes, error } = await supabase.functions.invoke("redis-cache", {
        body: {
          action: "get-popular-starters",
          wordLength,
          date: date || undefined,
        },
      });

      if (!error && Array.isArray(edgeRes?.data)) {
        const normalized = normalizeStarters(edgeRes.data, wordLength);
        memoryCache.set(cacheKey, normalized);
        try {
          safeLocalStorage.setItem(`${STORAGE_PREFIX}${cacheKey}`, JSON.stringify(normalized));
        } catch {
          // Ignore storage quota error
        }
        return normalized;
      }
    } catch {
      // Network failure gracefully uses curated starters
    }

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
