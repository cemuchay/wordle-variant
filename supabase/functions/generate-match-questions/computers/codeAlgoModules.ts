// Computer Science Pillar 1: Code Tracing, Big-O Complexity & Data Structures
// - cs_code_trace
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
   weight: 1.15,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 6);

      if (mode === 0) {
         // Procedural loop accumulator (1..n or step 2)
         const n = pick([3, 4, 5, 6], rng);
         const start = pick([1, 2], rng);
         let sum = 0;
         for (let i = start; i <= n; i++) sum += i;
         const offByOne = sum - n;
         const extraStep = sum + n + 1;
         const ans = String(sum);
         const choices = finalizeChoices(
            ans,
            [String(offByOne), String(extraStep), String(sum + 1), String(Math.max(1, sum - 1))],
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
         // Procedural array filter + length / map
         const nums = [
            Math.floor(rng() * 5) + 1,
            Math.floor(rng() * 6) + 5,
            Math.floor(rng() * 5) + 2,
            Math.floor(rng() * 6) + 6,
            Math.floor(rng() * 5) + 1,
         ];
         const thresh = pick([4, 5, 6], rng);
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
            prompt: `What does this JavaScript snippet output?\n\`\`\`js\nconst arr = [${nums.join(", ")}];\nconsole.log(arr.filter(x => x > ${thresh}).length);\n\`\`\``,
            choices,
            answer: ans,
            explanation: `Elements strictly greater than ${thresh} are [${filtered.join(", ")}], giving length ${filtered.length}.`,
            conceptKey: `cs_trace_filter_${nums.join("_")}_${thresh}`,
         };
      }

      if (mode === 2) {
         // Python string slicing (classic exclusive stop-index trap!)
         const words = ["algorithm", "database", "compiler", "protocol", "function", "variable", "terminal"];
         const w = pick(words, rng);
         const start = pick([1, 2, 3], rng);
         const stop = start + pick([3, 4], rng);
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
            explanation: `Python slices s[start:stop] include index ${start} up to stop−1 (${stop - 1}) → "${slice}".`,
            conceptKey: `cs_trace_pyslice_${w}_${start}_${stop}`,
         };
      }

      if (mode === 3) {
         // Modulo & integer division
         const b = pick([3, 4, 5, 6, 7], rng);
         const q = pick([2, 3, 4, 5], rng);
         const r = Math.floor(rng() * (b - 1)) + 1;
         const a = b * q + r;
         const askMod = rng() < 0.6;
         if (askMod) {
            const ans = String(r);
            const traps = seededShuffle([q, b - r, r + 1, 0, Math.max(0, r - 1)], rng)
               .filter((n) => n !== r)
               .map(String);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `What is the result of \`${a} % ${b}\` in JavaScript / Python?`,
               choices,
               answer: ans,
               explanation: `${a} = ${b} × ${q} + ${r}, so the remainder (${a} % ${b}) is ${r}.`,
               conceptKey: `cs_trace_mod_${a}_${b}`,
            };
         }
         const ans = String(q);
         const traps = seededShuffle([r, q + 1, Math.max(1, q - 1), Math.round((a / b) * 10) / 10], rng)
            .filter((n) => n !== q)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `What does Python's floor division \`${a} // ${b}\` evaluate to?`,
            choices,
            answer: ans,
            explanation: `\`//\` drops the remainder: ${a} ÷ ${b} = ${q} remainder ${r}, so \`${a} // ${b}\` is ${q}.`,
            conceptKey: `cs_trace_floordiv_${a}_${b}`,
         };
      }

      if (mode === 4 && tier >= 2) {
         // Short-circuit && / || evaluation
         const x = pick([0, 2, 5, 7], rng);
         const y = pick([3, 8, 10], rng);
         if (x === 0) {
            const useOr = rng() < 0.5;
            const ans = useOr ? String(y) : "0";
            const choices = finalizeChoices(ans, [useOr ? "0" : String(y), "true", "false", "undefined"], rng);
            if (!choices) return null;
            return {
               prompt: `In JavaScript, what does \`0 ${useOr ? "||" : "&&"} ${y}\` evaluate to?`,
               choices,
               answer: ans,
               explanation: useOr
                  ? `\`||\` returns the first truthy operand: 0 is falsy, so it returns ${y}.`
                  : `\`&&\` short-circuits and returns the first falsy operand: 0.`,
               conceptKey: `cs_trace_shortcircuit_${useOr ? "or" : "and"}_${y}`,
            };
         }
         const ans = String(y);
         const choices = finalizeChoices(ans, [String(x), "true", "false", String(x + y)], rng);
         if (!choices) return null;
         return {
            prompt: `In JavaScript, what does \`${x} && ${y}\` evaluate to?`,
            choices,
            answer: ans,
            explanation: `Because ${x} is truthy, \`&&\` evaluates and returns the right-hand operand (${y}), not boolean \`true\`.`,
            conceptKey: `cs_trace_and_${x}_${y}`,
         };
      }

      // Curated JS/Python classics (T3-T5 traps)
      const gotchas: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 2,
            prompt: "In JavaScript, what does `typeof null` return?",
            answer: '"object"',
            distractors: ['"null"', '"undefined"', '"boolean"'],
            explanation: 'A famous 1995 JS type-tag bug preserved for backwards compatibility: `typeof null === "object"`.',
            key: "cs_js_typeof_null",
         },
         {
            tier: 3,
            prompt: "In JavaScript, what does `NaN === NaN` evaluate to?",
            answer: "false",
            distractors: ["true", "NaN", "TypeError"],
            explanation: "By IEEE 754 floating-point rules, NaN is never equal to anything — not even itself (use `Number.isNaN()`).",
            key: "cs_js_nan_eq",
         },
         {
            tier: 3,
            prompt: 'In JavaScript, what does `Boolean("false")` return?',
            answer: "true",
            distractors: ["false", "NaN", "undefined"],
            explanation: 'Every non-empty string (including `"false"` and `"0"`) is truthy in JavaScript!',
            key: "cs_js_bool_str",
         },
         {
            tier: 3,
            prompt: 'What does this JS expression evaluate to?\n```js\n"5" + 2 - 1\n```',
            answer: "51",
            distractors: ["6", '"51"', "NaN"],
            explanation: '`"5" + 2` concatenates to `"52"`; then `- 1` coerces `"52"` to number `52 - 1 = 51`.',
            key: "cs_js_coerce_521",
         },
         {
            tier: 4,
            prompt: "In Python, what does `bool([])` evaluate to?",
            answer: "False",
            distractors: ["True", "None", "TypeError"],
            explanation: "Empty collections (`[]`, `{}`, `set()`, `''`) are falsy in Python (unlike JavaScript where `Boolean([])` is `true`!).",
            key: "cs_py_bool_empty_list",
         },
         {
            tier: 4,
            prompt: "In JavaScript, what does `[1, 2, 3].map(x => x * 2)[1]` return?",
            answer: "4",
            distractors: ["2", "6", "3"],
            explanation: "`.map` produces `[2, 4, 6]`; index `1` (zero-based) is `4`.",
            key: "cs_js_map_idx1",
         },
      ];
      const eligible = gotchas.filter((g) => g.tier <= tier + 1);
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
   { tier: 1, prompt: "What is the time complexity of accessing an element by index `arr[i]` in an array?", answer: "O(1)", distractors: ["O(n)", "O(log n)", "O(n²)"], explanation: "Contiguous memory lets the CPU compute base + i × elementSize in constant O(1) time.", key: "cs_bigo_arr_idx" },
   { tier: 1, prompt: "What is the worst-case time complexity of Binary Search on a sorted array of size `n`?", answer: "O(log n)", distractors: ["O(1)", "O(n)", "O(n log n)"], explanation: "Halving the search range each step takes at most log₂(n) comparisons.", key: "cs_bigo_binsearch" },
   { tier: 1, prompt: "What is the time complexity of scanning an unsorted array of `n` elements to find the maximum?", answer: "O(n)", distractors: ["O(1)", "O(log n)", "O(n²)"], explanation: "Every element must be inspected once in the worst case → linear O(n).", key: "cs_bigo_linear_max" },
   { tier: 2, prompt: "What is the average-case lookup time complexity of a well-sized Hash Table?", answer: "O(1)", distractors: ["O(log n)", "O(n)", "O(n log n)"], explanation: "Hashing maps keys directly to buckets in amortized O(1) time.", key: "cs_bigo_hash_avg" },
   { tier: 2, prompt: "What is the worst-case time complexity of Merge Sort?", answer: "O(n log n)", distractors: ["O(n²)", "O(n)", "O(log n)"], explanation: "Merge Sort splits log n levels deep and merges n items per level → guaranteed O(n log n).", key: "cs_bigo_mergesort" },
   { tier: 2, prompt: "What is the time complexity of this nested loop?\n```js\nfor (let i = 0; i < n; i++)\n  for (let j = 0; j < n; j++) count++;\n```", answer: "O(n²)", distractors: ["O(n)", "O(2n)", "O(n log n)"], explanation: "An n-step outer loop running an n-step inner loop executes n × n = n² iterations.", key: "cs_bigo_nested_n2" },
   { tier: 2, prompt: "What is the time complexity of this loop?\n```js\nfor (let i = n; i > 1; i = Math.floor(i / 2)) {}\n```", answer: "O(log n)", distractors: ["O(n)", "O(1)", "O(n / 2)"], explanation: "Dividing i by 2 each iteration terminates in log₂(n) steps.", key: "cs_bigo_halving_loop" },
   { tier: 3, prompt: "What is the WORST-case time complexity of Quicksort (e.g., poor pivot on sorted input)?", answer: "O(n²)", distractors: ["O(n log n)", "O(n)", "O(log n)"], explanation: "Average Quicksort is O(n log n), but unbalanced partitions degrade worst-case runtime to O(n²).", key: "cs_bigo_quicksort_worst" },
   { tier: 3, prompt: "What is the time complexity of inserting an element at the FRONT of a dynamic array of size `n`?", answer: "O(n)", distractors: ["O(1)", "O(log n)", "O(n²)"], explanation: "All n existing elements must shift one slot right, taking O(n) time.", key: "cs_bigo_unshift" },
   { tier: 3, prompt: "What is the time complexity of inserting a node at the HEAD of a singly linked list?", answer: "O(1)", distractors: ["O(n)", "O(log n)", "O(n²)"], explanation: "Updating the new node's `next` pointer and `head` takes constant O(1) pointer writes.", key: "cs_bigo_ll_head" },
   { tier: 4, prompt: "What is the time complexity of Breadth-First Search (BFS) on a graph with `V` vertices and `E` edges?", answer: "O(V + E)", distractors: ["O(V · E)", "O(V²)", "O(E log V)"], explanation: "BFS visits every vertex once and traverses each adjacency edge once → O(V + E).", key: "cs_bigo_bfs" },
   { tier: 4, prompt: "What is the time complexity of naive recursive Fibonacci (`fib(n-1) + fib(n-2)`) without memoization?", answer: "O(2ⁿ)", distractors: ["O(n²)", "O(n log n)", "O(n)"], explanation: "Each call branches into two recursive calls, forming an exponential O(2ⁿ) recursion tree.", key: "cs_bigo_fib_exp" },
   { tier: 4, prompt: "What is the time complexity of extracting the minimum element from a Binary Min-Heap of size `n`?", answer: "O(log n)", distractors: ["O(1)", "O(n)", "O(n log n)"], explanation: "Peeking the min is O(1), but removing it and sifting down to restore heap order takes O(log n).", key: "cs_bigo_heap_pop" },
   { tier: 5, prompt: "What is the time complexity of building a Binary Heap from an unsorted array using Floyd's bottom-up `heapify`?", answer: "O(n)", distractors: ["O(n log n)", "O(n²)", "O(log n)"], explanation: "Most nodes lie near the leaves and sift very short distances, summing to tight linear O(n)!", key: "cs_bigo_build_heap" },
   { tier: 5, prompt: "What is the time complexity of Dijkstra's shortest-path algorithm using a binary min-heap?", answer: "O((V + E) log V)", distractors: ["O(V + E)", "O(V³)", "O(E²)"], explanation: "Each edge relaxation and vertex extraction costs O(log V) on a binary heap → O((V + E) log V).", key: "cs_bigo_dijkstra" },
];

