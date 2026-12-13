import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { selectTieredItem } from "../distractorUtils.ts";

interface PunctuationItem {
   id: string;
   tier: DifficultyTier;
   prompt: string;
   answer: string;
   distractors: readonly [string, string, string];
   explanation: string;
}

// All items set preserveCase = true so exact casing & punctuation render faithfully!
const PUNCTUATION_BANK: readonly PunctuationItem[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   {
      id: "its_contraction_punct",
      tier: 1,
      prompt: "Which sentence uses the apostrophe correctly?",
      answer: "It's going to rain soon.",
      distractors: ["Its going to rain soon.", "Its' going to rain soon.", "It's' going to rain soon."],
      explanation: `"It's" = "It is". The apostrophe replaces the missing "i".`,
   },
   {
      id: "lets_go",
      tier: 1,
      prompt: "Choose the correctly punctuated phrase:",
      answer: "Let's start the game!",
      distractors: ["Lets start the game!", "Lets' start the game!", "Let's' start the game!"],
      explanation: `"Let's" is a contraction of "Let us" and needs an apostrophe before the "s".`,
   },
   {
      id: "singular_possessive_cat",
      tier: 1,
      prompt: "How do you show one cat owns a bowl?",
      answer: "the cat's bowl",
      distractors: ["the cats bowl", "the cats' bowl", "the cat's' bowl"],
      explanation: `For one singular owner ("cat"), add "'s" → "the cat's bowl".`,
   },
   {
      id: "capital_days",
      tier: 1,
      prompt: "Which phrase is capitalized correctly?",
      answer: "next Friday in March",
      distractors: ["next friday in March", "next Friday in march", "Next friday in march"],
      explanation: `Days of the week ("Friday") and months ("March") are always capitalized.`,
   },
   {
      id: "plural_no_apostrophe",
      tier: 1,
      prompt: "Which shop sign has NO punctuation error?",
      answer: "Fresh Apples Sold Here",
      distractors: ["Fresh Apple's Sold Here", "Fresh Apples' Sold Here", "Fresh' Apples Sold Here"],
      explanation: `Simple plurals ("Apples") NEVER take an apostrophe — that's the infamous "grocer's apostrophe".`,
   },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   {
      id: "plural_possessive_dogs",
      tier: 2,
      prompt: "Two dogs share one yard. Which is correct?",
      answer: "the dogs' yard",
      distractors: ["the dog's yard", "the dogs yard", "the dogs's yard"],
      explanation: `For a plural noun already ending in -s ("dogs"), place the apostrophe AFTER the "s": "dogs'".`,
   },
   {
      id: "irregular_possessive_children",
      tier: 2,
      prompt: "Books belonging to children — which is right?",
      answer: "children's books",
      distractors: ["childrens' books", "childrens books", "children books'"],
      explanation: `Irregular plurals not ending in -s ("children", "women") take "'s" → "children's".`,
   },
   {
      id: "capital_languages",
      tier: 2,
      prompt: "Which sentence uses capitalization correctly?",
      answer: "She studies Spanish and history.",
      distractors: [
         "She studies spanish and history.",
         "She studies Spanish and History.",
         "She studies spanish and History.",
      ],
      explanation: `Languages ("Spanish") are always capitalized; general school subjects ("history") are lowercase.`,
   },
   {
      id: "decade_plural",
      tier: 2,
      prompt: "Which way of writing the decade is standard?",
      answer: "the 1990s",
      distractors: ["the 1990's", "the 1990s'", "the 19'90s"],
      explanation: `Plural decades take a plain "s" with no apostrophe: "the 1990s" (or "'90s" for omitted digits).`,
   },
   {
      id: "dont_contraction",
      tier: 2,
      prompt: "Which contraction is punctuated correctly?",
      answer: "won't",
      distractors: ["wo'nt", "wont'", "w'ont"],
      explanation: `The apostrophe goes where the letters are omitted ("will not" → "won't").`,
   },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   {
      id: "two_weeks_notice",
      tier: 3,
      prompt: "Choose the correct possessive time expression:",
      answer: "two weeks' notice",
      distractors: ["two week's notice", "two weeks notice", "two's week notice"],
      explanation: `"Two weeks" is plural possessive ("notice of two weeks"), so the apostrophe goes after "weeks".`,
   },
   {
      id: "semicolon_clauses",
      tier: 3,
      prompt: "Which sentence fixes the comma splice cleanly?",
      answer: "Rain fell; we stayed inside.",
      distractors: [
         "Rain fell, we stayed inside.",
         "Rain fell: we stayed inside.",
         "Rain fell; because we stayed.",
      ],
      explanation: `Use a semicolon (not a bare comma) to join two closely related independent clauses.`,
   },
   {
      id: "compound_hyphen_age",
      tier: 3,
      prompt: "Which compound modifier before a noun is right?",
      answer: "a five-year-old boy",
      distractors: ["a five-years-old boy", "a five year old boy", "a five-year old boy"],
      explanation: `Hyphenate compound age modifiers before a noun and keep "year" singular: "a five-year-old boy".`,
   },
   {
      id: "well_known_position",
      tier: 3,
      prompt: "Which phrase uses the hyphen properly?",
      answer: "a well-known sculptor",
      distractors: ["a well known-sculptor", "a well-known-sculptor", "a well, known sculptor"],
      explanation: `Hyphenate a compound adjective ("well-known") when it comes directly BEFORE the noun it modifies.`,
   },
   {
      id: "womens_team",
      tier: 3,
      prompt: "A championship for women — pick the right form:",
      answer: "the women's final",
      distractors: ["the womens' final", "the womens final", "the woman's' final"],
      explanation: `"Women" is already plural without -s, so add "'s" → "women's".`,
   },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   {
      id: "ly_adverb_no_hyphen",
      tier: 4,
      prompt: "Which modifier should NOT have a hyphen?",
      answer: "a highly skilled pilot",
      distractors: ["a highly-skilled pilot", "a highly-skilled-pilot", "a high-ly skilled pilot"],
      explanation: `Never hyphenate an adverb ending in "-ly" ("highly") with the adjective that follows it.`,
   },
   {
      id: "joint_possession",
      tier: 4,
      prompt: "Sam and Mia co-own ONE bakery. Which is right?",
      answer: "Sam and Mia's bakery",
      distractors: ["Sam's and Mia's bakery", "Sam and Mias' bakery", "Sam's and Mia bakery"],
      explanation: `For joint ownership of one item, put "'s" only on the final name: "Sam and Mia's bakery".`,
   },
   {
      id: "colon_complete_clause",
      tier: 4,
      prompt: "Which sentence uses a colon correctly?",
      answer: "Pack three items: map, rope, lamp.",
      distractors: [
         "Pack: map, rope, and lamp.",
         "You need: map, rope, lamp.",
         "Items include: map, rope, lamp.",
      ],
      explanation: `A colon introducing a list must follow a complete independent clause — never split a verb from its objects.`,
   },
   {
      id: "semicolon_however",
      tier: 4,
      prompt: "Which punctuates 'however' between two clauses?",
      answer: "We ran; however, we missed it.",
      distractors: [
         "We ran, however, we missed it.",
         "We ran; however we missed it.",
         "We ran, however; we missed it.",
      ],
      explanation: `Conjunctive adverbs ("however", "therefore") linking two clauses take "; however," — semicolon before, comma after.`,
   },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   {
      id: "separate_possession",
      tier: 5,
      prompt: "Leo and Ava each wrote a SEPARATE book. Pick right:",
      answer: "Leo's and Ava's novels",
      distractors: ["Leo and Ava's novels", "Leo and Avas' novels", "Leos' and Avas' novels"],
      explanation: `For separate ownership, attach "'s" to BOTH owners: "Leo's and Ava's novels".`,
   },
   {
      id: "em_dash_appositive",
      tier: 5,
      prompt: "Which punctuates a mid-sentence aside cleanly?",
      answer: "My goal—clarity—never changed.",
      distractors: [
         "My goal—clarity, never changed.",
         "My goal, clarity—never changed.",
         "My goal; clarity; never changed.",
      ],
      explanation: `Parenthetical punctuation must match on both sides (paired em-dashes or paired commas, never mixed).`,
   },
   {
      id: "bosses_plural_poss",
      tier: 5,
      prompt: "Offices belonging to several bosses — pick right:",
      answer: "the bosses' offices",
      distractors: ["the boss's offices", "the bosses's offices", "the bosse's offices"],
      explanation: `Plural of "boss" is "bosses"; add only an apostrophe after the plural -s → "the bosses' offices".`,
   },
   {
      id: "north_direction_cap",
      tier: 5,
      prompt: "Which capitalizes compass directions properly?",
      answer: "Drive north to reach the South.",
      distractors: [
         "Drive North to reach the South.",
         "Drive north to reach the south.",
         "Drive North to reach the south.",
      ],
      explanation: `Compass directions ("drive north") stay lowercase; named geographic regions ("the South") are capitalized.`,
   },

   // ── V2 EXPANSION: TIER 1 ─────────────────────────────────────────────
   {
      id: "direct_address_comma",
      tier: 1,
      prompt: "Which sentence uses a comma for direct address?",
      answer: "Let's eat, Grandma!",
      distractors: ["Let's eat Grandma!", "Let's, eat Grandma!", "Lets eat, Grandma!"],
      explanation: `Commas save lives! Always put a comma before a name you are directly addressing.`,
   },
   {
      id: "question_end_mark",
      tier: 1,
      prompt: "Which sentence has the right end punctuation?",
      answer: "Did you lock the front gate?",
      distractors: [
         "Did you lock the front gate.",
         "Did you lock the front gate!",
         "Did you lock, the front gate?",
      ],
      explanation: `A direct question always ends with a question mark (?).`,
   },
   {
      id: "youre_contraction",
      tier: 1,
      prompt: "Choose the correct contraction for 'you are':",
      answer: "You're right on time.",
      distractors: [
         "Your right on time.",
         "Your'e right on time.",
         "Youre' right on time.",
      ],
      explanation: `"You're" contracts "you are" — the apostrophe replaces the missing "a".`,
   },
   {
      id: "capital_seasons",
      tier: 1,
      prompt: "Which sentence capitalizes seasons correctly?",
      answer: "Leaves turn gold every autumn.",
      distractors: [
         "Leaves turn gold every Autumn.",
         "leaves turn gold every autumn.",
         "Leaves turn Gold every autumn.",
      ],
      explanation: `Seasons (spring, summer, autumn, winter) stay lowercase unless starting a sentence or title.`,
   },
   {
      id: "list_commas_basic",
      tier: 1,
      prompt: "Which grocery list is punctuated cleanly?",
      answer: "Buy bread, milk, and honey.",
      distractors: [
         "Buy bread milk and honey.",
         "Buy, bread, milk, and, honey.",
         "Buy bread; milk; and honey.",
      ],
      explanation: `Use commas to separate three or more simple items in a series.`,
   },
   {
      id: "cant_contraction",
      tier: 1,
      prompt: "Which contraction of 'cannot' is punctuated right?",
      answer: "I can't open this jar.",
      distractors: [
         "I ca'nt open this jar.",
         "I cant' open this jar.",
         "I c'ant open this jar.",
      ],
      explanation: `The apostrophe goes where "no" is omitted from "cannot" → "can't".`,
   },

   // ── V2 EXPANSION: TIER 2 ─────────────────────────────────────────────
   {
      id: "whose_vs_whos_punct",
      tier: 2,
      prompt: "Ask who owns the umbrella — pick the right sentence:",
      answer: "Whose umbrella is by the door?",
      distractors: [
         "Who's umbrella is by the door?",
         "Whos' umbrella is by the door?",
         "Whose's umbrella is by the door?",
      ],
      explanation: `"Whose" shows possession (no apostrophe); "Who's" always means "Who is" or "Who has".`,
   },
   {
      id: "theyre_contraction",
      tier: 2,
      prompt: "Choose the correctly punctuated contraction:",
      answer: "They're arriving at dusk.",
      distractors: [
         "Their arriving at dusk.",
         "There arriving at dusk.",
         "Theyre' arriving at dusk.",
      ],
      explanation: `"They're" = "They are". Never confuse it with possessive "their" or place "there".`,
   },
   {
      id: "intro_clause_comma",
      tier: 2,
      prompt: "Which sentence punctuates an opening clause right?",
      answer: "When the rain stopped, we left.",
      distractors: [
         "When the rain stopped we left.",
         "When, the rain stopped, we left.",
         "When the rain; stopped we left.",
      ],
      explanation: `Put a comma after an introductory dependent clause ("When the rain stopped,").`,
   },
   {
      id: "men_possessive",
      tier: 2,
      prompt: "Coats belonging to several men — pick the right phrase:",
      answer: "the men's coats",
      distractors: ["the mens' coats", "the mens coats", "the men coats'"],
      explanation: `Irregular plurals not ending in -s ("men", "women", "people") take "'s" → "men's".`,
   },
   {
      id: "plural_acronyms",
      tier: 2,
      prompt: "Which plural abbreviation has NO apostrophe error?",
      answer: "She owns twenty DVDs.",
      distractors: [
         "She owns twenty DVD's.",
         "She owns twenty DVDs'.",
         "She owns twenty DVD's'.",
      ],
      explanation: `Standard style forms plural acronyms with plain "-s" and no apostrophe ("DVDs", "PCs").`,
   },
   {
      id: "indirect_question_end",
      tier: 2,
      prompt: "Which indirect question has the right end mark?",
      answer: "I wondered when the bus left.",
      distractors: [
         "I wondered when the bus left?",
         "I wondered, when the bus left?",
         "I wondered: when the bus left?",
      ],
      explanation: `Indirect questions are declarative statements and end with a period, not a question mark.`,
   },

   // ── V2 EXPANSION: TIER 3 ─────────────────────────────────────────────
   {
      id: "compound_age_before_noun",
      tier: 3,
      prompt: "Which compound modifier is hyphenated properly?",
      answer: "a ten-year-old oak",
      distractors: ["a ten year old oak", "a ten-year old oak", "a ten year-old oak"],
      explanation: `Hyphenate multi-word age modifiers directly BEFORE a noun ("ten-year-old oak").`,
   },
   {
      id: "compound_age_after_verb",
      tier: 3,
      prompt: "Which age predicate is punctuated properly?",
      answer: "That oak is ten years old.",
      distractors: [
         "That oak is ten-years-old.",
         "That oak is ten-year-old.",
         "That oak is ten years-old.",
      ],
      explanation: `Drop the hyphens when the age phrase follows the verb ("is ten years old").`,
   },
   {
      id: "no_ly_hyphen",
      tier: 3,
      prompt: "Which modifier avoids an unnecessary hyphen?",
      answer: "a highly skilled pilot",
      distractors: [
         "a highly-skilled pilot",
         "a highly, skilled pilot",
         "a highly' skilled pilot",
      ],
      explanation: `Never hyphenate an adverb ending in "-ly" with the adjective it modifies ("highly skilled").`,
   },
   {
      id: "colon_explanation",
      tier: 3,
      prompt: "Which sentence uses a colon to introduce a punchline?",
      answer: "She had one rule: stay calm.",
      distractors: [
         "She had: one rule stay calm.",
         "She: had one rule, stay calm.",
         "She had one rule; stay calm:",
      ],
      explanation: `Place the colon right after a complete independent clause to spotlight the explanation.`,
   },
   {
      id: "plural_teachers_lounge",
      tier: 3,
      prompt: "A lounge shared by many teachers — pick right:",
      answer: "the teachers' lounge",
      distractors: [
         "the teacher's lounge",
         "the teachers lounge",
         "the teachers's lounge",
      ],
      explanation: `For a plural noun ending in -s ("teachers"), put the apostrophe AFTER the "s".`,
   },
   {
      id: "title_before_vs_after",
      tier: 3,
      prompt: "Which capitalizes the job title correctly?",
      answer: "We met Mayor Chen, our mayor.",
      distractors: [
         "We met mayor Chen, our Mayor.",
         "We met Mayor Chen, our Mayor.",
         "We met mayor Chen, our mayor.",
      ],
      explanation: `Capitalize a formal title directly before a name ("Mayor Chen"), lowercase it standing alone.`,
   },

   // ── V2 EXPANSION: TIER 4 ─────────────────────────────────────────────
   {
      id: "nonrestrictive_commas",
      tier: 4,
      prompt: "Maya has ONLY ONE brother. Which sentence is right?",
      answer: "My brother, Leo, lives in Rome.",
      distractors: [
         "My brother Leo, lives in Rome.",
         "My brother, Leo lives in Rome.",
         "My, brother Leo lives in Rome.",
      ],
      explanation: `When an appositive name is nonessential (only one brother), enclose it in PAIRED commas.`,
   },
   {
      id: "semicolon_complex_list",
      tier: 4,
      prompt: "Which punctuates a list whose items contain commas?",
      answer: "Lagos, NG; Accra, GH; Dakar, SN",
      distractors: [
         "Lagos, NG, Accra, GH, Dakar, SN",
         "Lagos; NG, Accra; GH, Dakar; SN",
         "Lagos: NG; Accra: GH; Dakar: SN",
      ],
      explanation: `Use "super-commas" (semicolons) to separate list items that already contain internal commas.`,
   },
   {
      id: "joint_possession",
      tier: 4,
      prompt: "Ben and Mia co-own ONE bakery together. Pick right:",
      answer: "Ben and Mia's bakery",
      distractors: [
         "Ben's and Mia's bakery",
         "Ben and Mias' bakery",
         "Bens' and Mia's bakery",
      ],
      explanation: `For joint ownership of one thing, put "'s" ONLY on the final owner ("Ben and Mia's").`,
   },
   {
      id: "compound_re_sign",
      tier: 4,
      prompt: "Which sentence means 'sign the contract AGAIN'?",
      answer: "She agreed to re-sign today.",
      distractors: [
         "She agreed to resign today.",
         "She agreed to re'sign today.",
         "She agreed to re;sign today.",
      ],
      explanation: `A clarifier hyphen distinguishes "re-sign" (sign again) from "resign" (quit a job).`,
   },
   {
      id: "no_comma_subject_verb",
      tier: 4,
      prompt: "Which sentence avoids splitting subject from verb?",
      answer: "The tallest cedar fell at noon.",
      distractors: [
         "The tallest cedar, fell at noon.",
         "The tallest, cedar fell at noon.",
         "The tallest cedar; fell at noon.",
      ],
      explanation: `Never place a single comma directly between a subject ("The tallest cedar") and its verb ("fell").`,
   },
   {
      id: "semicolon_therefore",
      tier: 4,
      prompt: "Which punctuates 'therefore' joining two clauses?",
      answer: "Ice formed; therefore, we stopped.",
      distractors: [
         "Ice formed, therefore, we stopped.",
         "Ice formed; therefore we stopped.",
         "Ice formed, therefore; we stopped.",
      ],
      explanation: `Joining two independent clauses with "therefore" requires "; therefore," (semicolon + comma).`,
   },

   // ── V2 EXPANSION: TIER 5 ─────────────────────────────────────────────
   {
      id: "suspended_hyphen",
      tier: 5,
      prompt: "Which uses a suspended hyphen cleanly?",
      answer: "short- and long-term goals",
      distractors: [
         "short and long-term goals",
         "short-and long-term goals",
         "short - and long - term goals",
      ],
      explanation: `A suspended hyphen ("short- and long-term") shows that both prefixes share "-term".`,
   },
   {
      id: "gerund_possessive_punct",
      tier: 5,
      prompt: "Which formal possessive-with-gerund sentence is right?",
      answer: "We applauded Maya's winning.",
      distractors: [
         "We applauded Mayas' winning.",
         "We applauded Mayas winning.",
         "We applauded Maya's, winning.",
      ],
      explanation: `In formal grammar, a noun before a gerund ("winning") takes the possessive ("Maya's winning").`,
   },
   {
      id: "its_vs_its_possessive_t5",
      tier: 5,
      prompt: "Which sentence uses 'its' and 'it's' BOTH correctly?",
      answer: "It's clear the fox lost its den.",
      distractors: [
         "Its clear the fox lost it's den.",
         "It's clear the fox lost it's den.",
         "Its clear the fox lost its den.",
      ],
      explanation: `"It's" = "It is"; possessive "its" NEVER takes an apostrophe (just like "his" and "hers").`,
   },
   {
      id: "colon_no_prep_split",
      tier: 5,
      prompt: "Which colon usage is strictly standard?",
      answer: "Bring three tools: saw, axe, rope.",
      distractors: [
         "Bring tools such as: saw, axe, rope.",
         "The kit consists of: saw, axe, rope.",
         "You will need: saw, axe, and rope.",
      ],
      explanation: `A colon requires a complete independent clause before it — never put it right after "such as" or "of".`,
   },
   {
      id: "compound_two_word_adj_t5",
      tier: 5,
      prompt: "Which prevents a garden-path ambiguity best?",
      answer: "a man-eating shark",
      distractors: [
         "a man eating shark",
         "a man-eating-shark",
         "a man, eating shark",
      ],
      explanation: `"A man-eating shark" is a shark that eats people; without the hyphen, "a man eating shark" is a diner eating shark meat!`,
   },
   {
      id: "proper_adj_cap_t5",
      tier: 5,
      prompt: "Which capitalizes proper adjectives accurately?",
      answer: "We drank Swiss cocoa in winter.",
      distractors: [
         "We drank swiss cocoa in Winter.",
         "We drank Swiss Cocoa in winter.",
         "We drank Swiss cocoa in Winter.",
      ],
      explanation: `Proper adjectives derived from countries ("Swiss") are capitalized; common nouns ("cocoa") and seasons ("winter") are not.`,
   },
];

export function generatePunctuationMechanics(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   const item = selectTieredItem(PUNCTUATION_BANK, tier, rng, excludedConcepts, (p) => `punct:${p.id}`);
   return {
      type: "english_punctuation",
      prompt: item.prompt,
      answer: item.answer,
      distractors: [...item.distractors],
      explanation: item.explanation,
      preserveCase: true,
      difficulty: item.tier,
      conceptKey: `punct:${item.id}`,
   };
}
