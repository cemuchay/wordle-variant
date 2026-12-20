// Computer Science Pillar 2: Binary/Hex Systems, Bitwise Logic & Hardware/OS
// Rebalanced for 10-second mobile speed:
// - T1-T2: fast 3-4 bit binary, storage units, Boolean logic, logic gates, << 1 / >> 1
// - T3-T5: 5-6 bit binary/hex, 3-bit/4-bit bitwise ops, Unix chmod, OS internals

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 4. cs_number_systems ─────────────────────────────────────
export const csNumberSystemsSpec: ArchetypeSpec<"cs_number_systems"> = {
   id: "cs_number_systems",
   weight: 0.85,
   generate(tier, rng) {
      // Tier 1 & Tier 2: Crisp, high-recognition binary/storage facts + small 3-4 bit conversions
      if (tier <= 2) {
         const roll = rng();
         if (roll < 0.45) {
            // Fast 3-4 bit binary -> decimal (2..15)
            const min = tier === 1 ? 2 : 6;
            const max = tier === 1 ? 10 : 15;
            const n = Math.floor(rng() * (max - min + 1)) + min;
            const bin = n.toString(2);
            const ans = String(n);
            const traps = seededShuffle([n + 1, n - 1, n + 2, n - 2, n ^ 1], rng)
               .filter((v) => v > 0 && v !== n)
               .map(String);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `What decimal number does binary \`${bin}₂\` equal?`,
               choices,
               answer: ans,
               explanation: `Summing the set powers of 2 in \`${bin}₂\` gives ${n}.`,
               conceptKey: `cs_bin2dec_easy_${n}`,
            };
         }

         const easyNumFacts: Array<{
            tier: ProceduralTier;
            prompt: string;
            answer: string;
            distractors: string[];
            explanation: string;
            key: string;
         }> = [
            { tier: 1, prompt: "How many bits make up 1 byte?", answer: "8 bits", distractors: ["4 bits", "16 bits", "10 bits"], explanation: "1 byte = 8 bits (storing 2⁸ = 256 values, 0–255).", key: "cs_num_8bits" },
            { tier: 1, prompt: "Which two digits are used in the binary (base 2) number system?", answer: "0 and 1", distractors: ["1 and 2", "0 through 9", "A and B"], explanation: "Binary uses only 0 (off) and 1 (on) to represent all digital data.", key: "cs_num_bin_digits" },
            { tier: 1, prompt: "Which storage unit is LARGER than a Megabyte (MB)?", answer: "Gigabyte (GB)", distractors: ["Kilobyte (KB)", "Byte (B)", "Bit (b)"], explanation: "Order: Bit < Byte < KB < MB < GB < TB.", key: "cs_num_gb_gt_mb" },
            { tier: 1, prompt: "What decimal value does the hexadecimal digit `A` represent?", answer: "10", distractors: ["11", "12", "16"], explanation: "Hex digits run 0–9 then A=10, B=11, C=12, D=13, E=14, F=15.", key: "cs_num_hex_a" },
            { tier: 1, prompt: "What is the maximum unsigned value stored in 1 byte (8 bits)?", answer: "255", distractors: ["256", "128", "127"], explanation: "8 bits hold 256 values starting at 0, so the max is 255.", key: "cs_num_uint8_max" },
            { tier: 2, prompt: "What decimal value does the hexadecimal digit `F` represent?", answer: "15", distractors: ["14", "16", "12"], explanation: "F is the highest single hex digit: 15 in base 10.", key: "cs_num_hex_f" },
            { tier: 2, prompt: "How many bytes are in 1 kibibyte (KiB)?", answer: "1,024 bytes", distractors: ["1,000 bytes", "512 bytes", "2,048 bytes"], explanation: "1 KiB = 2¹⁰ = 1,024 bytes.", key: "cs_num_1024" },
            { tier: 2, prompt: "What decimal number does hexadecimal `0x10` equal?", answer: "16", distractors: ["10", "32", "20"], explanation: "In base 16, `0x10` = 1×16 + 0 = 16.", key: "cs_num_0x10" },
            { tier: 2, prompt: "What decimal number does hexadecimal `0xFF` equal?", answer: "255", distractors: ["256", "128", "99"], explanation: "15×16 + 15 = 255 — the max value of an RGB channel or byte.", key: "cs_num_0xff" },
         ];
         const eligible = easyNumFacts.filter((f) => f.tier <= tier);
         const item = pick(eligible.length ? eligible : easyNumFacts, rng);
         const choices = finalizeChoices(item.answer, item.distractors, rng);
         if (!choices) return null;
         return {
            prompt: item.prompt,
            choices,
            answer: item.answer,
            explanation: item.explanation,
            conceptKey: item.key,
         };
      }

      // Tier 3–5: Deeper binary/hex conversions & 2's complement
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         const min = tier === 3 ? 16 : 24;
         const max = tier === 3 ? 31 : 63;
         const n = Math.floor(rng() * (max - min + 1)) + min;
         const bin = n.toString(2);
         const ans = String(n);
         const traps = seededShuffle([n + 1, n - 1, n + 2, n - 2, n + 4, n ^ 1], rng)
            .filter((v) => v > 0 && v !== n)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Convert unsigned binary \`${bin}₂\` to decimal:`,
            choices,
            answer: ans,
            explanation: `Summing the set powers of 2 in \`${bin}₂\` gives ${n}.`,
            conceptKey: `cs_bin2dec_${n}`,
         };
      }

      if (mode === 1) {
         const hexVals = tier === 3 ? [20, 26, 31, 32, 42, 48] : [42, 58, 64, 75, 90, 127, 160, 200, 255];
         const n = pick(hexVals, rng);
         const hex = `0x${n.toString(16).toUpperCase()}`;
         const ans = String(n);
         const traps = seededShuffle(
            [n + 16, n - 16, n + 10, n - 6, n + 1, Math.max(1, n - 1)],
            rng,
         )
            .filter((v) => v > 0 && v !== n)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `What is the decimal value of hexadecimal \`${hex}\`?`,
            choices,
            answer: ans,
            explanation: `In base 16 (A=10..F=15), \`${hex}\` = ${Math.floor(n / 16)}×16 + ${n % 16} = ${n}.`,
            conceptKey: `cs_hex2dec_${n}`,
         };
      }

      if (mode === 2) {
         const n = pick([10, 13, 14, 15, 19, 21, 25, 27, 30, 42, 255], rng);
         if (n === 255 || rng() < 0.45) {
            const ans = `0x${n.toString(16).toUpperCase()}`;
            const traps = seededShuffle([n + 1, n - 1, n + 16, Math.max(1, n - 10), n + 2], rng)
               .filter((v) => v > 0 && v !== n)
               .map((v) => `0x${v.toString(16).toUpperCase()}`);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `Convert decimal \`${n}\` to hexadecimal:`,
               choices,
               answer: ans,
               explanation: `${n} = ${Math.floor(n / 16)}×16 + ${n % 16} → \`${ans}\`.`,
               conceptKey: `cs_dec2hex_${n}`,
            };
         }
         const ans = n.toString(2);
         const traps = seededShuffle([n + 1, n - 1, n + 2, n ^ 2, n ^ 4], rng)
            .filter((v) => v > 0 && v !== n)
            .map((v) => v.toString(2));
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `How is decimal \`${n}\` written in binary (base 2)?`,
            choices,
            answer: ans,
            explanation: `Decimal ${n} in base 2 is \`${ans}₂\`.`,
            conceptKey: `cs_dec2bin_${n}`,
         };
      }

      const advNumFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 3, prompt: "In 8-bit signed two's complement, what does `11111111₂` represent?", answer: "-1", distractors: ["255", "-127", "-128"], explanation: "In two's complement, all 1-bits always represents −1.", key: "cs_num_twos_neg1" },
         { tier: 3, prompt: "How many hexadecimal digits represent exactly 1 byte (8 bits)?", answer: "2 hex digits", distractors: ["4 hex digits", "8 hex digits", "1 hex digit"], explanation: "Each hex digit encodes 4 bits (1 nibble), so 2 hex digits = 8 bits.", key: "cs_num_2hex_byte" },
         { tier: 4, prompt: "What is 1 `nibble` equal to in digital computing?", answer: "4 bits (half a byte)", distractors: ["2 bits", "16 bits", "32 bits"], explanation: "A nibble is 4 bits — exactly one hexadecimal digit (0–F).", key: "cs_num_nibble" },
      ];
      const eligible = advNumFacts.filter((f) => f.tier <= tier);
      const item = pick(eligible.length ? eligible : advNumFacts, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};

