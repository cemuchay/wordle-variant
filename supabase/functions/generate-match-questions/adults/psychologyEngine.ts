// Adult-Friendly High-Retention Topic #6: Psychology & Human Mind (`psychology_mind`)
// Cognitive biases, famous experiments, logical fallacies, sleep/memory & social psychology!

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export type PsychologyArchetype =
   | "psych_cognitive_bias"
   | "psych_experiments"
   | "psych_logical_fallacy"
   | "psych_brain_sleep"
   | "psych_social_mind";

const BIASES: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Searching ONLY for news that agrees with what you already believe is called:", answer: "Confirmation Bias", traps: ["Halo Effect", "Bystander Effect", "Placebo Effect"], note: "Confirmation bias makes our brains eagerly accept supporting clues while dismissing opposing facts.", key: "pb_confirm" },
   { tier: 1, prompt: "Feeling like you've put too much time/money into a bad project to quit now is the:", answer: "Sunk Cost Fallacy", traps: ["Anchoring Bias", "Spotlight Effect", "Survivorship Bias"], note: "Past costs are gone forever — wise decisions weigh future value, not past investment!", key: "pb_sunkcost" },
   { tier: 1, prompt: "When someone with little skill wildly OVERESTIMATES their own ability, psychologists call it the:", answer: "Dunning–Kruger Effect", traps: ["Impostor Syndrome", "Halo Effect", "Stockholm Syndrome"], note: "Meanwhile, true experts often underestimate how rare their skills actually are!", key: "pb_dk" },
   { tier: 1, prompt: "Assuming a handsome or charismatic person must also be smart and honest is the:", answer: "Halo Effect", traps: ["Horn Effect", "Bystander Effect", "Zeigarnik Effect"], note: "One shining trait unconsciously casts a positive 'halo' over how we judge all other traits.", key: "pb_halo" },
   { tier: 1, prompt: "Worrying everyone in a room noticed your tiny coffee stain — when almost nobody did — is the:", answer: "Spotlight Effect", traps: ["Echo Chamber", "Barnum Effect", "Hindsight Bias"], note: "Because we live at the center of our own world, we overestimate how closely others watch us!", key: "pb_spotlight" },
   { tier: 2, prompt: "Believing a coin is 'due' to land Heads after landing Tails 5 times in a row is the:", answer: "Gambler's Fallacy", traps: ["Sunk Cost Fallacy", "Anchoring Bias", "Confirmation Bias"], note: "Coins have no memory — the next fair flip is still strictly 50/50!", key: "pb_gambler" },
   { tier: 2, prompt: "Seeing a $1,000 jacket marked down to $600 and feeling it's a steal illustrates:", answer: "Anchoring Bias", traps: ["Bystander Effect", "Framing Effect", "Dunning–Kruger"], note: "The first number you see ($1,000) 'anchors' your brain's sense of fair value!", key: "pb_anchor" },
   { tier: 2, prompt: "After learning a new word or car model, suddenly seeing it EVERYWHERE is the:", answer: "Baader–Meinhof (Frequency) Illusion", traps: ["Mandela Effect", "Placebo Effect", "Halo Effect"], note: "It didn't suddenly become more common — your brain's attention filter just tuned into it!", key: "pb_baader" },
   { tier: 2, prompt: "Feeling like a fraud despite clear achievements and competence is known as:", answer: "Impostor Syndrome", traps: ["Dunning–Kruger Effect", "Spotlight Effect", "Narcissism"], note: "Up to 70% of high achievers experience Impostor Syndrome at some point in their careers!", key: "pb_impostor" },
   { tier: 3, prompt: "Studying only winning billionaires while ignoring thousands who failed doing the same thing is:", answer: "Survivorship Bias", traps: ["Confirmation Bias", "Recency Bias", "Hindsight Bias"], note: "WWII statistician Abraham Wald famously spotted this on bullet-riddled planes returning home!", key: "pb_survivor" },
   { tier: 3, prompt: "Thinking 'I knew that would happen all along!' ONLY after seeing the result is:", answer: "Hindsight Bias", traps: ["Optimism Bias", "Anchoring Bias", "Availability Heuristic"], note: "Also called the 'I-knew-it-all-along' effect — outcomes always look obvious in the rearview mirror.", key: "pb_hindsight" },
];

