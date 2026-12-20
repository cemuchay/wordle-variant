// Computer Science Pillar 3: HTTP/Networking, SQL/Databases & Security/Crypto
// Rebalanced with concise mobile-scannable choices (<= 52 chars) & clean tier gates.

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
   { code: "200", meaning: "OK (Request succeeded)", traps: ["Created", "No Content", "Accepted"], tier: 1, note: "200 OK is the standard success response for web requests." },
   { code: "400", meaning: "Bad Request", traps: ["Unauthorized", "Forbidden", "Server Error"], tier: 1, note: "400 means the client sent malformed syntax or invalid input." },
   { code: "404", meaning: "Not Found", traps: ["Forbidden", "Gone", "Bad Gateway"], tier: 1, note: "404 means no resource exists at the requested URL." },
   { code: "500", meaning: "Internal Server Error", traps: ["Bad Gateway", "Service Unavailable", "Bad Request"], tier: 1, note: "500 signals an unhandled server-side crash or bug." },
   { code: "201", meaning: "Created", traps: ["OK", "Accepted", "No Content"], tier: 2, note: "201 confirms a POST/PUT request created a new resource." },
   { code: "301", meaning: "Moved Permanently", traps: ["Temporary Redirect", "Not Modified", "Bad Request"], tier: 2, note: "301 redirects browsers and search engines permanently to a new URL." },
   { code: "401", meaning: "Unauthorized (Not logged in)", traps: ["Forbidden (No permission)", "Not Found", "Bad Request"], tier: 2, note: "401 means missing/invalid credentials; 403 means logged in without permission." },
   { code: "403", meaning: "Forbidden (No permission)", traps: ["Unauthorized (Not logged in)", "Not Found", "Method Not Allowed"], tier: 2, note: "403 blocks access even when your login is valid." },
   { code: "204", meaning: "No Content (Empty success)", traps: ["Not Found", "Not Modified", "Partial Content"], tier: 3, note: "204 signals success with intentionally no response body." },
   { code: "304", meaning: "Not Modified (Use cache)", traps: ["Moved Permanently", "No Content", "Forbidden"], tier: 3, note: "304 tells the browser its cached copy is still fresh." },
   { code: "429", meaning: "Too Many Requests", traps: ["Request Timeout", "Payload Too Large", "Service Unavailable"], tier: 3, note: "429 enforces API rate limits (often with a `Retry-After` header)." },
   { code: "502", meaning: "Bad Gateway", traps: ["Service Unavailable", "Gateway Timeout", "Server Error"], tier: 3, note: "502 means a proxy got an invalid response from an upstream server." },
   { code: "503", meaning: "Service Unavailable", traps: ["Bad Gateway", "Gateway Timeout", "Not Implemented"], tier: 3, note: "503 means the server is overloaded or under maintenance." },
];

const WELL_KNOWN_PORTS: Array<{ port: string; service: string; traps: string[]; tier: ProceduralTier }> = [
   { port: "80", service: "HTTP", traps: ["HTTPS", "SSH", "FTP"], tier: 1 },
   { port: "443", service: "HTTPS (TLS)", traps: ["HTTP", "SSH", "DNS"], tier: 1 },
   { port: "22", service: "SSH", traps: ["FTP", "SMTP", "DNS"], tier: 2 },
   { port: "53", service: "DNS", traps: ["HTTP", "DHCP", "SMTP"], tier: 2 },
   { port: "25", service: "SMTP (Email)", traps: ["SSH", "FTP", "POP3"], tier: 3 },
   { port: "5432", service: "PostgreSQL", traps: ["MySQL", "Redis", "MongoDB"], tier: 3 },
   { port: "3306", service: "MySQL", traps: ["PostgreSQL", "Redis", "MongoDB"], tier: 3 },
   { port: "6379", service: "Redis", traps: ["PostgreSQL", "MongoDB", "Kafka"], tier: 4 },
];

