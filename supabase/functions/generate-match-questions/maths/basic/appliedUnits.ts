import type { DifficultyTier, MathModule, MathQuestion } from "../types.ts";
import { buildNumericChoices, cleanDecimal, pick, randInt } from "../mathUtils.ts";

export const appliedUnitsModule: MathModule = {
   archetype: "math_word_units",
   generate(tier: DifficultyTier, rng: () => number, used: Set<string>): MathQuestion | null {
      for (let attempt = 0; attempt < 8; attempt++) {
         const roll = rng();

         if (tier === 1) {
            if (roll < 0.5) {
               const hrs = randInt(2, 6, rng);
               const mins = pick([15, 20, 30, 45] as const, rng);
               const ans = hrs * 60 + mins;
               const key = `unit:time:${hrs}:${mins}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [hrs * 100 + mins, hrs * 60, ans + 30, ans - 15],
                  rng,
                  { minVal: 60, format: (n) => `${n} min` },
               );
               return {
                  type: "math_word_units",
                  prompt: `How many minutes are in $${hrs}$ hours and $${mins}$ minutes?`,
                  choices,
                  answer,
                  explanation: `$${hrs} \\times 60 + ${mins} = ${hrs * 60} + ${mins} = ${ans}\\text{ min}$.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               const km10 = randInt(12, 85, rng);
               const km = km10 / 10;
               const ans = km10 * 100;
               const key = `unit:km:${km10}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [km10 * 10, km10 * 1000, ans + 100, Math.max(100, ans - 100)],
                  rng,
                  { minVal: 10, format: (n) => `${n} m` },
               );
               return {
                  type: "math_word_units",
                  prompt: `Convert $${cleanDecimal(km, 1)}\\text{ km}$ into metres:`,
                  choices,
                  answer,
                  explanation: `$1\\text{ km} = 1000\\text{ m}$, so $${cleanDecimal(km, 1)} \\times 1000 = ${ans}\\text{ m}$.`,
                  difficulty: 1,
                  conceptKey: key,
                  preserveCase: true,
               };
            }
         }

         if (tier === 2 || tier === 3) {
            if (roll < 0.55) {
               // Speed-Distance-Time (SI km/h)
               const speed = pick([40, 50, 60, 70, 80, 90, 100] as const, rng);
               const halfHours = pick([3, 4, 5, 6, 7] as const, rng); // 1.5h to 3.5h
               const hours = halfHours / 2;
               const dist = speed * hours;
               const askSpeed = tier === 3 && rng() < 0.5;
               const ans = askSpeed ? speed : dist;
               const key = `unit:sdt:${speed}:${halfHours}:${askSpeed ? "s" : "d"}`;
               if (used.has(key) && attempt < 6) continue;
               const unit = askSpeed ? " km/h" : " km";
               const traps = askSpeed
                  ? [speed + 10, speed - 10, Math.round(dist * hours), speed + 15]
                  : [speed * Math.floor(hours), speed * Math.ceil(hours), dist + 20, Math.max(20, dist - 20)];
               const { answer, choices } = buildNumericChoices(ans, traps, rng, {
                  minVal: 10,
                  format: (n) => `${n}${unit}`,
               });
               return {
                  type: "math_word_units",
                  prompt: askSpeed
                     ? `A train travels $${dist}\\text{ km}$ in $${cleanDecimal(hours, 1)}$ hours. What is its average speed?`
                     : `A car drives at $${speed}\\text{ km/h}$ for $${cleanDecimal(hours, 1)}$ hours. How far does it travel?`,
                  choices,
                  answer,
                  explanation: askSpeed
                     ? `Speed $= \\frac{${dist}}{${cleanDecimal(hours, 1)}} = ${speed}\\text{ km/h}$.`
                     : `Distance $= ${speed} \\times ${cleanDecimal(hours, 1)} = ${dist}\\text{ km}$.`,
                  difficulty: tier,
                  conceptKey: key,
                  preserveCase: true,
               };
            } else {
               // Currency-neutral simple interest
               const principal = pick([200, 400, 500, 600, 800, 1000, 1200] as const, rng);
               const rate = pick([4, 5, 6, 8, 10] as const, rng);
               const years = randInt(2, 4, rng);
               const ans = (principal * rate * years) / 100;
               const key = `unit:si:${principal}:${rate}:${years}`;
               if (used.has(key) && attempt < 6) continue;
               const { answer, choices } = buildNumericChoices(
                  ans,
                  [(principal * rate) / 100, principal + ans, ans + rate * years, ans * 2],
                  rng,
                  { minVal: 5 },
               );
               return {
                  type: "math_word_units",
                  prompt: `Find the simple interest earned on $${principal}$ at $${rate}\\%$ per year for $${years}$ years:`,
                  choices,
                  answer,
                  explanation: `$I = P \\times r \\times t = ${principal} \\times ${rate}\\% \\times ${years} = ${ans}$.`,
                  difficulty: tier,
                  conceptKey: key,
               };
            }
         }

         if (tier === 4) {
            // Classic sum-and-difference puzzle (like bat-and-ball!)
            const smaller = randInt(8, 35, rng);
            const diff = randInt(4, 24, rng) * 2;
            const larger = smaller + diff;
            const total = smaller + larger;
            const askSmaller = roll < 0.55;
            const ans = askSmaller ? smaller : larger;
            const key = `unit:sumdiff:${total}:${diff}:${askSmaller ? "s" : "l"}`;
            if (used.has(key) && attempt < 6) continue;
            // Classic bat-and-ball trap: total - diff!
            const batBallTrap = askSmaller ? Math.max(1, total - diff) : total - smaller;
            const { answer, choices } = buildNumericChoices(
               ans,
               [askSmaller ? diff : smaller, Math.round(total / 2), batBallTrap, ans + 2],
               rng,
               { minVal: 1 },
            );
            return {
               type: "math_word_units",
               prompt: `Two numbers sum to $${total}$, and one is $${diff}$ more than the other. Find the ${askSmaller ? "smaller" : "larger"} number:`,
               choices,
               answer,
               explanation: `$2s + ${diff} = ${total} \\Rightarrow s = ${smaller}$, and the larger is $${larger}$.`,
               difficulty: 4,
               conceptKey: key,
            };
         }

         // Tier 5: Harmonic mean average-speed trap OR clock angle quickie
         if (roll < 0.55) {
            const pairs: ReadonlyArray<[number, number, number]> = [
               [60, 40, 48],
               [60, 30, 40],
               [60, 20, 30],
               [90, 60, 72],
               [80, 20, 32],
               [120, 40, 60],
               [30, 20, 24],
               [75, 50, 60],
            ];
            const [v1, v2, ans] = pick(pairs, rng);
            const arithTrap = Math.round((v1 + v2) / 2);
            const key = `unit:harm:${v1}:${v2}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [arithTrap, ans + 4, ans - 4, v2 + 10],
               rng,
               { minVal: 10, format: (n) => `${n} km/h` },
            );
            return {
               type: "math_word_units",
               prompt: `You drive out at $${v1}\\text{ km/h}$ and return the same route at $${v2}\\text{ km/h}$. Average speed?`,
               choices,
               answer,
               explanation: `Round-trip average speed is the harmonic mean: $\\frac{2(${v1})(${v2})}{${v1}+${v2}} = ${ans}\\text{ km/h}$ (not $${arithTrap}$!).`,
               difficulty: 5,
               conceptKey: key,
               preserveCase: true,
            };
         } else {
            // Clock angle at exact half-hour or quarter-hour
            const clocks: ReadonlyArray<[string, number]> = [
               ["3:30", 75],
               ["4:30", 45],
               ["2:30", 105],
               ["1:30", 135],
               ["5:30", 15],
               ["6:30", 15],
               ["7:30", 45],
               ["8:30", 75],
               ["9:30", 105],
               ["10:30", 135],
               ["4:00", 120],
               ["5:00", 150],
            ];
            const [timeStr, ans] = pick(clocks, rng);
            const key = `unit:clock:${timeStr}`;
            if (used.has(key) && attempt < 6) continue;
            const { answer, choices } = buildNumericChoices(
               ans,
               [ans + 15, Math.max(15, ans - 15), 180 - ans, ans + 30],
               rng,
               { minVal: 5, format: (n) => `${n}°` },
            );
            return {
               type: "math_word_units",
               prompt: `What is the smaller angle between the hour and minute hands of a clock at $${timeStr}$?`,
               choices,
               answer,
               explanation: `The hour hand moves $30°$/hr ($0.5°$/min) and the minute hand $6°$/min, leaving $${ans}°$.`,
               difficulty: 5,
               conceptKey: key,
            };
         }
      }
      return null;
   },
};
