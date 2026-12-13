import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pickCleanDistractors, selectTieredItem } from "../distractorUtils.ts";

interface IdiomEntry {
   id: string;
   idiom: string;
   meaning: string;
   missingPrompt?: string;
   missingAnswer?: string;
   missingDistractors?: readonly [string, string, string];
   tier: DifficultyTier;
   note: string;
}

const IDIOMS: readonly IdiomEntry[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   { id: "piece_of_cake", idiom: "a piece of cake", meaning: "something very easy", missingPrompt: "Complete the idiom:\n\"The test was a piece of ___.\"", missingAnswer: "cake", missingDistractors: ["bread", "toast", "candy"], tier: 1, note: `"A piece of cake" describes a task that requires very little effort.` },
   { id: "break_a_leg", idiom: "break a leg", meaning: "good luck", missingPrompt: "Complete the idiom:\n\"Before the show, we told her to break a ___.\"", missingAnswer: "leg", missingDistractors: ["arm", "rule", "sweat"], tier: 1, note: `Theatrical superstition: wishing "break a leg" ironically means "good luck".` },
   { id: "spill_the_beans", idiom: "spill the beans", meaning: "reveal a secret", missingPrompt: "Complete the idiom:\n\"Don't spill the ___ about the party!\"", missingAnswer: "beans", missingDistractors: ["milk", "tea", "seeds"], tier: 1, note: `"Spill the beans" means to accidentally or prematurely reveal a secret.` },
   { id: "under_the_weather", idiom: "under the weather", meaning: "feeling slightly unwell", missingPrompt: "Complete the idiom:\n\"He stayed home feeling under the ___.\"", missingAnswer: "weather", missingDistractors: ["clouds", "blanket", "radar"], tier: 1, note: `Nautical origin: sick sailors went below deck — literally "under the weather".` },
   { id: "once_in_a_blue_moon", idiom: "once in a blue moon", meaning: "very rarely", missingPrompt: "Complete the idiom:\n\"It snows here once in a ___ moon.\"", missingAnswer: "blue", missingDistractors: ["full", "silver", "red"], tier: 1, note: `A blue moon (second full moon in a month) happens rarely — hence "very rarely".` },
   { id: "hit_the_sack", idiom: "hit the sack", meaning: "go to bed", missingPrompt: "Complete the idiom:\n\"I'm exhausted — time to hit the ___.\"", missingAnswer: "sack", missingDistractors: ["roof", "road", "deck"], tier: 1, note: `"Hit the sack" (from straw-stuffed mattresses) means to go to sleep.` },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   { id: "bite_the_bullet", idiom: "bite the bullet", meaning: "endure a tough task bravely", missingPrompt: "Complete the idiom:\n\"I finally decided to bite the ___.\"", missingAnswer: "bullet", missingDistractors: ["apple", "bait", "dust"], tier: 2, note: `"Bite the bullet" means to face an unavoidable, unpleasant situation with courage.` },
   { id: "burn_midnight_oil", idiom: "burn the midnight oil", meaning: "work or study late at night", missingPrompt: "Complete the idiom:\n\"She burned the midnight ___ before finals.\"", missingAnswer: "oil", missingDistractors: ["wax", "lamp", "coal"], tier: 2, note: `Before electricity, working late meant burning oil lamps past midnight.` },
   { id: "cut_corners", idiom: "cut corners", meaning: "save time by lowering quality", missingPrompt: "Complete the idiom:\n\"Never cut ___ on bridge safety.\"", missingAnswer: "corners", missingDistractors: ["edges", "wires", "costs"], tier: 2, note: `"Cut corners" means skipping essential steps to finish faster or cheaper.` },
   { id: "cost_arm_leg", idiom: "cost an arm and a leg", meaning: "be extremely expensive", tier: 2, note: `"Cost an arm and a leg" exaggerates a steep price tag.` },
   { id: "bark_wrong_tree", idiom: "bark up the wrong tree", meaning: "pursue a mistaken idea", missingPrompt: "Complete the idiom:\n\"You're barking up the wrong ___.\"", missingAnswer: "tree", missingDistractors: ["trail", "path", "fence"], tier: 2, note: `From hunting dogs barking at an empty tree — blaming or chasing the wrong target.` },
   { id: "ball_in_court", idiom: "the ball is in your court", meaning: "it is your turn to act", tier: 2, note: `A tennis metaphor meaning the next decision or move rests with you.` },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   { id: "devil_advocate", idiom: "play devil's advocate", meaning: "argue the opposite to test an idea", tier: 3, note: `Playing devil's advocate challenges an argument to expose weak spots.` },
   { id: "burn_bridges", idiom: "burn one's bridges", meaning: "destroy a relationship permanently", missingPrompt: "Complete the idiom:\n\"Leave politely so you don't burn your ___.\"", missingAnswer: "bridges", missingDistractors: ["boats", "roads", "letters"], tier: 3, note: `"Burning bridges" eliminates any path to return or reconcile later.` },
   { id: "blessing_disguise", idiom: "a blessing in disguise", meaning: "a misfortune with a good outcome", tier: 3, note: `Something that looks bad at first but turns out beneficial later.` },
   { id: "elephant_room", idiom: "the elephant in the room", meaning: "an obvious issue nobody mentions", tier: 3, note: `Refers to a glaring, uncomfortable truth everyone politely ignores.` },
   { id: "silver_lining", idiom: "every cloud has a silver lining", meaning: "bad times hold a bright side", missingPrompt: "Complete the idiom:\n\"Every cloud has a ___ lining.\"", missingAnswer: "silver", missingDistractors: ["golden", "bright", "velvet"], tier: 3, note: `Coined by John Milton: hope shines behind even dark troubles.` },
   { id: "beat_around_bush", idiom: "beat around the bush", meaning: "avoid getting to the main point", missingPrompt: "Complete the idiom:\n\"Stop beating around the ___ and tell us!\"", missingAnswer: "bush", missingDistractors: ["tree", "hedge", "grass"], tier: 3, note: `From hunters beating bushes to flush out birds rather than striking directly.` },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   { id: "pyrrhic_victory", idiom: "a Pyrrhic victory", meaning: "a win with devastating cost", tier: 4, note: `Named after King Pyrrhus, whose victory over Rome cost too many soldiers to sustain.` },
   { id: "cross_rubicon", idiom: "cross the Rubicon", meaning: "pass a point of no return", missingPrompt: "Complete the idiom:\n\"By resigning live, he crossed the ___.\"", missingAnswer: "Rubicon", missingDistractors: ["Tiber", "Styx", "Rhine"], tier: 4, note: `Julius Caesar's 49 BC crossing of the Rubicon committed him irreversibly to civil war.` },
   { id: "gordian_knot", idiom: "cut the Gordian knot", meaning: "solve a complex problem boldly", tier: 4, note: `Legend says Alexander the Great sliced through an impossible knot with his sword.` },
   { id: "albatross", idiom: "an albatross around one's neck", meaning: "a heavy burden of guilt or trouble", tier: 4, note: `From Coleridge's "Rime of the Ancient Mariner" — a persistent psychological burden.` },
   { id: "red_herring", idiom: "a red herring", meaning: "a misleading distraction or clue", missingPrompt: "Complete the idiom:\n\"That suspicious note turned out to be a red ___.\"", missingAnswer: "herring", missingDistractors: ["salmon", "fox", "flag"], tier: 4, note: `A red herring diverts attention away from the real issue or culprit.` },
   { id: "swan_song", idiom: "a swan song", meaning: "a final performance before retiring", tier: 4, note: `From the ancient myth that mute swans sing one exquisite song right before dying.` },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   { id: "sword_damocles", idiom: "the sword of Damocles", meaning: "constant looming danger", tier: 5, note: `A sword hung by a single horsehair above Damocles — symbolizing peril amid power.` },
   { id: "tilt_windmills", idiom: "tilt at windmills", meaning: "fight imaginary enemies", missingPrompt: "Complete the idiom:\n\"Don't waste energy tilting at ___.\"", missingAnswer: "windmills", missingDistractors: ["shadows", "giants", "castles"], tier: 5, note: `From Cervantes' "Don Quixote", who mistook windmills for hostile giants.` },
   { id: "hoist_petard", idiom: "hoist with one's own petard", meaning: "harmed by one's own scheme", tier: 5, note: `From Shakespeare's "Hamlet": blown up by the very bomb (petard) you planted.` },
   { id: "halcyon_days", idiom: "halcyon days", meaning: "a peaceful, golden past era", tier: 5, note: `From the mythical halcyon bird said to calm winter seas while nesting.` },
   { id: "procrustean_bed", idiom: "a Procrustean bed", meaning: "forcing conformity ruthlessly", tier: 5, note: `From Greek myth: Procrustes stretched or amputated guests to fit one iron bed.` },
   { id: "hobson_choice", idiom: "Hobson's choice", meaning: "a choice with no real alternative", tier: 5, note: `Thomas Hobson rented horses: "take the one nearest the door, or none at all".` },
];