// ── 5. cs_bitwise_logic ──────────────────────────────────────
export const csBitwiseLogicSpec: ArchetypeSpec<"cs_bitwise_logic"> = {
   id: "cs_bitwise_logic",
   weight: 0.8,
   generate(tier, rng) {
      // Tier 1 & Tier 2: Crisp Boolean logic, logic gates, and single-bit doubling/halving shifts
      if (tier <= 2) {
         if (tier === 2 && rng() < 0.35) {
            const x = pick([3, 5, 6, 7, 9], rng);
            const shiftLeft = rng() < 0.55;
            if (shiftLeft) {
               const res = x << 1;
               const choices = finalizeChoices(String(res), [String(x + 1), String(x * 4), String(Math.max(1, x - 1))], rng);
               if (!choices) return null;
               return {
                  prompt: `What does the left bit-shift \`${x} << 1\` evaluate to?`,
                  choices,
                  answer: String(res),
                  explanation: `Shifting left by 1 doubles the number: ${x} × 2 = ${res}.`,
                  conceptKey: `cs_shl1_${x}`,
               };
            }
            const even = x * 2;
            const choices = finalizeChoices(String(x), [String(even - 1), String(even * 2), String(x + 1)], rng);
            if (!choices) return null;
            return {
               prompt: `What does the right bit-shift \`${even} >> 1\` evaluate to?`,
               choices,
               answer: String(x),
               explanation: `Shifting right by 1 halves the number: ${even} ÷ 2 = ${x}.`,
               conceptKey: `cs_shr1_${even}`,
            };
         }

         const easyLogicBank: Array<{
            tier: ProceduralTier;
            prompt: string;
            answer: string;
            distractors: string[];
            explanation: string;
            key: string;
         }> = [
            { tier: 1, prompt: "Which logic gate outputs `1` ONLY when BOTH inputs are `1`?", answer: "AND", distractors: ["OR", "XOR", "NOT"], explanation: "An AND gate requires all inputs to be true (1) to output 1.", key: "cs_gate_and" },
            { tier: 1, prompt: "Which logic gate flips `1` into `0` and `0` into `1`?", answer: "NOT (Inverter)", distractors: ["AND", "OR", "XOR"], explanation: "A NOT gate inverts its single Boolean input.", key: "cs_gate_not" },
            { tier: 1, prompt: "What does `true && false` evaluate to in code?", answer: "false", distractors: ["true", "null", "1"], explanation: "Logical AND (`&&`) is true ONLY when both sides are true.", key: "cs_bool_t_and_f" },
            { tier: 1, prompt: "What does `true || false` evaluate to in code?", answer: "true", distractors: ["false", "0", "undefined"], explanation: "Logical OR (`||`) is true if at least one side is true.", key: "cs_bool_t_or_f" },
            { tier: 1, prompt: "Which logic gate outputs `1` ONLY when its two inputs are DIFFERENT?", answer: "XOR", distractors: ["AND", "OR", "XNOR"], explanation: "Exclusive-OR (XOR) outputs 1 for (1,0) and (0,1), and 0 when inputs match.", key: "cs_gate_xor" },
            { tier: 2, prompt: "For any integer `x`, what does `x ^ x` (XOR with itself) ALWAYS equal?", answer: "0", distractors: ["x", "1", "-1"], explanation: "Every bit XORed with itself cancels cleanly to 0.", key: "cs_xor_self" },
            { tier: 2, prompt: "By De Morgan's Law, `!(A && B)` is logically equivalent to:", answer: "!A || !B", distractors: ["!A && !B", "A || B", "!(A || B)"], explanation: "De Morgan's Law flips AND ↔ OR when pushing `!` inside: `!(A && B) ≡ !A || !B`.", key: "cs_demorgan_and" },
         ];
         const eligible = easyLogicBank.filter((l) => l.tier <= tier);
         const item = pick(eligible.length ? eligible : easyLogicBank, rng);
         const choices = finalizeChoices(item.answer, item.distractors, rng);
         if (!choices) return null;
         return {
            prompt: item.prompt,
            choices,
            answer: item.answer,
            explanation: item.explanation,
            conceptKey: item.key,
         };
      }

      // Tier 3–5: Bitwise operations (3-bit w/ hint at T3; 4-bit at T4-T5) & shifts
      const mode = Math.floor(rng() * 3);

      if (mode === 0) {
         const poolA = tier === 3 ? [3, 5, 6, 7] : [5, 6, 7, 9, 10, 12, 13, 14];
         const poolB = tier === 3 ? [1, 2, 3, 5, 6] : [3, 5, 6, 7, 9, 10, 11];
         const a = pick(poolA, rng);
         const b = pick(poolB, rng);
         if (a === b) return null;
         const op = pick(["&", "|", "^"] as const, rng);
         const res = op === "&" ? a & b : op === "|" ? a | b : a ^ b;
         const ans = String(res);
         const expTrap = op === "^" && b <= 3 ? Math.pow(a, b) : a + b;
         const traps = seededShuffle(
            [a & b, a | b, a ^ b, a + b, expTrap, res + 1, Math.max(0, res - 1)],
            rng,
         )
            .filter((v) => v !== res)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         const opName = op === "&" ? "AND" : op === "|" ? "OR" : "XOR";
         const pad = tier === 3 ? 3 : 4;
         const binHint = tier === 3 ? ` (\`${a.toString(2).padStart(pad, "0")}₂ ${op} ${b.toString(2).padStart(pad, "0")}₂\`)` : "";
         return {
            prompt: `What is the bitwise ${opName} result of \`${a} ${op} ${b}\`${binHint}?`,
            choices,
            answer: ans,
            explanation: `${a} = \`${a.toString(2).padStart(pad, "0")}₂\`, ${b} = \`${b.toString(2).padStart(pad, "0")}₂\` → \`${res.toString(2).padStart(pad, "0")}₂\` = ${res}.`,
            conceptKey: `cs_bit_${opName}_${a}_${b}`,
         };
      }

      if (mode === 1) {
         const shiftLeft = rng() < 0.55;
         const k = tier === 3 ? 2 : pick([2, 3], rng);
         if (shiftLeft) {
            const x = pick([3, 5, 6, 7], rng);
            const res = x << k;
            const ans = String(res);
            const traps = seededShuffle([x * k, x + k, res * 2, Math.max(1, res / 2), x << (k + 1)], rng)
               .filter((v) => v !== res)
               .map(String);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `What does the left bit-shift \`${x} << ${k}\` evaluate to?`,
               choices,
               answer: ans,
               explanation: `Shifting left by ${k} multiplies by $2^{${k}} = ${1 << k}$: ${x} × ${1 << k} = ${res}.`,
               conceptKey: `cs_shl_${x}_${k}`,
            };
         }
         const base = pick([3, 5, 6, 7], rng);
         const x = base * (1 << k);
         const res = x >> k;
         const ans = String(res);
         const traps = seededShuffle([x - k, res * 2, Math.max(1, Math.floor(res / 2)), Math.round(x / k)], rng)
            .filter((v) => v > 0 && v !== res)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `What does the right bit-shift \`${x} >> ${k}\` evaluate to?`,
            choices,
            answer: ans,
            explanation: `Shifting right by ${k} divides by $2^{${k}} = ${1 << k}$: ${x} ÷ ${1 << k} = ${res}.`,
            conceptKey: `cs_shr_${x}_${k}`,
         };
      }

      const advLogicBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 3, prompt: "Which single logic gate is universal (can build ANY Boolean circuit)?", answer: "NAND", distractors: ["AND", "OR", "XOR"], explanation: "Both NAND and NOR are functionally complete — any digital circuit can be built from NAND alone.", key: "cs_gate_nand_univ" },
         { tier: 4, prompt: "What does `(n & (n - 1)) === 0` test for a positive integer `n`?", answer: "Whether n is a power of 2", distractors: ["Whether n is odd", "Whether n is prime", "Whether n is divisible by 4"], explanation: "A power of 2 has a single `1` bit; `n - 1` flips it to `0` and lower bits to `1`.", key: "cs_bit_pow2_trick" },
      ];
      const eligible = advLogicBank.filter((l) => l.tier <= tier);
      const item = pick(eligible.length ? eligible : advLogicBank, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};

