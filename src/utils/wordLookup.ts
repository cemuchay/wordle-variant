import type { GuessResult } from '../types/game';

/** Minimum number of words shown whenever >= 1 compatible match exists after Guess 1+. */
export const WORD_LOOKUP_MIN_DISPLAY = 3;

export interface BoardConstraints {
  wordLength: number;
  /** Required char code (0-25) at each slot, or -1 if unknown */
  greenAt: Int8Array;
  /** Bitmask (bits 0-25) of letters forbidden at each slot */
  forbiddenMask: Int32Array;
  /** Minimum occurrences required for each letter (0-25) */
  minCount: Int8Array;
  /** Maximum occurrences allowed for each letter (0-25) */
  maxCount: Int8Array;
  /** Indices (0-25) of letters with minCount > 0 (for fast sparse checks) */
  requiredLetters: number[];
  /** Indices (0-25) of letters with maxCount < wordLength */
  cappedLetters: number[];
  /** Bitmask of letters strictly banned (maxCount === 0) */
  bannedMask: number;
  /** Already-guessed words to exclude from suggestions */
  guessedWords: Set<string>;
}

const CHAR_CODE_A = 65;

/**
 * Precompiles board guesses + optional hint into compact typed arrays & bitmasks.
 * Mathematically equivalent to two-pass Wordle checkGuess() compatibility,
 * allowing ~2,300 official words to filter in <0.3ms with zero per-word allocations.
 */
export function compileBoardConstraints(
  guesses: GuessResult[][],
  wordLength: number,
  hintRecord?: { index: number; letter: string } | null,
): BoardConstraints {
  const greenAt = new Int8Array(wordLength).fill(-1);
  const forbiddenMask = new Int32Array(wordLength);
  const minCount = new Int8Array(26);
  const maxCount = new Int8Array(26).fill(wordLength);
  const guessedWords = new Set<string>();

  const rowPositive = new Int8Array(26);
  const rowHasAbsent = new Uint8Array(26);

  for (let r = 0; r < guesses.length; r++) {
    const row = guesses[r];
    if (!row || row.length !== wordLength) continue;

    rowPositive.fill(0);
    rowHasAbsent.fill(0);
    let rowWord = '';

    for (let i = 0; i < wordLength; i++) {
      const cell = row[i];
      const ch = (cell?.letter || '').toUpperCase();
      if (ch.length !== 1) continue;
      const code = ch.charCodeAt(0) - CHAR_CODE_A;
      if (code < 0 || code >= 26) continue;

      rowWord += ch;
      const status = cell.status;
      if (status === 'correct') {
        greenAt[i] = code;
        rowPositive[code]++;
      } else if (status === 'present') {
        forbiddenMask[i] |= 1 << code;
        rowPositive[code]++;
      } else if (status === 'absent') {
        forbiddenMask[i] |= 1 << code;
        rowHasAbsent[code] = 1;
      }
    }

    if (rowWord.length === wordLength) {
      guessedWords.add(rowWord);
    }

    for (let c = 0; c < 26; c++) {
      const posCount = rowPositive[c];
      if (posCount > minCount[c]) {
        minCount[c] = posCount;
      }
      if (rowHasAbsent[c] === 1 && posCount < maxCount[c]) {
        maxCount[c] = posCount;
      }
    }
  }

  if (hintRecord && hintRecord.index >= 0 && hintRecord.index < wordLength) {
    const hChar = (hintRecord.letter || '').toUpperCase();
    if (hChar.length === 1) {
      const code = hChar.charCodeAt(0) - CHAR_CODE_A;
      if (code >= 0 && code < 26) {
        greenAt[hintRecord.index] = code;
        if (minCount[code] < 1) {
          minCount[code] = 1;
        }
      }
    }
  }

  let bannedMask = 0;
  const requiredLetters: number[] = [];
  const cappedLetters: number[] = [];

  for (let c = 0; c < 26; c++) {
    if (maxCount[c] === 0) {
      bannedMask |= 1 << c;
    } else if (maxCount[c] < wordLength) {
      cappedLetters.push(c);
    }
    if (minCount[c] > 0) {
      requiredLetters.push(c);
    }
  }

  return {
    wordLength,
    greenAt,
    forbiddenMask,
    minCount,
    maxCount,
    requiredLetters,
    cappedLetters,
    bannedMask,
    guessedWords,
  };
}

