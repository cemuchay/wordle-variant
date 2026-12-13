import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { selectTieredItem } from "../distractorUtils.ts";

interface IrregularVerbEntry {
   id: string;
   base: string;
   past: string;
   participle: string;
   ing: string;
   tier: DifficultyTier;
   perfectFrame: string; // uses ___ for past participle
   pastFrame?: string; // uses ___ for simple past
}

// Strictly dialect-neutral irregular verbs (no got/gotten, dove/dived, dreamt/dreamed splits)
const IRREGULAR_VERBS: readonly IrregularVerbEntry[] = [
   { id: "eat", base: "eat", past: "ate", participle: "eaten", ing: "eating", tier: 1, perfectFrame: "They had already ___ before we arrived.", pastFrame: "Yesterday, we ___ lunch at noon." },
   { id: "write", base: "write", past: "wrote", participle: "written", ing: "writing", tier: 1, perfectFrame: "That novel was ___ in 1925.", pastFrame: "She ___ three letters last night." },
   { id: "go", base: "go", past: "went", participle: "gone", ing: "going", tier: 1, perfectFrame: "By midnight, all the guests had ___ home.", pastFrame: "He ___ to the market an hour ago." },
   { id: "see", base: "see", past: "saw", participle: "seen", ing: "seeing", tier: 1, perfectFrame: "I have never ___ such a bright comet.", pastFrame: "We ___ a rare owl yesterday." },
   { id: "take", base: "take", past: "took", participle: "taken", ing: "taking", tier: 1, perfectFrame: "Someone has ___ my umbrella by mistake.", pastFrame: "She ___ the earliest train yesterday." },
   { id: "give", base: "give", past: "gave", participle: "given", ing: "giving", tier: 1, perfectFrame: "The winner was ___ a golden trophy." },
   { id: "break", base: "break", past: "broke", participle: "broken", ing: "breaking", tier: 1, perfectFrame: "The storm has ___ two bedroom windows." },
   { id: "speak", base: "speak", past: "spoke", participle: "spoken", ing: "speaking", tier: 2, perfectFrame: "Have you ___ to the coach yet?" },
   { id: "choose", base: "choose", past: "chose", participle: "chosen", ing: "choosing", tier: 2, perfectFrame: "She was ___ to lead the expedition." },
   { id: "drive", base: "drive", past: "drove", participle: "driven", ing: "driving", tier: 2, perfectFrame: "He has ___ across four countries this year." },
   { id: "fly", base: "fly", past: "flew", participle: "flown", ing: "flying", tier: 2, perfectFrame: "The birds have ___ south for the winter." },
   { id: "know", base: "know", past: "knew", participle: "known", ing: "knowing", tier: 2, perfectFrame: "We have ___ each other since childhood." },
   { id: "throw", base: "throw", past: "threw", participle: "thrown", ing: "throwing", tier: 2, perfectFrame: "The stray ball was ___ back over the wall." },
   { id: "steal", base: "steal", past: "stole", participle: "stolen", ing: "stealing", tier: 2, perfectFrame: "Two paintings were ___ from the gallery." },
   { id: "freeze", base: "freeze", past: "froze", participle: "frozen", ing: "freezing", tier: 2, perfectFrame: "The lake has ___ solid overnight." },
   { id: "run", base: "run", past: "ran", participle: "run", ing: "running", tier: 2, perfectFrame: "She has ___ five miles every day this week." },
   { id: "drink", base: "drink", past: "drank", participle: "drunk", ing: "drinking", tier: 3, perfectFrame: "He has already ___ two bottles of water." },
   { id: "swim", base: "swim", past: "swam", participle: "swum", ing: "swimming", tier: 3, perfectFrame: "Have you ever ___ across this bay?" },
   { id: "sing", base: "sing", past: "sang", participle: "sung", ing: "singing", tier: 3, perfectFrame: "That anthem has been ___ for a century." },
   { id: "ring", base: "ring", past: "rang", participle: "rung", ing: "ringing", tier: 3, perfectFrame: "The school bell has already ___." },
   { id: "begin", base: "begin", past: "began", participle: "begun", ing: "beginning", tier: 3, perfectFrame: "The concert had just ___ when the lights went out." },
   { id: "sink", base: "sink", past: "sank", participle: "sunk", ing: "sinking", tier: 3, perfectFrame: "The cargo ship had ___ before rescue arrived." },
   { id: "wear", base: "wear", past: "wore", participle: "worn", ing: "wearing", tier: 3, perfectFrame: "These boots have been ___ on three continents." },
   { id: "tear", base: "tear", past: "tore", participle: "torn", ing: "tearing", tier: 3, perfectFrame: "The old map was ___ down the middle." },
   { id: "rise", base: "rise", past: "rose", participle: "risen", ing: "rising", tier: 3, perfectFrame: "Sea levels have ___ over the past decade." },
   { id: "shrink", base: "shrink", past: "shrank", participle: "shrunk", ing: "shrinking", tier: 4, perfectFrame: "My wool sweater has ___ in the wash." },
   { id: "swear", base: "swear", past: "swore", participle: "sworn", ing: "swearing", tier: 4, perfectFrame: "The new judges were ___ into office today." },
   { id: "forbid", base: "forbid", past: "forbade", participle: "forbidden", ing: "forbidding", tier: 4, perfectFrame: "Photography is strictly ___ inside the vault." },
   { id: "cast", base: "cast", past: "cast", participle: "cast", ing: "casting", tier: 4, perfectFrame: "All the votes were ___ before sunset." },
   { id: "burst", base: "burst", past: "burst", participle: "burst", ing: "bursting", tier: 4, perfectFrame: "The frozen pipe had ___ during the night." },
   { id: "lie_recline", base: "lie", past: "lay", participle: "lain", ing: "lying", tier: 5, perfectFrame: "The shipwreck has ___ undisturbed for centuries." },
   { id: "bear_carry", base: "bear", past: "bore", participle: "borne", ing: "bearing", tier: 5, perfectFrame: "The bridge has ___ heavy traffic for fifty years." },
   { id: "stride", base: "stride", past: "strode", participle: "stridden", ing: "striding", tier: 5, perfectFrame: "Confidently, she ___ onto the stage yesterday.", pastFrame: "Confidently, she ___ onto the stage yesterday." },
   { id: "slay", base: "slay", past: "slew", participle: "slain", ing: "slaying", tier: 5, perfectFrame: "In the legend, the dragon was ___ at dawn." },
];

