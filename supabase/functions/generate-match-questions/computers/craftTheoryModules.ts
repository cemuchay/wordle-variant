// Computer Science Pillar 4: Git/DevOps, Regex/ASCII & CS Theory/Pioneers
// - cs_git_devops
// - cs_regex_strings
// - cs_theory_history

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 10. cs_git_devops ────────────────────────────────────────
export const csGitDevopsSpec: ArchetypeSpec<"cs_git_devops"> = {
   id: "cs_git_devops",
   weight: 0.9,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "How does `git fetch` differ from `git pull`?",
            answer: "`git fetch` downloads remote commits without modifying your working branch; `git pull` fetches AND merges/rebases",
            distractors: [
               "`git fetch` pushes commits to the remote server",
               "`git pull` deletes local untracked files",
               "They are exact aliases with zero difference",
            ],
            explanation: "`git fetch` safely updates remote-tracking refs; `git pull` = `git fetch` + `git merge` (or rebase).",
            key: "cs_git_fetch_vs_pull",
         },
         {
            tier: 1,
            prompt: "Which Git command temporarily shelves uncommitted working-directory edits so you can switch branches cleanly?",
            answer: "`git stash`",
            distractors: ["`git cherry-pick`", "`git blame`", "`git tag`"],
            explanation: "`git stash` saves dirty changes onto a stack and restores a clean working tree (`git stash pop` brings them back).",
            key: "cs_git_stash",
         },
         {
            tier: 2,
            prompt: "In Semantic Versioning (`MAJOR.MINOR.PATCH`, e.g., `2.4.1`), when MUST you increment the MAJOR version?",
            answer: "When making incompatible (breaking) API changes",
            distractors: [
               "For every backward-compatible bug fix",
               "When adding a backward-compatible feature",
               "Every calendar year automatically",
            ],
            explanation: "SemVer: MAJOR = breaking change, MINOR = backward-compatible feature, PATCH = backward-compatible bug fix.",
            key: "cs_devops_semver",
         },
         {
            tier: 2,
            prompt: "Which Git command copies ONE specific commit from another branch onto your current branch?",
            answer: "`git cherry-pick <hash>`",
            distractors: ["`git bisect`", "`git revert`", "`git reflog`"],
            explanation: "`git cherry-pick` applies the diff of a single commit as a new commit on your active branch.",
            key: "cs_git_cherrypick",
         },
         {
            tier: 2,
            prompt: "How do Docker containers primarily differ from traditional Virtual Machines (VMs)?",
            answer: "Containers share the host OS kernel; VMs virtualize hardware and boot a full guest OS",
            distractors: [
               "Containers cannot run Linux software",
               "VMs always start faster and use less RAM than containers",
               "Containers require a separate physical CPU per container",
            ],
            explanation: "Sharing the host kernel via namespaces/cgroups makes containers lightweight and start in milliseconds.",
            key: "cs_devops_docker_vm",
         },
         {
            tier: 3,
            prompt: "Which Git command uses binary search across commit history to pinpoint the exact commit that introduced a bug?",
            answer: "`git bisect`",
            distractors: ["`git blame`", "`git rebase`", "`git grep`"],
            explanation: "`git bisect` marks good/bad commits and halves the range in O(log n) steps to isolate regressions.",
            key: "cs_git_bisect",
         },
         {
            tier: 3,
            prompt: "What does `git reset --soft HEAD~1` do?",
            answer: "Moves HEAD back 1 commit while keeping all changes STAGED for recommit",
            distractors: [
               "Permanently deletes all uncommitted changes on disk",
               "Creates a new inverse commit on top of HEAD",
               "Deletes the remote origin branch",
            ],
            explanation: "`--soft` keeps changes staged, `--mixed` (default) unstages them in working tree, and `--hard` discards them.",
            key: "cs_git_reset_soft",
         },
         {
            tier: 4,
            prompt: "Why should you avoid running `git rebase` on commits already pushed to a shared team branch?",
            answer: "Rebase rewrites commit hashes, causing divergent history conflicts for teammates",
            distractors: [
               "Git refuses to rebase any commit with more than 2 files",
               "Rebase deletes commit messages permanently",
               "Rebase converts text files to binary",
            ],
            explanation: "Rebasing creates brand-new SHA hashes; rewriting public history forces teammates into messy force-push recoveries.",
            key: "cs_git_rebase_golden",
         },
         {
            tier: 4,
            prompt: "If you accidentally ran `git reset --hard` and lost a recent local commit, which Git command helps recover its SHA?",
            answer: "`git reflog`",
            distractors: ["`git status`", "`git clean -fd`", "`git init`"],
            explanation: "`git reflog` records every local HEAD movement for ~30–90 days, letting you rescue 'lost' commits!",
            key: "cs_git_reflog",
         },
      ];
      const eligible = bank.filter(
         (b) => b.tier <= tier + 1 && b.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : bank, rng);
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