interface PhrasalVerbItem {
   id: string;
   tier: DifficultyTier;
   sentence: string;
   answer: string;
   distractors: readonly [string, string, string];
   explanation: string;
}

const PHRASAL_VERBS: readonly PhrasalVerbItem[] = [
   { id: "put_off", tier: 1, sentence: "They had to ___ the picnic until Sunday because of rain.", answer: "put off", distractors: ["put out", "put on", "put away"], explanation: `"Put off" means to postpone or delay an event.` },
   { id: "give_up", tier: 1, sentence: "Even after failing twice, she refused to ___.", answer: "give up", distractors: ["give out", "give in to", "give away"], explanation: `"Give up" means to quit trying.` },
   { id: "look_after", tier: 1, sentence: "Could you ___ my plants while I am away?", answer: "look after", distractors: ["look into", "look up to", "look down on"], explanation: `"Look after" means to take care of someone or something.` },
   { id: "call_off", tier: 2, sentence: "Heavy fog forced officials to ___ the race.", answer: "call off", distractors: ["call up", "call on", "call in"], explanation: `"Call off" means to cancel a planned event.` },
   { id: "turn_down", tier: 2, sentence: "He decided to ___ the job offer because of the commute.", answer: "turn down", distractors: ["turn up", "turn over", "turn in"], explanation: `"Turn down" means to decline or reject an offer.` },
   { id: "run_out_of", tier: 2, sentence: "We need to buy milk before we ___ it.", answer: "run out of", distractors: ["run into", "run over", "run through"], explanation: `"Run out of" means to exhaust the remaining supply.` },
   { id: "come_across", tier: 2, sentence: "While cleaning the attic, I ___ an old photo album.", answer: "came across", distractors: ["came down with", "came around", "came off"], explanation: `"Come across" means to find or encounter something by chance.` },
   { id: "put_up_with", tier: 3, sentence: "She could no longer ___ the constant street noise.", answer: "put up with", distractors: ["put off", "put down", "put across"], explanation: `"Put up with" means to tolerate something unpleasant.` },
   { id: "look_into", tier: 3, sentence: "The auditor promised to ___ the missing invoices.", answer: "look into", distractors: ["look over", "look up to", "look out for"], explanation: `"Look into" means to investigate thoroughly.` },
   { id: "take_after", tier: 3, sentence: "With her sharp wit, Maya really ___ her grandmother.", answer: "takes after", distractors: ["takes over", "takes on", "takes back"], explanation: `"Take after" means to resemble an older relative in looks or character.` },
   { id: "get_across", tier: 3, sentence: "Simple diagrams helped him ___ his complex idea.", answer: "get across", distractors: ["get over", "get around", "get by"], explanation: `"Get across" means to communicate an idea clearly so others understand.` },
   { id: "bring_about", tier: 4, sentence: "The new transit line helped ___ rapid local growth.", answer: "bring about", distractors: ["bring up", "bring back", "bring down"], explanation: `"Bring about" means to cause something to happen.` },
   { id: "fall_through", tier: 4, sentence: "Our merger plans ___ at the last minute.", answer: "fell through", distractors: ["fell out", "fell back", "fell apart on"], explanation: `"Fall through" means a plan or deal fails to be completed.` },
   { id: "bear_out", tier: 4, sentence: "Later lab tests ___ her original hypothesis.", answer: "bore out", distractors: ["bore up", "bore down", "bore off"], explanation: `"Bear out" means to confirm or support a claim with evidence.` },
   { id: "gloss_over", tier: 4, sentence: "The spokesperson tried to ___ the budget shortfall.", answer: "gloss over", distractors: ["gloss up", "gloss out", "gloss through"], explanation: `"Gloss over" means to treat a serious flaw lightly or hide it.` },
   { id: "pan_out", tier: 5, sentence: "The ambitious startup didn't ___ as the founders hoped.", answer: "pan out", distractors: ["pan off", "pan in", "pan over"], explanation: `"Pan out" (from gold panning) means to turn out successfully.` },
   { id: "ward_off", tier: 5, sentence: "Early vaccines help ___ severe seasonal illness.", answer: "ward off", distractors: ["ward out", "ward up", "ward down"], explanation: `"Ward off" means to fend off or prevent harm from striking.` },
   { id: "winnow_down", tier: 5, sentence: "The panel had to ___ 200 essays to five finalists.", answer: "winnow down", distractors: ["winnow out", "winnow up", "winnow over"], explanation: `"Winnow down" means to gradually narrow a large set to the best few.` },
];

