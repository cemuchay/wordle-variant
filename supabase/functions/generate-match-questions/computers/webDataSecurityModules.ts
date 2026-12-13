// Computer Science Pillar 3: HTTP/Networking, SQL/Databases & Security/Crypto
// - cs_http_networking
// - cs_sql_databases
// - cs_security_crypto

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 7. cs_http_networking ────────────────────────────────────
const HTTP_STATUSES: Array<{
   code: string;
   meaning: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}> = [
   { code: "200", meaning: "OK (Request succeeded)", traps: ["Created", "No Content", "Accepted"], tier: 1, note: "200 OK is the standard success status for GET/POST responses with a body." },
   { code: "201", meaning: "Created (New resource created)", traps: ["OK", "Accepted", "No Content"], tier: 2, note: "201 Created confirms a POST/PUT request successfully created a new resource." },
   { code: "204", meaning: "No Content (Success with empty body)", traps: ["Not Found", "Not Modified", "Partial Content"], tier: 3, note: "204 No Content signals success (often DELETE/PUT) with intentionally no response body." },
   { code: "301", meaning: "Moved Permanently (Permanent redirect)", traps: ["Found (Temporary)", "Not Modified", "Bad Request"], tier: 2, note: "301 instructs browsers and search engines to permanently redirect to a new URL." },
   { code: "304", meaning: "Not Modified (Use cached copy)", traps: ["Moved Permanently", "No Content", "Forbidden"], tier: 3, note: "304 saves bandwidth by telling the client its cached resource is still fresh." },
   { code: "400", meaning: "Bad Request (Malformed client syntax)", traps: ["Unauthorized", "Forbidden", "Internal Server Error"], tier: 1, note: "400 means the server couldn't understand the client's invalid request payload or syntax." },
   { code: "401", meaning: "Unauthorized (Missing or invalid authentication)", traps: ["Forbidden (Authenticated, no permission)", "Not Found", "Bad Request"], tier: 2, note: "401 means 'Who are you?' (unauthenticated); 403 means 'I know who you are, but no access!'" },
   { code: "403", meaning: "Forbidden (Authenticated, but lacking permission)", traps: ["Unauthorized (Not logged in)", "Not Found", "Method Not Allowed"], tier: 2, note: "403 refuses access even when credentials are valid (authorization failure)." },
   { code: "404", meaning: "Not Found", traps: ["Forbidden", "Gone", "Bad Gateway"], tier: 1, note: "404 indicates no resource exists at the requested URL path." },
   { code: "429", meaning: "Too Many Requests (Rate limited)", traps: ["Request Timeout", "Payload Too Large", "Service Unavailable"], tier: 3, note: "429 enforces API rate limiting (often accompanied by a `Retry-After` header)." },
   { code: "500", meaning: "Internal Server Error", traps: ["Bad Gateway", "Service Unavailable", "Bad Request"], tier: 1, note: "500 indicates an unhandled server-side crash or exception." },
   { code: "502", meaning: "Bad Gateway", traps: ["Service Unavailable", "Gateway Timeout", "Internal Server Error"], tier: 3, note: "502 means a reverse proxy/gateway received an invalid response from an upstream server." },
   { code: "503", meaning: "Service Unavailable", traps: ["Bad Gateway", "Gateway Timeout", "Not Implemented"], tier: 3, note: "503 means the server is temporarily overloaded or down for maintenance." },
];

const WELL_KNOWN_PORTS: Array<{ port: string; service: string; traps: string[]; tier: ProceduralTier }> = [
   { port: "80", service: "HTTP", traps: ["HTTPS", "SSH", "FTP"], tier: 1 },
   { port: "443", service: "HTTPS (TLS)", traps: ["HTTP", "SSH", "DNS"], tier: 1 },
   { port: "22", service: "SSH", traps: ["FTP", "SMTP", "DNS"], tier: 1 },
   { port: "53", service: "DNS", traps: ["HTTP", "DHCP", "SMTP"], tier: 2 },
   { port: "25", service: "SMTP (Email)", traps: ["SSH", "FTP", "POP3"], tier: 2 },
   { port: "5432", service: "PostgreSQL", traps: ["MySQL", "Redis", "MongoDB"], tier: 3 },
   { port: "3306", service: "MySQL", traps: ["PostgreSQL", "Redis", "MongoDB"], tier: 3 },
   { port: "6379", service: "Redis", traps: ["PostgreSQL", "MongoDB", "Elasticsearch"], tier: 4 },
];

