import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pick, pickCleanDistractors, selectTieredItem } from "../distractorUtils.ts";

interface RootEntry {
   id: string;
   root: string;
   meaning: string;
   origin: "Greek" | "Latin";
   examples: readonly [string, string];
   tier: DifficultyTier;
}

const ROOTS: readonly RootEntry[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   { id: "bio", root: "bio-", meaning: "life", origin: "Greek", examples: ["biology", "biography"], tier: 1 },
   { id: "tele", root: "tele-", meaning: "distant or far", origin: "Greek", examples: ["telescope", "telephone"], tier: 1 },
   { id: "auto", root: "auto-", meaning: "self", origin: "Greek", examples: ["autograph", "autopilot"], tier: 1 },
   { id: "geo", root: "geo-", meaning: "earth", origin: "Greek", examples: ["geography", "geology"], tier: 1 },
   { id: "micro", root: "micro-", meaning: "very small", origin: "Greek", examples: ["microscope", "microchip"], tier: 1 },
   { id: "aqua", root: "aqua-", meaning: "water", origin: "Latin", examples: ["aquarium", "aquatic"], tier: 1 },
   { id: "uni", root: "uni-", meaning: "one", origin: "Latin", examples: ["uniform", "unicorn"], tier: 1 },
   { id: "tri", root: "tri-", meaning: "three", origin: "Greek", examples: ["triangle", "tricycle"], tier: 1 },
   { id: "photo", root: "photo-", meaning: "light", origin: "Greek", examples: ["photograph", "photosynthesis"], tier: 1 },
   { id: "aud", root: "aud-", meaning: "hear or sound", origin: "Latin", examples: ["audible", "audience"], tier: 1 },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   { id: "chron", root: "chron-", meaning: "time", origin: "Greek", examples: ["chronology", "chronicle"], tier: 2 },
   { id: "graph", root: "-graph", meaning: "write or draw", origin: "Greek", examples: ["autograph", "calligraphy"], tier: 2 },
   { id: "port", root: "port", meaning: "carry", origin: "Latin", examples: ["transport", "portable"], tier: 2 },
   { id: "dict", root: "dict", meaning: "say or speak", origin: "Latin", examples: ["dictate", "predict"], tier: 2 },
   { id: "scrib", root: "scrib / script", meaning: "write", origin: "Latin", examples: ["manuscript", "inscribe"], tier: 2 },
   { id: "spect", root: "spect", meaning: "look or see", origin: "Latin", examples: ["inspect", "spectator"], tier: 2 },
   { id: "therm", root: "therm-", meaning: "heat", origin: "Greek", examples: ["thermometer", "thermal"], tier: 2 },
   { id: "hydro", root: "hydro-", meaning: "water", origin: "Greek", examples: ["hydrate", "hydroelectric"], tier: 2 },
   { id: "multi", root: "multi-", meaning: "many", origin: "Latin", examples: ["multiply", "multilingual"], tier: 2 },
   { id: "anti", root: "anti-", meaning: "against", origin: "Greek", examples: ["antidote", "antifreeze"], tier: 2 },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   { id: "bene", root: "bene-", meaning: "good or well", origin: "Latin", examples: ["beneficial", "benevolent"], tier: 3 },
   { id: "mal", root: "mal-", meaning: "bad or evil", origin: "Latin", examples: ["malicious", "malfunction"], tier: 3 },
   { id: "cred", root: "cred", meaning: "believe or trust", origin: "Latin", examples: ["credible", "incredulous"], tier: 3 },
   { id: "phil", root: "phil-", meaning: "love", origin: "Greek", examples: ["philosophy", "philanthropy"], tier: 3 },
   { id: "phob", root: "-phobia", meaning: "fear", origin: "Greek", examples: ["claustrophobia", "acrophobia"], tier: 3 },
   { id: "morph", root: "morph", meaning: "shape or form", origin: "Greek", examples: ["metamorphosis", "amorphous"], tier: 3 },
   { id: "omni", root: "omni-", meaning: "all", origin: "Latin", examples: ["omnivore", "omniscient"], tier: 3 },
   { id: "pseudo", root: "pseudo-", meaning: "false", origin: "Greek", examples: ["pseudonym", "pseudoscience"], tier: 3 },
   { id: "rupt", root: "rupt", meaning: "break or burst", origin: "Latin", examples: ["erupt", "interrupt"], tier: 3 },
   { id: "duc", root: "duc / duct", meaning: "lead", origin: "Latin", examples: ["conduct", "aqueduct"], tier: 3 },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   { id: "loqu", root: "loqu / loc", meaning: "speak", origin: "Latin", examples: ["eloquent", "soliloquy"], tier: 4 },
   { id: "path", root: "path", meaning: "feeling or suffering", origin: "Greek", examples: ["empathy", "apathy"], tier: 4 },
   { id: "cracy", root: "-cracy", meaning: "rule or government", origin: "Greek", examples: ["democracy", "plutocracy"], tier: 4 },
   { id: "cide", root: "-cide", meaning: "killing", origin: "Latin", examples: ["herbicide", "regicide"], tier: 4 },
   { id: "fer", root: "fer", meaning: "bear or carry", origin: "Latin", examples: ["transfer", "conifer"], tier: 4 },
   { id: "luc", root: "luc / lum", meaning: "light", origin: "Latin", examples: ["lucid", "illuminate"], tier: 4 },
   { id: "vor", root: "vor", meaning: "eat or devour", origin: "Latin", examples: ["voracious", "carnivore"], tier: 4 },
   { id: "ambi", root: "ambi-", meaning: "both", origin: "Latin", examples: ["ambidextrous", "ambivalent"], tier: 4 },
   { id: "pan", root: "pan-", meaning: "all or everywhere", origin: "Greek", examples: ["pandemic", "panorama"], tier: 4 },
   { id: "arch", root: "arch", meaning: "chief or ruler", origin: "Greek", examples: ["monarch", "matriarch"], tier: 4 },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   { id: "bell", root: "belli-", meaning: "war", origin: "Latin", examples: ["belligerent", "antebellum"], tier: 5 },
   { id: "somn", root: "somn-", meaning: "sleep", origin: "Latin", examples: ["insomnia", "somnambulist"], tier: 5 },
   { id: "pugn", root: "pugn", meaning: "fight", origin: "Latin", examples: ["pugnacious", "impugn"], tier: 5 },
   { id: "ver", root: "ver-", meaning: "truth", origin: "Latin", examples: ["veracity", "verify"], tier: 5 },
   { id: "eu", root: "eu-", meaning: "good or pleasant", origin: "Greek", examples: ["eulogy", "euphemism"], tier: 5 },
   { id: "mis", root: "miso-", meaning: "hatred", origin: "Greek", examples: ["misanthrope", "misogyny"], tier: 5 },
   { id: "anthrop", root: "anthrop-", meaning: "human", origin: "Greek", examples: ["anthropology", "philanthropist"], tier: 5 },
   { id: "cogn", root: "cogn", meaning: "know", origin: "Latin", examples: ["cognition", "incognito"], tier: 5 },
   { id: "ten", root: "ten / tain", meaning: "hold", origin: "Latin", examples: ["tenacious", "retain"], tier: 5 },
   { id: "greg", root: "greg", meaning: "flock or group", origin: "Latin", examples: ["gregarious", "congregate"], tier: 5 },
];