// ── 11. cs_regex_strings ─────────────────────────────────────
export const csRegexStringsSpec: ArchetypeSpec<"cs_regex_strings"> = {
   id: "cs_regex_strings",
   weight: 0.9,
   generate(tier, rng) {
      if (rng() < 0.42) {
         // Procedural ASCII code arithmetic!
         const bases: Array<{ ch: string; code: number; maxOff: number }> = [
            { ch: "A", code: 65, maxOff: 12 },
            { ch: "a", code: 97, maxOff: 12 },
            { ch: "0", code: 48, maxOff: 9 },
         ];
         const b = pick(bases, rng);
         const offset = Math.floor(rng() * (b.maxOff - 1)) + 1;
         const targetCode = b.code + offset;
         const targetChar = String.fromCharCode(targetCode);
         const ans = String(targetCode);
         const traps = seededShuffle(
            [targetCode - 1, targetCode + 1, targetCode + 32, Math.max(32, targetCode - 32), targetCode + 2],
            rng,
         )
            .filter((v) => v !== targetCode)
            .map(String);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Given ASCII \`'${b.ch}' = ${b.code}\`, what is the ASCII decimal code for \`'${targetChar}'\`?`,
            choices,
            answer: ans,
            explanation: `\`'${targetChar}'\` is ${offset} positions after \`'${b.ch}'\`: ${b.code} + ${offset} = ${targetCode}.`,
            conceptKey: `cs_ascii_${targetChar}_${targetCode}`,
         };
      }

      const regexBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "Which string matches the regular expression `^\\d{3}$`?",
            answer: '"404"',
            distractors: ['"4040"', '"abc"', '"40a"'],
            explanation: "`^` and `$` anchor start/end, and `\\d{3}` requires exactly 3 digits.",
            key: "cs_rx_3digits",
         },
         {
            tier: 2,
            prompt: "In regular expressions, what does the unescaped dot `.` match by default?",
            answer: "Any single character except a newline",
            distractors: [
               "ONLY a literal period character",
               "Any whitespace character",
               "Zero or more digits",
            ],
            explanation: "Unescaped `.` is a wildcard; to match a literal period you must escape it as `\\.`!",
            key: "cs_rx_dot_wildcard",
         },
         {
            tier: 2,
            prompt: "Which string does the regex `^colou?r$` match?",
            answer: 'Both "color" and "colour"',
            distractors: [
               'Only "colour"',
               'Only "color"',
               '"colouur" as well',
            ],
            explanation: "The quantifier `?` makes the preceding token (`u`) optional (0 or 1 times).",
            key: "cs_rx_optional_u",
         },
         {
            tier: 3,
            prompt: "In regular expressions, how does `+` differ from `*`?",
            answer: "`+` requires 1 or more repetitions; `*` allows 0 or more",
            distractors: [
               "`*` requires 1 or more; `+` allows 0 or more",
               "`+` matches only digits; `*` matches only letters",
               "They behave identically",
            ],
            explanation: "`a+` matches `'a'`, `'aa'`, ... (never empty); `a*` also matches the empty string `''`.",
            key: "cs_rx_plus_vs_star",
         },
         {
            tier: 3,
            prompt: "In UTF-8 encoding, how many bytes does a standard ASCII character like `'A'` occupy?",
            answer: "1 byte (backward-compatible with ASCII)",
            distractors: ["2 bytes", "4 bytes", "8 bytes"],
            explanation: "UTF-8 uses 1–4 bytes per code point, keeping all 128 classic ASCII characters as single bytes.",
            key: "cs_utf8_ascii_1b",
         },
         {
            tier: 4,
            prompt: "What does a character class starting with caret `[^0-9]` match in a regular expression?",
            answer: "Any single character that is NOT a digit 0–9",
            distractors: [
               "A digit at the start of a line",
               "An exponentiation expression",
               "Only the literal caret `^` and digits",
            ],
            explanation: "Inside `[...]`, a leading `^` negates the character set instead of anchoring line start.",
            key: "cs_rx_negated_class",
         },
      ];
      const eligible = regexBank.filter((r) => r.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : regexBank, rng);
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

