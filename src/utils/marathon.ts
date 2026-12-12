/* eslint-disable @typescript-eslint/no-explicit-any */
import { deobfuscateWord } from '../lib/game-logic';
import { BOT_MARATHON_WORD_LENGTHS, DEFAULT_WORD_LENGTH } from '../constants/game';
import { safeLocalStorage } from './storage';

export interface MarathonGame {
    gameIndex: number;
    wordLength: number;
    word: string;
}

/**
 * Parses targetWord to normalize it to an array of MarathonGame.
 * Handles both:
 * 1) legacy dictionary: { "3": "obfuscated1", "4": "..." }
 * 2) dynamic list: [{ "length": 5, "word": "..." }, { "length": 4, "word": "..." }]
 */
export function parseMarathonGames(targetWordField: string | any, salt?: string): MarathonGame[] {
    if (!targetWordField) return [];
    
    // Special case for Daily Bot Marathons
    if (targetWordField === "MARATHON") {
        return [...BOT_MARATHON_WORD_LENGTHS].map((l, idx) => ({
            gameIndex: idx,
            wordLength: l,
            word: '' // Words are fetched async for bot marathons
        }));
    }

    try {
        const parsed = typeof targetWordField === 'string' ? JSON.parse(targetWordField) : targetWordField;
        if (Array.isArray(parsed)) {
            // New array format
            return parsed.map((item: any, idx: number) => {
                const obfuscatedWord = item.word || '';
                const word = salt ? deobfuscateWord(obfuscatedWord, salt) : obfuscatedWord;
                return {
                    gameIndex: idx,
                    wordLength: item.length,
                    word: word
                };
            });
        } else if (parsed && typeof parsed === 'object') {
            // Legacy dictionary format: map keys 3-7 in order
            const lengths = [3, 4, 5, 6, 7];
            const games: MarathonGame[] = [];
            lengths.forEach((l, idx) => {
                const obfuscatedWord = parsed[String(l)] || parsed[l];
                if (obfuscatedWord) {
                    const word = salt ? deobfuscateWord(obfuscatedWord, salt) : obfuscatedWord;
                    games.push({
                        gameIndex: idx,
                        wordLength: l,
                        word: word
                    });
                }
            });
            // If empty or partial, fallback to default 3-7 mapping
            if (games.length === 0) {
                return lengths.map((l, idx) => ({
                    gameIndex: idx,
                    wordLength: l,
                    word: ''
                }));
            }
            return games;
        }
    } catch (e) {
        console.error("Failed to parse marathon target words:", e);
    }
    return [];
}

/**
 * Safely lookup timer by game index or fallback to length-based timer
 */
export function getMarathonTimer(challenge: any, gameIndex: number, wordLength: number): number {
    if (!challenge) return DEFAULT_WORD_LENGTH;
    const timers = challenge.marathon_timers;
    if (!timers) return challenge.max_time || DEFAULT_WORD_LENGTH;

    const defaultTime = challenge.max_time || DEFAULT_WORD_LENGTH;

    if (Array.isArray(timers)) {
        if (timers.length === 0) return defaultTime;
        // Modulo mapping: if sequence is longer than timers provided, wrap around
        // e.g. 21 games with 7 timers -> games 8-14 use timers 0-6
        return timers[gameIndex % timers.length] ?? defaultTime;
    } else if (typeof timers === 'object') {
        const keys = Object.keys(timers).filter(k => !isNaN(Number(k)));
        if (keys.length > 0) {
            const numericKeys = keys.map(Number).sort((a, b) => a - b);
            // If keys are like 0, 1, 2... they are index-based.
            const isIndexBased = numericKeys.some(k => k < 3);

            if (isIndexBased) {
                // Determine cycle length based on provided index keys
                const cycleLength = Math.max(...numericKeys.filter(k => k < 30)) + 1;
                const effectiveIdx = gameIndex % cycleLength;
                
                return timers[String(effectiveIdx)] ?? 
                       timers[effectiveIdx] ?? 
                       timers[String(wordLength)] ?? 
                       timers[wordLength] ?? 
                       defaultTime;
            }
        }

        // Fallback to word length
        return timers[String(wordLength)] ?? 
               timers[wordLength] ?? 
               timers[String(gameIndex)] ?? 
               timers[gameIndex] ?? 
               defaultTime;
    }
    return defaultTime;
}

/**
 * Safely lookup handicap starter(s) by game index or fallback to length-based starter
 */
