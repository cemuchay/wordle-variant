// Computer Science Pillar 2: Binary/Hex Systems, Bitwise Logic & Hardware/OS
// - cs_number_systems
// - cs_bitwise_logic
// - cs_hardware_os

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
   weight: 1.0,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Binary -> Decimal
         const min = tier <= 1 ? 5 : tier === 2 ? 12 : 20;
         const max = tier <= 1 ? 15 : tier === 2 ? 31 : 63;
         const n = Math.floor(rng() * (max - min + 1)) + min;
         const bin = n.toString(2);
         const ans = String(n);
         const traps = seededShuffle([n + 1, n - 1, n + 2, n - 2, n + 4, n ^ 1], rng)
            .filter((v) => v > 0 && v !== n)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Convert the unsigned binary number \`${bin}₂\` to decimal (base 10):`,
            choices,
            answer: ans,
            explanation: `Summing the set powers of 2 in \`${bin}₂\` gives ${n}.`,
            conceptKey: `cs_bin2dec_${n}`,
         };
      }

      if (mode === 1) {
         // Hex -> Decimal (clean recognizable hex values)
         const hexVals =
            tier <= 2
               ? [10, 12, 15, 16, 20, 26, 31, 32, 42]
               : [42, 47, 58, 64, 75, 90, 127, 160, 200, 255];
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
            prompt: `What is the decimal (base 10) value of hexadecimal \`${hex}\`?`,
            choices,
            answer: ans,
            explanation: `In base 16 (A=10..F=15), \`${hex}\` = ${Math.floor(n / 16)}×16 + ${n % 16} = ${n}.`,
            conceptKey: `cs_hex2dec_${n}`,
         };
      }

      if (mode === 2) {
         // Decimal -> Binary or Hex
         const n = pick([10, 11, 13, 14, 15, 19, 21, 25, 27, 30, 42, 255], rng);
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

      // Bits, bytes, 2's complement
      const numFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "How many bits are in 1 byte?", answer: "8 bits", distractors: ["4 bits", "16 bits", "10 bits"], explanation: "1 byte = 8 bits (holding 2⁸ = 256 distinct values, 0–255 unsigned).", key: "cs_num_8bits" },
         { tier: 1, prompt: "What is the maximum unsigned integer representable in 8 bits (1 byte)?", answer: "255", distractors: ["256", "128", "127"], explanation: "8 bits hold 2⁸ = 256 values from 0 to 255 (2⁸ − 1).", key: "cs_num_uint8_max" },
         { tier: 2, prompt: "How many bytes are in 1 kibibyte (KiB)?", answer: "1,024 bytes", distractors: ["1,000 bytes", "512 bytes", "2,048 bytes"], explanation: "1 KiB = 2¹⁰ = 1,024 bytes.", key: "cs_num_1024" },
         { tier: 3, prompt: "In 8-bit signed two's complement, what decimal value does `11111111₂` represent?", answer: "-1", distractors: ["255", "-127", "-128"], explanation: "In two's complement, all 1-bits always equals −1 (flip bits → 00000000, add 1 → 1, negate → −1).", key: "cs_num_twos_neg1" },
         { tier: 4, prompt: "How many hexadecimal digits represent exactly 1 byte (8 bits)?", answer: "2 hex digits", distractors: ["4 hex digits", "8 hex digits", "1 hex digit"], explanation: "Each hex digit encodes 4 bits (1 nibble), so 2 hex digits encode 8 bits = 1 byte.", key: "cs_num_2hex_byte" },
      ];
      const eligible = numFacts.filter((f) => f.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : numFacts, rng);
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
   weight: 0.95,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         // Bitwise AND / OR / XOR
         const a = pick([5, 6, 7, 9, 10, 12, 13, 14], rng);
         const b = pick([3, 5, 6, 7, 9, 10, 11], rng);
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
         return {
            prompt: `What is the result of the bitwise ${opName} operation \`${a} ${op} ${b}\`?`,
            choices,
            answer: ans,
            explanation: `${a} = \`${a.toString(2).padStart(4, "0")}₂\`, ${b} = \`${b.toString(2).padStart(4, "0")}₂\` → \`${res.toString(2).padStart(4, "0")}₂\` = ${res}.`,
            conceptKey: `cs_bit_${opName}_${a}_${b}`,
         };
      }

      if (mode === 1) {
         // Bit shifts << and >>
         const shiftLeft = rng() < 0.55;
         if (shiftLeft) {
            const x = pick([3, 5, 6, 7, 9], rng);
            const k = pick([1, 2, 3], rng);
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
         const k = pick([1, 2, 3], rng);
         const base = pick([3, 5, 6, 7, 9], rng);
         const x = base * (1 << k);
         const res = x >> k;
         const ans = String(res);
         const traps = seededShuffle([x - k, res * 2, Math.max(1, Math.floor(res / 2)), x / k], rng)
            .map((v) => Math.round(v))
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

      // Logic gates & De Morgan's Laws
      const logicBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "Which logic gate outputs `1` ONLY when its two inputs are DIFFERENT?", answer: "XOR", distractors: ["AND", "OR", "XNOR"], explanation: "Exclusive-OR (XOR) outputs 1 for (1,0) and (0,1), and 0 when both inputs match.", key: "cs_gate_xor" },
         { tier: 2, prompt: "By De Morgan's Law, `!(A && B)` is logically equivalent to:", answer: "!A || !B", distractors: ["!A && !B", "A || B", "!(A || B)"], explanation: "De Morgan's Law flips AND ↔ OR when pushing negation inside: `!(A && B) ≡ !A || !B`.", key: "cs_demorgan_and" },
         { tier: 2, prompt: "For any integer `x`, what does the bitwise XOR expression `x ^ x` ALWAYS equal?", answer: "0", distractors: ["x", "1", "-1"], explanation: "Every bit XORed with itself cancels to 0 — the trick behind classic single-unique-number puzzles!", key: "cs_xor_self" },
         { tier: 3, prompt: "Which single logic gate is 'functionally complete' (able to build EVERY other Boolean circuit)?", answer: "NAND", distractors: ["AND", "OR", "XOR"], explanation: "Both NAND and NOR are universal gates — every CPU logic circuit can be built from NAND gates alone.", key: "cs_gate_nand_univ" },
         { tier: 4, prompt: "What does the famous bitwise trick `(n & (n - 1)) === 0` test for a positive integer `n`?", answer: "Whether n is an exact power of 2", distractors: ["Whether n is odd", "Whether n is prime", "Whether n is divisible by 4"], explanation: "A power of 2 has a single `1` bit; `n - 1` flips it to `0` and lower bits to `1`, so their AND is `0`.", key: "cs_bit_pow2_trick" },
      ];
      const eligible = logicBank.filter((l) => l.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : logicBank, rng);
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
      if (rng() < 0.4 && tier >= 2) {
         // Procedural Unix `chmod` permission octal!
         const presets: Array<[number, number, number]> = [
            [7, 5, 5],
            [6, 4, 4],
            [7, 0, 0],
            [7, 7, 5],
            [6, 0, 0],
            [7, 5, 0],
            [6, 6, 4],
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
            prompt: `Which Unix \`chmod\` octal code corresponds to file permissions \`${sym}\`?`,
            choices,
            answer: octal,
            explanation: `r=4, w=2, x=1 per triad: \`${toSym(u)}\`=${u}, \`${toSym(g)}\`=${g}, \`${toSym(o)}\`=${o} → \`chmod ${octal}\`.`,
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
         { tier: 1, prompt: "Which tier of computer memory has the FASTEST access latency for a CPU?", answer: "CPU Registers / L1 Cache", distractors: ["Main RAM (DRAM)", "NVMe SSD", "Hard Disk Drive (HDD)"], explanation: "Speed hierarchy: Registers > L1/L2/L3 Cache > RAM > NVMe SSD > HDD.", key: "cs_os_l1_fastest" },
         { tier: 1, prompt: "Which memory type is VOLATILE (loses all stored data when power is turned off)?", answer: "RAM (Random Access Memory)", distractors: ["SSD (Flash storage)", "ROM", "Magnetic Hard Drive"], explanation: "DRAM capacitors need constant electrical refresh; cutting power clears RAM.", key: "cs_os_ram_volatile" },
         { tier: 2, prompt: "How do threads within the SAME process differ from separate processes?", answer: "Threads share the same heap/address space while having separate stacks", distractors: ["Threads cannot run on multiple CPU cores", "Threads each get a separate OS kernel", "Threads never share memory"], explanation: "Threads share process code, heap, and file descriptors, making context switches lightweight (but needing locks!).", key: "cs_os_thread_vs_proc" },
         { tier: 3, prompt: "What OS situation occurs when Process A holds Resource 1 waiting for Resource 2, while Process B holds Resource 2 waiting for Resource 1?", answer: "Deadlock", distractors: ["Thrashing", "Race condition", "Memory leak"], explanation: "Circular wait + mutual exclusion + hold-and-wait + no preemption creates a deadlock.", key: "cs_os_deadlock" },
         { tier: 3, prompt: "In operating systems, what is the role of the TLB (Translation Lookaside Buffer)?", answer: "Caching recent virtual-to-physical memory page translations", distractors: ["Encrypting SSD sectors", "Scheduling network packets", "Cooling the CPU cores"], explanation: "The TLB is a tiny ultra-fast hardware cache inside the MMU that speeds up virtual memory lookups.", key: "cs_os_tlb" },
         { tier: 4, prompt: "What happens during 'thrashing' in a virtual memory operating system?", answer: "The OS spends nearly all its time swapping pages to/from disk instead of running code", distractors: ["The CPU overclocks automatically", "Garbage collection frees 100% of RAM", "Disk writes become faster than L1 cache"], explanation: "When active working sets exceed physical RAM, constant page faults cause catastrophic slowdown.", key: "cs_os_thrashing" },
      ];
      const eligible = osBank.filter((o) => o.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : osBank, rng);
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
