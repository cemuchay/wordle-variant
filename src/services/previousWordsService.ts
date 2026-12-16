import { loadWordLists } from "../data/words";
import { getDailyConfigSub } from "../lib/game-logic/helpers/getDailyConfig";
import { FIRST_ARCHIVE_DATE } from "../utils/archiveDb";
import { safeLocalStorage } from "../utils/storage";

export const FIRST_PREVIOUS_WORD_DATE = FIRST_ARCHIVE_DATE;
export const NO_REPEAT_MIN_MONTHS = 6;

const STORAGE_CACHE_VERSION = "v1";
const PRELOAD_LENGTHS = [3, 4, 5, 6, 7] as const;

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export interface PreviousWordEntry {
  date: string; // YYYY-MM-DD
  word: string; // UPPERCASE
  wordLower: string;
  length: number;
  puzzleNumber: number; // 1-based from FIRST_PREVIOUS_WORD_DATE
  displayDate: string; // e.g. "Dec 15, 2026"
  displayDateLower: string;
  dayOfWeek: string; // e.g. "Tue"
  isWithinSixMonths: boolean;
}

export interface PreviousWordsDataset {
  entries: PreviousWordEntry[]; // Always sorted latest-first
  byWord: Map<string, PreviousWordEntry[]>;
  availableLengths: number[];
  lengthCounts: Record<number, number>;
  minDate: string;
  maxDate: string;
  sixMonthCutoff: string;
  isAuthenticated: boolean;
}

export interface PreviousWordsFilter {
  query: string;
  length: number | null; // null = All lengths
  startDate: string; // YYYY-MM-DD or ""
  endDate: string; // YYYY-MM-DD or ""
}

export interface ExactWordCheckResult {
  word: string;
  used: boolean;
  matches: PreviousWordEntry[];
  latestMatch: PreviousWordEntry | null;
  withinSixMonths: boolean;
}

interface CompactCachedItem {
  d: string;
  w: string;
}

interface StoredSnapshot {
  upToDate: string;
  items: CompactCachedItem[];
}

const memoryDatasetCache = new Map<string, PreviousWordsDataset>();
const inflightLoads = new Map<string, Promise<PreviousWordsDataset>>();

/**
 * Formats a UTC Date object into YYYY-MM-DD without timezone drift.
 */
function formatUTCDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD string into a UTC Date at midnight.
 */
function parseUTCDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * Returns today's date in the authoritative Africa/Lagos (WAT) timezone.
 */
export function getTodayLagosDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

/**
 * Subtracts a number of calendar days from an ISO date string (YYYY-MM-DD).
 */
export function subtractDays(isoDate: string, days: number): string {
  const d = parseUTCDate(isoDate);
  d.setUTCDate(d.getUTCDate() - days);
  return formatUTCDate(d);
}

/**
 * Subtracts a number of calendar months from an ISO date string (YYYY-MM-DD),
 * clamping to the last valid day of the target month if needed.
 */
export function subtractMonths(isoDate: string, months: number): string {
  const [y, m, day] = isoDate.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 - months, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, lastDayOfTargetMonth));
  return formatUTCDate(target);
}

/**
 * Returns yesterday's date string (hard upper cap for previous words so today's
 * active daily puzzle can never be spoiled).
 */
export function getYesterdayLagosDate(todayOverride?: string | null): string {
  const today =
    todayOverride && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride)
      ? todayOverride
      : getTodayLagosDate();
  return subtractDays(today, 1);
}

function getStorageCacheKey(isAuthenticated: boolean): string {
  return `variant_prev_words_${STORAGE_CACHE_VERSION}_${isAuthenticated ? "auth" : "guest"}`;
}