export function getHandicapStartersList(challenge: any, gameIndex?: number, wordLength?: number): string[] {
    if (!challenge) return [];
    
    // Check if challenge has single-game starter(s)
    if (challenge.handicap_starter) {
        if (Array.isArray(challenge.handicap_starter)) {
            return challenge.handicap_starter.filter(Boolean);
        }
        if (typeof challenge.handicap_starter === 'string') {
            const trimmed = challenge.handicap_starter.trim();
            if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                try {
                    const parsed = JSON.parse(trimmed);
                    if (Array.isArray(parsed)) {
                        return parsed.filter(Boolean);
                    }
                } catch {
                    // fallback to string
                }
            }
            return [challenge.handicap_starter];
        }
    }

    if (!challenge.handicap_starters) {
        return [];
    }

    const starters = challenge.handicap_starters;
    let found: any = null;

    if (Array.isArray(starters)) {
        if (starters.length === 0) return [];
        const idx = (gameIndex ?? 0) % starters.length;
        found = starters[idx];
    } else if (typeof starters === 'object') {
        const keys = Object.keys(starters).filter(k => !isNaN(Number(k)));
        if (keys.length > 0) {
            const numericKeys = keys.map(Number).sort((a, b) => a - b);
            const isIndexBased = numericKeys.some(k => k < 3);

            if (isIndexBased) {
                const cycleLength = Math.max(...numericKeys.filter(k => k < 30)) + 1;
                const effectiveIdx = (gameIndex ?? 0) % cycleLength;
                found = starters[String(effectiveIdx)] ?? 
                        starters[effectiveIdx] ?? 
                        (wordLength !== undefined ? starters[String(wordLength)] : null) ?? 
                        (wordLength !== undefined ? starters[wordLength] : null);
            }
        }

        if (!found && wordLength !== undefined) {
            found = starters[String(wordLength)] ?? 
                    starters[wordLength] ?? 
                    starters[String(gameIndex ?? 0)] ?? 
                    starters[gameIndex ?? 0];
        }
    }

    if (Array.isArray(found)) {
        return found.filter(Boolean);
    }
    if (typeof found === 'string') {
        return [found];
    }
    return [];
}

/**
 * Safely lookup primary handicap starter by game index or fallback to length-based starter
 */
export function getHandicapStarter(challenge: any, gameIndex: number, wordLength: number): string | null {
    const list = getHandicapStartersList(challenge, gameIndex, wordLength);
    return list.length > 0 ? list[0] : null;
}

export interface MarathonDailyStatus {
    completedToday: number;
    dailyQuota: number;
    isCompletedToday: boolean;
}

export function getLocalDateString(date: Date = new Date()): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getLagosCalendarDateUtcMs(date: Date): number {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Lagos',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(date);
    const [y, m, d] = parts.split('-').map(Number);
    return Date.UTC(y, (m || 1) - 1, d || 1);
}

/**
 * Computes the number of playable days (1..7) for a Daily Bot Marathon using
 * Africa/Lagos calendar dates so midnight-extended expiry windows (e.g. 7d + bonus hours
 * until 23:59:59.999 Africa/Lagos on the closing Sunday) never round up to 8 days.
 */
export function getBotMarathonNumDays(
    createdAt?: string | Date | null,
    expiresAt?: string | Date | null,
    fallback = 7
): number {
    if (!createdAt || !expiresAt) return fallback;
    const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
    const expires = expiresAt instanceof Date ? expiresAt : new Date(expiresAt);
    if (isNaN(created.getTime()) || isNaN(expires.getTime())) return fallback;

    const calDays = Math.round(
        (getLagosCalendarDateUtcMs(expires) - getLagosCalendarDateUtcMs(created)) /
            (24 * 60 * 60 * 1000)
    );
    return Math.min(7, Math.max(1, calDays));
}

function parseLocalDateStart(dateStr: string): Date {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
}

function startOfLocalDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function getMarathonDailyStorageKey(challengeId: string, dateStr: string): string {
    return `marathon_daily_played_${challengeId}_${dateStr}`;
}

/**
 * Optimistically records that the user completed a marathon game today (deduplicated by gameIndex)
 * so the UI reflects progress immediately before TanStack Query refetches participants.
 */
