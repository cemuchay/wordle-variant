/**
 * Pure-TS deterministic math & distractor utilities.
 * Zero Deno-only globals so the math engine runs identically in Edge Functions,
 * browser offline fallback, and Vitest.
 */

export function hashSeed(str: string): number {
   let hash = 2166136261;
   for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
   }
   return hash >>> 0;
}

export function createSeededRandom(seed: number): () => number {
   let s = seed >>> 0;
   for (let i = 0; i < 6; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
   }
   return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
   };
}

export function seededShuffle<T>(arr: readonly T[], rng: () => number): T[] {
   const result = [...arr];
   for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
   }
   return result;
}

export function randInt(min: number, max: number, rng: () => number): number {
   return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export function clampTier(n: number): 1 | 2 | 3 | 4 | 5 {
   if (n <= 1) return 1;
   if (n >= 5) return 5;
   return Math.round(n) as 1 | 2 | 3 | 4 | 5;
}

// ── Exact Number Theory & Rational Arithmetic ─────────────────────────────────

export function gcd(a: number, b: number): number {
   let x = Math.abs(Math.round(a));
   let y = Math.abs(Math.round(b));
   while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
   }
   return x || 1;
}

export function lcm(a: number, b: number): number {
   if (a === 0 || b === 0) return 0;
   return Math.abs(Math.round((a * b) / gcd(a, b)));
}

export function simplifyFrac(num: number, den: number): [number, number] {
   if (den === 0) return [num, 1];
   const sign = den < 0 ? -1 : 1;
   const n = num * sign;
   const d = Math.abs(den);
   const g = gcd(n, d);
   return [n / g, d / g];
}

export function formatFracPlain(num: number, den: number): string {
   const [n, d] = simplifyFrac(num, den);
   if (d === 1) return String(n);
   return `${n}/${d}`;
}

export function formatFracMath(num: number, den: number): string {
   const [n, d] = simplifyFrac(num, den);
   if (d === 1) return `$${n}$`;
   if (n < 0) return `$-\\frac{${Math.abs(n)}}{${d}}$`;
   return `$\\frac{${n}}{${d}}$`;
}

export function isPrime(n: number): boolean {
   if (n < 2) return false;
   if (n === 2 || n === 3) return true;
   if (n % 2 === 0 || n % 3 === 0) return false;
   for (let i = 5; i * i <= n; i += 6) {
      if (n % i === 0 || n % (i + 2) === 0) return false;
   }
   return true;
}

export function factorial(n: number): number {
   let out = 1;
   for (let i = 2; i <= n; i++) out *= i;
   return out;
}

export function nPr(n: number, r: number): number {
   if (r < 0 || r > n) return 0;
   let out = 1;
   for (let i = 0; i < r; i++) out *= n - i;
   return out;
}

export function nCr(n: number, r: number): number {
   if (r < 0 || r > n) return 0;
   const k = Math.min(r, n - r);
   let out = 1;
   for (let i = 1; i <= k; i++) {
      out = (out * (n - k + i)) / i;
   }
   return Math.round(out);
}

export function modPow(base: number, exp: number, mod: number): number {
   let result = 1 % mod;
   let b = ((base % mod) + mod) % mod;
   let e = exp;
   while (e > 0) {
      if (e & 1) result = (result * b) % mod;
      b = (b * b) % mod;
      e >>= 1;
   }
   return result;
}

export function eulerTotient(n: number): number {
   let result = n;
   let temp = n;
   for (let p = 2; p * p <= temp; p++) {
      if (temp % p === 0) {
         while (temp % p === 0) temp = Math.floor(temp / p);
         result -= Math.floor(result / p);
      }
   }
   if (temp > 1) result -= Math.floor(result / temp);
   return result;
}

export function numDivisors(n: number): number {
   let count = 1;
   let temp = n;
   for (let p = 2; p * p <= temp; p++) {
      if (temp % p === 0) {
         let exp = 0;
         while (temp % p === 0) {
            temp = Math.floor(temp / p);
            exp++;
         }
         count *= exp + 1;
      }
   }
   if (temp > 1) count *= 2;
   return count;
}

/** Clean decimal string without IEEE-754 float tails */
export function cleanDecimal(val: number, maxDp: number = 3): string {
   const rounded = Number(val.toFixed(maxDp));
   return Object.is(rounded, -0) ? "0" : String(rounded);
}

/** Formats signed constant term cleanly: +3 -> "+ 3", -3 -> "- 3", 0 -> "" */
export function formatSignedConst(val: number): string {
   if (val === 0) return "";
   return val > 0 ? `+ ${val}` : `- ${Math.abs(val)}`;
}