export const csHttpNetworkingSpec: ArchetypeSpec<"cs_http_networking"> = {
   id: "cs_http_networking",
   weight: 1.0,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 4);

      if (mode === 0) {
         const eligible = HTTP_STATUSES.filter(
            (s) => s.tier <= tier && s.tier >= Math.max(1, tier - 2),
         );
         const fallback = HTTP_STATUSES.filter((s) => s.tier <= tier);
         const item = pick(eligible.length ? eligible : fallback.length ? fallback : HTTP_STATUSES, rng);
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
         const eligible = WELL_KNOWN_PORTS.filter(
            (p) => p.tier <= tier && p.tier >= Math.max(1, tier - 2),
         );
         const fallback = WELL_KNOWN_PORTS.filter((p) => p.tier <= tier);
         const item = pick(eligible.length ? eligible : fallback.length ? fallback : WELL_KNOWN_PORTS, rng);
         const choices = finalizeChoices(item.service, item.traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which protocol or database uses default port \`${item.port}\`?`,
            choices,
            answer: item.service,
            explanation: `Port ${item.port} is the standard default port for ${item.service}.`,
            conceptKey: `cs_port_${item.port}`,
         };
      }

      // Gate IPv4 CIDR subnetting to Tier 4+
      if (mode === 2 && tier >= 4) {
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
            prompt: `How many USABLE host IPv4 addresses exist in a \`/${p}\` CIDR subnet?`,
            choices,
            answer: ans,
            explanation: `$32 - ${p} = ${32 - p}$ host bits → $2^{${32 - p}} - 2 = ${usable}$ usable hosts.`,
            conceptKey: `cs_cidr_${p}`,
         };
      }

      const netFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "What does the 'S' in `HTTPS` stand for?",
            answer: "Secure",
            distractors: ["Static", "Server", "Speed"],
            explanation: "HTTPS encrypts web traffic over TLS to prevent eavesdropping and tampering.",
            key: "cs_net_https_s",
         },
         {
            tier: 1,
            prompt: "What is the main job of `DNS` (Domain Name System)?",
            answer: "Translating domain names into IPs",
            distractors: ["Encrypting passwords", "Compressing images", "Assigning MAC addresses"],
            explanation: "DNS acts as the internet's phonebook, turning names like `google.com` into IPs.",
            key: "cs_net_dns",
         },
         {
            tier: 1,
            prompt: "What does `IP` stand for in `IP address`?",
            answer: "Internet Protocol",
            distractors: ["Internal Port", "Index Pointer", "Input Packet"],
            explanation: "An IP address uniquely identifies a device on a network so packets reach it.",
            key: "cs_net_ip_def",
         },
         {
            tier: 2,
            prompt: "Which HTTP method is read-only and used to FETCH a web page or resource?",
            answer: "GET",
            distractors: ["POST", "DELETE", "PATCH"],
            explanation: "GET reads without mutating server state (both safe and idempotent).",
            key: "cs_http_get_idempotent",
         },
         {
            tier: 2,
            prompt: "How does `TCP` differ from `UDP`?",
            answer: "TCP guarantees ordered delivery; UDP is faster",
            distractors: [
               "UDP encrypts traffic; TCP cannot",
               "TCP works only on Wi-Fi",
               "UDP guarantees retransmission",
            ],
            explanation: "TCP uses handshakes & ACKs for reliability; UDP skips overhead for live video/gaming.",
            key: "cs_net_tcp_vs_udp",
         },
         {
            tier: 3,
            prompt: "Which OSI layer handles IP addresses and routing between networks?",
            answer: "Layer 3 — Network",
            distractors: ["Layer 2 — Data Link", "Layer 4 — Transport", "Layer 7 — Application"],
            explanation: "L2 = MAC/Ethernet; L3 = IP routing; L4 = TCP/UDP ports; L7 = HTTP/DNS.",
            key: "cs_osi_layer3",
         },
      ];
      const eligible = netFacts.filter((f) => f.tier <= tier);
      const item = pick(eligible.length ? eligible : netFacts, rng);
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
   weight: 0.9,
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
            prompt: "Which SQL command retrieves data from a database table?",
            answer: "SELECT",
            distractors: ["INSERT", "DROP", "UPDATE"],
            explanation: "`SELECT col FROM table` queries rows without altering stored data.",
            key: "cs_sql_select",
         },
         {
            tier: 1,
            prompt: "What does a `Primary Key` guarantee in a SQL table?",
            answer: "Uniquely identifies every row",
            distractors: ["Encrypts passwords", "Sorts text alphabetically", "Deletes empty rows"],
            explanation: "A primary key is strictly unique and non-NULL for every row in a table.",
            key: "cs_sql_pk",
         },
         {
            tier: 1,
            prompt: "Which SQL keyword removes duplicate rows from a query result?",
            answer: "DISTINCT",
            distractors: ["UNIQUE", "GROUP", "FILTER"],
            explanation: "`SELECT DISTINCT` collapses identical rows into unique values.",
            key: "cs_sql_distinct",
         },
         {
            tier: 2,
            prompt: "Which SQL clause filters groups AFTER `GROUP BY` (e.g., `COUNT(*) > 5`)?",
            answer: "HAVING",
            distractors: ["WHERE", "ORDER BY", "LIMIT"],
            explanation: "`WHERE` filters raw rows before grouping; `HAVING` filters aggregated groups.",
            key: "cs_sql_having_vs_where",
         },
         {
            tier: 2,
            prompt: "What does a `LEFT JOIN` between table `A` and table `B` return?",
            answer: "All rows from A + matching rows from B",
            distractors: [
               "Only rows matching in BOTH A and B",
               "Only unmatched rows from A",
               "Every A row paired with every B row",
            ],
            explanation: "LEFT JOIN keeps every row in A, filling unmatched B columns with NULL.",
            key: "cs_sql_left_join",
         },
         {
            tier: 2,
            prompt: "In database transactions, what does the 'A' in `ACID` stand for?",
            answer: "Atomicity (all-or-nothing)",
            distractors: ["Availability", "Asynchrony", "Authentication"],
            explanation: "ACID = Atomicity, Consistency, Isolation, Durability.",
            key: "cs_sql_acid_a",
         },
         {
            tier: 3,
            prompt: "How does `COUNT(*)` differ from `COUNT(email)` in SQL?",
            answer: "`COUNT(email)` skips NULLs; `COUNT(*)` counts all",
            distractors: [
               "`COUNT(*)` skips NULL rows",
               "`COUNT(email)` counts only unique emails",
               "They always return the exact same number",
            ],
            explanation: "`COUNT(col)` ignores NULL values in that column, while `COUNT(*)` counts every row.",
            key: "cs_sql_count_null",
         },
         {
            tier: 3,
            prompt: "In SQL, what does `NULL = NULL` evaluate to?",
            answer: "UNKNOWN (use `IS NULL` instead)",
            distractors: ["TRUE", "FALSE", "0"],
            explanation: "SQL uses three-valued logic; comparing NULL with `=` yields UNKNOWN.",
            key: "cs_sql_null_eq",
         },
         {
            tier: 3,
            prompt: "What data structure backs standard PostgreSQL and MySQL indexes?",
            answer: "B-Tree (or B+ Tree)",
            distractors: ["Linked List", "Stack", "Adjacency Matrix"],
            explanation: "Balanced B-Trees minimize disk I/O and speed up both lookups and range scans.",
            key: "cs_sql_btree",
         },
         {
            tier: 4,
            prompt: "In SQL logical execution order, which clause runs FIRST?",
            answer: "FROM (and JOINs)",
            distractors: ["SELECT", "ORDER BY", "HAVING"],
            explanation: "Order: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.",
            key: "cs_sql_exec_order",
         },
         {
            tier: 4,
            prompt: "A composite index on `(user_id, created_at)` best accelerates:",
            answer: "Filters on `user_id` or `(user_id, created_at)`",
            distractors: [
               "Filters on `created_at` alone",
               "Replacing the primary key",
               "Speeding up `INSERT` writes 10×",
            ],
            explanation: "B-Tree composite indexes follow the leftmost-prefix rule.",
            key: "cs_sql_composite_idx",
         },
         {
            tier: 5,
            prompt: "In the CAP Theorem, during a network Partition (P), a DB must choose between:",
            answer: "Consistency (C) & Availability (A)",
            distractors: [
               "Caching & Authentication",
               "Concurrency & Atomicity",
               "Compression & Latency",
            ],
            explanation: "During a partition, nodes either reject writes (CP) or allow stale reads (AP).",
            key: "cs_db_cap_theorem",
         },
      ];
      const eligible = sqlBank.filter(
         (s) => s.tier <= tier && s.tier >= Math.max(1, tier - 2),
      );
      const fallback = sqlBank.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : sqlBank, rng);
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
   weight: 0.95,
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
            prompt: "What does `2FA` stand for when securing an online account?",
            answer: "Two-Factor Authentication",
            distractors: ["Two-File Access", "Twin Firewall Armor", "Twice-Fast Auth"],
            explanation: "2FA requires a second proof (like an authenticator code) beyond just your password.",
            key: "cs_sec_2fa",
         },
         {
            tier: 1,
            prompt: "What is `phishing` in cybersecurity?",
            answer: "Fake emails/links tricking users to steal logins",
            distractors: ["Overheating a CPU", "Scanning Wi-Fi channels", "Encrypting backups"],
            explanation: "Phishing uses social engineering to impersonate trusted brands and harvest credentials.",
            key: "cs_sec_phishing",
         },
         {
            tier: 1,
            prompt: "Which malware locks your files and demands payment to decrypt them?",
            answer: "Ransomware",
            distractors: ["Adware", "Cookie", "Firewall"],
            explanation: "Ransomware encrypts victim files and demands a ransom for the decryption key.",
            key: "cs_sec_ransomware",
         },
         {
            tier: 1,
            prompt: "Which attack runs rogue SQL commands via unsanitized form input?",
            answer: "SQL Injection (SQLi)",
            distractors: ["XSS", "DDoS", "Phishing"],
            explanation: "Parameterized queries keep user input separate from SQL commands.",
            key: "cs_sec_sqli",
         },
         {
            tier: 2,
            prompt: "Why is `Base64` NOT a form of encryption?",
            answer: "It is reversible encoding with no secret key",
            distractors: [
               "It only works on numbers",
               "It deletes the original data",
               "It needs a 256-bit RSA key",
            ],
            explanation: "Anyone can decode Base64 instantly — it merely represents binary as safe text.",
            key: "cs_sec_base64_trap",
         },
         {
            tier: 2,
            prompt: "How does hashing (`SHA-256`) differ from encryption (`AES-256`)?",
            answer: "Hashing is one-way; encryption is two-way",
            distractors: [
               "AES-256 cannot be decrypted",
               "SHA-256 decrypts using a private key",
               "Hashing zips files smaller",
            ],
            explanation: "Hashes produce irreversible digests; encryption decrypts back with the key.",
            key: "cs_sec_hash_vs_enc",
         },
         {
            tier: 2,
            prompt: "Why add a random `salt` to passwords before hashing?",
            answer: "Defeats rainbow tables & duplicate hashes",
            distractors: [
               "Makes logins 100× faster",
               "Lets admins read user passwords",
               "Shortens database columns",
            ],
            explanation: "Unique per-user salts force attackers to crack each password hash individually.",
            key: "cs_sec_salt",
         },
         {
            tier: 2,
            prompt: "Which attack injects malicious JavaScript into a web page viewed by others?",
            answer: "Cross-Site Scripting (XSS)",
            distractors: ["SQL Injection", "DNS Spoofing", "Buffer Overflow"],
            explanation: "XSS runs attacker JS in victims' browsers; HTML escaping and CSP stop it.",
            key: "cs_sec_xss",
         },
         {
            tier: 3,
            prompt: "In RSA public-key crypto, to send a SECRET only Alice can read, encrypt with:",
            answer: "Alice's PUBLIC key",
            distractors: ["Alice's PRIVATE key", "Your own public key", "A SHA-256 salt"],
            explanation: "Encrypt with Alice's public key so ONLY Alice's private key can decrypt it.",
            key: "cs_sec_rsa_pubkey",
         },
         {
            tier: 3,
            prompt: "Which attack tricks a logged-in browser into sending forged requests with cookies?",
            answer: "CSRF (Cross-Site Request Forgery)",
            distractors: ["XSS", "SQL Injection", "Phishing"],
            explanation: "`SameSite` cookies and anti-CSRF tokens defend against forged cross-site requests.",
            key: "cs_sec_csrf",
         },
         {
            tier: 4,
            prompt: "Why does TLS use asymmetric crypto for the handshake and AES for bulk data?",
            answer: "Asymmetric exchanges the key; AES is faster",
            distractors: [
               "AES cannot encrypt text",
               "RSA only works on port 80",
               "Browsers lack RSA support",
            ],
            explanation: "Hybrid crypto pairs safe public-key exchange (ECDHE) with blazing-fast AES-GCM.",
            key: "cs_sec_tls_hybrid",
         },
         {
            tier: 4,
            prompt: "Can a client browser read a standard signed JWT's payload segment?",
            answer: "Yes — it's signed, not encrypted (Base64)",
            distractors: [
               "No — JWTs are always AES-encrypted",
               "Only with the server's HMAC secret",
               "Only over HTTPS",
            ],
            explanation: "JWS signing stops tampering, not reading — never put secrets in a plain JWT!",
            key: "cs_sec_jwt_readable",
         },
         {
            tier: 5,
            prompt: "Why are `Argon2id` and `bcrypt` better than plain `SHA-256` for passwords?",
            answer: "Intentionally slow & memory-hard vs GPUs",
            distractors: [
               "SHA-256 is reversible",
               "bcrypt makes 4-byte hashes",
               "SHA-256 rejects symbols",
            ],
            explanation: "GPUs hash billions of SHA-256/sec; Argon2id/bcrypt throttle brute force dramatically.",
            key: "cs_sec_argon2_bcrypt",
         },
      ];
      const eligible = secBank.filter(
         (s) => s.tier <= tier && s.tier >= Math.max(1, tier - 2),
      );
      const fallback = secBank.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : secBank, rng);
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
