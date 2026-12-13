import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pick, selectTieredItem } from "../distractorUtils.ts";

interface LiteraryDeviceEntry {
   id: string;
   device: string;
   tier: DifficultyTier;
   examples: readonly string[];
   confusables: readonly [string, string, string];
   definition: string;
}

const LITERARY_DEVICES: readonly LiteraryDeviceEntry[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   {
      id: "simile",
      device: "Simile",
      tier: 1,
      examples: [
         "Her voice was as smooth as velvet.",
         "He ran like lightning across the pitch.",
         "The lake shone like polished glass.",
      ],
      confusables: ["Metaphor", "Personification", "Hyperbole"],
      definition: `A simile compares two unlike things explicitly using "like" or "as".`,
   },
   {
      id: "metaphor",
      device: "Metaphor",
      tier: 1,
      examples: [
         "Time is a thief that steals our hours.",
         "The classroom was a zoo after lunch.",
         "Hope is the anchor that holds us steady.",
      ],
      confusables: ["Simile", "Alliteration", "Onomatopoeia"],
      definition: `A metaphor directly equates two unlike things WITHOUT using "like" or "as".`,
   },
   {
      id: "alliteration",
      device: "Alliteration",
      tier: 1,
      examples: [
         "Silent silver streams slipped southward.",
         "Peter Piper picked a peck of peppers.",
         "Busy bees buzzed beside the bright blooms.",
      ],
      confusables: ["Onomatopoeia", "Simile", "Oxymoron"],
      definition: `Alliteration repeats the same initial consonant sound in nearby words.`,
   },
   {
      id: "onomatopoeia",
      device: "Onomatopoeia",
      tier: 1,
      examples: [
         "The bacon sizzled and crackled in the pan.",
         "Thunder boomed while rain pattered on glass.",
         "The snake hissed and the gate creaked shut.",
      ],
      confusables: ["Alliteration", "Hyperbole", "Metaphor"],
      definition: `Onomatopoeia uses words that imitate the natural sounds they describe (sizzle, boom, hiss).`,
   },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   {
      id: "personification",
      device: "Personification",
      tier: 2,
      examples: [
         "The autumn wind whispered through the pines.",
         "The tired old engine coughed and refused to start.",
         "Sunlight danced lazily across the kitchen floor.",
      ],
      confusables: ["Simile", "Hyperbole", "Oxymoron"],
      definition: `Personification gives human traits or actions to non-human things.`,
   },
   {
      id: "hyperbole",
      device: "Hyperbole",
      tier: 2,
      examples: [
         "I have told you a million times to lock the gate!",
         "This backpack weighs a thousand tons today.",
         "We waited an eternity for the elevator.",
      ],
      confusables: ["Understatement", "Irony", "Simile"],
      definition: `Hyperbole is deliberate, dramatic exaggeration for emphasis — not meant literally.`,
   },
   {
      id: "oxymoron",
      device: "Oxymoron",
      tier: 2,
      examples: [
         "A deafening silence filled the empty hall.",
         "Parting is such sweet sorrow.",
         "They shared an open secret about the surprise.",
      ],
      confusables: ["Hyperbole", "Pun", "Euphemism"],
      definition: `An oxymoron pairs two directly contradictory words side by side ("deafening silence").`,
   },
   {
      id: "pun",
      device: "Pun",
      tier: 2,
      examples: [
         "Time flies like an arrow; fruit flies like a banana.",
         "A bicycle cannot stand alone because it is two-tired.",
         "Reading while sunbathing makes you well red.",
      ],
      confusables: ["Oxymoron", "Alliteration", "Metaphor"],
      definition: `A pun exploits double meanings or similar-sounding words for humorous wordplay.`,
   },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   {
      id: "euphemism",
      device: "Euphemism",
      tier: 3,
      examples: [
         "The company had to 'let go' twenty staff members.",
         "Her grandfather 'passed away' peacefully in May.",
         "The seller described the cramped hut as 'snug'.",
      ],
      confusables: ["Hyperbole", "Oxymoron", "Allusion"],
      definition: `A euphemism substitutes a milder, politer expression for a harsh or blunt truth.`,
   },
   {
      id: "irony",
      device: "Situational Irony",
      tier: 3,
      examples: [
         "A fire station burned down during safety week.",
         "A marriage therapist filed for divorce live on TV.",
         "A pilot was terrified of riding elevators.",
      ],
      confusables: ["Hyperbole", "Euphemism", "Paradox"],
      definition: `Situational irony occurs when the outcome sharply contradicts what one would expect.`,
   },
   {
      id: "allusion",
      device: "Allusion",
      tier: 3,
      examples: [
         "His love of chocolate proved his Achilles' heel.",
         "Opening that dusty file was a real Pandora's box.",
         "She showed the patience of Job during the delay.",
      ],
      confusables: ["Metaphor", "Euphemism", "Simile"],
      definition: `An allusion is an indirect reference to a famous historical, literary, or mythic figure/event.`,
   },
   {
      id: "paradox",
      device: "Paradox",
      tier: 3,
      examples: [
         "Less is more when designing a clean interface.",
         "The only constant in life is change itself.",
         "I know one thing: that I know nothing.",
      ],
      confusables: ["Oxymoron", "Hyperbole", "Allusion"],
      definition: `A paradox is a seemingly self-contradictory statement that reveals a deeper truth.`,
   },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   {
      id: "synecdoche",
      device: "Synecdoche",
      tier: 4,
      examples: [
         "All hands on deck before the storm hits!",
         "She just bought a brand-new set of wheels.",
         "The farmer had fifty head of cattle.",
      ],
      confusables: ["Metonymy", "Metaphor", "Allusion"],
      definition: `Synecdoche uses a physical PART of something ("hands", "wheels") to represent the WHOLE.`,
   },
   {
      id: "metonymy",
      device: "Metonymy",
      tier: 4,
      examples: [
         "The pen is mightier than the sword.",
         "The Crown announced a new public holiday.",
         "Hollywood is betting big on summer sequels.",
      ],
      confusables: ["Synecdoche", "Personification", "Paradox"],
      definition: `Metonymy replaces a concept with a closely associated symbol ("Crown" for monarchy, "pen" for writing).`,
   },
   {
      id: "anaphora",
      device: "Anaphora",
      tier: 4,
      examples: [
         "We shall fight on the beaches, we shall fight on the hills.",
         "Every day, every hour, every minute counts.",
         "It was the best of times, it was the worst of times.",
      ],
      confusables: ["Alliteration", "Chiasmus", "Paradox"],
      definition: `Anaphora repeats the exact same opening word or phrase across successive clauses for rhetorical force.`,
   },
   {
      id: "malapropism",
      device: "Malapropism",
      tier: 4,
      examples: [
         "He is the very 'pineapple' of politeness.",
         "We cannot let this issue become a 'moo' point.",
         "She had to use a fire 'distinguisher' in the kitchen.",
      ],
      confusables: ["Pun", "Oxymoron", "Euphemism"],
      definition: `A malapropism mistakenly swaps a word for a similar-sounding wrong one ("pineapple" for "pinnacle").`,
   },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   {
      id: "litotes",
      device: "Litotes",
      tier: 5,
      examples: [
         "Winning gold was no small achievement.",
         "He is not unfamiliar with tough negotiations.",
         "The view from Everest is not bad at all.",
      ],
      confusables: ["Hyperbole", "Oxymoron", "Paradox"],
      definition: `Litotes expresses an affirmative point through ironic understatement by negating its opposite ("not bad").`,
   },
   {
      id: "chiasmus",
      device: "Chiasmus",
      tier: 5,
      examples: [
         "Never let a fool kiss you or a kiss fool you.",
         "Ask not what your country can do for you—ask what you can do for your country.",
         "Fair is foul, and foul is fair.",
      ],
      confusables: ["Anaphora", "Paradox", "Zeugma"],
      definition: `Chiasmus reverses the grammatical order of words in parallel clauses in an A-B-B-A mirror structure.`,
   },
   {
      id: "zeugma",
      device: "Zeugma",
      tier: 5,
      examples: [
         "She broke his car and his heart.",
         "He held his breath and the door for her.",
         "They lost their luggage and their patience.",
      ],
      confusables: ["Chiasmus", "Metonymy", "Oxymoron"],
      definition: `Zeugma links one verb to two objects in different senses — one literal and one figurative.`,
   },
   {
      id: "apostrophe_lit",
      device: "Apostrophe",
      tier: 5,
      examples: [
         "O Death, where is thy sting?",
         "Twinkle, twinkle, little star, how I wonder what you are!",
         "Roll on, thou deep and dark blue Ocean!",
      ],
      confusables: ["Personification", "Allusion", "Metonymy"],
      definition: `In rhetoric, apostrophe directly addresses an absent person, inanimate object, or abstract idea ("O Death!").`,
   },

   // ── V2 EXPANSION: 14 ADDITIONAL DEVICES ACROSS TIERS 1–5 ─────────────
   {
      id: "rhetorical_question",
      device: "Rhetorical Question",
      tier: 1,
      examples: [
         "Who does not wish for peace and kindness?",
         "Is the sky not blue above us?",
         "Can anyone truly stop time from passing?",
      ],
      confusables: ["Simile", "Metaphor", "Hyperbole"],
      definition: `A rhetorical question is asked for dramatic emphasis rather than to receive a literal answer.`,
   },
   {
      id: "imagery",
      device: "Imagery",
      tier: 1,
      examples: [
         "Crisp cinnamon scent drifted over glowing coals.",
         "Cold salty spray stung their cheeks at dusk.",
         "Velvet moss cushioned every step on the trail.",
      ],
      confusables: ["Pun", "Oxymoron", "Alliteration"],
      definition: `Imagery uses vivid sensory language (sight, sound, touch, smell, taste) to paint a mental scene.`,
   },
   {
      id: "symbolism",
      device: "Symbolism",
      tier: 2,
      examples: [
         "A white dove carried an olive branch for peace.",
         "The broken chain stood for newfound freedom.",
         "A flickering candle represented fragile hope.",
      ],
      confusables: ["Onomatopoeia", "Hyperbole", "Alliteration"],
      definition: `Symbolism uses a concrete object (dove, chain, flame) to represent a deeper abstract idea.`,
   },
   {
      id: "foreshadowing",
      device: "Foreshadowing",
      tier: 2,
      examples: [
         "He smiled at the calm sea, unaware of the reef ahead.",
         "The cracked compass trembled before the voyage began.",
         "A lone raven perched above the locked gate at dusk.",
      ],
      confusables: ["Flashback", "Pun", "Simile"],
      definition: `Foreshadowing plants early clues or ominous details hinting at events that will unfold later.`,
   },
   {
      id: "assonance",
      device: "Assonance",
      tier: 3,
      examples: [
         "The rain in Spain stays mainly on the plain.",
         "Hear the mellow wedding bells ringing clearly.",
         "Go slow over the cold road home.",
      ],
      confusables: ["Alliteration", "Consonance", "Onomatopoeia"],
      definition: `Assonance repeats matching vowel sounds inside nearby stressed syllables.`,
   },
   {
      id: "consonance",
      device: "Consonance",
      tier: 3,
      examples: [
         "The lumpy, bumpy road shook the damp truck.",
         "Pitter-patter echoed across the dark deck.",
         "Blank and think link the crisp ink.",
      ],
      confusables: ["Assonance", "Alliteration", "Metaphor"],
      definition: `Consonance repeats consonant sounds within or at the ends of nearby words.`,
   },
   {
      id: "antithesis",
      device: "Antithesis",
      tier: 3,
      examples: [
         "Speech is silver, but silence is golden.",
         "To err is human; to forgive, divine.",
         "Many are called, but few are chosen.",
      ],
      confusables: ["Oxymoron", "Simile", "Euphemism"],
      definition: `Antithesis places sharply contrasting ideas inside balanced, parallel clauses.`,
   },
   {
      id: "allegory",
      device: "Allegory",
      tier: 3,
      examples: [
         "A fable where barnyard animals stand for a political regime.",
         "A pilgrim's climb up a mountain representing moral growth.",
         "A chessboard tale standing for rival empires at war.",
      ],
      confusables: ["Hyperbole", "Pun", "Irony"],
      definition: `An allegory is an extended narrative whose characters and events carry a hidden moral or political meaning.`,
   },
   {
      id: "foil",
      device: "Foil",
      tier: 4,
      examples: [
         "A reckless rival whose antics spotlight the hero's calm wisdom.",
         "A stingy merchant paired beside a generous twin to show contrast.",
         "A cautious sidekick who highlights the captain's bold daring.",
      ],
      confusables: ["Allusion", "Metonymy", "Allegory"],
      definition: `A literary foil is a character crafted to contrast with another character and highlight key traits.`,
   },
   {
      id: "epigram",
      device: "Epigram",
      tier: 4,
      examples: [
         "I can resist everything except temptation.",
         "Little strokes fell great oaks.",
         "The child is father of the man.",
      ],
      confusables: ["Euphemism", "Anaphora", "Synecdoche"],
      definition: `An epigram is a brief, witty, memorable one-line saying often ending with a clever twist.`,
   },
   {
      id: "polysyndeton",
      device: "Polysyndeton",
      tier: 4,
      examples: [
         "We ran and climbed and swam and laughed till dusk.",
         "Neither snow nor rain nor heat nor gloom stops us.",
         "He packed maps and ropes and lamps and boots.",
      ],
      confusables: ["Asyndeton", "Anaphora", "Chiasmus"],
      definition: `Polysyndeton deliberately repeats conjunctions ("and... and... and") to build rhythm or weight.`,
   },
   {
      id: "asyndeton",
      device: "Asyndeton",
      tier: 5,
      examples: [
         "I came, I saw, I conquered.",
         "Reduce, reuse, recycle.",
         "Speed up, lock in, break through, win.",
      ],
      confusables: ["Polysyndeton", "Anaphora", "Zeugma"],
      definition: `Asyndeton deliberately omits conjunctions ("and") between phrases for brisk, punchy momentum.`,
   },
   {
      id: "spoonerism",
      device: "Spoonerism",
      tier: 5,
      examples: [
         "Saying 'a well-boiled icicle' instead of 'a well-oiled bicycle'.",
         "Saying 'crushing blow' as 'blushing crow'.",
         "Saying 'tease my ears' instead of 'ease my tears'.",
      ],
      confusables: ["Malapropism", "Pun", "Oxymoron"],
      definition: `A spoonerism swaps the opening sounds of two nearby words (named after Rev. William Spooner).`,
   },
   {
      id: "tautology",
      device: "Tautology",
      tier: 5,
      examples: [
         "It is what it is, and boys will be boys.",
         "Either it will rain tomorrow or it will not.",
         "A win is a win, no matter the margin.",
      ],
      confusables: ["Paradox", "Oxymoron", "Litotes"],
      definition: `A tautology repeats the same idea in different words or states something true purely by logic.`,
   },
];

