// Deterministic daily word-length schedule & fallback starters for Edge Functions.
// Mirrors src/lib/game-logic/helpers/getWordAtDate.ts (BALANCED_ROTATION_DATE = "2026-08-10").

const BALANCED_ROTATION_DATE = "2026-08-10";

const mulberry32 = (seed: number) => {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

function getISOWeekInfo(dateStr: string): { year: number; weekNumber: number; dayIndex: number } {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayIndex = (date.getUTCDay() + 6) % 7;

  const target = new Date(date.valueOf());
  target.setUTCDate(target.getUTCDate() + 3 - dayIndex);

  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const firstThursdayDayIndex = (firstThursday.getUTCDay() + 6) % 7;
  firstThursday.setUTCDate(firstThursday.getUTCDate() - firstThursdayDayIndex);

  const weekNumber = 1 + Math.round((target.valueOf() - firstThursday.valueOf()) / 604800000);
  return { year: target.getUTCFullYear(), weekNumber, dayIndex };
}

function getBalancedWeeklyLengthSchedule(year: number, weekNumber: number): (4 | 5 | 6 | 7)[] {
  const pool: (4 | 5 | 6 | 7)[] = [4, 5, 5, 5, 6, 6, 7];
  const random = mulberry32(year * 1000 + weekNumber);

  let schedule: (4 | 5 | 6 | 7)[] = [];
  let valid = false;
  let attempts = 0;

  while (!valid && attempts < 1000) {
    attempts++;
    schedule = [...pool];
    for (let i = schedule.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [schedule[i], schedule[j]] = [schedule[j], schedule[i]];
    }
    if (schedule[0] !== 5 && schedule[0] !== 6) continue;
    if (schedule[1] === 7) continue;

    let hasConsecutive = false;
    for (let i = 0; i < schedule.length - 1; i++) {
      if (schedule[i] === schedule[i + 1]) {
        hasConsecutive = true;
        break;
      }
    }
    if (!hasConsecutive) valid = true;
  }

  return valid ? schedule : [5, 4, 6, 5, 7, 5, 6];
}

export function getTodayDailyWordLength(dateStr: string): 4 | 5 | 6 | 7 {
  if (dateStr < BALANCED_ROTATION_DATE) return 5;
  const { year, weekNumber, dayIndex } = getISOWeekInfo(dateStr);
  return getBalancedWeeklyLengthSchedule(year, weekNumber)[dayIndex];
}

export const FALLBACK_STARTERS_BY_LENGTH: Record<number, string[]> = {
  3: ["EAT", "EAR", "RAT"],
  4: ["SALE", "SANE", "TALE"],
  5: ["RAISE", "SLATE", "CRATE"],
  6: ["SLATER", "TRADES", "TRACES"],
  7: ["PARTIES", "RETAINS", "CENTRES"],
};
