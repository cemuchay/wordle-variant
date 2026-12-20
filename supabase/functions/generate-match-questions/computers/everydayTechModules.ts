// Computer Science Pillar 5 (Accessible Everyday Computing & Modern AI/Languages):
// - cs_tech_everyday
// - cs_languages_ai

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

interface CsFactItem {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   distractors: string[];
   explanation: string;
   key: string;
}

// ── 13. cs_tech_everyday ─────────────────────────────────────
const EVERYDAY_TECH_BANK: readonly CsFactItem[] = [
   {
      tier: 1,
      prompt: "Which keyboard shortcut UNDOES your last action on Windows?",
      answer: "Ctrl + Z",
      distractors: ["Ctrl + Y", "Ctrl + C", "Ctrl + X"],
      explanation: "Ctrl + Z undoes the last edit (Cmd + Z on macOS); Ctrl + Y redoes it.",
      key: "cs_ev_ctrl_z",
   },
   {
      tier: 1,
      prompt: "Which file extension is used for lossless compressed archive folders?",
      answer: ".zip",
      distractors: [".mp3", ".jpg", ".txt"],
      explanation: "ZIP archives bundle and compress multiple files into one smaller container.",
      key: "cs_ev_ext_zip",
   },
   {
      tier: 1,
      prompt: "What does `URL` stand for in a web browser?",
      answer: "Uniform Resource Locator",
      distractors: ["Universal Relay Link", "User Routing Layer", "Unified Read List"],
      explanation: "A URL is the exact web address of a page, image, or API endpoint.",
      key: "cs_ev_url",
   },
   {
      tier: 1,
      prompt: "Which image format stays razor-sharp at ANY zoom size because it uses math vectors?",
      answer: "SVG",
      distractors: ["JPEG", "BMP", "GIF"],
      explanation: "SVG (Scalable Vector Graphics) draws paths mathematically instead of fixed pixel grids.",
      key: "cs_ev_svg",
   },
   {
      tier: 1,
      prompt: "Which storage drive has NO moving mechanical parts and boots far faster than an HDD?",
      answer: "SSD (Solid-State Drive)",
      distractors: ["Floppy Disk", "DVD-ROM", "Magnetic Tape"],
      explanation: "SSDs store data in NAND flash memory chips instead of spinning magnetic platters.",
      key: "cs_ev_ssd",
   },
   {
      tier: 1,
      prompt: "Which file format is universal for tabular spreadsheet data separated by commas?",
      answer: ".csv",
      distractors: [".mp4", ".wav", ".ico"],
      explanation: "CSV stands for Comma-Separated Values — readable by Excel, Python, and databases.",
      key: "cs_ev_csv",
   },
   {
      tier: 1,
      prompt: "What does `GPU` stand for in gaming PCs and AI data centers?",
      answer: "Graphics Processing Unit",
      distractors: ["General Power Unit", "Global Packet Utility", "Guided Program Unit"],
      explanation: "GPUs execute thousands of parallel math operations at once — ideal for 3D graphics and AI.",
      key: "cs_ev_gpu",
   },
   {
      tier: 1,
      prompt: "What is a browser `cookie` mainly used for?",
      answer: "Saving login sessions & preferences",
      distractors: ["Cooling the CPU fan", "Boosting Wi-Fi signal", "Encrypting hard drives"],
      explanation: "Cookies are tiny key-value snippets stored by websites to remember logins, carts, and settings.",
      key: "cs_ev_cookie",
   },
   {
      tier: 1,
      prompt: "Which keyboard shortcut opens the 'Find' search box in most browsers and editors?",
      answer: "Ctrl + F",
      distractors: ["Ctrl + S", "Ctrl + P", "Ctrl + N"],
      explanation: "Ctrl + F (or Cmd + F on macOS) searches text instantly on the current page.",
      key: "cs_ev_ctrl_f",
   },
   {
      tier: 1,
      prompt: "What does `VPN` stand for?",
      answer: "Virtual Private Network",
      distractors: ["Verified Packet Node", "Visual Protocol Net", "Variable Port Name"],
      explanation: "A VPN routes your traffic through an encrypted tunnel to protect privacy on public networks.",
      key: "cs_ev_vpn",
   },
   {
      tier: 2,
      prompt: "Which lightweight text format (`{\"key\": \"value\"}`) powers most modern web APIs?",
      answer: "JSON",
      distractors: ["PDF", "DOCX", "MPEG"],
      explanation: "JSON (JavaScript Object Notation) is human-readable and parsed natively across languages.",
      key: "cs_ev_json",
   },
   {
      tier: 2,
      prompt: "Which shortcut reopens the LAST closed tab in Chrome, Edge, or Firefox?",
      answer: "Ctrl + Shift + T",
      distractors: ["Ctrl + W", "Ctrl + R", "Alt + F4"],
      explanation: "Ctrl + Shift + T (Cmd + Shift + T on Mac) rescues accidentally closed browser tabs!",
      key: "cs_ev_reopen_tab",
   },
   {
      tier: 2,
      prompt: "What is `browser cache` used for?",
      answer: "Storing assets locally for faster loads",
      distractors: ["Deleting saved passwords", "Mining cryptocurrency", "Blocking pop-up ads"],
      explanation: "Caching images, CSS, and scripts locally avoids re-downloading them on repeat visits.",
      key: "cs_ev_cache",
   },
   {
      tier: 2,
      prompt: "Which wireless tech lets you tap your phone or card at a checkout terminal?",
      answer: "NFC",
      distractors: ["GPS", "SMTP", "HDMI"],
      explanation: "NFC (Near-Field Communication) exchanges tiny encrypted packets across a few centimeters.",
      key: "cs_ev_nfc",
   },
   {
      tier: 2,
      prompt: "What does `QR` stand for in `QR Code`?",
      answer: "Quick Response",
      distractors: ["Query Reader", "Quantum Relay", "Quality Record"],
      explanation: "Invented by Denso Wave in Japan (1994), QR codes were built for ultra-fast scanning.",
      key: "cs_ev_qr",
   },
   {
      tier: 2,
      prompt: "Which image format supports transparent backgrounds WITHOUT losing quality?",
      answer: "PNG",
      distractors: ["JPEG", "MP3", "TXT"],
      explanation: "PNG uses lossless compression and an alpha channel for crisp transparency; JPEG has none.",
      key: "cs_ev_png",
   },
   {
      tier: 3,
      prompt: "In networking, what is the difference between `bandwidth` and `latency`?",
      answer: "Bandwidth = capacity; Latency = delay",
      distractors: [
         "Bandwidth = delay; Latency = capacity",
         "Both measure Wi-Fi battery drain",
         "Latency only applies to wired cables",
      ],
      explanation: "Bandwidth is how wide the pipe is (Mbps); latency is travel time (ms ping).",
      key: "cs_ev_bw_latency",
   },
   {
      tier: 3,
      prompt: "What does `localhost` (`127.0.0.1`) always refer to?",
      answer: "Your own local computer",
      distractors: ["Google's primary DNS", "Your Wi-Fi router admin", "An offline cloud bucket"],
      explanation: "127.0.0.1 is the loopback IP address — traffic never leaves your own machine.",
      key: "cs_ev_localhost",
   },
   {
      tier: 3,
      prompt: "What does a `CDN` (Content Delivery Network) do for global websites?",
      answer: "Serves files from nearby edge servers",
      distractors: [
         "Compiles Python into C++",
         "Replaces SQL databases",
         "Creates free domain names",
      ],
      explanation: "CDNs cache static files around the world so users download them from the closest city.",
      key: "cs_ev_cdn",
   },
   {
      tier: 4,
      prompt: "What does `BIOS` / `UEFI` firmware do right when you press a PC's power button?",
      answer: "Tests hardware & boots the OS loader",
      distractors: [
         "Renders web pages in Chrome",
         "Compresses user photos",
         "Assigns public IPv4 addresses",
      ],
      explanation: "UEFI/BIOS runs POST hardware checks and hands control to the operating system bootloader.",
      key: "cs_ev_bios",
   },
];