interface TenseMoodScenario {
   id: string;
   tier: DifficultyTier;
   sentence: string;
   answer: string;
   distractors: string[];
   explanation: string;
}

const TENSE_MOOD_SCENARIOS: readonly TenseMoodScenario[] = [
   // Tier 1-2: Tense & Time-Anchor agreement
   { id: "past_ago", tier: 1, sentence: "We ___ to Paris three years ago.", answer: "moved", distractors: ["have moved", "move", "moving"], explanation: `Finished past time markers ("three years ago") take the simple past "moved".` },
   { id: "perf_since", tier: 2, sentence: "She ___ in Tokyo since 2018.", answer: "has lived", distractors: ["lived", "lives", "is living"], explanation: `"Since 2018" links the past to the present, requiring the present perfect "has lived".` },
   { id: "perf_for", tier: 2, sentence: "I ___ him for over ten years now.", answer: "have known", distractors: ["knew", "am knowing", "know"], explanation: `State verb "know" over a duration up to now ("for ten years now") takes "have known".` },
   { id: "future_by", tier: 3, sentence: "By next Friday, we ___ the report.", answer: "will have finished", distractors: ["finished", "finish", "are finishing"], explanation: `"By next Friday" points to completion before a future deadline → future perfect ("will have finished").` },
   { id: "past_perf_before", tier: 3, sentence: "The train ___ before we reached the platform.", answer: "had left", distractors: ["has left", "leaves", "was leaving"], explanation: `Use past perfect ("had left") for the earlier of two past actions.` },
   { id: "cond_1", tier: 2, sentence: "If it rains tomorrow, we ___ indoors.", answer: "will stay", distractors: ["would stayed", "stayed", "had stayed"], explanation: `First conditional (real future): "If + present simple, ... will + base verb."` },
   { id: "cond_2", tier: 3, sentence: "If I ___ taller, I would join the team.", answer: "were", distractors: ["am", "will be", "have been"], explanation: `Second conditional (unreal present) uses the subjunctive "were" for all subjects ("If I were...").` },
   { id: "cond_3", tier: 4, sentence: "If she had left earlier, she ___ the flight.", answer: "would have caught", distractors: ["would catch", "will catch", "caught"], explanation: `Third conditional (unreal past): "If + had + participle, ... would have + participle."` },
   { id: "wish_past", tier: 4, sentence: "I wish I ___ how to play the violin.", answer: "knew", distractors: ["know", "will know", "have known"], explanation: `"I wish" about a present unreal situation shifts the verb back to simple past ("knew").` },
   { id: "wish_were", tier: 3, sentence: "He wishes he ___ closer to the ocean.", answer: "were", distractors: ["is", "will be", "has been"], explanation: `Use the subjunctive "were" after "wish" for counterfactual present states.` },
   { id: "subj_insist", tier: 4, sentence: "The judge insisted that he ___ present.", answer: "be", distractors: ["is", "was", "being"], explanation: `Mandative subjunctive after "insisted that" uses the bare infinitive "be" regardless of subject.` },
   { id: "subj_vital", tier: 4, sentence: "It is vital that every file ___ encrypted.", answer: "be", distractors: ["is", "was", "are"], explanation: `After "It is vital that...", the subjunctive mood requires the bare base verb "be".` },
   { id: "subj_suggest", tier: 5, sentence: "She recommended that he ___ at dawn.", answer: "depart", distractors: ["departs", "departed", "departing"], explanation: `After "recommended that...", the subjunctive uses the base verb without -s ("depart").` },
   { id: "subj_demand", tier: 5, sentence: "The board demanded that the CEO ___ immediately.", answer: "resign", distractors: ["resigns", "resigned", "resigning"], explanation: `Verbs of demand ("demanded that") trigger the bare-infinitive subjunctive ("resign").` },
   { id: "used_to_gerund", tier: 4, sentence: "After a month, she was used to ___ early.", answer: "waking", distractors: ["wake", "woke", "woken"], explanation: `"Be used to" (= accustomed to) takes a gerund (-ing): "used to waking".` },
   { id: "had_better", tier: 3, sentence: "You had better ___ a coat; it is freezing.", answer: "bring", distractors: ["to bring", "bringing", "brought"], explanation: `"Had better" acts like a modal and is followed directly by the bare infinitive ("bring").` },
   { id: "would_rather", tier: 5, sentence: "I would rather you ___ tell anyone yet.", answer: "didn't", distractors: ["don't", "won't", "haven't"], explanation: `"Would rather + different subject" shifts to past tense ("would rather you didn't").` },
   { id: "inversion_hardly", tier: 5, sentence: "Hardly ___ the speech begun when it rained.", answer: "had", distractors: ["has", "was", "did"], explanation: `Negative adverbials at the start ("Hardly...") invert auxiliary and subject: "Hardly had... begun".` },
   { id: "inversion_never", tier: 5, sentence: "Never ___ I witnessed such calm under fire.", answer: "have", distractors: ["did", "am", "was"], explanation: `"Never" at the start triggers inversion; with past participle "witnessed", use "have".` },
];