export const csBigOSpec: ArchetypeSpec<"cs_big_o"> = {
   id: "cs_big_o",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = BIG_O_BANK.filter(
         (b) => b.tier <= tier + 1 && b.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : BIG_O_BANK, rng);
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
      if (rng() < 0.36 && tier >= 2) {
         // Procedural 3-node mini-tree traversal (Inorder / Preorder / Postorder)
         const root = Math.floor(rng() * 6) + 4; // 4..9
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
            prompt: `A binary tree has root \`${root}\`, left child \`${left}\`, and right child \`${right}\`. What is its ${orderKind} traversal?`,
            choices,
            answer: ans,
            explanation: `${orderKind} traversal visits ${rule}: ${ans}.`,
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
         { tier: 1, prompt: "Which data structure follows the LIFO (Last-In, First-Out) principle?", answer: "Stack", distractors: ["Queue", "Linked List", "Hash Map"], explanation: "A Stack pushes and pops from the top (LIFO), just like function call frames.", key: "cs_ds_stack_lifo" },
         { tier: 1, prompt: "Which data structure follows the FIFO (First-In, First-Out) principle?", answer: "Queue", distractors: ["Stack", "Binary Tree", "Min-Heap"], explanation: "A Queue enqueues at the rear and dequeues from the front (FIFO), like a checkout line.", key: "cs_ds_queue_fifo" },
         { tier: 1, prompt: "Which data structure is used internally to manage active function calls and recursion?", answer: "Call Stack", distractors: ["Priority Queue", "Hash Table", "Trie"], explanation: "Each function invocation pushes a stack frame and pops it upon return.", key: "cs_ds_callstack" },
         { tier: 2, prompt: "Which traversal of a Binary Search Tree (BST) visits all values in strictly sorted ascending order?", answer: "Inorder traversal", distractors: ["Preorder traversal", "Postorder traversal", "Level-order (BFS)"], explanation: "Inorder (Left → Root → Right) visits smaller keys first, then root, then larger keys.", key: "cs_ds_bst_inorder" },
         { tier: 2, prompt: "Which data structure powers Breadth-First Search (BFS) level-by-level traversal?", answer: "Queue", distractors: ["Stack", "Bloom Filter", "Disjoint Set"], explanation: "BFS explores neighbors in order of discovery using a FIFO Queue.", key: "cs_ds_bfs_queue" },
         { tier: 3, prompt: "Which tree-like data structure is purpose-built for fast prefix autocomplete of words?", answer: "Trie (Prefix Tree)", distractors: ["Max-Heap", "Circular Buffer", "Skip List"], explanation: "A Trie stores shared character prefixes along tree edges, enabling O(L) prefix lookups.", key: "cs_ds_trie" },
         { tier: 3, prompt: "In a Binary Min-Heap, where is the smallest element ALWAYS stored?", answer: "At the root (index 0)", distractors: ["At the leftmost leaf", "At the rightmost leaf", "In the middle layer"], explanation: "Every parent in a min-heap is ≤ its children, guaranteeing the global minimum sits at the root.", key: "cs_ds_minheap_root" },
         { tier: 4, prompt: "What technique resolves hash-table collisions by storing colliding entries in a linked list at the same bucket?", answer: "Separate chaining", distractors: ["Binary partitioning", "Tree rotation", "Depth-first hashing"], explanation: "Separate chaining keeps a bucket list per hash slot; open addressing probes other slots in the array.", key: "cs_ds_chaining" },
         { tier: 4, prompt: "Which probabilistic data structure can tell you 'definitely NOT in set' or 'possibly in set' with tiny memory?", answer: "Bloom filter", distractors: ["Red-Black tree", "B+ tree", "Adjacency matrix"], explanation: "Bloom filters use k hash functions over a bit array: zero false negatives, small tunable false-positive rate.", key: "cs_ds_bloom" },
         { tier: 5, prompt: "What guarantees O(log n) height in an AVL tree after insertions and deletions?", answer: "Maintaining balance factor ∈ {-1, 0, +1} via tree rotations", distractors: ["Rebuilding the entire tree linearly", "Hashing every node value", "Sorting leaves into a linked list"], explanation: "AVL trees enforce |height(left) − height(right)| ≤ 1 at every node using LL/RR/LR/RL rotations.", key: "cs_ds_avl" },
      ];
      const eligible = dsBank.filter(
         (d) => d.tier <= tier + 1 && d.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : dsBank, rng);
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