// ── 12. cs_theory_history ────────────────────────────────────
export const csTheoryHistorySpec: ArchetypeSpec<"cs_theory_history"> = {
   id: "cs_theory_history",
   weight: 0.9,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         {
            tier: 1,
            prompt: "Who invented the World Wide Web (HTTP, HTML, and the first web browser) at CERN in 1989?",
            answer: "Tim Berners-Lee",
            distractors: ["Linus Torvalds", "Alan Turing", "Vint Cerf"],
            explanation: "Sir Tim Berners-Lee created HTTP, URLs, HTML, and WorldWideWeb at CERN in 1989–1990.",
            key: "cs_hist_tbl",
         },
         {
            tier: 1,
            prompt: "Who created BOTH the Linux kernel (1991) and the Git version control system (2005)?",
            answer: "Linus Torvalds",
            distractors: ["Dennis Ritchie", "Ken Thompson", "Guido van Rossum"],
            explanation: "Linus Torvalds wrote Git in ~2 weeks in 2005 specifically to manage Linux kernel development!",
            key: "cs_hist_torvalds",
         },
         {
            tier: 1,
            prompt: "Who is widely recognized as the first computer programmer for her 1843 algorithm for Babbage's Analytical Engine?",
            answer: "Ada Lovelace",
            distractors: ["Grace Hopper", "Margaret Hamilton", "Katherine Johnson"],
            explanation: "Ada Lovelace published an algorithm to compute Bernoulli numbers and envisioned computing beyond arithmetic.",
            key: "cs_hist_lovelace",
         },
         {
            tier: 2,
            prompt: "Who created the C programming language and co-created Unix at Bell Labs?",
            answer: "Dennis Ritchie",
            distractors: ["Bjarne Stroustrup", "James Gosling", "Brendan Eich"],
            explanation: "Dennis Ritchie designed C alongside Ken Thompson's Unix — foundational to almost every modern OS.",
            key: "cs_hist_ritchie",
         },
         {
            tier: 2,
            prompt: "Which pioneer built the first linker/compiler concepts and helped inspire the COBOL language?",
            answer: "Grace Hopper",
            distractors: ["Ada Lovelace", "Barbara Liskov", "Hedy Lamarr"],
            explanation: "Rear Admiral Grace Hopper pioneered machine-independent programming languages and compiler design.",
            key: "cs_hist_hopper",
         },
         {
            tier: 3,
            prompt: "What did Alan Turing prove in 1936 about the Halting Problem?",
            answer: "No general algorithm can decide whether every arbitrary program halts or loops forever",
            distractors: [
               "Every algorithm can run in O(1) time with enough RAM",
               "Computers cannot compute prime numbers",
               "All NP problems are solvable in polynomial time",
            ],
            explanation: "By diagonalization/contradiction, Turing proved the Halting Problem is mathematically undecidable.",
            key: "cs_theory_halting",
         },
         {
            tier: 3,
            prompt: "What does the famous open problem `P vs NP` ask?",
            answer: "Whether every problem whose solution can be VERIFIED quickly can also be SOLVED quickly",
            distractors: [
               "Whether Python is faster than Pascal",
               "Whether parallel CPUs beat single cores",
               "Whether prime numbers are infinite",
            ],
            explanation: "P = solvable in polynomial time; NP = verifiable in polynomial time. It carries a $1M Millennium Prize!",
            key: "cs_theory_p_vs_np",
         },
         {
            tier: 4,
            prompt: "Who founded Information Theory in 1948, defining the 'bit' and Shannon entropy?",
            answer: "Claude Shannon",
            distractors: ["John von Neumann", "Donald Knuth", "Edsger Dijkstra"],
            explanation: "Claude Shannon's 1948 paper 'A Mathematical Theory of Communication' birthed digital compression and telecom.",
            key: "cs_hist_shannon",
         },
         {
            tier: 4,
            prompt: "Which class of formal languages CANNOT be parsed by a standard Finite Automaton (plain regex without backreferences)?",
            answer: "Arbitrarily nested balanced parentheses (Context-Free language)",
            distractors: [
               "Strings ending in '01'",
               "Fixed 5-digit postal codes",
               "Case-insensitive English vowels",
            ],
            explanation: "Counting unbounded nesting depth requires a stack (Pushdown Automaton / Context-Free Grammar), exceeding finite memory.",
            key: "cs_theory_cfg_parens",
         },
         {
            tier: 5,
            prompt: "In computer architecture, what is the defining feature of the von Neumann architecture?",
            answer: "Program instructions and data share the same memory space and bus",
            distractors: [
               "CPUs execute strictly in quantum superposition",
               "Instructions are permanently hardwired with physical switches",
               "Data is stored only on magnetic tape",
            ],
            explanation: "Stored-program von Neumann machines hold code and data in unified RAM (leading to the classic von Neumann bottleneck).",
            key: "cs_theory_von_neumann",
         },
      ];
      const eligible = bank.filter(
         (b) => b.tier <= tier + 1 && b.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : bank, rng);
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
