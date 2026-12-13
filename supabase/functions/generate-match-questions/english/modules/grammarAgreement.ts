import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pick, selectTieredItem } from "../distractorUtils.ts";

interface AgreementBlueprint {
   id: string;
   tier: DifficultyTier;
   build: (rng: () => number) => Omit<RawEnglishCandidate, "type" | "difficulty" | "conceptKey">;
}

// All frames are strictly tense-locked so NO distractor is a valid past-habitual
// or alternate-dialect interpretation.

const BLUEPRINTS: readonly AgreementBlueprint[] = [
   // ── TIER 1: Direct singular/plural subject-verb agreement ────────────
   {
      id: "sva_routine_singular",
      tier: 1,
      build: (rng) => {
         const subject = pick(
            ["My sister", "Our teacher", "The chef", "That baker", "My uncle", "The coach"],
            rng,
         );
         const verb = pick(
            [
               { c: "reads", f: ["read", "reading", "to read"], obj: "a chapter every night" },
               { c: "writes", f: ["write", "writing", "to write"], obj: "clear notes in class" },
               { c: "opens", f: ["open", "opening", "to open"], obj: "the shop at dawn" },
               { c: "walks", f: ["walk", "walking", "to walk"], obj: "to work every day" },
               { c: "checks", f: ["check", "checking", "to check"], obj: "the schedule each morning" },
               { c: "bakes", f: ["bake", "baking", "to bake"], obj: "fresh bread every Friday" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${subject} always ___ ${verb.obj}."`,
            answer: verb.c,
            distractors: verb.f,
            explanation: `Singular third-person subject ("${subject}") takes the -s verb form "${verb.c}".`,
         };
      },
   },
   {
      id: "sva_routine_plural",
      tier: 1,
      build: (rng) => {
         const subject = pick(
            ["My cousins", "The nurses", "Those artists", "Our coaches", "The players", "My friends"],
            rng,
         );
         const verb = pick(
            [
               { c: "arrive", f: ["arrives", "arriving", "to arrive"], obj: "before sunrise" },
               { c: "study", f: ["studies", "studying", "to study"], obj: "at the library" },
               { c: "play", f: ["plays", "playing", "to play"], obj: "chess on Sundays" },
               { c: "train", f: ["trains", "training", "to train"], obj: "together every morning" },
               { c: "bring", f: ["brings", "bringing", "to bring"], obj: "fresh fruit to lunch" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${subject} always ___ ${verb.obj}."`,
            answer: verb.c,
            distractors: verb.f,
            explanation: `Plural subject ("${subject}") takes the base verb "${verb.c}" without -s.`,
         };
      },
   },
   {
      id: "sva_be_present",
      tier: 1,
      build: (rng) => {
         const isPlural = rng() > 0.5;
         if (isPlural) {
            const sub = pick(["These apples", "The windows", "Our bags", "Those shoes", "The keys"], rng);
            const adj = pick(["ready to pack", "clean and dry", "on the table", "missing right now"], rng);
            return {
               prompt: `Complete the sentence:\n"${sub} ___ ${adj}."`,
               answer: "are",
               distractors: ["is", "am", "be"],
               explanation: `"${sub}" is plural, so it pairs with "are".`,
            };
         }
         const sub = pick(["This jacket", "The soup", "My phone", "That bridge", "The ticket"], rng);
         const adj = pick(["on the counter", "ready right now", "too heavy", "completely dry"], rng);
         return {
            prompt: `Complete the sentence:\n"${sub} ___ ${adj}."`,
            answer: "is",
            distractors: ["are", "am", "be"],
            explanation: `"${sub}" is singular, so it pairs with "is".`,
         };
      },
   },
   {
      id: "sva_does_do",
      tier: 1,
      build: (rng) => {
         const singular = rng() > 0.5;
         if (singular) {
            const sub = pick(["he", "she", "your brother", "this bus", "that shop"], rng);
            const rest = pick(["stop here", "open on Mondays", "need a key", "know the answer"], rng);
            return {
               prompt: `Complete the question:\n"___ ${sub} ${rest}?"`,
               answer: "Does",
               distractors: ["Do", "Is", "Are"],
               preserveCase: true,
               explanation: `Use "Does" (not "Do") with singular third-person subjects like "${sub}" before a base verb.`,
            };
         }
         const sub = pick(["they", "your parents", "these trains", "those birds"], rng);
         const rest = pick(["leave early", "arrive at noon", "stay all winter", "need tickets"], rng);
         return {
            prompt: `Complete the question:\n"___ ${sub} ${rest}?"`,
            answer: "Do",
            distractors: ["Does", "Is", "Was"],
            preserveCase: true,
            explanation: `Use "Do" with plural subjects like "${sub}" before a base verb.`,
         };
      },
   },

   // ── TIER 2: Compound subjects, Each/Every, Indefinite pronouns ───────
   {
      id: "sva_compound_and",
      tier: 2,
      build: (rng) => {
         const pair = pick(
            [
               "Maya and her sister",
               "Liam and his cousin",
               "The teacher and the coach",
               "Coffee and tea",
               "The cat and the dog",
               "Noah and Zara",
            ],
            rng,
         );
         const action = pick(
            [
               { c: "are", f: ["is", "was", "be"], end: "waiting outside right now" },
               { c: "have", f: ["has", "is", "having"], end: "already arrived today" },
               { c: "share", f: ["shares", "sharing", "to share"], end: "the same office now" },
               { c: "need", f: ["needs", "needing", "to need"], end: "extra time right now" },
            ],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${pair} ___ ${action.end}."`,
            answer: action.c,
            distractors: action.f,
            explanation: `Two subjects joined by "and" form a plural subject, requiring "${action.c}".`,
         };
      },
   },
   {
      id: "sva_each_every",
      tier: 2,
      build: (rng) => {
         const det = pick(["Every", "Each"], rng);
         const noun = pick(
            [
               "student in the hall",
               "player on the roster",
               "book on that shelf",
               "member of the club",
               "ticket in this batch",
            ],
            rng,
         );
         const frame = pick(
            [
               { c: "has", f: ["have", "are", "were"], end: "a numbered badge" },
               { c: "is", f: ["are", "were", "be"], end: "ready for inspection now" },
               { c: "needs", f: ["need", "needing", "to need"], end: "a signature today" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${det} ${noun} ___ ${frame.end}."`,
            answer: frame.c,
            distractors: frame.f,
            explanation: `"${det}" always makes the subject singular, so use "${frame.c}".`,
         };
      },
   },
   {
      id: "sva_indefinite_everyone",
      tier: 2,
      build: (rng) => {
         const pronoun = pick(["Everyone", "Somebody", "Nobody", "Anyone", "Everything"], rng);
         const frame = pick(
            [
               { c: "knows", f: ["know", "knowing", "to know"], end: "the rules here" },
               { c: "is", f: ["are", "were", "be"], end: "quiet in the hall right now" },
               { c: "has", f: ["have", "are", "having"], end: "a fair chance today" },
               { c: "wants", f: ["want", "wanting", "to want"], end: "a clear answer now" },
            ],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${pronoun} in the room ___ ${frame.end}."`,
            answer: frame.c,
            distractors: frame.f,
            explanation: `Indefinite pronouns ending in -one, -body, or -thing ("${pronoun}") are always singular.`,
         };
      },
   },

   // ── TIER 3: Neither/Either/One of (tense-locked!) & Prepositional traps ─
   {
      id: "sva_neither_either_past",
      tier: 3,
      build: (rng) => {
         const lead = pick(["Neither of", "Either of", "One of"], rng);
         const group = pick(["the witnesses", "the finalists", "the bridges", "the suspects", "the parcels"], rng);
         const end = pick(["seen yesterday", "ready last night", "at the station yesterday", "opened last week"], rng);
         return {
            prompt: `Complete the sentence:\n"${lead} ${group} ___ ${end}."`,
            answer: "was",
            distractors: ["were", "are", "been"],
            explanation: `"${lead}" takes a singular verb — ignore the plural noun inside "of ${group}". Past cue → "was".`,
         };
      },
   },
   {
      id: "sva_neither_either_present",
      tier: 3,
      build: (rng) => {
         const lead = pick(["Neither of", "Either of", "One of"], rng);
         const group = pick(["the proposals", "the laptops", "the flights", "the answers", "the routes"], rng);
         const end = pick(["available right now", "working at the moment", "on the table now", "open today"], rng);
         return {
            prompt: `Complete the sentence:\n"${lead} ${group} ___ ${end}."`,
            answer: "is",
            distractors: ["are", "were", "be"],
            explanation: `"${lead}" is singular even before a plural phrase ("of ${group}"). Present cue → "is".`,
         };
      },
   },
   {
      id: "sva_prepositional_trap",
      tier: 3,
      build: (rng) => {
         const item = pick(
            [
               { s: "The box of antique coins ___ locked right now.", c: "is", f: ["are", "were", "be"], head: "box" },
               { s: "The list of winning entries ___ been posted.", c: "has", f: ["have", "are", "were"], head: "list" },
               { s: "A bouquet of yellow roses ___ on the desk now.", c: "sits", f: ["sit", "sitting", "are sitting"], head: "bouquet" },
               { s: "The quality of these fabrics ___ improved lately.", c: "has", f: ["have", "are", "were"], head: "quality" },
               { s: "The cost of all the repairs ___ rising rapidly.", c: "is", f: ["are", "were", "be"], head: "cost" },
               { s: "The stack of unread reports ___ growing every hour.", c: "is", f: ["are", "were", "be"], head: "stack" },
               { s: "The windows of the old mansion ___ rattling now.", c: "are", f: ["is", "was", "be"], head: "windows" },
               { s: "The results of the final test ___ clear today.", c: "are", f: ["is", "was", "be"], head: "results" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: `The true subject is "${item.head}", not the noun inside the "of" phrase, so "${item.c}" agrees with it.`,
         };
      },
   },
   {
      id: "sva_collective_unit",
      tier: 3,
      build: (rng) => {
         // Strictly framed with singular pronoun "its" so dialect-neutral (US & UK both agree!).
         const item = pick(
            [
               { s: "The jury ___ reached its unanimous verdict.", c: "has", f: ["have", "are", "were"], unit: "jury" },
               { s: "The flock of geese ___ flying south right now.", c: "is", f: ["are", "were", "be"], unit: "flock" },
               { s: "The committee ___ announced its final decision.", c: "has", f: ["have", "are", "were"], unit: "committee" },
               { s: "The herd of deer ___ crossing its winter trail now.", c: "is", f: ["are", "were", "be"], unit: "herd" },
               { s: "The orchestra ___ tuning its instruments right now.", c: "is", f: ["are", "were", "be"], unit: "orchestra" },
            ],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: `Acting as one single unit ("${item.unit}" + "its"), the collective noun takes the singular verb "${item.c}".`,
         };
      },
   },

   // ── TIER 4: Additive phrases, Correlative proximity, "The/A number of" ─
   {
      id: "sva_additive_phrase",
      tier: 4,
      build: (rng) => {
         const linker = pick(["along with", "as well as", "together with"], rng);
         const item = pick(
            [
               { lead: "The captain", extra: "her officers", c: "is", f: ["are", "were", "be"], end: "boarding right now" },
               { lead: "The director", extra: "two actors", c: "has", f: ["have", "are", "were"], end: "just arrived" },
               { lead: "My laptop", extra: "three chargers", c: "was", f: ["were", "are", "been"], end: "stolen yesterday" },
               { lead: "The mayor", extra: "several aides", c: "is", f: ["are", "were", "be"], end: "speaking now" },
               { lead: "The players", extra: "their manager", c: "are", f: ["is", "was", "be"], end: "warming up now" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${item.lead}, ${linker} ${item.extra}, ___ ${item.end}."`,
            answer: item.c,
            distractors: item.f,
            explanation: `Parenthetical phrases like "${linker}" do not make a subject compound; the verb agrees with "${item.lead}".`,
         };
      },
   },
   {
      id: "sva_correlative_proximity",
      tier: 4,
      build: (rng) => {
         const item = pick(
            [
               { s: "Neither the coach nor the players ___ ready right now.", c: "are", f: ["is", "was", "be"], near: "players" },
               { s: "Neither the players nor the coach ___ ready right now.", c: "is", f: ["are", "were", "be"], near: "coach" },
               { s: "Either the keys or the wallet ___ missing today.", c: "is", f: ["are", "were", "be"], near: "wallet" },
               { s: "Either the manager or the clerks ___ opening today.", c: "are", f: ["is", "was", "be"], near: "clerks" },
               { s: "Not only the storm but also the tides ___ rising now.", c: "are", f: ["is", "was", "be"], near: "tides" },
               { s: "Not only the trees but also the fence ___ damaged yesterday.", c: "was", f: ["were", "are", "be"], near: "fence" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: `With "neither/nor", "either/or", and "not only/but also", the verb agrees with the nearer subject ("${item.near}").`,
         };
      },
   },
   {
      id: "sva_number_of",
      tier: 4,
      build: (rng) => {
         const isTheNumber = rng() > 0.5;
         const noun = pick(["applicants", "volunteers", "errors", "flights", "visitors"], rng);
         if (isTheNumber) {
            return {
               prompt: `Complete the sentence:\n"The number of ${noun} ___ risen this month."`,
               answer: "has",
               distractors: ["have", "are", "were"],
               explanation: `"The number of..." refers to one specific figure (singular) → "has". ("A number of..." means "many" → plural.)`,
            };
         }
         return {
            prompt: `Complete the sentence:\n"A number of ${noun} ___ still waiting outside."`,
            answer: "are",
            distractors: ["is", "was", "has"],
            explanation: `"A number of..." means "several/many" (plural) → "are". ("The number of..." is singular.)`,
         };
      },
   },

   // ── TIER 5: Inverted sentences, Uncountable/Plurale tantum, Complex clauses ─
   {
      id: "sva_inverted_clause",
      tier: 5,
      build: (rng) => {
         const item = pick(
            [
               { s: "Beyond those hills ___ a quiet village.", c: "lies", f: ["lie", "lying", "are lying"], sub: "a quiet village" },
               { s: "Under the floorboards ___ three rusted keys.", c: "were", f: ["was", "is", "has been"], sub: "three rusted keys" },
               { s: "Standing beside the statue ___ two guards.", c: "are", f: ["is", "was", "be"], sub: "two guards" },
               { s: "Among the ruins ___ a single marble column.", c: "stands", f: ["stand", "standing", "are standing"], sub: "a single marble column" },
               { s: "At the root of these delays ___ poor planning.", c: "is", f: ["are", "were", "be"], sub: "poor planning" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: `In an inverted sentence, the subject follows the verb: "${item.sub}" requires "${item.c}".`,
         };
      },
   },
   {
      id: "sva_tricky_singular_nouns",
      tier: 5,
      build: (rng) => {
         const item = pick(
            [
               { s: "Ten miles ___ a long distance to walk today.", c: "is", f: ["are", "were", "be"], why: "A single measure of distance/time/money takes a singular verb." },
               { s: "Five hundred dollars ___ too much for that jacket.", c: "is", f: ["are", "were", "be"], why: "An amount of money treated as one sum takes a singular verb." },
               { s: "Economics ___ her strongest subject this term.", c: "is", f: ["are", "were", "be"], why: "Academic fields ending in -ics (economics, physics) take singular verbs." },
               { s: "The news from the coast ___ encouraging today.", c: "is", f: ["are", "were", "be"], why: `"News" looks plural but is an uncountable singular noun.` },
               { s: "More than one witness ___ spoken up today.", c: "has", f: ["have", "are", "were"], why: `"More than one + singular noun" grammatically takes a singular verb ("has").` },
               { s: "None of the water ___ leaked from the tank.", c: "has", f: ["have", "are", "were"], why: `With an uncountable noun ("water"), "none of" takes a singular verb.` },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: item.why,
         };
      },
   },

   // ── V2 EXPANSION: BALANCED BLUEPRINTS ACROSS TIERS 1–5 ───────────────
   {
      id: "sva_has_have_basic",
      tier: 1,
      build: (rng) => {
         const isPlural = rng() > 0.5;
         if (isPlural) {
            const sub = pick(["The twins", "Our cousins", "Those hikers", "My parents"], rng);
            const obj = pick(["two bright kayaks", "fresh oranges", "warm blankets", "extra maps"], rng);
            return {
               prompt: `Complete the sentence:\n"${sub} ___ ${obj} ready right now."`,
               answer: "have",
               distractors: ["has", "having", "is having"],
               explanation: `Plural subject ("${sub}") pairs with "have", never "has".`,
            };
         }
         const sub = pick(["The pilot", "My aunt", "That baker", "Our guide"], rng);
         const obj = pick(["a spare compass", "the front key", "a bright lantern", "two fresh loaves"], rng);
         return {
            prompt: `Complete the sentence:\n"${sub} ___ ${obj} right now."`,
            answer: "has",
            distractors: ["have", "having", "are having"],
            explanation: `Singular third-person subject ("${sub}") takes "has".`,
         };
      },
   },
   {
      id: "sva_there_is_are",
      tier: 1,
      build: (rng) => {
         const isPlural = rng() > 0.5;
         if (isPlural) {
            const item = pick(["four empty chairs", "three fresh mangoes", "two bridges", "six notebooks"], rng);
            return {
               prompt: `Complete the sentence:\n"There ___ ${item} in the hall right now."`,
               answer: "are",
               distractors: ["is", "was", "be"],
               explanation: `After "There", match the real subject that follows: "${item}" is plural → "are".`,
            };
         }
         const item = pick(["a quiet library", "an old fountain", "one spare ticket", "a sharp turn"], rng);
         return {
            prompt: `Complete the sentence:\n"There ___ ${item} right around the corner."`,
            answer: "is",
            distractors: ["are", "were", "be"],
            explanation: `After "There", the true subject "${item}" is singular → "is".`,
         };
      },
   },
   {
      id: "sva_indefinite_everyone",
      tier: 2,
      build: (rng) => {
         const pron = pick(["Everyone", "Somebody", "Nobody", "Anyone"], rng);
         const rest = pick(
            [
               { c: "knows", f: ["know", "knowing", "to know"], tail: "the shortcut home" },
               { c: "wants", f: ["want", "wanting", "to want"], tail: "a fair chance today" },
               { c: "needs", f: ["need", "needing", "to need"], tail: "clear directions right now" },
               { c: "enjoys", f: ["enjoy", "enjoying", "to enjoy"], tail: "a crisp autumn morning" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${pron} in this room ___ ${rest.tail}."`,
            answer: rest.c,
            distractors: rest.f,
            explanation: `Indefinite pronouns ending in -one/-body ("${pron}") are ALWAYS singular → "${rest.c}".`,
         };
      },
   },
   {
      id: "sva_both_several_plural",
      tier: 2,
      build: (rng) => {
         const pron = pick(["Both of the maps", "Several of the singers", "Few of the guests", "Many of the runners"], rng);
         const rest = pick(["ready right now", "waiting by the gate", "excited for tonight", "early today"], rng);
         return {
            prompt: `Complete the sentence:\n"${pron} ___ ${rest}."`,
            answer: "are",
            distractors: ["is", "was", "has been"],
            explanation: `"Both", "several", "few", and "many" are always plural subjects → "are".`,
         };
      },
   },
   {
      id: "sva_each_every_compound",
      tier: 3,
      build: (rng) => {
         const pair = pick(
            [
               "Every chair and table",
               "Each athlete and coach",
               "Every ticket and badge",
               "Each brush and palette",
            ],
            rng,
         );
         const tail = pick(["checked before noon today", "packed neatly right now", "listed on the sheet"], rng);
         return {
            prompt: `Complete the sentence:\n"${pair} ___ ${tail}."`,
            answer: "is",
            distractors: ["are", "were", "have been"],
            explanation: `When "each" or "every" precedes a compound subject ("${pair}"), the verb stays SINGULAR ("is").`,
         };
      },
   },
   {
      id: "sva_gerund_subject",
      tier: 3,
      build: (rng) => {
         const gerund = pick(
            [
               { s: "Reading novels before bed", c: "calms", f: ["calm", "calming", "are calming"], o: "a busy mind" },
               { s: "Collecting rare stamps", c: "requires", f: ["require", "requiring", "are requiring"], o: "sharp patience" },
               { s: "Solving tough puzzles", c: "sharpens", f: ["sharpen", "sharpening", "are sharpening"], o: "your memory" },
               { s: "Baking sourdough loaves", c: "takes", f: ["take", "taking", "are taking"], o: "steady practice" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${gerund.s} always ___ ${gerund.o}."`,
            answer: gerund.c,
            distractors: gerund.f,
            explanation: `A single gerund phrase ("${gerund.s}") acts as a singular subject (ignore plural objects inside it) → "${gerund.c}".`,
         };
      },
   },
   {
      id: "sva_along_with_trap",
      tier: 3,
      build: (rng) => {
         const item = pick(
            [
               { s: "The captain, along with six sailors,", c: "is", f: ["are", "were", "have been"], t: "inspecting the hull now", head: "The captain" },
               { s: "The violin, as well as two flutes,", c: "belongs", f: ["belong", "belonging", "are belonging"], t: "to the youth orchestra", head: "The violin" },
               { s: "The mayor, accompanied by aides,", c: "arrives", f: ["arrive", "arriving", "are arriving"], t: "at the plaza each morning", head: "The mayor" },
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${item.s} ___ ${item.t}."`,
            answer: item.c,
            distractors: item.f,
            explanation: `Parenthetical phrases ("along with", "as well as") do NOT make a singular subject ("${item.head}") plural.`,
         };
      },
   },
   {
      id: "sva_fractions_count_vs_mass",
      tier: 4,
      build: (rng) => {
         const isPlural = rng() > 0.5;
         if (isPlural) {
            const phrase = pick(
               ["Half of the oranges", "Most of the lanterns", "Two-thirds of the seats", "Some of the bicycles"],
               rng,
            );
            return {
               prompt: `Complete the sentence:\n"${phrase} ___ already spoken for today."`,
               answer: "are",
               distractors: ["is", "was", "has been"],
               explanation: `Fractions/quantifiers ("half of", "most of") match the object of "of": plural noun → "are".`,
            };
         }
         const phrase = pick(
            ["Half of the soup", "Most of the luggage", "Two-thirds of the sugar", "Some of the ink"],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${phrase} ___ still untouched right now."`,
            answer: "is",
            distractors: ["are", "were", "have been"],
            explanation: `Fractions/quantifiers ("half of", "most of") match the noun after "of": uncountable noun → "is".`,
         };
      },
   },
   {
      id: "sva_what_clause_subject",
      tier: 4,
      build: (rng) => {
         const item = pick(
            [
               { s: "What surprises new visitors most ___ the silence.", c: "is", f: ["are", "were", "be"], why: `A noun clause subject ("What surprises...") is singular here and matches "the silence".` },
               { s: "That she solved all seven riddles ___ impressive.", c: "is", f: ["are", "were", "be"], why: `A "That..." clause acting as a subject ALWAYS takes a singular verb ("is").` },
               { s: "Whether we sail at dawn or noon ___ on the tide.", c: "depends", f: ["depend", "depending", "are depending"], why: `A "Whether..." clause acting as a single subject takes a singular verb ("depends").` },
            ],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: item.why,
         };
      },
   },
   {
      id: "sva_book_titles_singular",
      tier: 4,
      build: (rng) => {
         const title = pick(
            [
               '"Great Expectations"',
               '"The Brothers Karamazov"',
               '"Gulliver\'s Travels"',
               '"The Canterbury Tales"',
            ],
            rng,
         );
         return {
            prompt: `Choose the right verb:\n"${title} ___ still widely read today."`,
            answer: "is",
            distractors: ["are", "were", "have been"],
            explanation: `The title of a single book, film, or work ALWAYS takes a singular verb even if its words look plural.`,
         };
      },
   },
   {
      id: "sva_one_of_those_who",
      tier: 5,
      build: (rng) => {
         const isOnly = rng() > 0.5;
         const group = pick(["sculptors", "biologists", "violinists", "architects"], rng);
         if (isOnly) {
            return {
               prompt: `Choose the right verb:\n"She is the only one of the ${group} who ___ daily."`,
               answer: "teaches",
               distractors: ["teach", "teaching", "are teaching"],
               explanation: `"The ONLY one of the ${group} who..." points strictly to ONE individual → singular verb "teaches".`,
            };
         }
         return {
            prompt: `Choose the right verb:\n"She is one of the ${group} who ___ at the academy."`,
            answer: "teach",
            distractors: ["teaches", "teaching", "is teaching"],
            explanation: `Without "only", "who" refers to the plural group "${group}" → plural verb "teach".`,
         };
      },
   },
   {
      id: "sva_many_a_singular",
      tier: 5,
      build: (rng) => {
         const noun = pick(["sailor", "pilgrim", "poet", "explorer"], rng);
         return {
            prompt: `Choose the right verb:\n"Many a brave ${noun} ___ crossed that strait."`,
            answer: "has",
            distractors: ["have", "are", "were"],
            explanation: `Despite plural meaning, the literary idiom "Many a + singular noun" strictly takes a SINGULAR verb ("has").`,
         };
      },
   },
   {
      id: "sva_singular_with_plural_complement",
      tier: 5,
      build: (rng) => {
         const item = pick(
            [
               { s: "The main cause of these errors ___ hasty edits.", c: "is", f: ["are", "were", "have been"], sub: "The main cause" },
               { s: "Her prized gift from the trip ___ three silk scarves.", c: "was", f: ["were", "are", "have been"], sub: "Her prized gift" },
               { s: "The highlight of the festival ___ the midnight fireworks.", c: "is", f: ["are", "were", "be"], sub: "The highlight" },
            ],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: `A linking verb always agrees with its SUBJECT ("${item.sub}"), never the plural complement after it.`,
         };
      },
   },
   {
      id: "sva_criteria_data_classical",
      tier: 5,
      build: (rng) => {
         const item = pick(
            [
               { s: "Every single criterion on this list ___ strictly met.", c: "is", f: ["are", "were", "have been"], why: `"Criterion" is singular ("criteria" is plural) → singular verb "is".` },
               { s: "These rare phenomena ___ still puzzling astronomers.", c: "are", f: ["is", "was", "has been"], why: `"Phenomena" is plural ("phenomenon" is singular) → plural verb "are".` },
               { s: "That startling phenomenon ___ documented worldwide.", c: "is", f: ["are", "were", "have been"], why: `"Phenomenon" is singular → singular verb "is".` },
            ],
            rng,
         );
         return {
            prompt: `Complete the sentence:\n"${item.s}"`,
            answer: item.c,
            distractors: item.f,
            explanation: item.why,
         };
      },
   },
];

export function generateGrammarAgreement(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   const bp = selectTieredItem(BLUEPRINTS, tier, rng, excludedConcepts, (b) => `sva:${b.id}`);
   const built = bp.build(rng);
   return {
      type: "english_grammar",
      difficulty: bp.tier,
      conceptKey: `sva:${bp.id}`,
      ...built,
   };
}