export const csHttpNetworkingSpec: ArchetypeSpec<"cs_http_networking"> = {
   id: "cs_http_networking",
   weight: 1.0,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         const eligible = HTTP_STATUSES.filter((s) => s.tier <= tier + 1);
         const item = pick(eligible.length ? eligible : HTTP_STATUSES, rng);
         const choices = finalizeChoices(item.meaning, item.traps, rng);
         if (!choices) return null;
         return {
            prompt: `What does HTTP status code \`${item.code}\` indicate?`,
            choices,
            answer: item.meaning,
            explanation: item.note,
            conceptKey: `cs_http_status_${item.code}`,
         };
      }

      if (mode === 1) {
         const eligible = WELL_KNOWN_PORTS.filter((p) => p.tier <= tier + 1);
         const item = pick(eligible.length ? eligible : WELL_KNOWN_PORTS, rng);
         const choices = finalizeChoices(item.service, item.traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which network protocol or database uses default port \`${item.port}\`?`,
            choices,
            answer: item.service,
            explanation: `Port ${item.port} is the standard default port for ${item.service}.`,
            conceptKey: `cs_port_${item.port}`,
         };
      }

      if (mode === 2 && tier >= 3) {
         // Procedural IPv4 CIDR usable host count (2^(32-prefix) - 2)
         const prefixes = [24, 25, 26, 27, 28, 29, 30];
         const p = pick(prefixes, rng);
         const total = Math.pow(2, 32 - p);
         const usable = total - 2;
         const ans = String(usable);
         const choices = finalizeChoices(
            ans,
            [String(total), String(total - 1), String(Math.max(1, usable / 2)), String(total * 2 - 2)],
            rng,
         );
         if (!choices) return null;
         return {
            prompt: `How many USABLE host IPv4 addresses are available in a \`/${p}\` CIDR subnet?`,
            choices,
            answer: ans,
            explanation: `$32 - ${p} = ${32 - p}$ host bits → $2^{${32 - p}} - 2 = ${total} - 2 = ${usable}$ usable hosts (excluding network & broadcast).`,
            conceptKey: `cs_cidr_${p}`,
         };
      }

      const netFacts = [
         {
            prompt: "How does TCP differ fundamentally from UDP at the transport layer?",
            answer: "TCP guarantees reliable, ordered delivery via handshakes; UDP is connectionless and lower-latency",
            distractors: [
               "UDP encrypts packets automatically while TCP cannot",
               "TCP runs only over Wi-Fi while UDP requires Ethernet",
               "UDP guarantees packet order and retransmission",
            ],
            explanation: "TCP uses SYN/SYN-ACK/ACK, sequence numbers, and ACKs; UDP skips overhead for real-time voice/video/gaming.",
            key: "cs_net_tcp_vs_udp",
         },
         {
            prompt: "What is the primary job of DNS (Domain Name System)?",
            answer: "Translating human-readable domain names into IP addresses",
            distractors: [
               "Encrypting credit card numbers in browsers",
               "Compressing JPEG images over HTTP",
               "Routing local MAC frames inside an Ethernet switch",
            ],
            explanation: "DNS acts as the internet's phonebook, resolving names like `example.com` into IPv4/IPv6 addresses.",
            key: "cs_net_dns",
         },
         {
            prompt: "Which HTTP method is defined as BOTH 'safe' (read-only) and 'idempotent'?",
            answer: "GET",
            distractors: ["POST", "PATCH", "CONNECT"],
            explanation: "GET reads without mutating server state (safe & idempotent); POST is neither safe nor idempotent.",
            key: "cs_http_get_idempotent",
         },
         {
            prompt: "Which OSI model layer handles logical IP addressing and packet routing across networks?",
            answer: "Layer 3 — Network Layer",
            distractors: ["Layer 2 — Data Link Layer", "Layer 4 — Transport Layer", "Layer 7 — Application Layer"],
            explanation: "Layer 2 handles MAC addresses/frames; Layer 3 handles IP routing; Layer 4 handles TCP/UDP ports.",
            key: "cs_osi_layer3",
         },
      ];
      const item = pick(netFacts, rng);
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

