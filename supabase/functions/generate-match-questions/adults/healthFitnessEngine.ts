// Adult-Friendly High-Retention Topic #7: Health, Nutrition & Fitness (`health_fitness`)
// Vitamins & minerals, nutrition macros, practical workouts, sleep & recovery, and wellness myth-busters!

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

export type HealthFitnessArchetype =
   | "health_vitamins"
   | "health_macros_food"
   | "health_workout_body"
   | "health_sleep_habits"
   | "health_myth_buster";

const VITAMINS_BANK: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which vitamin does your skin naturally synthesize from safe morning sunlight?", answer: "Vitamin D", traps: ["Vitamin C", "Vitamin K", "Vitamin B12"], note: "Vitamin D helps your gut absorb Calcium for strong bones and supports immune health!", key: "hv_vitd" },
   { tier: 1, prompt: "Which vitamin found in oranges, peppers, and guava prevents Scurvy?", answer: "Vitamin C", traps: ["Vitamin A", "Vitamin D", "Vitamin E"], note: "Sailors famously carried limes and citrus ('limeys') to avoid Vitamin C deficiency scurvy!", key: "hv_vitc" },
   { tier: 1, prompt: "Which mineral gives red blood cells (hemoglobin) the ability to carry oxygen?", answer: "Iron", traps: ["Calcium", "Potassium", "Sodium"], note: "Low Iron causes fatigue and iron-deficiency anemia — Vitamin C boosts plant iron absorption!", key: "hv_iron" },
   { tier: 1, prompt: "Which mineral abundant in bananas, plantains, and avocados helps prevent muscle cramps and regulates blood pressure?", answer: "Potassium", traps: ["Zinc", "Iodine", "Fluoride"], note: "Potassium balances Sodium to keep muscles firing and blood pressure steady!", key: "hv_potassium" },
   { tier: 1, prompt: "Which mineral builds strong bones and teeth — found in dairy, sardines, and leafy greens?", answer: "Calcium", traps: ["Iron", "Selenium", "Copper"], note: "About 99% of your body's calcium is stored in your bones and teeth!", key: "hv_calcium" },
   { tier: 2, prompt: "Which vitamin abundant in carrots and sweet potatoes is vital for sharp night vision?", answer: "Vitamin A", traps: ["Vitamin K", "Vitamin B6", "Vitamin C"], note: "Beta-carotene converts into Vitamin A, helping retinal rods detect dim light.", key: "hv_vita" },
   { tier: 2, prompt: "Which vitamin is essential for blood clotting so a paper cut stops bleeding?", answer: "Vitamin K", traps: ["Vitamin B12", "Vitamin C", "Vitamin D"], note: "Named after German 'Koagulation', Vitamin K is rich in spinach, kale, and broccoli!", key: "hv_vitk" },
   { tier: 2, prompt: "Which vitamin found mainly in animal foods & fortified cereals is critical for nerves and red blood cells?", answer: "Vitamin B12", traps: ["Vitamin C", "Vitamin E", "Vitamin K"], note: "Strict vegans should take a B12 supplement since plants don't naturally make it.", key: "hv_b12" },
   { tier: 3, prompt: "Which healthy essential fatty acids found in salmon, sardines, and walnuts support heart and brain health?", answer: "Omega-3 fatty acids", traps: ["Trans fats", "Refined sucrose", "Cholesterol esters"], note: "EPA and DHA Omega-3s help reduce chronic inflammation and support brain membranes.", key: "hv_omega3" },
];

