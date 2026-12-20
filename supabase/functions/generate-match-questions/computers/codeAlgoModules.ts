// Computer Science Pillar 1: Code Tracing, Big-O Complexity & Data Structures
// Rebalanced for strict 10-second QuizUp readability & fair tier progression:
// - cs_code_trace (T1-T2 snappy 1-liners; T3-T5 slicing, filter & JS/Python gotchas)
// - cs_big_o
// - cs_data_structures

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 1. cs_code_trace ─────────────────────────────────────────
export const csCodeTraceSpec: ArchetypeSpec<"cs_code_trace"> = {
   id: "cs_code_trace",
   weight: 1.0,
   generate(tier, rng) {
      // Tier 1 & Tier 2: snappy 3-second mental traces (zero heavy slicing/multi-element scans)
      if (tier <= 2) {
         const easyMode = Math.floor(rng() * 5);

         if (easyMode === 0) {
            // Instant string length
            const words = ["code", "byte", "loop", "array", "stack", "python", "binary", "server"];
            const w = pick(words, rng);
            const ans = String(w.length);
            const traps = seededShuffle([w.length - 1, w.length + 1, w.length + 2, Math.max(1, w.length - 2)], rng)
               .filter((n) => n !== w.length)
               .map(String);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `What does this Python snippet print?\n\`\`\`python\nprint(len("${w}"))\n\`\`\``,
               choices,
               answer: ans,
               explanation: `"${w}" has ${w.length} characters, so \`len("${w}")\` returns ${w.length}.`,
               conceptKey: `cs_trace_len_${w}`,
            };
         }

         if (easyMode === 1) {
            // Zero-based array indexing
            const lists: number[][] = [
               [10, 20, 30, 40],
               [5, 15, 25, 35],
               [2, 4, 6, 8],
               [7, 14, 21, 28],
               [3, 6, 9, 12],
            ];
            const arr = pick(lists, rng);
            const idx = pick([0, 1, 2], rng);
            const ans = String(arr[idx]);
            const traps = arr.filter((_, i) => i !== idx).map(String);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `What does this JavaScript snippet print?\n\`\`\`js\nconst nums = [${arr.join(", ")}];\nconsole.log(nums[${idx}]);\n\`\`\``,
               choices,
               answer: ans,
               explanation: `Arrays are zero-indexed: index ${idx} is ${ans}.`,
               conceptKey: `cs_trace_idx_${arr[0]}_${idx}`,
            };
         }

         if (easyMode === 2) {
            // Simple exponent / modulo with clean small numbers
            if (rng() < 0.5) {
               const base = pick([2, 3, 4, 5], rng);
               const exp = base === 2 ? pick([3, 4], rng) : pick([2, 3], rng);
               const val = Math.pow(base, exp);
               const ans = String(val);
               const traps = seededShuffle([base * exp, val + base, Math.max(1, val - base), base + exp], rng)
                  .filter((n) => n !== val)
                  .map(String);
               const choices = finalizeChoices(ans, traps, rng);
               if (!choices) return null;
               return {
                  prompt: `In Python, what does \`${base} ** ${exp}\` evaluate to?`,
                  choices,
                  answer: ans,
                  explanation: `\`**\` is exponentiation: ${base} to the power of ${exp} = ${val}.`,
                  conceptKey: `cs_trace_pow_${base}_${exp}`,
               };
            }
            const b = pick([2, 3, 4, 5], rng);
            const q = pick([2, 3], rng);
            const r = Math.floor(rng() * (b - 1)) + 1;
            const a = b * q + r;
            const ans = String(r);
            const traps = seededShuffle([q, 0, r + 1, b], rng)
               .filter((n) => n !== r)
               .map(String);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `What is the remainder of \`${a} % ${b}\` in JavaScript / Python?`,
               choices,
               answer: ans,
               explanation: `${a} ÷ ${b} = ${q} remainder ${r}, so \`${a} % ${b}\` is ${r}.`,
               conceptKey: `cs_trace_mod_easy_${a}_${b}`,
            };
         }

         if (easyMode === 3) {
            // Quick 3-step loop (1..3 or 1..4)
            const n = tier === 1 ? 3 : pick([3, 4], rng);
            let sum = 0;
            for (let i = 1; i <= n; i++) sum += i;
            const ans = String(sum);
            const choices = finalizeChoices(
               ans,
               [String(sum - n), String(sum + 1), String(sum + n), String(n)],
               rng,
            );
            if (!choices) return null;
            return {
               prompt: `What does this snippet print?\n\`\`\`js\nlet s = 0;\nfor (let i = 1; i <= ${n}; i++) s += i;\nconsole.log(s);\n\`\`\``,
               choices,
               answer: ans,
               explanation: `Adding 1 + 2${n >= 3 ? " + 3" : ""}${n === 4 ? " + 4" : ""} equals ${sum}.`,
               conceptKey: `cs_trace_loop_easy_1_${n}`,
            };
         }

         // Quick string concatenation / boolean check
         const easySnippets = [
            {
               prompt: 'What does `"Py" + "thon"` evaluate to in Python?',
               answer: '"Python"',
               distractors: ['"Py thon"', '"Py+thon"', "TypeError"],
               explanation: "The `+` operator joins strings directly with no automatic space.",
               key: "cs_trace_concat_py",
            },
            {
               prompt: 'What does `"ha" * 3` evaluate to in Python?',
               answer: '"hahaha"',
               distractors: ['"ha3"', '"ha ha ha"', "TypeError"],
               explanation: 'In Python, multiplying a string by integer `n` repeats it `n` times: `"hahaha"`.',
               key: "cs_trace_py_repeat",
            },
            {
               prompt: "What does `typeof null` famously return in JavaScript?",
               answer: '"object"',
               distractors: ['"null"', '"undefined"', '"boolean"'],
               explanation: 'A famous 1995 JS legacy quirk: `typeof null === "object"`.',
               key: "cs_js_typeof_null",
            },
            {
               prompt: "In Python, what does `10 // 3` evaluate to?",
               answer: "3",
               distractors: ["3.33", "1", "4"],
               explanation: "`//` is floor division, keeping only the whole quotient: 10 ÷ 3 → 3.",
               key: "cs_trace_floordiv_10_3",
            },
         ];
         const item = pick(easySnippets, rng);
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

      // Tier 3–5: Richer code tracing (kept compact for 10s mobile play)
      const mode = Math.floor(rng() * 5);

      if (mode === 0) {
         // Compact loop accumulator (capped at n <= 5 so mental sum stays fast)
         const n = pick([4, 5], rng);
         const start = pick([1, 2], rng);
         let sum = 0;
         for (let i = start; i <= n; i++) sum += i;
         const ans = String(sum);
         const choices = finalizeChoices(
            ans,
            [String(sum - n), String(sum + n + 1), String(sum + 1), String(Math.max(1, sum - 1))],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `What does this snippet print?\n\`\`\`js\nlet s = 0;\nfor (let i = ${start}; i <= ${n}; i++) s += i;\nconsole.log(s);\n\`\`\``,
            choices,
            answer: ans,
            explanation: `Summing integers from ${start} through ${n} inclusive gives ${sum}.`,
            conceptKey: `cs_trace_loop_${start}_${n}`,
         };
      }

      if (mode === 1) {
         // 4-element filter (fast 4-item scan!)
         const nums = [
            Math.floor(rng() * 4) + 2,
            Math.floor(rng() * 5) + 6,
            Math.floor(rng() * 4) + 1,
            Math.floor(rng() * 5) + 5,
         ];
         const thresh = pick([4, 5], rng);
         const filtered = nums.filter((x) => x > thresh);
         const ans = String(filtered.length);
         const geCount = nums.filter((x) => x >= thresh).length;
         const dPool = seededShuffle(
            [geCount, nums.length - filtered.length, filtered.length + 1, Math.max(0, filtered.length - 1), nums.length].filter(
               (v) => v !== filtered.length,
            ),
            rng,
         ).map(String);
         const choices = finalizeChoices(ans, dPool, rng);
         if (!choices) return null;
         return {
            prompt: `What does this snippet output?\n\`\`\`js\nconst a = [${nums.join(", ")}];\nconsole.log(a.filter(x => x > ${thresh}).length);\n\`\`\``,
            choices,
            answer: ans,
            explanation: `Values > ${thresh} are [${filtered.join(", ")}] → length ${filtered.length}.`,
            conceptKey: `cs_trace_filter_${nums.join("_")}_${thresh}`,
         };
      }

      if (mode === 2) {
         // Compact 6-letter Python string slicing (stop - start = 3)
         const words = ["python", "binary", "server", "coding", "kernel", "socket"];
         const w = pick(words, rng);
         const start = pick([1, 2], rng);
         const stop = start + 3;
         const slice = w.slice(start, stop);
         const inclusiveTrap = w.slice(start, stop + 1);
         const zeroBasedTrap = w.slice(start - 1, stop - 1);
         const shortTrap = w.slice(start, stop - 1);
         const ans = `"${slice}"`;
         const choices = finalizeChoices(
            ans,
            [`"${inclusiveTrap}"`, `"${zeroBasedTrap}"`, `"${shortTrap}"`, `"${w.slice(start - 1, stop)}"`],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `What does this Python snippet print?\n\`\`\`python\ns = "${w}"\nprint(s[${start}:${stop}])\n\`\`\``,
            choices,
            answer: ans,
            explanation: `Slices s[${start}:${stop}] take indices ${start}..${stop - 1} → "${slice}".`,
            conceptKey: `cs_trace_pyslice_${w}_${start}_${stop}`,
         };
      }

      if (mode === 3) {
         // Short-circuit && / || evaluation
         const x = pick([0, 2, 5], rng);
         const y = pick([3, 8, 10], rng);
         if (x === 0) {
            const useOr = rng() < 0.5;
            const ans = useOr ? String(y) : "0";
            const choices = finalizeChoices(ans, [useOr ? "0" : String(y), "true", "false", "undefined"], rng);
            if (!choices) return null;
            return {
               prompt: `In JavaScript, what does \`0 ${useOr ? "||" : "&&"} ${y}\` return?`,
               choices,
               answer: ans,
               explanation: useOr
                  ? `\`||\` returns the first truthy operand: 0 is falsy, so it returns ${y}.`
                  : `\`&&\` short-circuits on the first falsy operand: 0.`,
               conceptKey: `cs_trace_shortcircuit_${useOr ? "or" : "and"}_${y}`,
            };
         }
         const ans = String(y);
         const choices = finalizeChoices(ans, [String(x), "true", "false", String(x + y)], rng);
         if (!choices) return null;
         return {
            prompt: `In JavaScript, what does \`${x} && ${y}\` return?`,
            choices,
            answer: ans,
            explanation: `Since ${x} is truthy, \`&&\` evaluates and returns the right operand (${y}).`,
            conceptKey: `cs_trace_and_${x}_${y}`,
         };
      }

      // Curated JS/Python classics (T3-T5)
      const gotchas: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 3,
            prompt: "In JavaScript, what does `NaN === NaN` evaluate to?",
            answer: "false",
            distractors: ["true", "NaN", "TypeError"],
            explanation: "By IEEE 754 rules, NaN is never equal to anything — not even itself (use `Number.isNaN()`).",
            key: "cs_js_nan_eq",
         },
         {
            tier: 3,
            prompt: 'In JavaScript, what does `Boolean("false")` return?',
            answer: "true",
            distractors: ["false", "NaN", "undefined"],
            explanation: 'Every non-empty string (including `"false"`) is truthy in JavaScript!',
            key: "cs_js_bool_str",
         },
         {
            tier: 3,
            prompt: 'What does this JS expression return?\n```js\n"5" + 2 - 1\n```',
            answer: "51",
            distractors: ["6", '"51"', "NaN"],
            explanation: '`"5" + 2` becomes `"52"`, then `- 1` coerces it to number `52 - 1 = 51`.',
            key: "cs_js_coerce_521",
         },
         {
            tier: 4,
            prompt: "In Python, what does `bool([])` evaluate to?",
            answer: "False",
            distractors: ["True", "None", "TypeError"],
            explanation: "Empty collections (`[]`, `{}`, `''`) are falsy in Python (unlike JS where `Boolean([])` is `true`).",
            key: "cs_py_bool_empty_list",
         },
         {
            tier: 4,
            prompt: "In JavaScript, what does `[1, 2, 3].map(x => x * 2)[1]` return?",
            answer: "4",
            distractors: ["2", "6", "3"],
            explanation: "`.map` yields `[2, 4, 6]`; zero-based index `1` is `4`.",
            key: "cs_js_map_idx1",
         },
         {
            tier: 5,
            prompt: "In Python, what is the value of `[1, 2, 3][-1]`?",
            answer: "3",
            distractors: ["1", "-1", "IndexError"],
            explanation: "Negative indices count from the end of a Python sequence: `-1` is the last element.",
            key: "cs_py_neg_idx",
         },
      ];
      const eligible = gotchas.filter((g) => g.tier <= tier);
      const item = pick(eligible.length ? eligible : gotchas, rng);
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

