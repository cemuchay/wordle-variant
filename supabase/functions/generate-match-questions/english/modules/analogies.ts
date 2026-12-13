import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pick, pickCleanDistractors, shuffle } from "../distractorUtils.ts";

interface AnalogyPair {
   a: string;
   b: string;
   tier: DifficultyTier;
}

interface AnalogyFamily {
   id: string;
   relationDesc: string;
   pairs: readonly AnalogyPair[];
}

// Combinatorial engine: pairing any 2 items within the same family yields 1,000+ fresh analogies!
const ANALOGY_FAMILIES: readonly AnalogyFamily[] = [
   {
      id: "part_whole",
      relationDesc: "part to whole",
      pairs: [
         { a: "petal", b: "flower", tier: 1 },
         { a: "chapter", b: "book", tier: 1 },
         { a: "leaf", b: "tree", tier: 1 },
         { a: "key", b: "piano", tier: 1 },
         { a: "spoke", b: "wheel", tier: 2 },
         { a: "rung", b: "ladder", tier: 2 },
         { a: "verse", b: "song", tier: 2 },
         { a: "act", b: "play", tier: 2 },
         { a: "stanza", b: "poem", tier: 3 },
         { a: "clause", b: "sentence", tier: 3 },
         { a: "facet", b: "diamond", tier: 3 },
         { a: "cell", b: "tissue", tier: 3 },
         { a: "island", b: "archipelago", tier: 4 },
         { a: "star", b: "constellation", tier: 4 },
         { a: "tributary", b: "river", tier: 4 },
         { a: "canto", b: "epic", tier: 5 },
      ],
   },
   {
      id: "degree_intensity",
      relationDesc: "mild to intense degree",
      pairs: [
         { a: "warm", b: "scorching", tier: 1 },
         { a: "cool", b: "freezing", tier: 1 },
         { a: "smile", b: "laugh", tier: 1 },
         { a: "walk", b: "sprint", tier: 1 },
         { a: "breeze", b: "gale", tier: 2 },
         { a: "drizzle", b: "downpour", tier: 2 },
         { a: "annoyed", b: "furious", tier: 2 },
         { a: "sip", b: "gulp", tier: 2 },
         { a: "damp", b: "drenched", tier: 3 },
         { a: "startled", b: "petrified", tier: 3 },
         { a: "fond", b: "devoted", tier: 3 },
         { a: "thrifty", b: "miserly", tier: 4 },
         { a: "cautious", b: "paranoid", tier: 4 },
         { a: "pebble", b: "boulder", tier: 3 },
         { a: "dislike", b: "abhor", tier: 4 },
         { a: "plump", b: "corpulent", tier: 5 },
         { a: "brief", b: "ephemeral", tier: 5 },
         { a: "talkative", b: "garrulous", tier: 5 },
      ],
   },
   {
      id: "tool_user",
      relationDesc: "signature tool to specialist",
      pairs: [
         { a: "brush", b: "painter", tier: 1 },
         { a: "hammer", b: "carpenter", tier: 1 },
         { a: "needle", b: "tailor", tier: 1 },
         { a: "stethoscope", b: "doctor", tier: 2 },
         { a: "gavel", b: "judge", tier: 2 },
         { a: "scalpel", b: "surgeon", tier: 2 },
         { a: "baton", b: "conductor", tier: 3 },
         { a: "chisel", b: "sculptor", tier: 3 },
         { a: "anvil", b: "blacksmith", tier: 3 },
         { a: "trowel", b: "mason", tier: 4 },
         { a: "sextant", b: "navigator", tier: 4 },
         { a: "loom", b: "weaver", tier: 4 },
         { a: "awl", b: "cobbler", tier: 5 },
         { a: "theodolite", b: "surveyor", tier: 5 },
      ],
   },
   {
      id: "antonym_pair",
      relationDesc: "opposites (antonyms)",
      pairs: [
         { a: "ancient", b: "modern", tier: 1 },
         { a: "generous", b: "selfish", tier: 1 },
         { a: "timid", b: "bold", tier: 1 },
         { a: "scarce", b: "abundant", tier: 2 },
         { a: "fragile", b: "sturdy", tier: 2 },
         { a: "frugal", b: "lavish", tier: 2 },
         { a: "candid", b: "evasive", tier: 3 },
         { a: "lucid", b: "obscure", tier: 3 },
         { a: "mitigate", b: "aggravate", tier: 3 },
         { a: "ephemeral", b: "eternal", tier: 4 },
         { a: "tenacious", b: "fickle", tier: 4 },
         { a: "magnanimous", b: "petty", tier: 4 },
         { a: "sanguine", b: "morose", tier: 5 },
         { a: "taciturn", b: "loquacious", tier: 5 },
         { a: "ameliorate", b: "exacerbate", tier: 5 },
      ],
   },
   {
      id: "worker_place",
      relationDesc: "person to workplace",
      pairs: [
         { a: "chef", b: "kitchen", tier: 1 },
         { a: "pilot", b: "cockpit", tier: 1 },
         { a: "judge", b: "courtroom", tier: 1 },
         { a: "teacher", b: "classroom", tier: 1 },
         { a: "curator", b: "museum", tier: 2 },
         { a: "astronomer", b: "observatory", tier: 2 },
         { a: "blacksmith", b: "forge", tier: 3 },
         { a: "botanist", b: "greenhouse", tier: 3 },
         { a: "archivist", b: "archive", tier: 3 },
         { a: "monk", b: "monastery", tier: 3 },
         { a: "apiarist", b: "apiary", tier: 4 },
         { a: "vintner", b: "winery", tier: 4 },
         { a: "metallurgist", b: "foundry", tier: 5 },
         { a: "apothecary", b: "dispensary", tier: 5 },
      ],
   },
   {
      id: "animal_young",
      relationDesc: "adult animal to its young",
      pairs: [
         { a: "dog", b: "puppy", tier: 1 },
         { a: "cat", b: "kitten", tier: 1 },
         { a: "cow", b: "calf", tier: 1 },
         { a: "horse", b: "foal", tier: 2 },
         { a: "deer", b: "fawn", tier: 2 },
         { a: "goat", b: "kid", tier: 2 },
         { a: "goose", b: "gosling", tier: 3 },
         { a: "owl", b: "owlet", tier: 3 },
         { a: "kangaroo", b: "joey", tier: 3 },
         { a: "swan", b: "cygnet", tier: 4 },
         { a: "fox", b: "kit", tier: 4 },
         { a: "eagle", b: "eaglet", tier: 4 },
         { a: "eel", b: "elver", tier: 5 },
         { a: "hare", b: "leveret", tier: 5 },
      ],
   },
   {
      id: "study_subject",
      relationDesc: "field of study to its subject",
      pairs: [
         { a: "botany", b: "plants", tier: 2 },
         { a: "geology", b: "rocks", tier: 2 },
         { a: "astronomy", b: "stars", tier: 2 },
         { a: "cartography", b: "maps", tier: 3 },
         { a: "etymology", b: "words", tier: 3 },
         { a: "ornithology", b: "birds", tier: 3 },
         { a: "entomology", b: "insects", tier: 4 },
         { a: "mycology", b: "fungi", tier: 4 },
         { a: "seismology", b: "earthquakes", tier: 4 },
         { a: "ichthyology", b: "fish", tier: 5 },
         { a: "numismatics", b: "coins", tier: 5 },
         { a: "herpetology", b: "reptiles", tier: 5 },
      ],
   },
   {
      id: "cause_effect",
      relationDesc: "cause to direct effect",
      pairs: [
         { a: "spark", b: "fire", tier: 1 },
         { a: "drought", b: "famine", tier: 2 },
         { a: "friction", b: "heat", tier: 2 },
         { a: "virus", b: "infection", tier: 2 },
         { a: "insomnia", b: "fatigue", tier: 3 },
         { a: "neglect", b: "decay", tier: 3 },
         { a: "erosion", b: "canyon", tier: 3 },
         { a: "catalyst", b: "reaction", tier: 4 },
         { a: "quake", b: "tsunami", tier: 3 },
         { a: "slander", b: "disgrace", tier: 4 },
         { a: "hubris", b: "downfall", tier: 5 },
         { a: "sedition", b: "revolt", tier: 5 },
      ],
   },
];