const healthVitaminsSpec: ArchetypeSpec<"health_vitamins"> = {
   id: "health_vitamins",
   weight: 1.15,
   generate(tier, rng) {
      const eligible = VITAMINS_BANK.filter((v) => v.tier <= tier);
      const item = pick(eligible.length ? eligible : VITAMINS_BANK, rng);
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

const MACROS_BANK: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What are the three primary macronutrients that provide calories in food?", answer: "Protein, Carbohydrates & Fats", traps: ["Vitamins, Water & Salt", "Iron, Calcium & Zinc", "Fiber, Sugar & Caffeine"], note: "Macros supply energy and building blocks; vitamins/minerals are calorie-free micronutrients!", key: "hm_3macros" },
   { tier: 1, prompt: "Which macronutrient is the body's main building block for repairing muscle tissue?", answer: "Protein", traps: ["Simple sugar", "Sodium", "Dietary fiber"], note: "Proteins break down into amino acids that rebuild muscle fibers after workouts.", key: "hm_protein" },
   { tier: 1, prompt: "Roughly what percentage of an adult human body is made of water?", answer: "~60%", traps: ["~15%", "~30%", "~95%"], note: "Even mild 2% dehydration noticeably drops concentration, mood, and athletic stamina!", key: "hm_water60" },
   { tier: 2, prompt: "Which macronutrient packs the MOST calories per gram (9 kcal/g vs. 4 kcal/g)?", answer: "Dietary Fat", traps: ["Protein", "Carbohydrates", "Dietary Fiber"], note: "Fat = 9 kcal/g, while both Protein and Carbs = 4 kcal/g!", key: "hm_fat9" },
   { tier: 2, prompt: "Which indigestible plant carbohydrate feeds healthy gut bacteria and keeps digestion regular?", answer: "Dietary Fiber", traps: ["Glucose", "Trans fat", "Creatine"], note: "Soluble & insoluble fiber in beans, oats, fruits, and veggies also blunts blood-sugar spikes.", key: "hm_fiber" },
   { tier: 2, prompt: "Which type of industrial fat (often labeled 'partially hydrogenated oil') is the WORST for heart health?", answer: "Artificial Trans Fats", traps: ["Olive oil (Monounsaturated)", "Omega-3 fats", "Avocado fats"], note: "Artificial trans fats raise bad LDL cholesterol while lowering protective HDL cholesterol.", key: "hm_transfat" },
   { tier: 3, prompt: "What does a food's `Glycemic Index (GI)` measure?", answer: "How fast it raises blood sugar", traps: ["Its protein content", "Its salt concentration", "Its shelf life"], note: "Low-GI carbs (beans, oats, sweet potatoes) release steady energy without sharp crashes.", key: "hm_gi" },
];

const healthMacrosFoodSpec: ArchetypeSpec<"health_macros_food"> = {
   id: "health_macros_food",
   weight: 1.05,
   generate(tier, rng) {
      const eligible = MACROS_BANK.filter((m) => m.tier <= tier);
      const item = pick(eligible.length ? eligible : MACROS_BANK, rng);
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

const WORKOUT_BANK: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Standard push-ups primarily strengthen which upper-body muscle group?", answer: "Chest (Pectorals) & Triceps", traps: ["Calves & Hamstrings", "Biceps only", "Lower back only"], note: "Push-ups work your pectorals, front shoulders, triceps, and stabilizing core all at once!", key: "hw_pushup" },
   { tier: 1, prompt: "Squats primarily train which major lower-body muscles?", answer: "Quadriceps & Glutes", traps: ["Biceps & Forearms", "Chest & Neck", "Triceps & Wrists"], note: "Squats engage the largest muscles in your body — quads, glutes, hamstrings, and core!", key: "hw_squat" },
   { tier: 1, prompt: "Holding a straight-body `Plank` mainly builds endurance in which area?", answer: "Core (Abs & stabilizers)", traps: ["Fingers & grip", "Calves", "Biceps"], note: "Isometric planks strengthen deep transverse abdominis and protect your lower spine.", key: "hw_plank" },
   { tier: 1, prompt: "What does `HIIT` stand for in modern fitness?", answer: "High-Intensity Interval Training", traps: ["Heavy Iron Impact Training", "Heart Index Incline Track", "High Intake Insulin Test"], note: "HIIT alternates short all-out bursts with brief recovery periods for huge cardio gains in less time.", key: "hw_hiit" },
   { tier: 2, prompt: "What training principle means gradually increasing weight, reps, or challenge over time so muscles keep adapting?", answer: "Progressive Overload", traps: ["Spot Reduction", "Muscle Confusion", "Static Stretching"], note: "Without gradually challenging your muscles slightly beyond baseline, strength plateaus!", key: "hw_overload" },
   { tier: 2, prompt: "What causes the sore, stiff muscle ache that peaks 24–48 hours AFTER a brand-new workout?", answer: "DOMS (Delayed Onset Muscle Soreness)", traps: ["Lactic acid buildup", "Broken bones", "Low Vitamin C"], note: "Lactic acid clears within an hour; DOMS comes from tiny micro-tears healing stronger!", key: "hw_doms" },
   { tier: 3, prompt: "What does a higher `VO₂ Max` score measure in athletes?", answer: "Maximum oxygen your body can use during intense exercise", traps: ["Maximum bicep curl weight", "Total lung air volume at rest", "Sprint jump height"], note: "VO₂ Max is the gold-standard lab metric of aerobic cardiovascular fitness and longevity!", key: "hw_vo2" },
];

const healthWorkoutBodySpec: ArchetypeSpec<"health_workout_body"> = {
   id: "health_workout_body",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = WORKOUT_BANK.filter((w) => w.tier <= tier);
      const item = pick(eligible.length ? eligible : WORKOUT_BANK, rng);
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

const SLEEP_HABITS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "How many hours of sleep per night do health organizations recommend for most adults?", answer: "7–9 hours", traps: ["4–5 hours", "11–13 hours", "3 hours"], note: "Consistent 7–9 hour sleep powers memory consolidation, immunity, hormones, and mood!", key: "hs_7to9" },
   { tier: 1, prompt: "Which hormone signals darkness to your brain and helps you fall asleep?", answer: "Melatonin", traps: ["Adrenaline", "Cortisol", "Testosterone"], note: "Bright phone screens at midnight suppress natural melatonin release!", key: "hs_melatonin" },
   { tier: 1, prompt: "Which hormone is widely nicknamed the body's primary 'Stress Hormone'?", answer: "Cortisol", traps: ["Melatonin", "Oxytocin", "Insulin"], note: "Short bursts of cortisol wake you up and help under stress, but chronic excess harms sleep and recovery.", key: "hs_cortisol" },
   { tier: 2, prompt: "What is the ideal duration for an energizing afternoon 'Power Nap' without groggy sleep inertia?", answer: "15–20 minutes", traps: ["50 minutes", "3 hours", "2 minutes"], note: "A 20-minute nap refreshes alertness before you drop into heavy deep sleep!", key: "hs_powernap" },
   { tier: 2, prompt: "Roughly how long is Caffeine's half-life in an average healthy adult?", answer: "~5 to 6 hours", traps: ["30 minutes", "1 hour", "48 hours"], note: "Drinking coffee at 4 PM means HALF the caffeine is still active in your brain at 10 PM!", key: "hs_caffeine" },
   { tier: 3, prompt: "What is your body's 24-hour internal biological clock governing sleep, hunger, and alertness called?", answer: "Circadian Rhythm", traps: ["Metabolic Rate", "Homeostasis", "Sinus Rhythm"], note: "Getting bright morning sunlight within 30 minutes of waking anchors your Circadian Rhythm cleanly!", key: "hs_circadian" },
];

const healthSleepHabitsSpec: ArchetypeSpec<"health_sleep_habits"> = {
   id: "health_sleep_habits",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = SLEEP_HABITS.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : SLEEP_HABITS, rng);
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

const MYTH_BUSTERS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Myth Buster: Can doing 500 crunches a day burn fat ONLY from your belly ('spot reduction')?", answer: "No — fat loss happens across the whole body", traps: ["Yes — crunches melt belly fat directly", "Only if done at midnight", "Only with ice water"], note: "Crunches build strong ab muscles, but genetics and overall calorie balance determine where fat comes off!", key: "hmb_spot" },
   { tier: 1, prompt: "Myth Buster: Does cracking your knuckles cause arthritis?", answer: "No — studies show zero arthritis link", traps: ["Yes, within 2 years", "Yes, in every finger", "Only in winter"], note: "The pop is harmless gas bubbles collapsing in joint fluid — Dr. Donald Unger even won an Ig Nobel Prize testing one hand for 60 years!", key: "hmb_knuckles" },
   { tier: 1, prompt: "Myth Buster: Does stepping out in cold rain directly CREATE a common cold virus?", answer: "No — colds are caused by viruses, not temperature", traps: ["Yes — cold air turns into bacteria", "Yes — wet hair creates viruses", "Only on Mondays"], note: "Colds spread more in cold weather mainly because people crowd indoors with drier air!", key: "hmb_cold" },
   { tier: 2, prompt: "Myth Buster: Does 1 kg of muscle weigh more than 1 kg of body fat?", answer: "They weigh the same, but muscle is denser (takes less space)", traps: ["Muscle weighs 3× more per kg", "Fat weighs more per kg", "Muscle has zero mass"], note: "1 kg = 1 kg! Because muscle is ~18% denser, a leaner person looks noticeably trimmer at the exact same weight.", key: "hmb_density" },
   { tier: 2, prompt: "Myth Buster: Should you do long static holds (30+ sec stretches) BEFORE explosive sprinting or heavy lifting?", answer: "Dynamic warm-ups are better pre-workout; static after", traps: ["Yes — always hold 2-minute stretches cold", "Never warm up before lifting", "Static stretching doubles sprinting speed"], note: "Dynamic movement warms joints and primes power; save deep static stretches for post-workout cooldown!", key: "hmb_stretch" },
   { tier: 3, prompt: "Myth Buster: Does eating healthy carbohydrates after 7 PM automatically turn straight into body fat?", answer: "No — total daily energy balance matters far more", traps: ["Yes — digestion stops at 7:01 PM", "Yes — carbs triple in calories at night", "Only rice does"], note: "Your metabolism stays active 24/7 — late heavy meals mainly hurt sleep quality or add extra daily calories.", key: "hmb_carbs7pm" },
];

const healthMythBusterSpec: ArchetypeSpec<"health_myth_buster"> = {
   id: "health_myth_buster",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = MYTH_BUSTERS.filter((m) => m.tier <= tier);
      const item = pick(eligible.length ? eligible : MYTH_BUSTERS, rng);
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

export const HEALTH_FITNESS_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<HealthFitnessArchetype>> = [
   healthVitaminsSpec,
   healthMacrosFoodSpec,
   healthWorkoutBodySpec,
   healthSleepHabitsSpec,
   healthMythBusterSpec,
];

export type HealthFitnessQuestion = ProceduralQuestion<HealthFitnessArchetype>;

export function generateHealthFitnessRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): HealthFitnessQuestion {
   return runMatchDirectorRound(HEALTH_FITNESS_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateHealthFitnessMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): HealthFitnessQuestion[] {
   return runMatchDirectorMatch(seed, count, HEALTH_FITNESS_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