// ── 6. cs_hardware_os ────────────────────────────────────────
const CHMOD_TRIPLETS: Array<[string, number]> = [
   ["---", 0],
   ["--x", 1],
   ["r--", 4],
   ["r-x", 5],
   ["rw-", 6],
   ["rwx", 7],
];

export const csHardwareOsSpec: ArchetypeSpec<"cs_hardware_os"> = {
   id: "cs_hardware_os",
   weight: 0.9,
   generate(tier, rng) {
      // Gate Unix chmod octal math to Tier 3+
      if (rng() < 0.35 && tier >= 3) {
         const presets: Array<[number, number, number]> = [
            [7, 5, 5],
            [6, 4, 4],
            [7, 0, 0],
            [7, 7, 5],
            [6, 0, 0],
            [7, 7, 7],
            [4, 4, 4],
         ];
         const [u, g, o] = pick(presets, rng);
         const toSym = (d: number) => CHMOD_TRIPLETS.find(([, n]) => n === d)?.[0] || "---";
         const sym = `${toSym(u)}${toSym(g)}${toSym(o)}`;
         const octal = `${u}${g}${o}`;
         const traps = seededShuffle(
            presets.map(([a, b, c]) => `${a}${b}${c}`).filter((s) => s !== octal),
            rng,
         );
         const choices = finalizeChoices(octal, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which Unix \`chmod\` octal code matches permissions \`${sym}\`?`,
            choices,
            answer: octal,
            explanation: `r=4, w=2, x=1 per triad: \`${toSym(u)}\`=${u}, \`${toSym(g)}\`=${g}, \`${toSym(o)}\`=${o} → \`${octal}\`.`,
            conceptKey: `cs_chmod_${octal}`,
         };
      }

      const osBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "Which memory type is VOLATILE (clears when power turns off)?", answer: "RAM", distractors: ["SSD", "ROM", "Hard Drive"], explanation: "RAM needs constant power to hold active app data; SSDs and HDDs persist files.", key: "cs_os_ram_volatile" },
         { tier: 1, prompt: "Which tier of computer memory is FASTEST for the CPU to read?", answer: "Registers / L1 Cache", distractors: ["Main RAM", "NVMe SSD", "Hard Disk"], explanation: "Speed order: Registers > L1/L2/L3 Cache > RAM > SSD > HDD.", key: "cs_os_l1_fastest" },
         { tier: 1, prompt: "Which open-source operating system kernel powers Android and most cloud servers?", answer: "Linux", distractors: ["Windows NT", "DOS", "macOS"], explanation: "Created by Linus Torvalds in 1991, Linux dominates servers, supercomputers, and Android.", key: "cs_os_linux_kernel" },
         { tier: 2, prompt: "What is the main advantage of a multi-core CPU?", answer: "Running multiple tasks in parallel", distractors: ["Infinite RAM storage", "Zero electricity usage", "Faster Wi-Fi speed"], explanation: "Each core can execute its own instruction stream simultaneously.", key: "cs_os_multicore" },
         { tier: 2, prompt: "How do threads in the SAME process differ from separate processes?", answer: "Threads share the same heap memory", distractors: ["Threads cannot use multiple cores", "Threads boot separate OS kernels", "Threads never share data"], explanation: "Threads share code and heap space while keeping their own execution stacks.", key: "cs_os_thread_vs_proc" },
         { tier: 3, prompt: "What occurs when Process A and Process B wait forever on locks held by each other?", answer: "Deadlock", distractors: ["Thrashing", "Race condition", "Memory leak"], explanation: "Circular wait + mutual exclusion + hold-and-wait + no preemption creates a deadlock.", key: "cs_os_deadlock" },
         { tier: 3, prompt: "What does a CPU's `TLB` (Translation Lookaside Buffer) cache?", answer: "Virtual-to-physical memory lookups", distractors: ["Encrypted SSD files", "Network DNS records", "Audio buffers"], explanation: "The TLB speeds up virtual memory address translation inside the MMU.", key: "cs_os_tlb" },
         { tier: 4, prompt: "What happens during 'thrashing' in virtual memory?", answer: "Constant disk page-swapping stalls the CPU", distractors: ["The CPU auto-overclocks", "RAM compresses to 1 byte", "Disk reads beat L1 cache"], explanation: "When active memory exceeds physical RAM, nonstop page faults cripple speed.", key: "cs_os_thrashing" },
      ];
      const eligible = osBank.filter(
         (o) => o.tier <= tier && o.tier >= Math.max(1, tier - 2),
      );
      const fallback = osBank.filter((o) => o.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : osBank, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};