export function generateLiteraryDevice(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   const entry = selectTieredItem(
      LITERARY_DEVICES,
      tier,
      rng,
      excludedConcepts,
      (d) => `lit:${d.id}`,
   );

   // 28% reverse angle ("Which line is an example of [Device]?") when crisp short examples exist
   const shortOwn = entry.examples.filter((ex) => ex.length <= 42);
   if (shortOwn.length > 0 && rng() < 0.28) {
      const otherShortPool = LITERARY_DEVICES.filter(
         (d) => d.id !== entry.id && d.examples.some((ex) => ex.length <= 42),
      );
      if (otherShortPool.length >= 3) {
         const pickedOthers: string[] = [];
         const usedIds = new Set<string>([entry.id]);
         for (let tries = 0; tries < 24 && pickedOthers.length < 3; tries++) {
            const other = pick(otherShortPool, rng);
            if (usedIds.has(other.id)) continue;
            const candidates = other.examples.filter((ex) => ex.length <= 42);
            if (candidates.length === 0) continue;
            usedIds.add(other.id);
            pickedOthers.push(pick(candidates, rng));
         }
         if (pickedOthers.length === 3) {
            return {
               type: "english_literary",
               prompt: `Which line best demonstrates ${entry.device}?`,
               answer: pick(shortOwn, rng),
               distractors: pickedOthers,
               explanation: entry.definition,
               preserveCase: true,
               difficulty: entry.tier,
               conceptKey: `lit:${entry.id}`,
            };
         }
      }
   }

   const example = pick(entry.examples, rng);
   return {
      type: "english_literary",
      prompt: `Which literary device is used?\n"${example}"`,
      answer: entry.device,
      distractors: [...entry.confusables],
      explanation: entry.definition,
      difficulty: entry.tier,
      conceptKey: `lit:${entry.id}`,
   };
}