export function generateAnalogy(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   // Select families that have at least 2 pairs near target tier
   const eligibleFamilies = ANALOGY_FAMILIES.filter(
      (f) => f.pairs.filter((p) => Math.abs(p.tier - tier) <= 1).length >= 2,
   );
   const family = pick(eligibleFamilies.length > 0 ? eligibleFamilies : ANALOGY_FAMILIES, rng);

   // Choose target pair (p2, whose .b is the answer) tuned to target tier and avoiding excluded concepts
   const freshCandidates = family.pairs.filter(
      (p) => !excludedConcepts.has(`analogy:${family.id}:${p.a}`),
   );
   const poolForTarget = freshCandidates.length > 0 ? freshCandidates : family.pairs;
   const exactTierTarget = poolForTarget.filter((p) => p.tier === tier);
   const nearTierTarget = poolForTarget.filter((p) => Math.abs(p.tier - tier) <= 1);
   const targetPair = pick(
      exactTierTarget.length > 0
         ? exactTierTarget
         : nearTierTarget.length > 0
           ? nearTierTarget
           : poolForTarget,
      rng,
   );

   // Choose cue pair (p1) from the same family, distinct from targetPair
   const cueCandidates = family.pairs.filter((p) => p.a !== targetPair.a && p.b !== targetPair.b);
   const nearCue = cueCandidates.filter((p) => Math.abs(p.tier - tier) <= 1);
   const cuePair = pick(nearCue.length > 0 ? nearCue : cueCandidates, rng);

   // Build sharp distractors:
   // Mix other `.b` values from the same family (wrong specific match) + 1 cross-family word of similar tier
   const sameFamilyWrongB = shuffle(
      family.pairs
         .filter((p) => p.a !== targetPair.a && p.b !== targetPair.b && p.b !== cuePair.b)
         .map((p) => p.b),
      rng,
   );
   const otherFamilyWords = shuffle(
      ANALOGY_FAMILIES.filter((f) => f.id !== family.id)
         .flatMap((f) => f.pairs)
         .filter((p) => Math.abs(p.tier - tier) <= 1)
         .map((p) => p.b),
      rng,
   );

   const distractorPool = [
      ...sameFamilyWrongB.slice(0, 2),
      ...otherFamilyWords.slice(0, 3),
      ...sameFamilyWrongB.slice(2),
   ];
   const distractors = pickCleanDistractors(targetPair.b, distractorPool, 3, rng);

   return {
      type: "english_analogy",
      prompt: `Complete the analogy:\n${cuePair.a} : ${cuePair.b}  ::  ${targetPair.a} : ___`,
      answer: targetPair.b,
      distractors,
      explanation: `Both pairs show ${family.relationDesc}: "${cuePair.a}" → "${cuePair.b}", just as "${targetPair.a}" → "${targetPair.b}".`,
      difficulty: targetPair.tier,
      conceptKey: `analogy:${family.id}:${targetPair.a}`,
   };
}