export const csTechEverydaySpec: ArchetypeSpec<"cs_tech_everyday"> = {
   id: "cs_tech_everyday",
   weight: 1.25,
   generate(tier, rng) {
      const eligible = EVERYDAY_TECH_BANK.filter(
         (item) => item.tier <= tier && item.tier >= Math.max(1, tier - 2),
      );
      const fallback = EVERYDAY_TECH_BANK.filter((item) => item.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : EVERYDAY_TECH_BANK, rng);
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

// ── 14. cs_languages_ai ──────────────────────────────────────
const LANGUAGES_AI_BANK: readonly CsFactItem[] = [
   {
      tier: 1,
      prompt: "Which language is used to STYLE colors, fonts, and layouts on web pages?",
      answer: "CSS",
      distractors: ["SQL", "C", "Bash"],
      explanation: "HTML builds page structure, CSS styles its appearance, and JavaScript adds interactivity.",
      key: "cs_la_css",
   },
   {
      tier: 1,
      prompt: "Which programming language is famous for its snake logo and readable indentation?",
      answer: "Python",
      distractors: ["Java", "Swift", "Rust"],
      explanation: "Created by Guido van Rossum (named after Monty Python!), Python dominates AI and scripting.",
      key: "cs_la_python",
   },
   {
      tier: 1,
      prompt: "What does `AI` stand for in technology?",
      answer: "Artificial Intelligence",
      distractors: ["Automated Internet", "Active Interface", "Analog Input"],
      explanation: "AI covers computer systems built to learn, reason, recognize patterns, or generate content.",
      key: "cs_la_ai",
   },
   {
      tier: 1,
      prompt: "Which language runs natively inside EVERY major web browser?",
      answer: "JavaScript",
      distractors: ["Python", "Ruby", "PHP"],
      explanation: "JavaScript is the built-in scripting language of Chrome, Safari, Firefox, and Edge.",
      key: "cs_la_js_browser",
   },
   {
      tier: 1,
      prompt: "What does `Open Source` software mean?",
      answer: "Its source code is publicly viewable",
      distractors: [
         "It only runs without Wi-Fi",
         "It has no passwords or logins",
         "It costs $99 per month",
      ],
      explanation: "Open-source projects (like Linux, Git, and React) publish their source code under open licenses.",
      key: "cs_la_opensource",
   },
   {
      tier: 1,
      prompt: "Which Apple programming language is the modern standard for building iOS apps?",
      answer: "Swift",
      distractors: ["Kotlin", "PHP", "COBOL"],
      explanation: "Apple introduced Swift in 2014 as a safer, faster successor to Objective-C for iOS & macOS.",
      key: "cs_la_swift",
   },
   {
      tier: 1,
      prompt: "What does `LLM` stand for in modern AI tools like Gemini and ChatGPT?",
      answer: "Large Language Model",
      distractors: ["Linear Logic Machine", "Local Link Memory", "Layered Loop Matrix"],
      explanation: "LLMs are neural networks trained on vast text corpora to predict and generate language.",
      key: "cs_la_llm",
   },
   {
      tier: 2,
      prompt: "Which language is Google's preferred modern language for Android app development?",
      answer: "Kotlin",
      distractors: ["Swift", "MATLAB", "Perl"],
      explanation: "Kotlin runs on the JVM, interops seamlessly with Java, and prevents many null-pointer crashes.",
      key: "cs_la_kotlin",
   },
   {
      tier: 2,
      prompt: "How does `TypeScript` build upon standard `JavaScript`?",
      answer: "Adds optional static type checking",
      distractors: [
         "Replaces HTML with databases",
         "Removes functions and loops",
         "Only runs on mobile phones",
      ],
      explanation: "TypeScript compiles down to JavaScript while catching type bugs before your code even runs.",
      key: "cs_la_typescript",
   },
   {
      tier: 2,
      prompt: "What is an AI `hallucination`?",
      answer: "Confidently inventing false facts",
      distractors: [
         "Crashing from low battery",
         "Displaying blurry 3D textures",
         "Refusing to answer any prompt",
      ],
      explanation: "Because LLMs predict plausible text rather than querying truth, they can fabricate fluent errors.",
      key: "cs_la_hallucination",
   },
   {
      tier: 2,
      prompt: "What does `SaaS` stand for (e.g., Figma, Notion, Slack)?",
      answer: "Software as a Service",
      distractors: [
         "Storage and App Security",
         "Server as a System",
         "Synced Audio and Search",
      ],
      explanation: "SaaS delivers cloud-hosted software on demand via a browser or app without manual installs.",
      key: "cs_la_saas",
   },
   {
      tier: 2,
      prompt: "In an LLM prompt, what is a `token`?",
      answer: "A word or sub-word chunk of text",
      distractors: [
         "A physical USB dongle",
         "One full paragraph of code",
         "A single pixel in an image",
      ],
      explanation: "LLMs break text into sub-word tokens (~¾ of an English word on average) for processing.",
      key: "cs_la_token",
   },
   {
      tier: 2,
      prompt: "Which systems language (famous for its crab mascot) prevents memory bugs WITHOUT a garbage collector?",
      answer: "Rust",
      distractors: ["Python", "Ruby", "PHP"],
      explanation: "Rust's ownership & borrow checker guarantees memory safety at compile time.",
      key: "cs_la_rust",
   },
   {
      tier: 3,
      prompt: "What neural-network architecture (introduced in the 2017 'Attention Is All You Need' paper) powers modern LLMs?",
      answer: "Transformer",
      distractors: ["Decision Tree", "K-Means", "Bubble Network"],
      explanation: "Self-attention lets Transformers weigh relationships between all words in parallel.",
      key: "cs_la_transformer",
   },
   {
      tier: 3,
      prompt: "In machine learning, what is `overfitting`?",
      answer: "Memorizing training data, failing new data",
      distractors: [
         "Using too few CPU cores",
         "Training on too many languages",
         "Compressing weights to zero",
      ],
      explanation: "An overfit model scores ~100% on training examples but generalizes poorly to unseen inputs.",
      key: "cs_la_overfitting",
   },
   {
      tier: 3,
      prompt: "Which lightweight markup language uses `#` for headings and `**bold**` for bold text?",
      answer: "Markdown",
      distractors: ["Assembly", "YAML", "GraphQL"],
      explanation: "Created by John Gruber, Markdown powers GitHub READMEs, docs, and chat formatting.",
      key: "cs_la_markdown",
   },
   {
      tier: 3,
      prompt: "What is `RAG` (Retrieval-Augmented Generation) used for in AI apps?",
      answer: "Fetching live docs to ground AI answers",
      distractors: [
         "Compressing MP4 video frames",
         "Formatting CSS grid layouts",
         "Replacing browser cookies",
      ],
      explanation: "RAG retrieves up-to-date context from a database and passes it into the LLM prompt.",
      key: "cs_la_rag",
   },
   {
      tier: 4,
      prompt: "What does `WebAssembly (Wasm)` allow browsers to do?",
      answer: "Run near-native compiled binary code",
      distractors: [
         "Bypass HTTPS certificates",
         "Replace CSS stylesheets",
         "Access local hard drives directly",
      ],
      explanation: "Wasm lets C++, Rust, and Go code compile to a fast, sandboxed binary format inside web browsers.",
      key: "cs_la_wasm",
   },
   {
      tier: 4,
      prompt: "What is the key role of `embeddings` in semantic search and AI?",
      answer: "Turning meaning into numeric vectors",
      distractors: [
         "Encrypting SQL passwords",
         "Minifying JavaScript bundles",
         "Drawing SVG Bézier curves",
      ],
      explanation: "Similar concepts map to nearby points in vector space, enabling meaning-based search.",
      key: "cs_la_embeddings",
   },
];

export const csLanguagesAiSpec: ArchetypeSpec<"cs_languages_ai"> = {
   id: "cs_languages_ai",
   weight: 1.2,
   generate(tier, rng) {
      const eligible = LANGUAGES_AI_BANK.filter(
         (item) => item.tier <= tier && item.tier >= Math.max(1, tier - 2),
      );
      const fallback = LANGUAGES_AI_BANK.filter((item) => item.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : LANGUAGES_AI_BANK, rng);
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