export function recordMarathonGameCompletedToday(
    challengeId: string,
    gameIndex: number,
    dateStr?: string
): void {
    if (!challengeId) return;
    const effectiveDate = dateStr || getLocalDateString();
    const key = getMarathonDailyStorageKey(challengeId, effectiveDate);
    try {
        const raw = safeLocalStorage.getItem(key);
        const parsed: number[] = raw ? JSON.parse(raw) : [];
        const unique = Array.isArray(parsed) ? new Set<number>(parsed) : new Set<number>();
        unique.add(gameIndex);
        safeLocalStorage.setItem(key, JSON.stringify(Array.from(unique)));
    } catch {
        // Ignore storage errors
    }
}

/**
 * Computes the user's cumulative daily progress for a Daily Bot Marathon.
 * For 7-day bot marathons, each elapsed day unlocks another daily slice (`gamesPerDay = Math.round(totalGames / 7)`).
 * Example: if a 5-games/day marathon started yesterday (day 2), the user needs 10 total games completed to be done for today.
 */
export function getUserMarathonDailyStatus(
    challengeWrapper: any,
    currentUserId?: string | null,
    todayDateStr?: string
): MarathonDailyStatus {
    const challengeObj = challengeWrapper?.challenge || challengeWrapper;
    if (!challengeObj || challengeObj.id === 'daily-marathon-shell') {
        return { completedToday: 0, dailyQuota: 0, isCompletedToday: false };
    }

    const parsedGames = parseMarathonGames(challengeObj.target_word);
    const totalGames = parsedGames.length;
    if (totalGames === 0) {
        return { completedToday: 0, dailyQuota: 0, isCompletedToday: false };
    }

    const effectiveToday = todayDateStr || getLocalDateString();
    const todayStart = parseLocalDateStart(effectiveToday);

    // Determine which day of the marathon today is (1-indexed, clamped to 1..7)
    let dayNumber = 1;
    const createdAtRaw = challengeObj.created_at || challengeWrapper?.created_at;
    const expiresAtRaw = challengeObj.expires_at || challengeWrapper?.expires_at;
    let startDate: Date | null = null;

    if (createdAtRaw) {
        const parsed = new Date(createdAtRaw);
        if (!isNaN(parsed.getTime())) startDate = parsed;
    } else if (expiresAtRaw) {
        const parsedExp = new Date(expiresAtRaw);
        if (!isNaN(parsedExp.getTime())) {
            startDate = new Date(parsedExp.getTime() - 7 * 24 * 60 * 60 * 1000);
        }
    }

    if (startDate) {
        const startDay = startOfLocalDay(startDate);
        const elapsedDays = Math.round((todayStart.getTime() - startDay.getTime()) / (24 * 60 * 60 * 1000));
        dayNumber = Math.min(7, Math.max(1, elapsedDays + 1));
    }

    const gamesPerDay = totalGames >= 7 ? Math.max(1, Math.round(totalGames / 7)) : totalGames;
    const dailyQuota = totalGames >= 7 ? Math.min(totalGames, dayNumber * gamesPerDay) : totalGames;

    const effectiveUserId = currentUserId || safeLocalStorage.getItem('wordle_anon_id');

    const participants: any[] = challengeObj.participants || [];
    const myParticipant = effectiveUserId
        ? participants.find(
              (p: any) => p.user_id === effectiveUserId || p.guest_id === effectiveUserId
          )
        : null;

    const progressList: any[] = myParticipant?.marathon_progress || [];
    const completedIndices = new Set<number>();

    for (let i = 0; i < progressList.length; i++) {
        const g = progressList[i];
        if (g.status === 'completed' || g.status === 'timed_out') {
            completedIndices.add(typeof g.game_index === 'number' ? g.game_index : i);
        }
    }

    const challengeId = challengeWrapper?.challenge_id || challengeObj.id;
    if (challengeId) {
        try {
            const raw = safeLocalStorage.getItem(getMarathonDailyStorageKey(challengeId, effectiveToday));
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    for (const idx of parsed) {
                        if (typeof idx === 'number') completedIndices.add(idx);
                    }
                }
            }
        } catch {
            // Ignore malformed cache
        }
    }

    const totalCompleted = completedIndices.size;
    const isEntireMarathonDone =
        myParticipant?.status === 'completed' ||
        myParticipant?.status === 'timed_out' ||
        totalCompleted >= totalGames;

    const isCompletedToday = isEntireMarathonDone || totalCompleted >= dailyQuota;

    return {
        completedToday: isEntireMarathonDone ? Math.max(totalCompleted, dailyQuota) : totalCompleted,
        dailyQuota,
        isCompletedToday,
    };
}


