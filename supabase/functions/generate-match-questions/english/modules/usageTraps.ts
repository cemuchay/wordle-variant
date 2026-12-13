import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pick, selectTieredItem } from "../distractorUtils.ts";

interface UsageTrapItem {
   id: string;
   tier: DifficultyTier;
   frames: readonly string[];
   answer: string;
   distractors: readonly string[];
   explanation: string;
}

const USAGE_TRAPS: readonly UsageTrapItem[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   {
      id: "their_possessive",
      tier: 1,
      frames: [
         "The hikers left ___ backpacks near the trailhead.",
         "Both teams celebrated ___ victory together.",
      ],
      answer: "their",
      distractors: ["there", "they're", "theirs"],
      explanation: `"Their" shows possession (belonging to them). "There" = place; "they're" = they are.`,
   },
   {
      id: "youre_contraction",
      tier: 1,
      frames: [
         "Call me as soon as ___ ready to leave.",
         "I think ___ going to love this novel.",
      ],
      answer: "you're",
      distractors: ["your", "yours", "yore"],
      explanation: `"You're" is short for "you are". Test it by expanding the contraction.`,
   },
   {
      id: "its_possessive",
      tier: 1,
      frames: [
         "The fox curled ___ tail against the snow.",
         "Every planet follows ___ own orbit.",
      ],
      answer: "its",
      distractors: ["it's", "its'", "it"],
      explanation: `Possessive "its" has NO apostrophe (just like his/hers). "It's" only means "it is" or "it has".`,
   },
   {
      id: "too_excess",
      tier: 1,
      frames: [
         "This suitcase is ___ heavy to lift alone.",
         "The coffee was ___ hot to drink right away.",
      ],
      answer: "too",
      distractors: ["to", "two", "tow"],
      explanation: `"Too" means "excessively" or "also" (remember: it has an extra "o").`,
   },
   {
      id: "lose_loose",
      tier: 1,
      frames: [
         "Tighten the strap so you don't ___ your camera.",
         "If we miss this turn, we will ___ ten minutes.",
      ],
      answer: "lose",
      distractors: ["loose", "loss", "loosen"],
      explanation: `"Lose" (one 'o') is the verb meaning to misplace or fail to win; "loose" (two 'o's) means not tight.`,
   },
   {
      id: "weather_whether",
      tier: 1,
      frames: [
         "I am not sure ___ the museum opens on Sunday.",
         "She asked ___ we preferred tea or water.",
      ],
      answer: "whether",
      distractors: ["weather", "wether", "whither"],
      explanation: `"Whether" introduces alternatives or doubt; "weather" refers to rain, sun, and climate.`,
   },
   {
      id: "brake_break",
      tier: 1,
      frames: [
         "Press the ___ pedal gently on wet roads.",
         "The cyclist pulled the hand ___ at the corner.",
      ],
      answer: "brake",
      distractors: ["break", "broke", "braking"],
      explanation: `"Brake" stops a vehicle; "break" means to shatter or take a pause.`,
   },
   {
      id: "peace_piece",
      tier: 1,
      frames: [
         "Could you save me a ___ of that lemon cake?",
         "One puzzle ___ is still hiding under the rug.",
      ],
      answer: "piece",
      distractors: ["peace", "pease", "pies"],
      explanation: `"Piece" (with "pie" inside it) means a portion; "peace" means calm or absence of war.`,
   },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   {
      id: "affect_verb",
      tier: 2,
      frames: [
         "Poor sleep can seriously ___ your focus.",
         "How will the new tariff ___ small farms?",
      ],
      answer: "affect",
      distractors: ["effect", "infect", "defect"],
      explanation: `Memory hook: Affect = Action (verb to influence); Effect = End result (noun).`,
   },
   {
      id: "effect_noun",
      tier: 2,
      frames: [
         "The medicine had an immediate calming ___.",
         "What was the main ___ of the policy change?",
      ],
      answer: "effect",
      distractors: ["affect", "afflict", "defect"],
      explanation: `"Effect" is the noun meaning result or outcome (Effect = End result).`,
   },
   {
      id: "fewer_countable",
      tier: 2,
      frames: [
         "This lane is for shoppers with ten items or ___.",
         "We made ___ mistakes on the second draft.",
      ],
      answer: "fewer",
      distractors: ["less", "lesser", "fewest"],
      explanation: `Use "fewer" for countable plurals (items, mistakes) and "less" for uncountable amounts (water, time).`,
   },
   {
      id: "less_uncountable",
      tier: 2,
      frames: [
         "Add ___ sugar if you prefer a tart sauce.",
         "We have ___ time than we originally thought.",
      ],
      answer: "less",
      distractors: ["fewer", "few", "lesser"],
      explanation: `Use "less" for uncountable mass nouns like sugar, water, or time.`,
   },
   {
      id: "then_than",
      tier: 2,
      frames: [
         "The mountain trail was steeper ___ we expected.",
         "This laptop runs much quieter ___ my old one.",
      ],
      answer: "than",
      distractors: ["then", "that", "there"],
      explanation: `"Than" (with an 'a') is for comparisons; "then" (with an 'e') is for time/sequence.`,
   },
   {
      id: "accept_except",
      tier: 2,
      frames: [
         "Every runner finished the race ___ one.",
         "The store is open every day ___ Sunday.",
      ],
      answer: "except",
      distractors: ["accept", "expect", "aspect"],
      explanation: `"Except" means excluding ("ex-" = out); "accept" means to receive willingly.`,
   },
   {
      id: "advice_advise",
      tier: 2,
      frames: [
         "My mentor gave me valuable ___ before the interview.",
         "Good ___ is often easier to give than to follow.",
      ],
      answer: "advice",
      distractors: ["advise", "advised", "advising"],
      explanation: `"Advice" (with 'c', rhymes with "ice") is a noun; "advise" (with 's') is the verb.`,
   },
   {
      id: "desert_dessert",
      tier: 2,
      frames: [
         "We ordered warm apple pie for ___.",
         "Save room for ___ after the main course.",
      ],
      answer: "dessert",
      distractors: ["desert", "deserts", "deserted"],
      explanation: `"Dessert" has two 's's — remember: you always want seconds of Strawberry Shortcake!`,
   },
   {
      id: "stationary_stationery",
      tier: 2,
      frames: [
         "She wrote the thank-you note on cream ___.",
         "The shop sells fountain pens and fine ___.",
      ],
      answer: "stationery",
      distractors: ["stationary", "stationer", "stationed"],
      explanation: `"Stationery" with an 'e' is for Envelopes and paper; "stationary" with an 'a' means standing still.`,
   },
   {
      id: "whose_whos",
      tier: 2,
      frames: [
         "Do you know ___ umbrella was left by the door?",
         "The artist ___ mural won the prize is here.",
      ],
      answer: "whose",
      distractors: ["who's", "whom", "whos"],
      explanation: `"Whose" shows ownership; "who's" strictly means "who is" or "who has".`,
   },
   {
      id: "breath_breathe",
      tier: 2,
      frames: [
         "Step outside and ___ the crisp mountain air.",
         "Divers learn to ___ slowly underwater.",
      ],
      answer: "breathe",
      distractors: ["breath", "breathed", "breadth"],
      explanation: `"Breathe" (with a final 'e') is the verb; "breath" (no 'e') is the noun.`,
   },
   {
      id: "passed_past",
      tier: 2,
      frames: [
         "Two hours ___ before the fog finally lifted.",
         "She ___ the final driving exam on her first try.",
      ],
      answer: "passed",
      distractors: ["past", "pass", "passing"],
      explanation: `"Passed" is the past tense of the verb "pass"; "past" is a noun, adjective, or preposition.`,
   },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   {
      id: "complement_compliment",
      tier: 3,
      frames: [
         "That bold scarf will ___ your dark coat nicely.",
         "Her analytical skill ___ his creative vision.",
      ],
      answer: "complement",
      distractors: ["compliment", "compliant", "implement"],
      explanation: `"Complement" (with 'e') means to complete or enhance; "compliment" (with 'i') means to praise.`,
   },
   {
      id: "compliment_praise",
      tier: 3,
      frames: [
         "He paid the chef a sincere ___ on the soup.",
         "She blushed at the unexpected ___.",
      ],
      answer: "compliment",
      distractors: ["complement", "component", "compliant"],
      explanation: `"Compliment" (with 'i': "I like praising you") means an expression of admiration.`,
   },
   {
      id: "principle_principal",
      tier: 3,
      frames: [
         "She refused to compromise her core ___.",
         "Gravity is a basic ___ of physics.",
      ],
      answer: "principle",
      distractors: ["principal", "principals", "principled"],
      explanation: `"Principle" (ends in -le like "rule") means a fundamental truth or moral rule; "principal" = main/school head.`,
   },
   {
      id: "who_whom",
      tier: 3,
      frames: [
         "To ___ should I address this formal letter?",
         "The colleague with ___ I worked speaks five languages.",
      ],
      answer: "whom",
      distractors: ["who", "whose", "which"],
      explanation: `After a preposition ("to", "with"), use the object pronoun "whom" (test: replace with "him").`,
   },
   {
      id: "imply_infer",
      tier: 3,
      frames: [
         "From his tone, I could ___ that he was worried.",
         "Readers can ___ the ending from the final clue.",
      ],
      answer: "infer",
      distractors: ["imply", "impel", "refer"],
      explanation: `Speakers/writers IMPLY (hint); listeners/readers INFER (conclude from evidence).`,
   },
   {
      id: "emigrate_immigrate",
      tier: 3,
      frames: [
         "Her grandparents chose to ___ from Ireland in 1920.",
         "Many scholars ___ from their homeland during the crisis.",
      ],
      answer: "emigrate",
      distractors: ["immigrate", "migrate", "immerse"],
      explanation: `"Emigrate" = Exit a country ("from"); "Immigrate" = come Into a new country ("to").`,
   },
   {
      id: "allusion_illusion",
      tier: 3,
      frames: [
         "The poem contains a clever ___ to Greek mythology.",
         "Her speech made a brief ___ to Shakespeare.",
      ],
      answer: "allusion",
      distractors: ["illusion", "delusion", "elusion"],
      explanation: `"Allusion" is an indirect reference; "illusion" is a deceptive visual trick or false impression.`,
   },
   {
      id: "council_counsel",
      tier: 3,
      frames: [
         "The lawyer offered wise ___ before the hearing.",
         "When in doubt, seek the ___ of someone experienced.",
      ],
      answer: "counsel",
      distractors: ["council", "consul", "cancel"],
      explanation: `"Counsel" means advice or legal guidance; "council" is an assembly or governing board.`,
   },
   {
      id: "cite_site_sight",
      tier: 3,
      frames: [
         "Always ___ your sources at the end of an essay.",
         "The judge asked the attorney to ___ a precedent.",
      ],
      answer: "cite",
      distractors: ["site", "sight", "side"],
      explanation: `"Cite" = quote as evidence (like "citation"); "site" = location; "sight" = vision.`,
   },
   {
      id: "ensure_insure",
      tier: 3,
      frames: [
         "Double-check the lock to ___ the door is secure.",
         "Clear labels help ___ no mix-ups occur.",
      ],
      answer: "ensure",
      distractors: ["insure", "assure", "endure"],
      explanation: `"Ensure" = make certain; "insure" = protect financially with insurance; "assure" = reassure a person.`,
   },
   {
      id: "lay_lie_present",
      tier: 3,
      frames: [
         "Please ___ the folders flat on my desk.",
         "Be careful where you ___ those fragile glasses.",
      ],
      answer: "lay",
      distractors: ["lie", "lain", "lying"],
      explanation: `"Lay" requires a direct object (you lay something down); "lie" has no object (you lie down).`,
   },
   {
      id: "coarse_course",
      tier: 3,
      frames: [
         "Use ___ sea salt to season the roasted potatoes.",
         "The burlap sack felt ___ against her hands.",
      ],
      answer: "coarse",
      distractors: ["course", "corps", "corse"],
      explanation: `"Coarse" means rough in texture or manners; "course" means path, class, or meal stage.`,
   },
   {
      id: "pedal_peddle",
      tier: 3,
      frames: [
         "Merchants used to ___ spices from village to village.",
         "Beware of ads that ___ miracle cures online.",
      ],
      answer: "peddle",
      distractors: ["pedal", "petal", "puddle"],
      explanation: `"Peddle" means to sell goods door-to-door or promote; "pedal" is a foot lever on a bike or piano.`,
   },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   {
      id: "disinterested",
      tier: 4,
      frames: [
         "A fair judge must remain completely ___ in the verdict.",
         "Both sides requested a ___ mediator to settle the dispute.",
      ],
      answer: "disinterested",
      distractors: ["uninterested", "indifferent", "detachedly"],
      explanation: `"Disinterested" means impartial/unbiased; "uninterested" means bored or lacking curiosity.`,
   },
   {
      id: "elicit_illicit",
      tier: 4,
      frames: [
         "The comedian's remark failed to ___ a single laugh.",
         "Her probing question managed to ___ the truth.",
      ],
      answer: "elicit",
      distractors: ["illicit", "explicit", "implicit"],
      explanation: `"Elicit" (verb) means to draw out a response; "illicit" (adjective) means unlawful or forbidden.`,
   },
   {
      id: "discrete_discreet",
      tier: 4,
      frames: [
         "The course is divided into five ___ modules.",
         "Data was sorted into ___ categories with no overlap.",
      ],
      answer: "discrete",
      distractors: ["discreet", "decreet", "secret"],
      explanation: `"Discrete" (the 't' separates the two 'e's!) means distinct/separate; "discreet" means tactful/private.`,
   },
   {
      id: "discreet_tactful",
      tier: 4,
      frames: [
         "Please be ___ and keep this promotion confidential.",
         "A ___ waiter cleared the spill without making a scene.",
      ],
      answer: "discreet",
      distractors: ["discrete", "decreed", "discredit"],
      explanation: `"Discreet" means careful, tactful, and mindful of privacy; "discrete" means separate.`,
   },
   {
      id: "allude_elude",
      tier: 4,
      frames: [
         "The suspect managed to ___ capture for three days.",
         "The exact name of that song continues to ___ me.",
      ],
      answer: "elude",
      distractors: ["allude", "delude", "illude"],
      explanation: `"Elude" = Escape or evade; "allude" = refer to indirectly.`,
   },
   {
      id: "flout_flaunt",
      tier: 4,
      frames: [
         "Drivers who ___ speed limits risk losing their permit.",
         "The company cannot openly ___ safety regulations.",
      ],
      answer: "flout",
      distractors: ["flaunt", "taunt", "float"],
      explanation: `"Flout" means to openly defy a rule; "flaunt" means to show off ostentatiously.`,
   },
   {
      id: "prescribe_proscribe",
      tier: 4,
      frames: [
         "Strict local laws ___ smoking inside public parks.",
         "The treaty was written to ___ chemical weapons.",
      ],
      answer: "proscribe",
      distractors: ["prescribe", "subscribe", "inscribe"],
      explanation: `"Proscribe" means to forbid or outlaw; "prescribe" means to recommend or authorize.`,
   },
   {
      id: "tortuous_torturous",
      tier: 4,
      frames: [
         "The cyclist climbed a ___ mountain road full of hairpins.",
         "The river follows a ___ path through the canyon.",
      ],
      answer: "tortuous",
      distractors: ["torturous", "tortured", "torrid"],
      explanation: `"Tortuous" means full of twists and turns; "torturous" means excruciatingly painful.`,
   },
   {
      id: "defuse_diffuse",
      tier: 4,
      frames: [
         "A timely joke helped ___ the tense argument.",
         "Trained specialists arrived to ___ the crisis.",
      ],
      answer: "defuse",
      distractors: ["diffuse", "refuse", "infuse"],
      explanation: `"Defuse" = remove the fuse / calm tension; "diffuse" = spread widely or scatter.`,
   },
   {
      id: "palate_palette",
      tier: 4,
      frames: [
         "The painter mixed warm ochres on her wooden ___.",
         "The designer chose a muted autumn ___ for the room.",
      ],
      answer: "palette",
      distractors: ["palate", "pallet", "pellet"],
      explanation: `"Palette" = artist's paint board or range of hues; "palate" = roof of mouth/taste; "pallet" = shipping platform.`,
   },
   {
      id: "climactic_climatic",
      tier: 4,
      frames: [
         "The orchestra swelled during the opera's ___ finale.",
         "The novel builds steadily toward a ___ courtroom scene.",
      ],
      answer: "climactic",
      distractors: ["climatic", "climaxed", "eclectic"],
      explanation: `"Climactic" (with a 'c') relates to a climax; "climatic" relates to weather/climate.`,
   },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   {
      id: "apprise_appraise",
      tier: 5,
      frames: [
         "Please ___ the committee of any sudden changes.",
         "She called to ___ him of the latest findings.",
      ],
      answer: "apprise",
      distractors: ["appraise", "uprise", "comprise"],
      explanation: `"Apprise" means to inform or notify; "appraise" means to evaluate the worth of something.`,
   },
   {
      id: "bated_breath",
      tier: 5,
      frames: [
         "The crowd waited with ___ breath for the verdict.",
         "Fans watched the final penalty with ___ breath.",
      ],
      answer: "bated",
      distractors: ["baited", "abated", "batted"],
      explanation: `"Bated" is short for "abated" (held in suspense), NOT "baited" like a fishing hook.`,
   },
   {
      id: "pore_pour",
      tier: 5,
      frames: [
         "Historians love to ___ over medieval manuscripts.",
         "She stayed up late to ___ over the contract.",
      ],
      answer: "pore",
      distractors: ["pour", "poor", "peer"],
      explanation: `"Pore over" means to study intently; "pour" means to make a liquid flow.`,
   },
   {
      id: "reign_rein",
      tier: 5,
      frames: [
         "The new director was given free ___ over the project.",
         "Central banks tried to ___ in rising inflation.",
      ],
      answer: "rein",
      distractors: ["reign", "rain", "rains"],
      explanation: `"Rein" comes from horse riding (control / free rein / rein in); "reign" means royal rule.`,
   },
   {
      id: "hoard_horde",
      tier: 5,
      frames: [
         "A ___ of enthusiastic fans surged toward the stage.",
         "The museum welcomed a ___ of holiday visitors.",
      ],
      answer: "horde",
      distractors: ["hoard", "herd", "board"],
      explanation: `"Horde" (with 'e') is a large crowd; "hoard" (with 'a') is a hidden stash of goods.`,
   },
   {
      id: "whet_appetite",
      tier: 5,
      frames: [
         "That brief trailer was enough to ___ our appetite.",
         "The starter course served only to ___ his hunger.",
      ],
      answer: "whet",
      distractors: ["wet", "wetted", "wield"],
      explanation: `"Whet" means to sharpen (like a whetstone) or stimulate appetite — never "wet your appetite".`,
   },
   {
      id: "censure_censor",
      tier: 5,
      frames: [
         "The senate voted to formally ___ the senator for misconduct.",
         "The board issued a public ___ of the reckless policy.",
      ],
      answer: "censure",
      distractors: ["censor", "sensor", "censer"],
      explanation: `"Censure" = formal condemnation; "censor" = suppress speech; "censer" = incense burner.`,
   },
   {
      id: "venal_venial",
      tier: 5,
      frames: [
         "Forgetting a birthday is a ___ fault, not a betrayal.",
         "The editor overlooked a few ___ typos in the draft.",
      ],
      answer: "venial",
      distractors: ["venal", "menial", "genial"],
      explanation: `"Venial" means minor and easily forgiven; "venal" means corrupt or open to bribery.`,
   },
   {
      id: "grisly_grizzly",
      tier: 5,
      frames: [
         "The detective examined the ___ details of the cold case.",
         "Ancient chronicles recount a ___ siege in winter.",
      ],
      answer: "grisly",
      distractors: ["grizzly", "gristly", "drizzly"],
      explanation: `"Grisly" means gruesome/horrifying; "grizzly" = bear or gray-streaked; "gristly" = tough meat.`,
   },
   {
      id: "gambit_gamut",
      tier: 5,
      frames: [
         "Her acting ran the full ___ from comedy to tragedy.",
         "The exhibition covers the entire ___ of modern design.",
      ],
      answer: "gamut",
      distractors: ["gambit", "gauntlet", "garment"],
      explanation: `"Gamut" means the complete range ("run the gamut"); "gambit" is a calculated opening move.`,
   },
];

export function generateUsageTrap(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   const item = selectTieredItem(USAGE_TRAPS, tier, rng, excludedConcepts, (u) => `usage:${u.id}`);
   const frame = pick(item.frames, rng);
   return {
      type: "english_usage_trap",
      prompt: `Choose the right word:\n"${frame}"`,
      answer: item.answer,
      distractors: [...item.distractors],
      explanation: item.explanation,
      difficulty: item.tier,
      conceptKey: `usage:${item.id}`,
   };
}