interface NegativePrefixItem {
   word: string;
   prefix: string;
   result: string;
   tier: DifficultyTier;
   rule: string;
}

const NEGATIVE_PREFIXES: readonly NegativePrefixItem[] = [
   { word: "possible", prefix: "im-", result: "impossible", tier: 1, rule: `Use "im-" before roots starting with M, P, or B → impossible.` },
   { word: "patient", prefix: "im-", result: "impatient", tier: 1, rule: `Use "im-" before words starting with P → impatient.` },
   { word: "legal", prefix: "il-", result: "illegal", tier: 1, rule: `Use "il-" before words starting with L → illegal.` },
   { word: "honest", prefix: "dis-", result: "dishonest", tier: 1, rule: `"Honest" takes the prefix "dis-" → dishonest.` },
   { word: "regular", prefix: "ir-", result: "irregular", tier: 2, rule: `Use "ir-" before words starting with R → irregular.` },
   { word: "logical", prefix: "il-", result: "illogical", tier: 2, rule: `Use "il-" before words starting with L → illogical.` },
   { word: "mature", prefix: "im-", result: "immature", tier: 2, rule: `Use "im-" before words starting with M → immature.` },
   { word: "relevant", prefix: "ir-", result: "irrelevant", tier: 2, rule: `Use "ir-" before words starting with R → irrelevant.` },
   { word: "literate", prefix: "il-", result: "illiterate", tier: 3, rule: `Use "il-" before words starting with L → illiterate.` },
   { word: "rational", prefix: "ir-", result: "irrational", tier: 3, rule: `Use "ir-" before words starting with R → irrational.` },
   { word: "mortal", prefix: "im-", result: "immortal", tier: 3, rule: `Use "im-" before words starting with M → immortal.` },
   { word: "reversible", prefix: "ir-", result: "irreversible", tier: 3, rule: `Use "ir-" before words starting with R → irreversible.` },
   { word: "legible", prefix: "il-", result: "illegible", tier: 4, rule: `Use "il-" before words starting with L → illegible.` },
   { word: "reparable", prefix: "ir-", result: "irreparable", tier: 4, rule: `Use "ir-" before words starting with R → irreparable.` },
   { word: "mutable", prefix: "im-", result: "immutable", tier: 5, rule: `Use "im-" before M ("mutable" = changeable) → immutable.` },
];