function readStoredSnapshot(
  isAuthenticated: boolean,
  expectedUpToDate: string,
): CompactCachedItem[] | null {
  try {
    const raw = safeLocalStorage.getItem(getStorageCacheKey(isAuthenticated));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSnapshot;
    if (
      parsed &&
      parsed.upToDate === expectedUpToDate &&
      Array.isArray(parsed.items) &&
      parsed.items.length > 0
    ) {
      return parsed.items;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSnapshot(
  isAuthenticated: boolean,
  upToDate: string,
  items: CompactCachedItem[],
): void {
  try {
    const payload: StoredSnapshot = { upToDate, items };
    safeLocalStorage.setItem(
      getStorageCacheKey(isAuthenticated),
      JSON.stringify(payload),
    );
  } catch {
    // Ignore quota or storage restriction errors
  }
}

/**
 * Hydrates a compact chronological list into an indexed, latest-first dataset.
 */
function buildDataset(
  chronologicalItems: CompactCachedItem[],
  isAuthenticated: boolean,
  yesterdayDate: string,
): PreviousWordsDataset {
  const todayDate = subtractDays(yesterdayDate, -1);
  const sixMonthCutoff = subtractMonths(todayDate, NO_REPEAT_MIN_MONTHS);

  const byWord = new Map<string, PreviousWordEntry[]>();
  const lengthCounts: Record<number, number> = {};
  const entries: PreviousWordEntry[] = new Array(chronologicalItems.length);

  // Iterate backwards so entries[] is built directly in latest-first order
  const total = chronologicalItems.length;
  for (let i = total - 1; i >= 0; i--) {
    const { d: date, w: rawWord } = chronologicalItems[i];
    const word = rawWord.toUpperCase();
    const wordLower = word.toLowerCase();
    const length = word.length;
    const puzzleNumber = i + 1;

    const utc = parseUTCDate(date);
    const displayDate = `${MONTHS_SHORT[utc.getUTCMonth()]} ${utc.getUTCDate()}, ${utc.getUTCFullYear()}`;
    const dayOfWeek = DAYS_SHORT[utc.getUTCDay()];

    const entry: PreviousWordEntry = {
      date,
      word,
      wordLower,
      length,
      puzzleNumber,
      displayDate,
      displayDateLower: displayDate.toLowerCase(),
      dayOfWeek,
      isWithinSixMonths: date >= sixMonthCutoff,
    };

    const targetIdx = total - 1 - i;
    entries[targetIdx] = entry;

    lengthCounts[length] = (lengthCounts[length] || 0) + 1;

    const existing = byWord.get(word);
    if (existing) {
      existing.push(entry);
    } else {
      byWord.set(word, [entry]);
    }
  }

  const availableLengths = Object.keys(lengthCounts)
    .map(Number)
    .sort((a, b) => a - b);

  return {
    entries,
    byWord,
    availableLengths,
    lengthCounts,
    minDate: chronologicalItems[0]?.d ?? FIRST_PREVIOUS_WORD_DATE,
    maxDate: yesterdayDate,
    sixMonthCutoff,
    isAuthenticated,
  };
}

/**
 * Loads (or computes and caches) all previous daily answers from
 * FIRST_PREVIOUS_WORD_DATE through yesterday (hard-capped; never includes today).
 */
export async function loadPreviousWordsDataset(
  isAuthenticated: boolean,
  todayOverride?: string | null,
): Promise<PreviousWordsDataset> {
  const yesterdayDate = getYesterdayLagosDate(todayOverride);

  // If somehow today <= FIRST_PREVIOUS_WORD_DATE, return empty dataset
  if (yesterdayDate < FIRST_PREVIOUS_WORD_DATE) {
    return buildDataset([], isAuthenticated, yesterdayDate);
  }

  const cacheKey = `${yesterdayDate}_${isAuthenticated ? "auth" : "guest"}`;

  // 1. Hot in-memory cache (0ms)
  const memHit = memoryDatasetCache.get(cacheKey);
  if (memHit) return memHit;

  // 2. Deduplicate concurrent calls
  const existingPromise = inflightLoads.get(cacheKey);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<PreviousWordsDataset> => {
    // 3. Persistent same-day snapshot cache (~1ms)
    const cachedItems = readStoredSnapshot(isAuthenticated, yesterdayDate);
    if (cachedItems) {
      const dataset = buildDataset(cachedItems, isAuthenticated, yesterdayDate);
      memoryDatasetCache.set(cacheKey, dataset);
      return dataset;
    }

    // 4. Cold compute: preload word lists in parallel first to avoid serial waterfall
    await Promise.all(
      PRELOAD_LENGTHS.map((len) => loadWordLists(len, false).catch(() => null)),
    );

    // Warm getDailyConfigSub's internal sequential cache up to yesterday in one sweep
    await getDailyConfigSub(isAuthenticated, yesterdayDate);

    // Read every date from FIRST_PREVIOUS_WORD_DATE..yesterday (all O(1) cache hits now)
    const chronologicalItems: CompactCachedItem[] = [];
    const cursor = parseUTCDate(FIRST_PREVIOUS_WORD_DATE);
    const end = parseUTCDate(yesterdayDate);

    while (cursor <= end) {
      const dateStr = formatUTCDate(cursor);
      const cfg = await getDailyConfigSub(isAuthenticated, dateStr);
      if (cfg?.word) {
        chronologicalItems.push({ d: dateStr, w: cfg.word.toUpperCase() });
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    writeStoredSnapshot(isAuthenticated, yesterdayDate, chronologicalItems);

    const dataset = buildDataset(
      chronologicalItems,
      isAuthenticated,
      yesterdayDate,
    );
    memoryDatasetCache.set(cacheKey, dataset);
    return dataset;
  })();

  inflightLoads.set(cacheKey, task);

  try {
    return await task;
  } finally {
    inflightLoads.delete(cacheKey);
  }
}

/**
 * Fire-and-forget warm-up helper (e.g., on sidebar hover/open).
 */
export function prefetchPreviousWords(
  isAuthenticated: boolean,
  todayOverride?: string | null,
): void {
  loadPreviousWordsDataset(isAuthenticated, todayOverride).catch(() => {
    // Best-effort prefetch
  });
}

/**
 * Pure, high-performance filter for previous word entries.
 * Preserves latest-first order, with relevance tiering (exact -> prefix -> substring)
 * when searching alphabetic terms.
 */
export function filterPreviousWords(
  entries: PreviousWordEntry[],
  filter: PreviousWordsFilter,
): PreviousWordEntry[] {
  const trimmed = filter.query.trim().toLowerCase();
  const hasQuery = trimmed.length > 0;
  const isPureAlpha = hasQuery && /^[a-z]+$/.test(trimmed);
  const numericQuery =
    hasQuery && /^#?\d+$/.test(trimmed) ? trimmed.replace(/^#/, "") : null;

  // Normalize date bounds cleanly (handle inverted start/end gracefully)
  let start = filter.startDate || "";
  let end = filter.endDate || "";
  if (start && end && start > end) {
    [start, end] = [end, start];
  }

  const targetLength = filter.length;

  // Fast path: no active filters at all
  if (!hasQuery && targetLength === null && !start && !end) {
    return entries;
  }

  if (!isPureAlpha) {
    const result: PreviousWordEntry[] = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (targetLength !== null && e.length !== targetLength) continue;
      if (start && e.date < start) continue;
      if (end && e.date > end) continue;

      if (hasQuery) {
        const matched =
          e.wordLower.includes(trimmed) ||
          e.date.includes(trimmed) ||
          e.displayDateLower.includes(trimmed) ||
          (numericQuery !== null && String(e.puzzleNumber) === numericQuery);
        if (!matched) continue;
      }

      result.push(e);
    }
    return result;
  }

  // Alphabetic query: tier matches (exact > prefix > substring/date-month) while preserving latest-first within each tier
  const exact: PreviousWordEntry[] = [];
  const prefix: PreviousWordEntry[] = [];
  const other: PreviousWordEntry[] = [];

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (targetLength !== null && e.length !== targetLength) continue;
    if (start && e.date < start) continue;
    if (end && e.date > end) continue;

    if (e.wordLower === trimmed) {
      exact.push(e);
    } else if (e.wordLower.startsWith(trimmed)) {
      prefix.push(e);
    } else if (
      e.wordLower.includes(trimmed) ||
      e.displayDateLower.includes(trimmed)
    ) {
      other.push(e);
    }
  }

  if (exact.length === 0 && prefix.length === 0) return other;
  if (exact.length === 0 && other.length === 0) return prefix;
  if (prefix.length === 0 && other.length === 0) return exact;
  return [...exact, ...prefix, ...other];
}

/**
 * O(1) check whether a candidate word (3-10 letters) has ever been used as a daily answer.
 */
export function checkExactWordStatus(
  dataset: PreviousWordsDataset | null,
  rawQuery: string,
): ExactWordCheckResult | null {
  if (!dataset) return null;
  const cleaned = rawQuery.trim().toUpperCase();
  if (!/^[A-Z]{3,10}$/.test(cleaned)) return null;

  const matches = dataset.byWord.get(cleaned) ?? [];
  const latestMatch = matches[0] ?? null;

  return {
    word: cleaned,
    used: matches.length > 0,
    matches,
    latestMatch,
    withinSixMonths: latestMatch ? latestMatch.isWithinSixMonths : false,
  };
}

/**
 * Clears in-memory cache (primarily for testing).
 */
export function clearPreviousWordsMemoryCache(): void {
  memoryDatasetCache.clear();
  inflightLoads.clear();
}
