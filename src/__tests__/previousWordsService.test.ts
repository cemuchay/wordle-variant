import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  checkExactWordStatus,
  clearPreviousWordsMemoryCache,
  filterPreviousWords,
  FIRST_PREVIOUS_WORD_DATE,
  getYesterdayLagosDate,
  loadPreviousWordsDataset,
  subtractMonths,
} from "../services/previousWordsService";

vi.mock("../data/words", () => ({
  loadWordLists: vi.fn(async (length: number) => {
    const words: Record<number, string[]> = {
      3: ["CAT", "DOG", "SUN", "MAP", "ARC", "ZAP", "ORB", "FIN"],
      4: ["ONCE", "TWIN", "FOUR", "FIVE", "GOLD", "MIST", "PEAK", "WAVE"],
      5: ["WORDS", "TRACE", "LIGHT", "HELLO", "QUERY", "STONE", "FLAME", "CRISP"],
      6: ["RANDOM", "LETTER", "SYSTEM", "WINDOW", "BRIDGE", "PLANET", "SILVER", "GARDEN"],
      7: ["WELCOME", "PROJECT", "VERSION", "BETWEEN", "CONTROL", "HORIZON", "JOURNEY", "CRYSTAL"],
    };
    const official = words[length] || [];
    return { official, valid: new Set(official) };
  }),
}));

describe("previousWordsService", () => {
  beforeEach(() => {
    clearPreviousWordsMemoryCache();
    localStorage.clear();
  });

  it("hard caps previous words at yesterday and never includes today", async () => {
    const today = "2026-05-25"; // Today's auth word is ESCROW
    const dataset = await loadPreviousWordsDataset(true, today);

    expect(dataset.maxDate).toBe("2026-05-24");
    expect(dataset.minDate).toBe(FIRST_PREVIOUS_WORD_DATE);
    expect(dataset.entries.some((e) => e.date === today)).toBe(false);
    expect(dataset.entries.some((e) => e.word === "ESCROW")).toBe(false);
    expect(dataset.entries[0].date).toBe("2026-05-24");
    expect(dataset.entries[0].word).toBe("CHIRPY");
  });

  it("orders entries strictly latest-first with accurate 1-based puzzle numbers", async () => {
    const dataset = await loadPreviousWordsDataset(true, "2026-05-22");
    // 2026-05-18 (#1) through 2026-05-21 (#4)
    expect(dataset.entries.map((e) => e.date)).toEqual([
      "2026-05-21",
      "2026-05-20",
      "2026-05-19",
      "2026-05-18",
    ]);
    expect(dataset.entries.map((e) => e.word)).toEqual([
      "SMELL",
      "PROF",
      "BORNE",
      "PESTER",
    ]);
    expect(dataset.entries.map((e) => e.puzzleNumber)).toEqual([4, 3, 2, 1]);
  });

  it("returns authenticated words for signed-in users and guest words for unauthenticated users", async () => {
    const authDataset = await loadPreviousWordsDataset(true, "2026-05-21");
    const guestDataset = await loadPreviousWordsDataset(false, "2026-05-21");

    expect(authDataset.isAuthenticated).toBe(true);
    expect(guestDataset.isAuthenticated).toBe(false);

    expect(authDataset.entries.map((e) => e.word)).toEqual([
      "PROF",
      "BORNE",
      "PESTER",
    ]);
    expect(guestDataset.entries.map((e) => e.word)).toEqual([
      "FILM",
      "ALBA",
      "FOH",
    ]);
  });

  it("filters by word length accurately", async () => {
    const dataset = await loadPreviousWordsDataset(true, "2026-06-03");
    const fiveLetter = filterPreviousWords(dataset.entries, {
      query: "",
      length: 5,
      startDate: "",
      endDate: "",
    });
    expect(fiveLetter.length).toBeGreaterThan(0);
    expect(fiveLetter.every((e) => e.length === 5)).toBe(true);

    const threeLetter = filterPreviousWords(dataset.entries, {
      query: "",
      length: 3,
      startDate: "",
      endDate: "",
    });
    expect(threeLetter.map((e) => e.word)).toEqual(["ODE"]);
  });

  it("filters by custom date range and handles inverted bounds gracefully", async () => {
    const dataset = await loadPreviousWordsDataset(true, "2026-06-01");

    const normalRange = filterPreviousWords(dataset.entries, {
      query: "",
      length: null,
      startDate: "2026-05-20",
      endDate: "2026-05-22",
    });
    expect(normalRange.map((e) => e.date)).toEqual([
      "2026-05-22",
      "2026-05-21",
      "2026-05-20",
    ]);

    const invertedRange = filterPreviousWords(dataset.entries, {
      query: "",
      length: null,
      startDate: "2026-05-22",
      endDate: "2026-05-20",
    });
    expect(invertedRange.map((e) => e.date)).toEqual([
      "2026-05-22",
      "2026-05-21",
      "2026-05-20",
    ]);
  });

  it("searches by word, date, and puzzle number with exact match prioritization", async () => {
    const dataset = await loadPreviousWordsDataset(true, "2026-06-05");

    const byWord = filterPreviousWords(dataset.entries, {
      query: "scuba",
      length: null,
      startDate: "",
      endDate: "",
    });
    expect(byWord[0]?.word).toBe("SCUBA");

    const byDate = filterPreviousWords(dataset.entries, {
      query: "2026-05-29",
      length: null,
      startDate: "",
      endDate: "",
    });
    expect(byDate.map((e) => e.word)).toEqual(["VISITOR"]);

    const byPuzzleNumber = filterPreviousWords(dataset.entries, {
      query: "#1",
      length: null,
      startDate: "",
      endDate: "",
    });
    expect(byPuzzleNumber.map((e) => e.word)).toEqual(["PESTER"]);
  });

  it("checks exact word status in O(1) and flags 6-month repeat protection", async () => {
    const dataset = await loadPreviousWordsDataset(true, "2026-06-05");

    const usedResult = checkExactWordStatus(dataset, "scuba");
    expect(usedResult?.used).toBe(true);
    expect(usedResult?.latestMatch?.date).toBe("2026-05-27");
    expect(usedResult?.withinSixMonths).toBe(true);

    const unusedResult = checkExactWordStatus(dataset, "ZZZZZ");
    expect(unusedResult?.used).toBe(false);
    expect(unusedResult?.latestMatch).toBeNull();

    // Too short returns null
    expect(checkExactWordStatus(dataset, "AB")).toBeNull();
  });

  it("computes UTC date helpers cleanly without timezone drift", () => {
    expect(getYesterdayLagosDate("2026-06-01")).toBe("2026-05-31");
    expect(subtractMonths("2026-12-16", 6)).toBe("2026-06-16");
    expect(subtractMonths("2026-08-31", 6)).toBe("2026-02-28");
  });
});