// ── 8. cs_sql_databases ──────────────────────────────────────
export const csSqlDatabasesSpec: ArchetypeSpec<"cs_sql_databases"> = {
   id: "cs_sql_databases",
   weight: 0.95,
   generate(tier, rng) {
      const sqlBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "Which SQL clause filters groups AFTER `GROUP BY` aggregation (e.g., `COUNT(*) > 5`)?",
            answer: "HAVING",
            distractors: ["WHERE", "ORDER BY", "DISTINCT"],
            explanation: "`WHERE` filters individual rows BEFORE grouping; `HAVING` filters aggregated groups AFTER `GROUP BY`.",
            key: "cs_sql_having_vs_where",
         },
         {
            tier: 1,
            prompt: "Which SQL keyword removes duplicate rows from a `SELECT` query result?",
            answer: "DISTINCT",
            distractors: ["UNIQUE", "GROUP", "FILTER"],
            explanation: "`SELECT DISTINCT col FROM tbl` collapses identical output rows into unique values.",
            key: "cs_sql_distinct",
         },
         {
            tier: 2,
            prompt: "What does a `LEFT JOIN` between table `A` and table `B` return?",
            answer: "All rows from A, plus matching rows from B (or NULL when no match exists)",
            distractors: [
               "Only rows that exist in BOTH A and B",
               "Only rows from A that have NO match in B",
               "The Cartesian product of every row in A and B",
            ],
            explanation: "LEFT OUTER JOIN preserves every row from the left table, filling unmatched right columns with NULL.",
            key: "cs_sql_left_join",
         },
         {
            tier: 2,
            prompt: "In SQL, how does `COUNT(*)` differ from `COUNT(email)`?",
            answer: "`COUNT(*)` counts all rows including NULLs; `COUNT(email)` skips rows where `email` is NULL",
            distractors: [
               "`COUNT(*)` skips NULL rows; `COUNT(email)` counts them",
               "`COUNT(email)` counts only unique emails automatically",
               "They always return identical results",
            ],
            explanation: "`COUNT(column)` ignores NULL values in that column, whereas `COUNT(*)` counts every matched row.",
            key: "cs_sql_count_null",
         },
         {
            tier: 2,
            prompt: "In database transactions, what does the 'A' in ACID stand for?",
            answer: "Atomicity (all operations succeed together or roll back completely)",
            distractors: ["Availability", "Asynchrony", "Authentication"],
            explanation: "ACID = Atomicity, Consistency, Isolation, Durability.",
            key: "cs_sql_acid_a",
         },
         {
            tier: 3,
            prompt: "In SQL, what does the expression `NULL = NULL` evaluate to?",
            answer: "UNKNOWN (falsy in WHERE clauses — use `IS NULL`)",
            distractors: ["TRUE", "FALSE (so `NULL != NULL` is TRUE)", "0"],
            explanation: "SQL uses three-valued logic: comparing anything to NULL with `=` yields UNKNOWN; always use `IS NULL`.",
            key: "cs_sql_null_eq",
         },
         {
            tier: 3,
            prompt: "What is the primary data structure behind standard relational database indexes (e.g., PostgreSQL / MySQL)?",
            answer: "B-Tree (or B+ Tree)",
            distractors: ["Linked List", "Stack", "Adjacency Matrix"],
            explanation: "Balanced B-Trees minimize disk I/O and support both O(log n) point lookups and fast range scans (`BETWEEN`, `<`, `>`).",
            key: "cs_sql_btree",
         },
         {
            tier: 4,
            prompt: "In SQL query execution order, which clause runs FIRST conceptually?",
            answer: "FROM (and JOINs)",
            distractors: ["SELECT", "ORDER BY", "HAVING"],
            explanation: "Logical SQL execution order: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT.",
            key: "cs_sql_exec_order",
         },
         {
            tier: 4,
            prompt: "What is a 'composite index' on `(user_id, created_at)` most effective for?",
            answer: "Queries filtering by `user_id` alone OR by both `user_id` and `created_at`",
            distractors: [
               "Queries filtering ONLY by `created_at`",
               "Eliminating the need for primary keys",
               "Speeding up `INSERT` writes by 10×",
            ],
            explanation: "B-Tree composite indexes follow the leftmost-prefix rule: `(user_id)` and `(user_id, created_at)` use it efficiently.",
            key: "cs_sql_composite_idx",
         },
         {
            tier: 5,
            prompt: "In the CAP Theorem for distributed databases, when a network Partition (P) occurs, a system must choose between:",
            answer: "Consistency (C) and Availability (A)",
            distractors: [
               "Caching and Authentication",
               "Concurrency and Atomicity",
               "Compression and Latency",
            ],
            explanation: "During a network split (P), nodes must either reject writes to stay consistent (CP) or stay available with potentially stale reads (AP).",
            key: "cs_db_cap_theorem",
         },
      ];
      const eligible = sqlBank.filter(
         (s) => s.tier <= tier + 1 && s.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : sqlBank, rng);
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