const ALL_IDIOM_MEANINGS = IDIOMS.map((i) => i.meaning);

export function generateIdiomsAndPhrasals(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   // ~45% phrasal verbs, ~55% idioms (both meaning-match and complete-the-idiom)
   if (rng() < 0.45) {
      const pv = selectTieredItem(PHRASAL_VERBS, tier, rng, excludedConcepts, (p) => `phrasal:${p.id}`);
      return {
         type: "english_idiom",
         prompt: `Choose the right phrasal verb:\n"${pv.sentence}"`,
         answer: pv.answer,
         distractors: [...pv.distractors],
         explanation: pv.explanation,
         difficulty: pv.tier,
         conceptKey: `phrasal:${pv.id}`,
      };
   }

   const item = selectTieredItem(IDIOMS, tier, rng, excludedConcepts, (i) => `idiom:${i.id}`);
   const useCloze = Boolean(item.missingPrompt && item.missingAnswer && item.missingDistractors && rng() < 0.45);

   if (useCloze && item.missingPrompt && item.missingAnswer && item.missingDistractors) {
      return {
         type: "english_idiom",
         prompt: item.missingPrompt,
         answer: item.missingAnswer,
         distractors: [...item.missingDistractors],
         explanation: item.note,
         difficulty: item.tier,
         conceptKey: `idiom:${item.id}`,
      };
   }

   const distractors = pickCleanDistractors(item.meaning, ALL_IDIOM_MEANINGS, 3, rng);
   return {
      type: "english_idiom",
      prompt: `What does "${item.idiom}" mean?`,
      answer: item.meaning,
      distractors,
      explanation: item.note,
      difficulty: item.tier,
      conceptKey: `idiom:${item.id}`,
   };
}
