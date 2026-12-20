import type { GuessResult } from '../types/game';

export const WORD_LOOKUP_MIN_CUTOFF = 3;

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

export interface OfficialLookupResult {
  words: string[];
  availableInitials: Set<string>;
  totalMatches: number;
  isTooClose: boolean;
}

/**
 * Filters a sorted official word list using precompiled board constraints.
 * Returns alphabetically sorted matching words + available initial letters,
 * enforcing the anti-spoiler cutoff when <= 3 matches remain after Guess 1+.
 */
export function filterOfficialWords(
  officialWords: string[],
  guesses: GuessResult[][],
  wordLength: number,
  hintRecord?: { index: number; letter: string } | null,
): OfficialLookupResult {
  const constraints = compileBoardConstraints(guesses, wordLength, hintRecord);
  const {
    greenAt,
    forbiddenMask,
    minCount,
    maxCount,
    requiredLetters,
    cappedLetters,
    bannedMask,
    guessedWords,
  } = constraints;

  const hasCountChecks = requiredLetters.length > 0 || cappedLetters.length > 0;
  const counts = new Int8Array(26);
  const matches: string[] = [];
  const availableInitials = new Set<string>();

  for (let w = 0; w < officialWords.length; w++) {
    const word = officialWords[w];
    if (word.length !== wordLength) continue;
    if (guessedWords.size > 0 && guessedWords.has(word)) continue;

    let ok = true;
    if (hasCountChecks) counts.fill(0);

    for (let i = 0; i < wordLength; i++) {
      const code = word.charCodeAt(i) - CHAR_CODE_A;
      if (code < 0 || code >= 26) {
        ok = false;
        break;
      }

      const bit = 1 << code;
      if ((bannedMask & bit) !== 0) {
        ok = false;
        break;
      }

      const reqGreen = greenAt[i];
      if (reqGreen !== -1 && code !== reqGreen) {
        ok = false;
        break;
      }

      if ((forbiddenMask[i] & bit) !== 0) {
        ok = false;
        break;
      }

      if (hasCountChecks) {
        counts[code]++;
      }
    }

    if (!ok) continue;

    if (hasCountChecks) {
      for (let k = 0; k < requiredLetters.length; k++) {
        const c = requiredLetters[k];
        if (counts[c] < minCount[c]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;

      for (let k = 0; k < cappedLetters.length; k++) {
        const c = cappedLetters[k];
        if (counts[c] > maxCount[c]) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }

    matches.push(word);
    availableInitials.add(word[0]);
  }

  const totalMatches = matches.length;
  const isTooClose = guesses.length > 0 && totalMatches > 0 && totalMatches <= WORD_LOOKUP_MIN_CUTOFF;

  return {
    words: isTooClose ? [] : matches,
    availableInitials: isTooClose ? new Set<string>() : availableInitials,
    totalMatches,
    isTooClose,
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