// ── 9. cs_security_crypto ────────────────────────────────────
export const csSecurityCryptoSpec: ArchetypeSpec<"cs_security_crypto"> = {
   id: "cs_security_crypto",
   weight: 0.9,
   generate(tier, rng) {
      const secBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "Which vulnerability lets an attacker run arbitrary SQL commands via unsanitized user input?",
            answer: "SQL Injection (SQLi)",
            distractors: ["Cross-Site Scripting (XSS)", "DDoS", "Man-in-the-Middle"],
            explanation: "Parameterized queries (prepared statements) separate code from data, preventing SQL Injection.",
            key: "cs_sec_sqli",
         },
         {
            tier: 1,
            prompt: "Why is `Base64` NOT a form of encryption?",
            answer: "It is a reversible public encoding with no secret key",
            distractors: [
               "It only works on numbers",
               "It permanently destroys the original bytes",
               "It requires a 256-bit RSA key",
            ],
            explanation: "Anyone can decode Base64 instantly without a key — it only encodes binary data into safe ASCII text.",
            key: "cs_sec_base64_trap",
         },
         {
            tier: 2,
            prompt: "How does a cryptographic hash function like `SHA-256` differ from encryption like `AES-256`?",
            answer: "Hashing is one-way (irreversible); encryption is two-way using a key",
            distractors: [
               "AES-256 cannot be decrypted",
               "SHA-256 uses a public/private key pair to decrypt data",
               "Hashing makes files smaller like ZIP compression",
            ],
            explanation: "Cryptographic hashes map any input to a fixed digest irreversibly; symmetric AES encrypts and decrypts with a shared key.",
            key: "cs_sec_hash_vs_enc",
         },
         {
            tier: 2,
            prompt: "Why should passwords be combined with a unique random 'salt' before hashing?",
            answer: "To defeat precomputed rainbow tables and ensure identical passwords produce different hashes",
            distractors: [
               "To make password verification 100× faster",
               "So administrators can decrypt users' passwords",
               "To shorten database strings",
            ],
            explanation: "Salting forces attackers to brute-force every single password hash individually rather than looking up shared hashes.",
            key: "cs_sec_salt",
         },
         {
            tier: 2,
            prompt: "Which attack injects malicious JavaScript into a web page viewed by other users' browsers?",
            answer: "Cross-Site Scripting (XSS)",
            distractors: ["SQL Injection", "DNS Spoofing", "Buffer Overflow"],
            explanation: "XSS executes attacker-controlled JS in victims' browsers; escaping HTML output and CSP headers defend against it.",
            key: "cs_sec_xss",
         },
         {
            tier: 3,
            prompt: "In asymmetric (public-key) cryptography like RSA, to send a SECRET message only Alice can read, you encrypt with:",
            answer: "Alice's PUBLIC key",
            distractors: [
               "Alice's PRIVATE key",
               "Your own public key",
               "A SHA-256 salt",
            ],
            explanation: "Encrypt with the recipient's public key so ONLY their private key can decrypt it (signing uses the reverse!).",
            key: "cs_sec_rsa_pubkey",
         },
         {
            tier: 3,
            prompt: "Which security attack tricks an authenticated user's browser into silently sending unwanted requests using their cookies?",
            answer: "CSRF (Cross-Site Request Forgery)",
            distractors: ["XSS", "SQL Injection", "Phishing"],
            explanation: "CSRF exploits automatic cookie submission; `SameSite` cookies and anti-CSRF tokens block it.",
            key: "cs_sec_csrf",
         },
         {
            tier: 4,
            prompt: "Why does HTTPS/TLS use asymmetric cryptography during the handshake and symmetric AES for the actual data stream?",
            answer: "Asymmetric crypto safely exchanges a session key; symmetric AES is vastly faster for bulk traffic",
            distractors: [
               "AES cannot encrypt text strings",
               "RSA only works on port 80",
               "Browsers lack CPU support for RSA",
            ],
            explanation: "Hybrid cryptography combines public-key key exchange (ECDHE/RSA) with blazing-fast symmetric AES-GCM.",
            key: "cs_sec_tls_hybrid",
         },
         {
            tier: 4,
            prompt: "Can a standard signed JWT's payload (the middle Base64URL segment) be read by the client browser?",
            answer: "Yes — signing proves integrity, NOT confidentiality (payload is Base64-encoded)",
            distractors: [
               "No — JWT payloads are always AES-256 encrypted",
               "Only if the client possesses the server's HMAC secret",
               "Only on HTTPS connections",
            ],
            explanation: "Never put secrets inside a JWS JWT payload: anyone can Base64-decode it; the signature only stops tampering!",
            key: "cs_sec_jwt_readable",
         },
         {
            tier: 5,
            prompt: "Why are `Argon2id` and `bcrypt` preferred over plain `SHA-256` for storing user passwords?",
            answer: "They are intentionally slow and memory-hard, throttling GPU brute-force attacks",
            distractors: [
               "SHA-256 is completely reversible",
               "bcrypt produces shorter 4-byte hashes",
               "SHA-256 cannot hash special characters",
            ],
            explanation: "SHA-256 is designed for blazing speed (billions/sec on GPUs); Argon2id/bcrypt add tunable work factor & memory cost.",
            key: "cs_sec_argon2_bcrypt",
         },
      ];
      const eligible = secBank.filter(
         (s) => s.tier <= tier + 1 && s.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : secBank, rng);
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