const psychCognitiveBiasSpec: ArchetypeSpec<"psych_cognitive_bias"> = {
   id: "psych_cognitive_bias",
   weight: 1.25,
   generate(tier, rng) {
      const eligible = BIASES.filter((b) => b.tier <= tier);
      const item = pick(eligible.length ? eligible : BIASES, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const EXPERIMENTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Ivan Pavlov famously trained dogs to salivate at the sound of a bell, demonstrating:", answer: "Classical Conditioning", traps: ["Cognitive Dissonance", "Social Loafing", "Lucid Dreaming"], note: "Pairing a neutral bell with food wired an automatic reflexive response.", key: "pe_pavlov" },
   { tier: 1, prompt: "The classic Stanford 'Marshmallow Test' measured kids' ability to practice:", answer: "Delayed Gratification (Self-Control)", traps: ["Short-term color memory", "Musical pitch", "Public speaking"], note: "Children chose between 1 treat immediately or 2 treats if they waited 15 minutes.", key: "pe_marshmallow" },
   { tier: 1, prompt: "In the 'Invisible Gorilla' video test, half of viewers counting basketball passes totally miss a gorilla — showing:", answer: "Inattentional Blindness", traps: ["Color blindness", "Amnesia", "Sleep paralysis"], note: "When attention locks tightly onto one task, astonishing things in plain sight vanish!", key: "pe_gorilla" },
   { tier: 2, prompt: "Stanley Milgram's shocking 1961 experiment revealed how strongly ordinary people obey:", answer: "Authority figures", traps: ["Visual illusions", "Subliminal music", "Weather changes"], note: "65% of participants delivered maximum labeled shocks simply when a lab-coated experimenter urged them on.", key: "pe_milgram" },
   { tier: 2, prompt: "Solomon Asch's line-length experiment showed people giving obviously WRONG answers due to:", answer: "Group Conformity (Peer Pressure)", traps: ["Poor eyesight", "Exhaustion", "Bribery"], note: "Even when the right line was obvious, ~75% conformed to a unanimous wrong group at least once!", key: "pe_asch" },
   { tier: 2, prompt: "Albert Bandura's 'Bobo Doll' experiment proved children learn aggressive behavior through:", answer: "Observational Learning (Modeling)", traps: ["Genetic memory", "Sleep deprivation", "Dietary sugar"], note: "Kids who watched an adult hit an inflatable Bobo doll imitated the exact same actions!", key: "pe_bobo" },
   { tier: 3, prompt: "Changing your behavior purely because you KNOW someone is watching or measuring you is the:", answer: "Hawthorne Effect", traps: ["Placebo Effect", "Bystander Effect", "Barnum Effect"], note: "Discovered at Western Electric's Hawthorne factory when productivity rose just from being observed!", key: "pe_hawthorne" },
];

const psychExperimentsSpec: ArchetypeSpec<"psych_experiments"> = {
   id: "psych_experiments",
   weight: 1.05,
   generate(tier, rng) {
      const eligible = EXPERIMENTS.filter((e) => e.tier <= tier);
      const item = pick(eligible.length ? eligible : EXPERIMENTS, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const FALLACIES: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Attacking the PERSON instead of answering their actual argument is which logical fallacy?", answer: "Ad Hominem", traps: ["Straw Man", "Slippery Slope", "Red Herring"], note: "Latin for 'to the person' — insulting the speaker doesn't disprove their point!", key: "pf_adhominem" },
   { tier: 1, prompt: "Exaggerating or twisting someone's point into a silly cartoon version so it's easy to knock down is:", answer: "Straw Man Fallacy", traps: ["Ad Hominem", "Bandwagon", "False Dilemma"], note: "Instead of debating their real stance, you attack a flimsy 'straw man' substitute.", key: "pf_strawman" },
   { tier: 1, prompt: "Arguing 'Everyone is buying it, so it MUST be good!' commits the:", answer: "Bandwagon Fallacy", traps: ["Slippery Slope", "Red Herring", "Circular Reasoning"], note: "Popularity alone doesn't prove truth or quality!", key: "pf_bandwagon" },
   { tier: 2, prompt: "Presenting only two extreme options ('Either you agree 100% or you hate me!') when middle ground exists is:", answer: "False Dilemma", traps: ["Ad Hominem", "Post Hoc", "Straw Man"], note: "Also called Black-and-White thinking — it hides nuance and third options.", key: "pf_dilemma" },
   { tier: 2, prompt: "Claiming one small step will inevitably trigger a wild chain of total disaster is a:", answer: "Slippery Slope", traps: ["Bandwagon", "Halo Effect", "Straw Man"], note: "Without evidence linking every step, jumping straight to doom is a Slippery Slope.", key: "pf_slope" },
   { tier: 2, prompt: "Changing the subject to an unrelated dramatic distraction during a debate is a:", answer: "Red Herring", traps: ["Ad Hominem", "False Dilemma", "Sunk Cost"], note: "Named after smelly smoked fish used to throw hunting hounds off a scent trail!", key: "pf_herring" },
];

const psychLogicalFallacySpec: ArchetypeSpec<"psych_logical_fallacy"> = {
   id: "psych_logical_fallacy",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = FALLACIES.filter((f) => f.tier <= tier);
      const item = pick(eligible.length ? eligible : FALLACIES, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const BRAIN_SLEEP: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "During which stage of sleep do our most vivid dreams occur?", answer: "REM Sleep", traps: ["Stage 1 Dozing", "Deep Coma", "Microsleep"], note: "Rapid Eye Movement (REM) sleep features high brain activity and vivid storytelling dreams!", key: "pbs_rem" },
   { tier: 1, prompt: "Feeling real pain relief after taking a sugar pill you BELIEVE is real medicine is the:", answer: "Placebo Effect", traps: ["Halo Effect", "Bystander Effect", "Hawthorne Effect"], note: "Belief alone can trigger your brain to release natural pain-blocking endorphins!", key: "pbs_placebo" },
   { tier: 1, prompt: "Being so joyfully absorbed in an activity that you lose all track of time is called:", answer: "Flow State", traps: ["Burnout", "Cognitive Dissonance", "Deja Vu"], note: "Psychologist Mihaly Csikszentmihalyi coined 'Flow' — when challenge matches skill perfectly!", key: "pbs_flow" },
   { tier: 2, prompt: "Which brain neurotransmitter is tightly linked to motivation, anticipation, and reward loops?", answer: "Dopamine", traps: ["Insulin", "Melatonin", "Hemoglobin"], note: "Dopamine spikes most in ANTICIPATION of a reward — driving habits and curiosity!", key: "pbs_dopamine" },
   { tier: 2, prompt: "Roughly how many separate items can average human short-term memory juggle at once (Miller's Law)?", answer: "7 ± 2 items", traps: ["2 items", "25 items", "100 items"], note: "That's why phone numbers are broken into small 'chunks' instead of one 11-digit string!", key: "pbs_miller7" },
   { tier: 3, prompt: "Why do you remember an UNFINISHED task way more vividly than a finished one?", answer: "The Zeigarnik Effect", traps: ["The Mandela Effect", "The Barnum Effect", "The Framing Effect"], note: "Bluma Zeigarnik noticed waiters remembered unpaid orders cleanly, then instantly forgot them once paid!", key: "pbs_zeigarnik" },
];

const psychBrainSleepSpec: ArchetypeSpec<"psych_brain_sleep"> = {
   id: "psych_brain_sleep",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = BRAIN_SLEEP.filter((b) => b.tier <= tier);
      const item = pick(eligible.length ? eligible : BRAIN_SLEEP, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const SOCIAL_MIND: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "When a big crowd sees someone in trouble, why is each person LESS likely to help than if alone?", answer: "Bystander Effect", traps: ["Halo Effect", "Placebo Effect", "Spotlight Effect"], note: "Diffusion of responsibility makes everyone assume somebody else already called for help — point to one specific person!", key: "ps_bystander" },
   { tier: 1, prompt: "What sits at the VERY BASE (foundation) of Maslow's Hierarchy of Needs?", answer: "Physiological needs (food, water, sleep)", traps: ["Self-actualization", "Fame & status", "Romance"], note: "Abraham Maslow's pyramid climbs: Survival → Safety → Belonging → Esteem → Self-Actualization.", key: "ps_maslow" },
   { tier: 1, prompt: "Psychologist Carol Dweck's 'Growth Mindset' is the belief that intelligence and skills:", answer: "Can be developed through effort & practice", traps: ["Are permanently fixed at birth", "Depend purely on luck", "Peak at age 12"], note: "Growth mindset treats mistakes as feedback rather than proof of failure!", key: "ps_growth" },
   { tier: 2, prompt: "The mental discomfort you feel when your actions clash with your own values is called:", answer: "Cognitive Dissonance", traps: ["Emotional Intelligence", "Flow State", "Confirmation Bias"], note: "Leon Festinger showed we often invent excuses to ease the tension of Cognitive Dissonance.", key: "ps_dissonance" },
   { tier: 2, prompt: "Simply seeing a song, brand, or face repeatedly makes us gradually like it MORE — known as the:", answer: "Mere Exposure Effect", traps: ["Bystander Effect", "Spotlight Effect", "Dunning–Kruger"], note: "Familiarity breeds warmth — one reason radio hits and iconic logos grow on us!", key: "ps_exposure" },
   { tier: 3, prompt: "Why do vague horoscopes feel uncannily written 'just for you'?", answer: "The Barnum (Forer) Effect", traps: ["The Zeigarnik Effect", "The Hawthorne Effect", "The Primacy Effect"], note: "High-generality statements ('You value honesty yet sometimes doubt yourself') feel deeply personal to everyone!", key: "ps_barnum" },
];

const psychSocialMindSpec: ArchetypeSpec<"psych_social_mind"> = {
   id: "psych_social_mind",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = SOCIAL_MIND.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : SOCIAL_MIND, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

export const PSYCHOLOGY_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<PsychologyArchetype>> = [
   psychCognitiveBiasSpec,
   psychExperimentsSpec,
   psychLogicalFallacySpec,
   psychBrainSleepSpec,
   psychSocialMindSpec,
];

export type PsychologyQuestion = ProceduralQuestion<PsychologyArchetype>;

export function generatePsychologyRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): PsychologyQuestion {
   return runMatchDirectorRound(PSYCHOLOGY_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generatePsychologyMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): PsychologyQuestion[] {
   return runMatchDirectorMatch(seed, count, PSYCHOLOGY_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
