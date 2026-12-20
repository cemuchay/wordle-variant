// Computer Science Pillar 4: Git/DevOps, Regex/ASCII & CS Theory/Pioneers
// Rebalanced for 10-second mobile play & clean tier gating.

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
            prompt: "Which Git command uploads your local commits to a remote repo like GitHub?",
            answer: "`git push`",
            distractors: ["`git clone`", "`git init`", "`git status`"],
            explanation: "`git push` sends local committed snapshots to the remote branch.",
            key: "cs_git_push",
         },
         {
            tier: 1,
            prompt: "Which special file tells Git which local files or folders to NEVER track?",
            answer: "`.gitignore`",
            distractors: ["`README.md`", "`package.json`", "`.gitconfig`"],
            explanation: "`.gitignore` keeps secrets (`.env`), logs, and `node_modules/` out of version control.",
            key: "cs_git_gitignore",
         },
         {
            tier: 1,
            prompt: "Which Git command temporarily shelves uncommitted edits so you can switch branches?",
            answer: "`git stash`",
            distractors: ["`git cherry-pick`", "`git blame`", "`git tag`"],
            explanation: "`git stash` saves dirty edits onto a stack; `git stash pop` restores them.",
            key: "cs_git_stash",
         },
         {
            tier: 2,
            prompt: "How does `git fetch` differ from `git pull`?",
            answer: "`fetch` downloads only; `pull` also merges",
            distractors: [
               "`fetch` uploads local commits",
               "`pull` deletes untracked files",
               "They are identical aliases",
            ],
            explanation: "`git pull` = `git fetch` + `git merge` (or rebase).",
            key: "cs_git_fetch_vs_pull",
         },
         {
            tier: 2,
            prompt: "In SemVer (`MAJOR.MINOR.PATCH`, e.g., `2.4.1`), when must `MAJOR` increase?",
            answer: "On breaking (incompatible) API changes",
            distractors: [
               "For every bug fix",
               "When adding compatible features",
               "Every calendar year",
            ],
            explanation: "MAJOR = breaking change, MINOR = compatible feature, PATCH = bug fix.",
            key: "cs_devops_semver",
         },
         {
            tier: 2,
            prompt: "Which Git command copies ONE specific commit onto your current branch?",
            answer: "`git cherry-pick`",
            distractors: ["`git bisect`", "`git revert`", "`git reflog`"],
            explanation: "`git cherry-pick <hash>` replays a single commit's diff onto your branch.",
            key: "cs_git_cherrypick",
         },
         {
            tier: 2,
            prompt: "How do Docker containers differ from traditional Virtual Machines (VMs)?",
            answer: "Containers share the host OS kernel",
            distractors: [
               "Containers cannot run Linux",
               "VMs always boot faster",
               "Each container needs a separate CPU",
            ],
            explanation: "Sharing the host kernel makes containers lightweight and start in milliseconds.",
            key: "cs_devops_docker_vm",
         },
         {
            tier: 3,
            prompt: "Which Git command binary-searches commit history to find the bug-introducing commit?",
            answer: "`git bisect`",
            distractors: ["`git blame`", "`git rebase`", "`git grep`"],
            explanation: "`git bisect` halves good/bad ranges in O(log n) steps to isolate regressions.",
            key: "cs_git_bisect",
         },
         {
            tier: 3,
            prompt: "What does `git reset --soft HEAD~1` do?",
            answer: "Undoes last commit, keeps changes STAGED",
            distractors: [
               "Deletes all edits permanently",
               "Adds a new inverse commit",
               "Deletes the remote branch",
            ],
            explanation: "`--soft` keeps edits staged; `--mixed` unstages them; `--hard` discards them.",
            key: "cs_git_reset_soft",
         },
         {
            tier: 4,
            prompt: "Why avoid running `git rebase` on commits already pushed to a shared branch?",
            answer: "Rewrites commit hashes, breaking teammates",
            distractors: [
               "Rebase fails on >2 files",
               "Rebase erases commit messages",
               "Rebase converts text to binary",
            ],
            explanation: "Rebasing creates brand-new SHA hashes, forcing messy history recoveries for peers.",
            key: "cs_git_rebase_golden",
         },
         {
            tier: 4,
            prompt: "After an accidental `git reset --hard`, which command helps rescue the lost SHA?",
            answer: "`git reflog`",
            distractors: ["`git status`", "`git clean -fd`", "`git init`"],
            explanation: "`git reflog` logs every local HEAD movement for ~30–90 days.",
            key: "cs_git_reflog",
         },
      ];
      const eligible = bank.filter(
         (b) => b.tier <= tier && b.tier >= Math.max(1, tier - 2),
      );
      const fallback = bank.filter((b) => b.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : bank, rng);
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
   weight: 0.75,
   generate(tier, rng) {
      // Gate ASCII offset arithmetic to Tier 3+ with tighter offsets (1..6) for 10s play
      if (tier >= 3 && rng() < 0.35) {
         const bases: Array<{ ch: string; code: number; maxOff: number }> = [
            { ch: "A", code: 65, maxOff: 6 },
            { ch: "a", code: 97, maxOff: 6 },
            { ch: "0", code: 48, maxOff: 6 },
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
            prompt: `Given ASCII \`'${b.ch}' = ${b.code}\`, what is the ASCII code for \`'${targetChar}'\`?`,
            choices,
            answer: ans,
            explanation: `\`'${targetChar}'\` is ${offset} after \`'${b.ch}'\`: ${b.code} + ${offset} = ${targetCode}.`,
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
            prompt: "In most programming languages, what is a `string`?",
            answer: "A sequence of text characters",
            distractors: ["A whole number", "A true/false flag", "A network cable"],
            explanation: 'Strings store text like `"Hello"` as an ordered sequence of characters.',
            key: "cs_str_def",
         },
         {
            tier: 1,
            prompt: "In regular expressions, what does `\\d` match?",
            answer: "Any single digit (0–9)",
            distractors: ["Any uppercase letter", "A delete key", "A literal letter 'd'"],
            explanation: "`\\d` is shorthand for `[0-9]`, matching one numeric digit.",
            key: "cs_rx_digit_d",
         },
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
            prompt: "In regular expressions, what does an unescaped dot `.` match?",
            answer: "Any single character (except newline)",
            distractors: [
               "ONLY a literal period",
               "Only whitespace",
               "Zero or more digits",
            ],
            explanation: "Unescaped `.` is a wildcard; escape it as `\\.` to match a literal period.",
            key: "cs_rx_dot_wildcard",
         },
         {
            tier: 2,
            prompt: "Which string does the regex `^colou?r$` match?",
            answer: 'Both "color" and "colour"',
            distractors: ['Only "colour"', 'Only "color"', '"colouur" as well'],
            explanation: "The `?` quantifier makes the preceding `u` optional (0 or 1 times).",
            key: "cs_rx_optional_u",
         },
         {
            tier: 3,
            prompt: "In regex, how does `+` differ from `*`?",
            answer: "`+` needs 1 or more; `*` allows 0 or more",
            distractors: [
               "`*` needs 1 or more; `+` allows 0+",
               "`+` matches digits; `*` matches letters",
               "They behave identically",
            ],
            explanation: "`a+` never matches empty string `''`; `a*` does.",
            key: "cs_rx_plus_vs_star",
         },
         {
            tier: 3,
            prompt: "In UTF-8, how many bytes does a classic ASCII letter like `'A'` use?",
            answer: "1 byte",
            distractors: ["2 bytes", "4 bytes", "8 bytes"],
            explanation: "UTF-8 keeps all 128 ASCII characters as 1 byte for backward compatibility.",
            key: "cs_utf8_ascii_1b",
         },
         {
            tier: 4,
            prompt: "What does the character class `[^0-9]` match in a regular expression?",
            answer: "Any single character NOT a digit 0–9",
            distractors: [
               "A digit at line start",
               "An exponent operator",
               "Only the literal caret `^`",
            ],
            explanation: "Inside `[...]`, a leading `^` negates the character class.",
            key: "cs_rx_negated_class",
         },
      ];
      const eligible = regexBank.filter(
         (r) => r.tier <= tier && r.tier >= Math.max(1, tier - 2),
      );
      const fallback = regexBank.filter((r) => r.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : regexBank, rng);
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
   weight: 0.95,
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
            prompt: "Who invented the World Wide Web (HTTP & HTML) at CERN in 1989?",
            answer: "Tim Berners-Lee",
            distractors: ["Linus Torvalds", "Alan Turing", "Vint Cerf"],
            explanation: "Sir Tim Berners-Lee created HTTP, URLs, HTML, and the first browser at CERN.",
            key: "cs_hist_tbl",
         },
         {
            tier: 1,
            prompt: "Who created BOTH the Linux kernel and the Git version-control system?",
            answer: "Linus Torvalds",
            distractors: ["Dennis Ritchie", "Ken Thompson", "Guido van Rossum"],
            explanation: "Linus Torvalds built Git in 2005 in ~2 weeks to manage Linux kernel code.",
            key: "cs_hist_torvalds",
         },
         {
            tier: 1,
            prompt: "Who is celebrated as the first computer programmer for her 1843 Analytical Engine algorithm?",
            answer: "Ada Lovelace",
            distractors: ["Grace Hopper", "Margaret Hamilton", "Katherine Johnson"],
            explanation: "Ada Lovelace published an algorithm for Babbage's Analytical Engine in 1843.",
            key: "cs_hist_lovelace",
         },
         {
            tier: 1,
            prompt: "Which British mathematician proposed the famous test of machine intelligence named after him?",
            answer: "Alan Turing",
            distractors: ["Isaac Newton", "Charles Babbage", "Bill Gates"],
            explanation: "Alan Turing introduced the 'Imitation Game' (Turing Test) in 1950.",
            key: "cs_hist_turing_test",
         },
         {
            tier: 2,
            prompt: "What famous prediction stated that transistor counts on microchips double roughly every 2 years?",
            answer: "Moore's Law",
            distractors: ["Ohm's Law", "Amdahl's Law", "Murphy's Law"],
            explanation: "Coined by Intel co-founder Gordon Moore in 1965, guiding decades of chip scaling.",
            key: "cs_hist_moores_law",
         },
         {
            tier: 2,
            prompt: "Who created the C programming language and co-created Unix at Bell Labs?",
            answer: "Dennis Ritchie",
            distractors: ["Bjarne Stroustrup", "James Gosling", "Brendan Eich"],
            explanation: "Dennis Ritchie designed C alongside Ken Thompson's Unix.",
            key: "cs_hist_ritchie",
         },
         {
            tier: 2,
            prompt: "Which pioneer built early compiler concepts and inspired the COBOL language?",
            answer: "Grace Hopper",
            distractors: ["Ada Lovelace", "Barbara Liskov", "Hedy Lamarr"],
            explanation: "Rear Admiral Grace Hopper pioneered machine-independent languages and compilers.",
            key: "cs_hist_hopper",
         },
         {
            tier: 3,
            prompt: "What did Alan Turing prove in 1936 about the Halting Problem?",
            answer: "No general algorithm predicts if all programs halt",
            distractors: [
               "Every algorithm runs in O(1) with enough RAM",
               "Computers cannot compute primes",
               "All NP problems run in polynomial time",
            ],
            explanation: "Turing proved via contradiction that the Halting Problem is undecidable.",
            key: "cs_theory_halting",
         },
         {
            tier: 3,
            prompt: "What does the famous open problem `P vs NP` ask?",
            answer: "If fast-to-verify problems are also fast-to-solve",
            distractors: [
               "If Python beats Pascal in speed",
               "If parallel CPUs beat single cores",
               "If prime numbers are infinite",
            ],
            explanation: "P = fast to solve; NP = fast to verify. Solving it wins a $1M Millennium Prize!",
            key: "cs_theory_p_vs_np",
         },
         {
            tier: 4,
            prompt: "Who founded Information Theory in 1948, defining the 'bit' and entropy?",
            answer: "Claude Shannon",
            distractors: ["John von Neumann", "Donald Knuth", "Edsger Dijkstra"],
            explanation: "Shannon's 1948 paper birthed digital compression and modern telecommunications.",
            key: "cs_hist_shannon",
         },
         {
            tier: 4,
            prompt: "Which language CANNOT be parsed by a plain Finite Automaton (basic regex)?",
            answer: "Arbitrarily nested balanced parentheses",
            distractors: [
               "Strings ending in '01'",
               "Fixed 5-digit ZIP codes",
               "English vowels",
            ],
            explanation: "Unbounded nesting needs a stack (Context-Free Grammar), exceeding finite states.",
            key: "cs_theory_cfg_parens",
         },
         {
            tier: 5,
            prompt: "What defines the classic von Neumann computer architecture?",
            answer: "Instructions & data share one memory and bus",
            distractors: [
               "CPUs execute in quantum superposition",
               "Code is hardwired with physical switches",
               "Data lives only on magnetic tape",
            ],
            explanation: "Stored-program machines hold both code and data in unified RAM.",
            key: "cs_theory_von_neumann",
         },
      ];
      const eligible = bank.filter(
         (b) => b.tier <= tier && b.tier >= Math.max(1, tier - 2),
      );
      const fallback = bank.filter((b) => b.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : bank, rng);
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