// ── 2. cs_big_o ──────────────────────────────────────────────
const BIG_O_BANK: Array<{
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   distractors: string[];
   explanation: string;
   key: string;
}> = [
   { tier: 1, prompt: "Which Big-O complexity represents CONSTANT time (same speed regardless of input size)?", answer: "O(1)", distractors: ["O(n)", "O(n²)", "O(log n)"], explanation: "O(1) means execution time stays constant even if n grows from 10 to 10 million.", key: "cs_bigo_const_def" },
   { tier: 1, prompt: "What is the time complexity of reading `arr[i]` by index in an array?", answer: "O(1)", distractors: ["O(n)", "O(log n)", "O(n²)"], explanation: "Contiguous memory lets the CPU jump straight to index `i` in O(1) time.", key: "cs_bigo_arr_idx" },
   { tier: 1, prompt: "What is the time complexity of scanning an unsorted list of `n` items once?", answer: "O(n)", distractors: ["O(1)", "O(log n)", "O(n²)"], explanation: "Visiting each item once scales linearly with `n` → O(n).", key: "cs_bigo_linear_max" },
   { tier: 2, prompt: "What is the worst-case time complexity of Binary Search on a sorted array?", answer: "O(log n)", distractors: ["O(1)", "O(n)", "O(n log n)"], explanation: "Halving the search range every step takes at most log₂(n) comparisons.", key: "cs_bigo_binsearch" },
   { tier: 2, prompt: "What is the average lookup time complexity of a Hash Table?", answer: "O(1)", distractors: ["O(log n)", "O(n)", "O(n log n)"], explanation: "Hashing maps keys directly to buckets in amortized O(1) time.", key: "cs_bigo_hash_avg" },
   { tier: 2, prompt: "What is the worst-case time complexity of Merge Sort?", answer: "O(n log n)", distractors: ["O(n²)", "O(n)", "O(log n)"], explanation: "Merge Sort splits log n levels deep and merges n items per level → O(n log n).", key: "cs_bigo_mergesort" },
   { tier: 2, prompt: "What is the time complexity of this nested loop?\n```js\nfor (let i = 0; i < n; i++)\n  for (let j = 0; j < n; j++) c++;\n```", answer: "O(n²)", distractors: ["O(n)", "O(2n)", "O(n log n)"], explanation: "An n-step outer loop running an n-step inner loop executes n × n = n² steps.", key: "cs_bigo_nested_n2" },
   { tier: 3, prompt: "What is the time complexity of this halving loop?\n```js\nfor (let i = n; i > 1; i = Math.floor(i / 2)) {}\n```", answer: "O(log n)", distractors: ["O(n)", "O(1)", "O(n / 2)"], explanation: "Dividing `i` by 2 each iteration finishes in log₂(n) steps.", key: "cs_bigo_halving_loop" },
   { tier: 3, prompt: "What is the WORST-case time complexity of Quicksort?", answer: "O(n²)", distractors: ["O(n log n)", "O(n)", "O(log n)"], explanation: "Average Quicksort is O(n log n), but poor pivot choices degrade worst-case to O(n²).", key: "cs_bigo_quicksort_worst" },
   { tier: 3, prompt: "What is the time complexity of inserting at the FRONT of a dynamic array?", answer: "O(n)", distractors: ["O(1)", "O(log n)", "O(n²)"], explanation: "All `n` existing elements must shift right by one slot → O(n).", key: "cs_bigo_unshift" },
   { tier: 3, prompt: "What is the time complexity of inserting a node at the HEAD of a linked list?", answer: "O(1)", distractors: ["O(n)", "O(log n)", "O(n²)"], explanation: "Updating the new node's `next` pointer and `head` takes O(1) time.", key: "cs_bigo_ll_head" },
   { tier: 4, prompt: "What is the time complexity of BFS on a graph with `V` vertices and `E` edges?", answer: "O(V + E)", distractors: ["O(V · E)", "O(V²)", "O(E log V)"], explanation: "BFS visits every vertex once and scans each edge once → O(V + E).", key: "cs_bigo_bfs" },
   { tier: 4, prompt: "What is the time complexity of naive recursive Fibonacci (`fib(n-1) + fib(n-2)`)?", answer: "O(2ⁿ)", distractors: ["O(n²)", "O(n log n)", "O(n)"], explanation: "Each call spawns two recursive calls, forming an exponential O(2ⁿ) tree.", key: "cs_bigo_fib_exp" },
   { tier: 4, prompt: "What is the time complexity of removing the minimum from a Binary Min-Heap?", answer: "O(log n)", distractors: ["O(1)", "O(n)", "O(n log n)"], explanation: "Peeking the min is O(1), but popping and sifting down takes O(log n).", key: "cs_bigo_heap_pop" },
   { tier: 5, prompt: "What is the time complexity of Floyd's bottom-up `heapify` on an unsorted array?", answer: "O(n)", distractors: ["O(n log n)", "O(n²)", "O(log n)"], explanation: "Most nodes lie near the leaves and sift short distances, summing to tight linear O(n).", key: "cs_bigo_build_heap" },
   { tier: 5, prompt: "What is Dijkstra's time complexity using a binary min-heap?", answer: "O((V + E) log V)", distractors: ["O(V + E)", "O(V³)", "O(E²)"], explanation: "Each edge relaxation and min extraction costs O(log V) → O((V + E) log V).", key: "cs_bigo_dijkstra" },
];