function matchesConstraints(
  word: string,
  constraints: BoardConstraints,
  counts: Int8Array,
): boolean {
  const {
    wordLength,
    greenAt,
    forbiddenMask,
    minCount,
    maxCount,
    requiredLetters,
    cappedLetters,
    bannedMask,
  } = constraints;

  if (word.length !== wordLength) return false;

  const hasCountChecks = requiredLetters.length > 0 || cappedLetters.length > 0;
  if (hasCountChecks) counts.fill(0);

  for (let i = 0; i < wordLength; i++) {
    const code = word.charCodeAt(i) - CHAR_CODE_A;
    if (code < 0 || code >= 26) return false;

    const bit = 1 << code;
    if ((bannedMask & bit) !== 0) return false;

    const reqGreen = greenAt[i];
    if (reqGreen !== -1 && code !== reqGreen) return false;

    if ((forbiddenMask[i] & bit) !== 0) return false;

    if (hasCountChecks) {
      counts[code]++;
    }
  }

  if (hasCountChecks) {
    for (let k = 0; k < requiredLetters.length; k++) {
      const c = requiredLetters[k];
      if (counts[c] < minCount[c]) return false;
    }

    for (let k = 0; k < cappedLetters.length; k++) {
      const c = cappedLetters[k];
      if (counts[c] > maxCount[c]) return false;
    }
  }

  return true;
}