const ALL_PREFIX_CHOICES = ["un-", "in-", "im-", "il-", "ir-", "dis-"];

export function generateMorphologyRoots(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   // 25% chance of Negative Prefix mastery on Tiers 1-4
   if (tier <= 4 && rng() < 0.25) {
      const item = selectTieredItem(
         NEGATIVE_PREFIXES,
         tier,
         rng,
         excludedConcepts,
         (p) => `prefix:${p.word}`,
      );
      const distractors = pickCleanDistractors(item.prefix, ALL_PREFIX_CHOICES, 3, rng);
      return {
         type: "english_roots",
         prompt: `Which prefix forms the opposite of "${item.word}"?`,
         answer: item.prefix,
         distractors,
         explanation: item.rule,
         difficulty: item.tier,
         conceptKey: `prefix:${item.word}`,
      };
   }

   const entry = selectTieredItem(ROOTS, tier, rng, excludedConcepts, (r) => `root:${r.id}`);
   const reverseMode = rng() < 0.35;

   if (reverseMode) {
      const peerRoots = ROOTS.filter(
         (r) => r.id !== entry.id && r.meaning !== entry.meaning && Math.abs(r.tier - entry.tier) <= 2,
      ).map((r) => r.root);
      const distractors = pickCleanDistractors(entry.root, peerRoots, 3, rng);
      return {
         type: "english_roots",
         prompt: `Which ${entry.origin} root means "${entry.meaning}"?`,
         answer: entry.root,
         distractors,
         explanation: `The ${entry.origin} root "${entry.root}" means "${entry.meaning}" (as in ${entry.examples[0]}, ${entry.examples[1]}).`,
         difficulty: entry.tier,
         conceptKey: `root:${entry.id}`,
      };
   }

   const peerMeanings = ROOTS.filter(
      (r) => r.id !== entry.id && r.meaning !== entry.meaning && Math.abs(r.tier - entry.tier) <= 2,
   ).map((r) => r.meaning);
   const distractors = pickCleanDistractors(entry.meaning, peerMeanings, 3, rng);

   const promptVariant = pick(
      [
         `What does the ${entry.origin} root "${entry.root}" mean?\n(e.g., ${entry.examples[0]}, ${entry.examples[1]})`,
         `In "${entry.examples[0]}" and "${entry.examples[1]}", what does "${entry.root}" mean?`,
      ],
      rng,
   );

   return {
      type: "english_roots",
      prompt: promptVariant,
      answer: entry.meaning,
      distractors,
      explanation: `The ${entry.origin} root "${entry.root}" means "${entry.meaning}" (seen in "${entry.examples[0]}" and "${entry.examples[1]}").`,
      difficulty: entry.tier,
      conceptKey: `root:${entry.id}`,
   };
}