export const csBigOSpec: ArchetypeSpec<"cs_big_o"> = {
   id: "cs_big_o",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = BIG_O_BANK.filter(
         (b) => b.tier <= tier && b.tier >= Math.max(1, tier - 2),
      );
      const fallback = BIG_O_BANK.filter((b) => b.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : BIG_O_BANK, rng);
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

// ── 3. cs_data_structures ────────────────────────────────────
export const csDataStructuresSpec: ArchetypeSpec<"cs_data_structures"> = {
   id: "cs_data_structures",
   weight: 0.95,
   generate(tier, rng) {
      // Gate procedural binary tree traversal to Tier 3+
      if (rng() < 0.3 && tier >= 3) {
         const root = Math.floor(rng() * 6) + 4;
         const left = root - (Math.floor(rng() * 3) + 1);
         const right = root + (Math.floor(rng() * 3) + 1);
         const orderKind = pick(["Inorder", "Preorder", "Postorder"] as const, rng);
         const inorder = `${left}, ${root}, ${right}`;
         const preorder = `${root}, ${left}, ${right}`;
         const postorder = `${left}, ${right}, ${root}`;
         const reverse = `${right}, ${root}, ${left}`;
         const ans = orderKind === "Inorder" ? inorder : orderKind === "Preorder" ? preorder : postorder;
         const choices = finalizeChoices(ans, [inorder, preorder, postorder, reverse], rng);
         if (!choices) return null;
         const rule =
            orderKind === "Inorder"
               ? "Left → Root → Right"
               : orderKind === "Preorder"
                 ? "Root → Left → Right"
                 : "Left → Right → Root";
         return {
            prompt: `A binary tree has root \`${root}\`, left \`${left}\`, and right \`${right}\`. What is its ${orderKind} traversal?`,
            choices,
            answer: ans,
            explanation: `${orderKind} visits ${rule}: ${ans}.`,
            conceptKey: `cs_ds_trav_${orderKind}_${left}_${root}_${right}`,
         };
      }

      const dsBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "Which data structure follows LIFO (Last-In, First-Out)?", answer: "Stack", distractors: ["Queue", "Linked List", "Hash Map"], explanation: "A Stack pushes and pops from the top (LIFO), like a stack of plates.", key: "cs_ds_stack_lifo" },
         { tier: 1, prompt: "Which data structure follows FIFO (First-In, First-Out)?", answer: "Queue", distractors: ["Stack", "Binary Tree", "Min-Heap"], explanation: "A Queue joins at the back and leaves from the front (FIFO), like a checkout line.", key: "cs_ds_queue_fifo" },
         { tier: 1, prompt: "Which data structure powers an editor's 'Undo' history button?", answer: "Stack", distractors: ["Queue", "Graph", "Bloom Filter"], explanation: "The most recent action is undone first (Last-In, First-Out) using a Stack.", key: "cs_ds_undo_stack" },
         { tier: 1, prompt: "Which data structure stores items as fast `key → value` pairs?", answer: "Hash Map / Dictionary", distractors: ["Stack", "Queue", "Binary Heap"], explanation: "Hash Maps (or Python dicts / JS Objects) look up values instantly by key.", key: "cs_ds_hashmap_kv" },
         { tier: 2, prompt: "Which data structure manages active function calls and recursion?", answer: "Call Stack", distractors: ["Priority Queue", "Hash Table", "Trie"], explanation: "Each function call pushes a frame onto the Call Stack and pops it on return.", key: "cs_ds_callstack" },
         { tier: 2, prompt: "Which traversal of a Binary Search Tree visits values in sorted ascending order?", answer: "Inorder traversal", distractors: ["Preorder traversal", "Postorder traversal", "Level-order (BFS)"], explanation: "Inorder (Left → Root → Right) yields sorted keys on any valid BST.", key: "cs_ds_bst_inorder" },
         { tier: 2, prompt: "Which data structure powers Breadth-First Search (BFS) level-by-level?", answer: "Queue", distractors: ["Stack", "Bloom Filter", "Trie"], explanation: "BFS explores neighbors in order of discovery using a FIFO Queue.", key: "cs_ds_bfs_queue" },
         { tier: 3, prompt: "Which tree structure is purpose-built for fast word prefix autocomplete?", answer: "Trie (Prefix Tree)", distractors: ["Max-Heap", "Circular Buffer", "Skip List"], explanation: "A Trie shares common character prefixes along edges for O(L) prefix lookups.", key: "cs_ds_trie" },
         { tier: 3, prompt: "In a Binary Min-Heap, where is the smallest element ALWAYS located?", answer: "At the root (index 0)", distractors: ["At the leftmost leaf", "At the rightmost leaf", "In the middle layer"], explanation: "Every parent is ≤ its children, keeping the global minimum at the root.", key: "cs_ds_minheap_root" },
         { tier: 4, prompt: "What resolves hash collisions by storing colliding entries in a bucket list?", answer: "Separate chaining", distractors: ["Binary partitioning", "Tree rotation", "Depth-first hashing"], explanation: "Separate chaining links colliding keys per bucket; open addressing probes other slots.", key: "cs_ds_chaining" },
         { tier: 4, prompt: "Which probabilistic structure says 'definitely NOT in set' or 'maybe in set'?", answer: "Bloom filter", distractors: ["Red-Black tree", "B+ tree", "Adjacency matrix"], explanation: "Bloom filters use k hashes on a bit array: zero false negatives, tiny memory.", key: "cs_ds_bloom" },
         { tier: 5, prompt: "How does an AVL tree guarantee O(log n) height after every edit?", answer: "Tree rotations keeping balance ∈ {-1, 0, +1}", distractors: ["Rebuilding the whole tree linearly", "Hashing every node value", "Flattening leaves into an array"], explanation: "AVL trees enforce |height(L) − height(R)| ≤ 1 via LL/RR/LR/RL rotations.", key: "cs_ds_avl" },
      ];
      const eligible = dsBank.filter(
         (d) => d.tier <= tier && d.tier >= Math.max(1, tier - 2),
      );
      const fallback = dsBank.filter((d) => d.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : dsBank, rng);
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