/** Fast 32-bit FNV-1a hash for deterministic, refresh-stable distractor selection. */
function fnv1a32(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function buildBoardSeed(
  guesses: GuessResult[][],
  wordLength: number,
  hintRecord?: { index: number; letter: string } | null,
): string {
  const parts: string[] = [String(wordLength)];
  for (let r = 0; r < guesses.length; r++) {
    const row = guesses[r];
    if (!row) continue;
    let rowKey = '';
    for (let i = 0; i < row.length; i++) {
      const cell = row[i];
      rowKey += (cell?.letter || '').toUpperCase();
      rowKey += cell?.status?.[0] || 'x';
    }
    parts.push(rowKey);
  }
  if (hintRecord) {
    parts.push(`h${hintRecord.index}:${(hintRecord.letter || '').toUpperCase()}`);
  }
  return parts.join('|');
}

function countMatchingGreens(word: string, greenAt: Int8Array): number {
  let matched = 0;
  for (let i = 0; i < greenAt.length; i++) {
    const req = greenAt[i];
    if (req !== -1 && word.charCodeAt(i) - CHAR_CODE_A === req) {
      matched++;
    }
  }
  return matched;
}

/**
 * Deterministically picks up to `count` distractors from `candidates`, preferring
 * higher green-slot overlap (when `greenAt` is provided) and tie-breaking by
 * board-seeded FNV-1a hash so picks are varied across A–Z and identical across re-opens.
 */
function pickDeterministicDistractors(
  candidates: string[],
  count: number,
  seed: string,
  greenAt?: Int8Array,
): string[] {
  if (count <= 0 || candidates.length === 0) return [];
  if (candidates.length <= count) return candidates.slice();

  const best: { word: string; greens: number; hash: number }[] = [];

  for (let i = 0; i < candidates.length; i++) {
    const word = candidates[i];
    const greens = greenAt ? countMatchingGreens(word, greenAt) : 0;
    const hash = fnv1a32(`${seed}:${word}`);

    // Insert into tiny sorted top-k list (k <= 3): higher greens first, then smaller hash
    let insertAt = best.length;
    for (let j = 0; j < best.length; j++) {
      const cur = best[j];
      if (greens > cur.greens || (greens === cur.greens && hash < cur.hash)) {
        insertAt = j;
        break;
      }
    }

    if (insertAt < count) {
      best.splice(insertAt, 0, { word, greens, hash });
      if (best.length > count) best.pop();
    }
  }

  return best.map((item) => item.word);
}

export interface OfficialLookupResult {
  words: string[];
  availableInitials: Set<string>;
  /** Number of displayed words (matches `words.length`, never leaks raw count when padded). */
  totalMatches: number;
  /** True count of strict official-pool matches before distractor padding. */
  exactOfficialCount: number;
  /** True when distractors were mixed in to maintain the Minimum-3 floor. */
  isPadded: boolean;
}

/**
 * Filters a sorted official word list using precompiled board constraints.
 * Returns alphabetically sorted matching words + available initial letters.
 *
 * When Guess 1+ narrows the official pool below WORD_LOOKUP_MIN_DISPLAY (3),
 * the list is never hidden — instead it is padded up to 3 words using:
 *   1. Clue-compatible words from the larger `validWords` dictionary (if provided)
 *   2. Unplayed official words that matched previous rounds (stepping backward)
 *   3. Fallback unplayed official words
 * All picks are deterministic per board state and merged in strict A–Z order.
 */
export function filterOfficialWords(
  officialWords: string[],
  guesses: GuessResult[][],
  wordLength: number,
  hintRecord?: { index: number; letter: string } | null,
  validWords?: Iterable<string> | null,
): OfficialLookupResult {
  const constraints = compileBoardConstraints(guesses, wordLength, hintRecord);
  const { guessedWords } = constraints;
  const counts = new Int8Array(26);

  const officialMatches: string[] = [];
  const availableInitials = new Set<string>();

  for (let w = 0; w < officialWords.length; w++) {
    const word = officialWords[w];
    if (guessedWords.size > 0 && guessedWords.has(word)) continue;
    if (!matchesConstraints(word, constraints, counts)) continue;
    officialMatches.push(word);
    availableInitials.add(word[0]);
  }

  const exactOfficialCount = officialMatches.length;

  // Fast path: Turn 0 or already >= 3 official matches — zero extra work
  if (guesses.length === 0 || exactOfficialCount >= WORD_LOOKUP_MIN_DISPLAY) {
    return {
      words: officialMatches,
      availableInitials,
      totalMatches: officialMatches.length,
      exactOfficialCount,
      isPadded: false,
    };
  }

  const seed = buildBoardSeed(guesses, wordLength, hintRecord);
  const includedSet = new Set<string>(officialMatches);

  // Tier 1: Clue-compatible words from the larger `validWords` dictionary
  const validCompatible: string[] = [];
  if (validWords) {
    for (const rawWord of validWords) {
      if (rawWord.length !== wordLength) continue;
      if (guessedWords.has(rawWord) || includedSet.has(rawWord)) continue;
      if (!matchesConstraints(rawWord, constraints, counts)) continue;
      validCompatible.push(rawWord);
    }
  }

  // Custom-word edge case: 0 official matches
  if (exactOfficialCount === 0) {
    if (validCompatible.length === 0) {
      return {
        words: [],
        availableInitials: new Set<string>(),
        totalMatches: 0,
        exactOfficialCount: 0,
        isPadded: false,
      };
    }

    if (validCompatible.length >= WORD_LOOKUP_MIN_DISPLAY) {
      validCompatible.sort();
      const initials = new Set<string>();
      for (let i = 0; i < validCompatible.length; i++) {
        initials.add(validCompatible[i][0]);
      }
      return {
        words: validCompatible,
        availableInitials: initials,
        totalMatches: validCompatible.length,
        exactOfficialCount: 0,
        isPadded: false,
      };
    }
  }

  // Start combined list with all real matches found so far
  const combined: string[] = exactOfficialCount > 0 ? officialMatches.slice() : validCompatible.slice();
  if (exactOfficialCount === 0) {
    for (let i = 0; i < combined.length; i++) {
      includedSet.add(combined[i]);
    }
  }

  let isPadded = false;

  // Fill from Tier 1 (validCompatible) when we had 1–2 official matches
  if (exactOfficialCount > 0 && combined.length < WORD_LOOKUP_MIN_DISPLAY && validCompatible.length > 0) {
    const needed = WORD_LOOKUP_MIN_DISPLAY - combined.length;
    const picked = pickDeterministicDistractors(validCompatible, needed, `${seed}:t1`);
    for (let i = 0; i < picked.length; i++) {
      combined.push(picked[i]);
      includedSet.add(picked[i]);
      isPadded = true;
    }
  }

  // Tier 2: Unplayed official words that were valid on previous rounds (stepping backward)
  for (let r = guesses.length - 1; r >= 1 && combined.length < WORD_LOOKUP_MIN_DISPLAY; r--) {
    const prevConstraints = compileBoardConstraints(guesses.slice(0, r), wordLength, hintRecord);
    const prevCandidates: string[] = [];

    for (let w = 0; w < officialWords.length; w++) {
      const word = officialWords[w];
      if (guessedWords.has(word) || includedSet.has(word)) continue;
      if (!matchesConstraints(word, prevConstraints, counts)) continue;
      prevCandidates.push(word);
    }

    if (prevCandidates.length > 0) {
      const needed = WORD_LOOKUP_MIN_DISPLAY - combined.length;
      const picked = pickDeterministicDistractors(
        prevCandidates,
        needed,
        `${seed}:t2:${r}`,
        constraints.greenAt,
      );
      for (let i = 0; i < picked.length; i++) {
        combined.push(picked[i]);
        includedSet.add(picked[i]);
        isPadded = true;
      }
    }
  }

  // Tier 3: Safety-net unplayed official fallback (preferring green-slot overlap)
  if (combined.length < WORD_LOOKUP_MIN_DISPLAY) {
    const fallbackCandidates: string[] = [];
    for (let w = 0; w < officialWords.length; w++) {
      const word = officialWords[w];
      if (word.length !== wordLength) continue;
      if (guessedWords.has(word) || includedSet.has(word)) continue;
      fallbackCandidates.push(word);
    }

    if (fallbackCandidates.length > 0) {
      const needed = WORD_LOOKUP_MIN_DISPLAY - combined.length;
      const picked = pickDeterministicDistractors(
        fallbackCandidates,
        needed,
        `${seed}:t3`,
        constraints.greenAt,
      );
      for (let i = 0; i < picked.length; i++) {
        combined.push(picked[i]);
        includedSet.add(picked[i]);
        isPadded = true;
      }
    }
  }

  // Strict A–Z merge and recompute initials so nothing leaks real vs distractor
  combined.sort();
  const mergedInitials = new Set<string>();
  for (let i = 0; i < combined.length; i++) {
    mergedInitials.add(combined[i][0]);
  }

  return {
    words: combined,
    availableInitials: mergedInitials,
    totalMatches: combined.length,
    exactOfficialCount,
    isPadded,
  };
}

/**
 * Applies optional A-Z initial filter and search query (prefix/substring or `_` wildcard pattern).
 */
export function searchLookupWords(
  words: string[],
  query: string,
  initialLetter: string | null,
): string[] {
  const trimmed = query.trim().toUpperCase().replace(/[^A-Z_?]/g, '');
  const hasWildcard = trimmed.includes('_') || trimmed.includes('?');

  if (!trimmed && !initialLetter) return words;

  const result: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (initialLetter && word[0] !== initialLetter) continue;

    if (trimmed) {
      if (hasWildcard) {
        if (trimmed.length > word.length) continue;
        let matched = false;
        const maxOffset = word.length - trimmed.length;
        for (let offset = 0; offset <= maxOffset; offset++) {
          let subOk = true;
          for (let j = 0; j < trimmed.length; j++) {
            const p = trimmed[j];
            if (p !== '_' && p !== '?' && word[offset + j] !== p) {
              subOk = false;
              break;
            }
          }
          if (subOk) {
            matched = true;
            break;
          }
        }
        if (!matched) continue;
      } else if (!word.includes(trimmed)) {
        continue;
      }
    }

    result.push(word);
  }

  return result;
}
