-- ============================================================================
-- 158_upgrade_computer_science.sql
-- Wave 3 QuizUp Upgrade — Computer Science (`computers`):
--   1. Upgrade `computers` ("Computer Science") in `public.topics` with
--      procedural_weight = 1.0, weave = 0.15, sharp Terminal/Code SVG.
--   2. Purge dated OpenTDB `source='opentdb'` rows from `computers` and
--      remove `'computers'` from `upsert_curated_otdb_questions`.
--   3. Seed 50 unique tiered Computer Science showcase questions (10/tier,
--      T1-T5) with explicit `question_type` tags.
-- ============================================================================

INSERT INTO public.topics (
    slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
    emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES (
    'computers',
    'Computer Science',
    1.0,
    0.15,
    '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
    '💻',
    'from-sky-950/40 via-blue-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(14,165,233,0.18)]',
    'border-sky-500/50 text-sky-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    'Trace live code snippets, ace Big-O complexity, binary/hex, bitwise logic, HTTP, SQL, security, Git, regex, OS internals, and CS theory under a 10-second clock.',
    true,
    false,
    false
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    procedural_weight = EXCLUDED.procedural_weight,
    handcrafted_weave_probability = EXCLUDED.handcrafted_weave_probability,
    emoji = EXCLUDED.emoji,
    gradient = EXCLUDED.gradient,
    glow = EXCLUDED.glow,
    border = EXCLUDED.border,
    svg = EXCLUDED.svg,
    description = EXCLUDED.description,
    is_active = true,
    is_suspended = false;

-- Remove dated OpenTDB trivia rows from computers
DELETE FROM public.wordup_handcrafted_questions
WHERE category = 'computers'
  AND source = 'opentdb';

-- Seed 50 unique tiered Computer Science showcase questions (10 per tier, T1-T5)
INSERT INTO public.wordup_handcrafted_questions
    (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- ── COMPUTER SCIENCE TIER 1 (10 items) ──────────────────────────────────────
('computers', 'What does HTTP stand for in web addresses?', ARRAY['HyperText Transfer Protocol', 'High Transmission Text Process', 'Host Terminal Transfer Path', 'Hyperlink Transport Packet'], 'HyperText Transfer Protocol', 'HTTP is the foundational application-layer protocol powering web requests and responses.', 1, 'cs_http_networking'),
('computers', 'In binary (base 2), what decimal number does `1010₂` represent?', ARRAY['10', '8', '12', '6'], '10', '8 + 0 + 2 + 0 = 10 in decimal.', 1, 'cs_number_systems'),
('computers', 'Which HTML tag creates a clickable hyperlink to another page?', ARRAY['<a>', '<link>', '<href>', '<url>'], '<a>', 'The anchor tag `<a href="...">` creates clickable hyperlinks; `<link>` loads external resources like CSS.', 1, 'cs_http_networking'),
('computers', 'What does CPU stand for?', ARRAY['Central Processing Unit', 'Core Program Utility', 'Computer Power Unit', 'Control Partition Unit'], 'Central Processing Unit', 'The CPU fetches, decodes, and executes machine instructions.', 1, 'cs_hardware_os'),
('computers', 'Which data structure behaves like a stack of dinner plates — Last In, First Out (LIFO)?', ARRAY['Stack', 'Queue', 'Array', 'Graph'], 'Stack', 'A Stack pushes and pops items strictly from its top (LIFO).', 1, 'cs_data_structures'),
('computers', 'In Git, which command creates a local copy of an existing remote repository?', ARRAY['git clone', 'git fork', 'git copy', 'git branch'], 'git clone', '`git clone <url>` downloads a repository along with its full commit history.', 1, 'cs_git_devops'),
('computers', 'What does SQL stand for?', ARRAY['Structured Query Language', 'Standard Queue Logic', 'System Query Link', 'Sequential Quick Loader'], 'Structured Query Language', 'SQL is the standard language for querying and managing relational databases.', 1, 'cs_sql_databases'),
('computers', 'Which HTTP status code famously means "Page / Resource Not Found"?', ARRAY['404', '200', '500', '302'], '404', '4xx codes denote client errors; 404 specifically means the requested URL does not exist.', 1, 'cs_http_networking'),
('computers', 'In JavaScript and Python, what is the index of the FIRST element of an array/list?', ARRAY['0', '1', '-1', 'null'], '0', 'Zero-based indexing means `arr[0]` accesses the first element and `arr[length - 1]` the last.', 1, 'cs_code_trace'),
('computers', 'What is a "boolean" value in programming?', ARRAY['A binary truth value: true or false', 'A floating-point decimal', 'A single ASCII character', 'An infinite loop'], 'A binary truth value: true or false', 'Named after mathematician George Boole, booleans represent logical truth (`true`/`false`).', 1, 'cs_bitwise_logic'),

-- ── COMPUTER SCIENCE TIER 2 (10 items) ──────────────────────────────────────
('computers', 'What is the worst-case time complexity of searching a sorted array with Binary Search?', ARRAY['O(log n)', 'O(n)', 'O(1)', 'O(n log n)'], 'O(log n)', 'Each comparison discards half of the remaining array, taking at most log₂(n) steps.', 2, 'cs_big_o'),
('computers', 'Which programming language was created in 10 days by Brendan Eich at Netscape in 1995?', ARRAY['JavaScript', 'Python', 'Java', 'Ruby'], 'JavaScript', 'Originally named Mocha, then LiveScript, JavaScript became the native language of web browsers.', 2, 'cs_theory_history'),
('computers', 'What does the acronym DNS stand for on the internet?', ARRAY['Domain Name System', 'Digital Network Security', 'Data Node Service', 'Dynamic Naming Server'], 'Domain Name System', 'DNS translates human-friendly domain names like `openai.com` into numeric IP addresses.', 2, 'cs_http_networking'),
('computers', 'In hexadecimal (base 16), what decimal number does `0xFF` equal?', ARRAY['255', '256', '128', '199'], '255', '15×16 + 15 = 255 — the maximum value of a single unsigned 8-bit byte.', 2, 'cs_number_systems'),
('computers', 'Which SQL keyword combines rows from two tables ONLY when both tables have a matching key?', ARRAY['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'UNION ALL'], 'INNER JOIN', 'INNER JOIN returns only rows satisfying the ON condition in both tables.', 2, 'cs_sql_databases'),
('computers', 'What is the difference between `==` and `===` in JavaScript?', ARRAY['`===` checks value AND type strictly without type coercion', '`==` is faster and strictly checks types', '`===` only works on numbers', 'There is no difference'], '`===` checks value AND type strictly without type coercion', '`5 == "5"` is true due to coercion, while `5 === "5"` is false because number !== string.', 2, 'cs_code_trace'),
('computers', 'Which network protocol adds TLS encryption to standard HTTP web traffic on port 443?', ARRAY['HTTPS', 'FTP', 'Telnet', 'ICMP'], 'HTTPS', 'HTTPS wraps HTTP over TLS (Transport Layer Security), authenticating the server and encrypting traffic.', 2, 'cs_security_crypto'),
('computers', 'In Big-O notation, which growth rate scales FASTER (worse) as `n` gets very large?', ARRAY['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'], 'O(n²)', 'Growth hierarchy: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ).', 2, 'cs_big_o'),
('computers', 'What does API stand for in software engineering?', ARRAY['Application Programming Interface', 'Automated Protocol Index', 'Advanced Processor Integration', 'Active Packet Inspector'], 'Application Programming Interface', 'An API defines the contracts and endpoints allowing two software systems to talk cleanly.', 2, 'cs_http_networking'),
('computers', 'In Unix/Linux, what does the command `chmod 755 script.sh` grant?', ARRAY['Owner rwx; Group and Others r-x', 'Everyone full read/write/execute', 'Owner read-only; Group write-only', 'Deletes the file safely'], 'Owner rwx; Group and Others r-x', '7 = 4+2+1 (rwx) for owner; 5 = 4+0+1 (r-x) for group and world.', 2, 'cs_hardware_os'),

-- ── COMPUTER SCIENCE TIER 3 (10 items) ──────────────────────────────────────
('computers', 'What is the key difference between HTTP status codes `401 Unauthorized` and `403 Forbidden`?', ARRAY['401 means unauthenticated (missing/invalid login); 403 means authenticated without permission', '403 means not logged in; 401 means banned IP', '401 is a server crash; 403 is a redirect', 'They are interchangeable aliases'], '401 means unauthenticated (missing/invalid login); 403 means authenticated without permission', '401 asks you to authenticate; 403 tells an already-identified user they lack authorization.', 3, 'cs_http_networking'),
('computers', 'Which sorting algorithm guarantees O(n log n) worst-case time AND is naturally stable?', ARRAY['Merge Sort', 'Quicksort', 'Heap Sort', 'Selection Sort'], 'Merge Sort', 'Merge Sort is guaranteed O(n log n) and preserves equal-key order; Quicksort degrades to O(n²) worst-case.', 3, 'cs_big_o'),
('computers', 'Why does `0.1 + 0.2 === 0.3` evaluate to `false` in JavaScript, Python, and C?', ARRAY['0.1 and 0.2 are repeating fractions in IEEE 754 binary floating-point', 'JavaScript rounds decimals to integers', 'CPUs cannot add numbers smaller than 1', 'The `+` operator concatenates floats'], '0.1 and 0.2 are repeating fractions in IEEE 754 binary floating-point', 'Just as 1/3 repeats in base 10, 1/10 repeats infinitely in base 2, giving `0.30000000000000004`.', 3, 'cs_code_trace'),
('computers', 'Which design pattern ensures a class has only ONE global instance with a single access point?', ARRAY['Singleton', 'Observer', 'Factory Method', 'Decorator'], 'Singleton', 'Singleton restricts instantiation to a single shared object (commonly used for config or logger pools).', 3, 'cs_theory_history'),
('computers', 'In SQL, why can''t you write `WHERE COUNT(*) > 3`?', ARRAY['`WHERE` filters rows BEFORE `GROUP BY` aggregation; use `HAVING COUNT(*) > 3` instead', '`COUNT(*)` is not a valid SQL function', 'SQL forbids `>` on numbers', '`WHERE` only works on primary keys'], '`WHERE` filters rows BEFORE `GROUP BY` aggregation; use `HAVING COUNT(*) > 3` instead', 'Aggregate functions only exist after grouping, which is evaluated in the `HAVING` phase.', 3, 'cs_sql_databases'),
('computers', 'What is the maximum number of nodes in a binary tree of height `h` (root at height 0)?', ARRAY['$2^{h+1} - 1$', '$2^h$', '$h^2$', '$2h + 1$'], '$2^{h+1} - 1$', 'Summing levels $1 + 2 + 4 + \dots + 2^h$ yields $2^{h+1} - 1$ nodes.', 3, 'cs_data_structures'),
('computers', 'Which algorithm finds the shortest path from a source node in a graph with NON-NEGATIVE edge weights?', ARRAY['Dijkstra''s algorithm', 'Prim''s algorithm', 'Kruskal''s algorithm', 'Bubble Sort'], 'Dijkstra''s algorithm', 'Dijkstra greedily relaxes the closest unvisited node using a min-priority queue (negative weights need Bellman-Ford).', 3, 'cs_big_o'),
('computers', 'What does CORS (Cross-Origin Resource Sharing) control in modern web browsers?', ARRAY['Whether scripts from one origin may read HTTP responses from a different origin', 'How fast CSS animations render', 'How routers assign IPv4 addresses', 'Whether TLS certificates are valid'], 'Whether scripts from one origin may read HTTP responses from a different origin', 'CORS headers like `Access-Control-Allow-Origin` selectively relax the browser''s Same-Origin Policy.', 3, 'cs_security_crypto'),
('computers', 'In Git, what does `git revert <commit>` do compared to `git reset --hard`?', ARRAY['Creates a brand-new commit that undoes the target commit safely without rewriting history', 'Permanently wipes commit history back to that commit', 'Deletes the remote repository', 'Moves changes into `git stash`'], 'Creates a brand-new commit that undoes the target commit safely without rewriting history', '`git revert` is safe on shared main branches because it appends an inverse commit rather than erasing history.', 3, 'cs_git_devops'),
('computers', 'In a regular expression, what does the `\b` token match?', ARRAY['A zero-width word boundary (between word and non-word characters)', 'A literal backspace character', 'A blank line only', 'Any binary digit (0 or 1)'], 'A zero-width word boundary (between word and non-word characters)', '`\bcat\b` matches "cat" as a standalone word without matching "catalog".', 3, 'cs_regex_strings'),

-- ── COMPUTER SCIENCE TIER 4 (10 items) ──────────────────────────────────────
('computers', 'What is the amortized time complexity of appending (`push`) to a dynamic array that doubles capacity when full?', ARRAY['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], 'O(1)', 'Doubling resizes happen rarely ($1 + 2 + 4 + \dots + n < 2n$ total copies), averaging O(1) per push.', 4, 'cs_big_o'),
('computers', 'In database indexing, what is a "covering index" (index-only scan)?', ARRAY['An index containing ALL columns needed by a query so the DB never touches the main table heap', 'An index that encrypts every table row', 'A foreign key spanning three databases', 'An index automatically deleted after 1 hour'], 'An index containing ALL columns needed by a query so the DB never touches the main table heap', 'Reading everything directly from the index B-Tree eliminates expensive random heap page fetches.', 4, 'cs_sql_databases'),
('computers', 'In CPU architecture, what is "branch prediction"?', ARRAY['Speculatively guessing which side of an `if` branch will run to keep the instruction pipeline full', 'Compiling Git branches in parallel', 'Routing IP packets across two NICs', 'Predicting RAM temperature spikes'], 'Speculatively guessing which side of an `if` branch will run to keep the instruction pipeline full', 'Modern pipelines stay busy by guessing branch outcomes; a misprediction flushes the pipeline (~15-cycle penalty).', 4, 'cs_hardware_os'),
('computers', 'Why does the comparison-based sorting lower bound prove no general comparison sort beats O(n log n)?', ARRAY['A binary decision tree distinguishing $n!$ permutations must have height $\ge \log_2(n!) = \Omega(n \log n)$', 'CPUs only have $\log n$ registers', 'Arrays cannot exceed $2^{32}$ elements', 'Hash collisions cap sorting speed'], 'A binary decision tree distinguishing $n!$ permutations must have height $\ge \log_2(n!) = \Omega(n \log n)$', 'By Stirling''s approximation, $\log_2(n!) \approx n \log_2 n$, bounding every comparison-only sort.', 4, 'cs_big_o'),
('computers', 'What does "idempotency" mean for a REST API endpoint like `PUT /orders/42` or `DELETE /items/7`?', ARRAY['Calling it multiple times produces the same server state as calling it once', 'It always executes in under 1 millisecond', 'It never requires authentication', 'It caches responses forever in localStorage'], 'Calling it multiple times produces the same server state as calling it once', 'Idempotent operations let clients safely retry timed-out network requests without duplicate side effects.', 4, 'cs_http_networking'),
('computers', 'Which concurrency bug occurs when two threads read-modify-write shared state without synchronization, producing timing-dependent results?', ARRAY['Race condition', 'Memory fragmentation', 'Stack overflow', 'Dead code'], 'Race condition', 'Mutexes, atomic CAS instructions, or immutable message passing prevent data races.', 4, 'cs_hardware_os'),
('computers', 'In cryptography, what property is guaranteed by "Perfect Forward Secrecy" (PFS) in TLS 1.3?', ARRAY['Compromising a server''s long-term private key CANNOT decrypt past recorded sessions', 'Encrypted payloads take zero CPU cycles', 'Certificates never expire', 'Passwords are stored in plaintext safely'], 'Compromising a server''s long-term private key CANNOT decrypt past recorded sessions', 'Ephemeral Diffie-Hellman (ECDHE) creates throwaway per-session keys that vanish once the session ends.', 4, 'cs_security_crypto'),
('computers', 'What does the Master Theorem solve in algorithm analysis?', ARRAY['Asymptotic bounds for divide-and-conquer recurrences like $T(n) = aT(n/b) + f(n)$', 'Shortest paths in negative-weight graphs', 'Optimal SQL join ordering', 'Public-key RSA prime factorization'], 'Asymptotic bounds for divide-and-conquer recurrences like $T(n) = aT(n/b) + f(n)$', 'Comparing $n^{\log_b a}$ against $f(n)$ immediately gives tight Θ bounds for Merge Sort, Strassen, and Karatsuba.', 4, 'cs_big_o'),
('computers', 'What problem does MVCC (Multi-Version Concurrency Control) solve in PostgreSQL?', ARRAY['Readers never block writers and writers never block readers using snapshot row versions', 'Compressing JSON columns to 1 byte', 'Replicating data across UDP sockets', 'Preventing SQL syntax errors at compile time'], 'Readers never block writers and writers never block readers using snapshot row versions', 'Each transaction reads a consistent historical snapshot of tuples without taking read locks against writers.', 4, 'cs_sql_databases'),
('computers', 'In JavaScript''s event loop, which queue executes FIRST right after the current call stack clears?', ARRAY['Microtask queue (Promise `.then` / `queueMicrotask`)', 'Macrotask / Timer queue (`setTimeout`)', 'Animation frame queue (`requestAnimationFrame`)', 'Network socket I/O queue'], 'Microtask queue (Promise `.then` / `queueMicrotask`)', 'The JS engine drains ALL queued microtasks before picking the next macrotask (`setTimeout`) or repainting.', 4, 'cs_code_trace'),

-- ── COMPUTER SCIENCE TIER 5 (10 items) ──────────────────────────────────────
('computers', 'What famous distributed-systems result did Fischer, Lynch, and Paterson (FLP, 1985) prove?', ARRAY['No deterministic consensus protocol guarantees termination in an asynchronous network if even 1 node can crash', 'Every distributed system can achieve 100% consistency and availability simultaneously', 'TCP guarantees zero packet loss over wireless links', 'Raft requires only 2 nodes to tolerate 1 crash'], 'No deterministic consensus protocol guarantees termination in an asynchronous network if even 1 node can crash', 'The FLP impossibility theorem explains why Raft and Paxos rely on randomized timeouts to bypass pure asynchrony.', 5, 'cs_theory_history'),
('computers', 'According to Amdahl''s Law, if 20% of a program is strictly sequential, what is the MAXIMUM theoretical speedup even with infinite CPU cores?', ARRAY['5×', '20×', 'Infinite', '4×'], '5×', 'Max speedup $= 1 / s = 1 / 0.20 = 5\times$ — the serial bottleneck strictly caps parallel gains.', 5, 'cs_hardware_os'),
('computers', 'In Raft consensus, what is the MINIMUM cluster size required to tolerate 1 arbitrary crash failure while maintaining quorum?', ARRAY['3 nodes (quorum = 2)', '2 nodes', '4 nodes', '5 nodes'], '3 nodes (quorum = 2)', 'Tolerating $f$ crash faults requires $2f + 1$ nodes: for $f = 1$, $2(1) + 1 = 3$ nodes.', 5, 'cs_theory_history'),
('computers', 'What is the worst-case time complexity of finding an element in a Red-Black Tree with $n$ nodes?', ARRAY['O(log n)', 'O(n)', 'O(1)', 'O(sqrt(n))'], 'O(log n)', 'Red-Black color invariants strictly bound tree height to $\le 2\log_2(n + 1)$, guaranteeing O(log n) search.', 5, 'cs_data_structures'),
('computers', 'Which theorem in computability states that ANY non-trivial semantic property of a Turing machine''s language is undecidable?', ARRAY['Rice''s Theorem', 'Bayes'' Theorem', 'Cook–Levin Theorem', 'Shannon–Hartley Theorem'], 'Rice''s Theorem', 'Rice''s Theorem generalizes the Halting Problem: no universal static analyzer can decide arbitrary runtime behavior.', 5, 'cs_theory_history'),
('computers', 'What makes a "zero-knowledge proof" (ZKP) remarkable in modern cryptography?', ARRAY['A prover convinces a verifier a statement is true WITHOUT revealing any secret witness information', 'It encrypts files using zero CPU memory', 'It removes all network latency over TCP', 'It proves a hash function has zero collisions'], 'A prover convinces a verifier a statement is true WITHOUT revealing any secret witness information', 'ZKPs satisfy completeness, soundness, and zero-knowledge — powering privacy protocols and zk-rollups.', 5, 'cs_security_crypto'),
('computers', 'What is "false sharing" in multi-core CPU performance engineering?', ARRAY['Two threads modify independent variables that happen to live on the SAME 64-byte CPU cache line, causing cache-coherency ping-pong', 'Two servers accidentally sharing an IP address', 'A memory leak inside a garbage collector', 'Reading uninitialized stack pointers'], 'Two threads modify independent variables that happen to live on the SAME 64-byte CPU cache line, causing cache-coherency ping-pong', 'Cache coherency (MESI) invalidates the whole 64B cache line on each write; padding variables to separate lines fixes it.', 5, 'cs_hardware_os'),
('computers', 'In relational database isolation levels, which anomaly can STILL occur under `REPEATABLE READ` (ANSI SQL standard) unless prevented by gap/predicate locks?', ARRAY['Phantom reads (new matching rows inserted by another transaction)', 'Dirty reads (reading uncommitted writes)', 'Lost syntax errors', 'Primary key inversion'], 'Phantom reads (new matching rows inserted by another transaction)', 'ANSI `REPEATABLE READ` stops dirty and non-repeatable reads, while `SERIALIZABLE` eliminates phantom reads too.', 5, 'cs_sql_databases'),
('computers', 'What did the Cook–Levin Theorem (1971) establish as the FIRST proven NP-Complete problem?', ARRAY['Boolean Satisfiability (SAT)', 'Traveling Salesperson (TSP)', 'Graph Coloring', 'Integer Factorization'], 'Boolean Satisfiability (SAT)', 'Stephen Cook and Leonid Levin proved every problem in NP reduces in polynomial time to SAT.', 5, 'cs_theory_history'),
('computers', 'In LSM-Tree storage engines (like RocksDB / Cassandra), why are random writes dramatically faster than in B-Trees?', ARRAY['Writes append sequentially to an in-memory memtable + write-ahead log and flush in sorted batches (SSTables)', 'They disable durability completely', 'They store all data inside CPU registers', 'They skip indexing keys altogether'], 'Writes append sequentially to an in-memory memtable + write-ahead log and flush in sorted batches (SSTables)', 'Converting random disk writes into sequential appends maximizes disk throughput at the cost of background compaction.', 5, 'cs_sql_databases')
ON CONFLICT (prompt) DO UPDATE SET
    category = EXCLUDED.category,
    choices = EXCLUDED.choices,
    answer = EXCLUDED.answer,
    explanation = EXCLUDED.explanation,
    difficulty = EXCLUDED.difficulty,
    question_type = EXCLUDED.question_type;

-- Remove 'computers' from OpenTDB auto-curation allowlist
CREATE OR REPLACE FUNCTION public.upsert_curated_otdb_questions(
  p_category TEXT,
  p_questions JSONB,
  p_ttl_days INT DEFAULT 30
)
RETURNS JSONB AS $$
DECLARE
  v_allowed TEXT[] := ARRAY[
    'sports', 'geography', 'history', 'general_knowledge',
    'television', 'video_games', 'movies', 'music', 'animals', 'biology'
  ];
  v_ttl INT := LEAST(GREATEST(COALESCE(p_ttl_days, 30), 1), 90);
  v_item JSONB;
  v_prompt TEXT;
  v_answer TEXT;
  v_choices TEXT[];
  v_diff INT;
  v_inserted INT := 0;
  v_count INT := 0;
BEGIN
  IF p_category IS NULL OR NOT (p_category = ANY (v_allowed)) THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'category_not_allowed');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.topics t
    WHERE t.slug = p_category AND (t.is_active = false OR t.is_suspended = true)
  ) THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'topic_inactive');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.wordup_handcrafted_questions
    WHERE source = 'opentdb'
      AND category = p_category
      AND created_at > NOW() - INTERVAL '6 hours'
  ) THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'cooldown');
  END IF;

  IF p_questions IS NULL OR jsonb_typeof(p_questions) <> 'array' THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'invalid_payload');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_questions) LOOP
    v_count := v_count + 1;
    EXIT WHEN v_count > 30;

    v_prompt := btrim(COALESCE(v_item->>'prompt', ''));
    v_answer := btrim(COALESCE(v_item->>'answer', ''));
    IF length(v_prompt) < 8 OR length(v_prompt) > 400 OR v_answer = '' OR length(v_answer) > 200 THEN
      CONTINUE;
    END IF;
    IF jsonb_typeof(v_item->'choices') <> 'array' THEN
      CONTINUE;
    END IF;

    SELECT array_agg(DISTINCT btrim(c))
      INTO v_choices
      FROM jsonb_array_elements_text(v_item->'choices') AS c
      WHERE btrim(c) <> '' AND length(btrim(c)) <= 200;

    IF v_choices IS NULL
       OR array_length(v_choices, 1) < 2
       OR array_length(v_choices, 1) > 4
       OR NOT (v_answer = ANY (v_choices)) THEN
      CONTINUE;
    END IF;

    v_diff := CASE lower(COALESCE(v_item->>'difficulty', 'medium'))
      WHEN 'easy' THEN 1
      WHEN 'hard' THEN 5
      ELSE 3
    END;

    INSERT INTO public.wordup_handcrafted_questions
      (category, prompt, choices, answer, explanation, difficulty, source, expires_at)
    VALUES
      (p_category, v_prompt, v_choices, v_answer,
       format('The correct answer is "%s".', v_answer),
       v_diff, 'opentdb', NOW() + make_interval(days => v_ttl))
    ON CONFLICT (prompt) DO UPDATE
      SET expires_at = EXCLUDED.expires_at
      WHERE public.wordup_handcrafted_questions.source = 'opentdb';

    v_inserted := v_inserted + 1;
  END LOOP;

  RETURN jsonb_build_object('inserted', v_inserted, 'skipped', false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.upsert_curated_otdb_questions(TEXT, JSONB, INT) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';