/** Formats signed coefficient term cleanly: (1,"x") -> "x", (-1,"x") -> "-x", (3,"x") -> "3x" */
export function formatLeadingCoeff(coeff: number, variable: string): string {
   if (coeff === 1) return variable;
   if (coeff === -1) return `-${variable}`;
   return `${coeff}${variable}`;
}

export function formatMiddleCoeff(coeff: number, variable: string): string {
   if (coeff === 0) return "";
   const abs = Math.abs(coeff);
   const term = abs === 1 ? variable : `${abs}${variable}`;
   return coeff > 0 ? `+ ${term}` : `- ${term}`;
}

// ── Bulletproof 4-Choice Builders ─────────────────────────────────────────────

export interface NumericChoiceOptions {
   allowNegative?: boolean;
   step?: number;
   format?: (n: number) => string;
   minVal?: number;
}

/**
 * Builds exactly 4 distinct formatted choices anchored on `correct`,
 * prioritizing pedagogical cognitive-trap values first before clean near-misses.
 */
export function buildNumericChoices(
   correct: number,
   traps: readonly number[],
   rng: () => number,
   opts: NumericChoiceOptions = {},
): { answer: string; choices: string[] } {
   const allowNegative = opts.allowNegative ?? correct < 0;
   const step = opts.step ?? (Number.isInteger(correct) ? 1 : 0.5);
   const format = opts.format ?? ((n: number) => cleanDecimal(n));
   const minVal = opts.minVal ?? (allowNegative ? -Infinity : 0);

   const answer = format(correct);
   const chosen: string[] = [answer];
   const seen = new Set<string>([answer]);

   const tryAdd = (val: number): boolean => {
      if (!Number.isFinite(val)) return false;
      if (val < minVal) return false;
      const formatted = format(val);
      if (!formatted || seen.has(formatted)) return false;
      seen.add(formatted);
      chosen.push(formatted);
      return true;
   };

   // 1. Prioritise cognitive traps (shuffled so trap ordering isn't predictable)
   for (const trap of seededShuffle(traps, rng)) {
      if (chosen.length >= 4) break;
      tryAdd(trap);
   }

   // 2. Clean tight near-miss offsets scaled by magnitude
   const mag = Math.abs(correct);
   const offsets =
      step === 1
         ? mag >= 100
            ? [10, -10, 1, -1, 2, -2, 5, -5, 20, -20, 4, -4, 3, -3]
            : mag >= 20
              ? [1, -1, 2, -2, 3, -3, 5, -5, 4, -4, 10, -10, 6, -6]
              : [1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 8, -8]
         : [step, -step, step * 2, -step * 2, step * 3, -step * 3, step * 4, -step * 4];

   for (const off of seededShuffle(offsets, rng)) {
      if (chosen.length >= 4) break;
      tryAdd(Number((correct + off).toFixed(4)));
   }

   // 3. Deterministic positive fallback sweep (guarantees 4 unique options always)
   let k = 1;
   while (chosen.length < 4 && k < 50) {
      tryAdd(Number((correct + k * step).toFixed(4)));
      if (chosen.length < 4) tryAdd(Number((correct - k * step).toFixed(4)));
      k++;
   }

   return {
      answer,
      choices: seededShuffle(chosen.slice(0, 4), rng),
   };
}

/**
 * Builds exactly 4 distinct string/symbolic choices, prioritizing pedagogical traps.
 */
export function buildSymbolicChoices(
   answer: string,
   traps: readonly string[],
   fallbacks: readonly string[],
   rng: () => number,
): { answer: string; choices: string[] } {
   const cleanAnswer = answer.trim();
   const chosen: string[] = [cleanAnswer];
   const seen = new Set<string>([cleanAnswer]);

   const tryAdd = (s: string): void => {
      const trimmed = s.trim();
      if (!trimmed || seen.has(trimmed)) return;
      seen.add(trimmed);
      chosen.push(trimmed);
   };

   for (const trap of seededShuffle(traps, rng)) {
      if (chosen.length >= 4) break;
      tryAdd(trap);
   }
   for (const fb of seededShuffle(fallbacks, rng)) {
      if (chosen.length >= 4) break;
      tryAdd(fb);
   }

   return {
      answer: cleanAnswer,
      choices: seededShuffle(chosen.slice(0, 4), rng),
   };
}

/** Picks a candidate generator function avoiding already-used concept keys when possible */
export function runCandidatePool<T>(
   candidates: readonly (() => T | null)[],
   rng: () => number,
): T | null {
   for (const fn of seededShuffle(candidates, rng)) {
      const res = fn();
      if (res) return res;
   }
   return null;
}