export function generateTenseAspectMood(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   // Blend irregular verb mastery (~55%) and tense/conditional/subjunctive scenarios (~45%)
   const preferScenario = tier >= 4 ? rng() < 0.6 : rng() < 0.45;

   if (preferScenario) {
      const sc = selectTieredItem(TENSE_MOOD_SCENARIOS, tier, rng, excludedConcepts, (s) => `tense:${s.id}`);
      return {
         type: "english_tense",
         prompt: `Complete the sentence:\n"${sc.sentence}"`,
         answer: sc.answer,
         distractors: sc.distractors,
         explanation: sc.explanation,
         difficulty: sc.tier,
         conceptKey: `tense:${sc.id}`,
      };
   }

   const v = selectTieredItem(IRREGULAR_VERBS, tier, rng, excludedConcepts, (x) => `irreg:${x.id}`);
   const usePastFrame = Boolean(v.pastFrame && (v.id === "stride" || rng() < 0.25));

   if (usePastFrame && v.pastFrame) {
      const distractors = [v.participle, v.base, v.ing, `${v.base}ed`].filter((d) => d !== v.past);
      return {
         type: "english_tense",
         prompt: `Complete with the right verb form:\n"${v.pastFrame}"`,
         answer: v.past,
         distractors: Array.from(new Set(distractors)).slice(0, 3),
         explanation: `The simple past of "${v.base}" is "${v.past}" (${v.base} → ${v.past} → ${v.participle}).`,
         difficulty: v.tier,
         conceptKey: `irreg:${v.id}`,
      };
   }

   // Past participle in perfect/passive frame; guarantee 3 distinct real-looking distractors
   const pool: string[] = [];
   if (v.past !== v.participle) pool.push(v.past);
   if (v.base !== v.participle) pool.push(v.base);
   pool.push(v.ing);
   if (v.base === v.participle) {
      // e.g. cast/burst/run — add common over-regularized traps
      pool.push(`${v.base}ed`);
      pool.push(`${v.base}s`);
   } else {
      pool.push(`${v.base}s`);
   }
   const uniqueDistractors = Array.from(new Set(pool)).filter((d) => d !== v.participle).slice(0, 3);

   return {
      type: "english_tense",
      prompt: `Complete with the right verb form:\n"${v.perfectFrame}"`,
      answer: v.participle,
      distractors: uniqueDistractors,
      explanation: `After "has/had/was/is", use the past participle "${v.participle}" (${v.base} → ${v.past} → ${v.participle}).`,
      difficulty: v.tier,
      conceptKey: `irreg:${v.id}`,
   };
}
