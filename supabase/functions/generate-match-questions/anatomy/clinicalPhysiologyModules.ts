// Human Body & Anatomy Pillar 4: Body Physiology, Medical Roots & Clinical Reflexes
// - anat_body_numbers
// - anat_medical_roots
// - anat_conditions_reflexes

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 10. anat_body_numbers ────────────────────────────────────
export const anatBodyNumbersSpec: ArchetypeSpec<"anat_body_numbers"> = {
   id: "anat_body_numbers",
   weight: 0.95,
   generate(tier, rng) {
      if (rng() < 0.35 && tier >= 2) {
         // Procedural Cardiac Output CO = HR × SV!
         const hr = pick([60, 70, 75, 80, 100], rng);
         const sv = pick([50, 60, 70, 80], rng);
         const coMl = hr * sv;
         const coL = coMl / 1000;
         const ans = `${coL} L/min`;
         const traps = seededShuffle([coL * 2, coL / 2, (hr + sv) / 100, coL + 1, Math.max(0.5, coL - 1)], rng)
            .map((v) => Math.round(v * 100) / 100)
            .filter((v) => v > 0 && v !== coL)
            .map((v) => `${v} L/min`);
         const choices = finalizeChoices(ans, traps, rng);
         if (!choices) return null;
         return {
            prompt: `A resting heart beats at ${hr} bpm with a stroke volume of ${sv} mL/beat. What is its Cardiac Output (CO)?`,
            choices,
            answer: ans,
            explanation: `$CO = HR × SV = ${hr} × ${sv} = ${coMl}\\text{ mL/min} = ${coL}\\text{ L/min}$.`,
            conceptKey: `anat_co_${hr}_${sv}`,
         };
      }

      const numBank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "How many bones make up the standard adult human skeleton?", answer: "206", distractors: ["186", "256", "300"], explanation: "Babies are born with ~270–300 bones, many of which fuse into 206 adult bones.", key: "anat_num_206" },
         { tier: 1, prompt: "How many permanent teeth does a typical full adult human set contain (including wisdom teeth)?", answer: "32", distractors: ["28", "20", "36"], explanation: "32 permanent teeth (8 incisors, 4 canines, 8 premolars, 12 molars); primary baby teeth number 20.", key: "anat_num_32teeth" },
         { tier: 1, prompt: "How many total chromosomes are in a typical human body (somatic) cell?", answer: "46 (23 pairs)", distractors: ["23 total", "48 (24 pairs)", "64 (32 pairs)"], explanation: "Humans carry 22 pairs of autosomes + 1 pair of sex chromosomes = 46 total.", key: "anat_num_46chrom" },
         { tier: 1, prompt: "What is the largest organ of the human body by both surface area and weight?", answer: "The skin (integumentary system)", distractors: ["The liver", "The brain", "The lungs"], explanation: "Skin averages ~1.8–2 m² and ~15% of body mass (the liver is the largest INTERNAL organ).", key: "anat_num_skin_largest" },
         { tier: 2, prompt: "How many pairs of ribs does a typical human rib cage have?", answer: "12 pairs (24 ribs)", distractors: ["10 pairs (20 ribs)", "14 pairs (28 ribs)", "8 pairs (16 ribs)"], explanation: "7 true pairs, 3 false pairs, and 2 floating pairs = 12 pairs in both males and females!", key: "anat_num_12ribs" },
         { tier: 2, prompt: "How many cervical (neck) vertebrae do humans — AND giraffes! — have?", answer: "7", distractors: ["5", "12", "9"], explanation: "Spinal meal-times mnemonic: 7 cervical (7am), 12 thoracic (12pm), 5 lumbar (5pm)!", key: "anat_num_7cervical" },
         { tier: 2, prompt: "How many pairs of cranial nerves emerge directly from the human brain?", answer: "12 pairs", distractors: ["10 pairs", "31 pairs", "8 pairs"], explanation: "There are 12 pairs of cranial nerves (I–XII) and 31 pairs of spinal nerves.", key: "anat_num_12cranial" },
         { tier: 3, prompt: "What is the tightly regulated normal pH range of human arterial blood?", answer: "7.35 – 7.45 (slightly alkaline)", distractors: ["6.80 – 7.00", "7.00 exactly", "7.80 – 8.10"], explanation: "Dropping below 7.35 causes acidosis; rising above 7.45 causes alkalosis.", key: "anat_num_blood_ph" },
         { tier: 3, prompt: "Approximately how long is the average lifespan of a circulating human red blood cell?", answer: "120 days (~4 months)", distractors: ["7 days", "30 days", "5 years"], explanation: "Without a nucleus for repair, RBCs circulate ~120 days before macrophages in the spleen recycle them.", key: "anat_num_rbc_120d" },
         { tier: 4, prompt: "Roughly what percentage of the body's total oxygen and energy does the adult human brain consume despite weighing only ~2% of body mass?", answer: "~20%", distractors: ["~2%", "~5%", "~50%"], explanation: "Maintaining billions of neuronal ion pumps makes the brain extraordinarily metabolically hungry (~20% of resting O₂/glucose).", key: "anat_num_brain_20pct" },
      ];
      const eligible = numBank.filter((n) => n.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : numBank, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};

// ── 11. anat_medical_roots ───────────────────────────────────
interface MedRootEntry {
   term: string;
   breakdown: string;
   meaning: string;
   traps: string[];
   tier: ProceduralTier;
}

const MED_ROOTS: MedRootEntry[] = [
   { term: "Bradycardia", breakdown: "brady- (slow) + cardia (heart)", meaning: "Abnormally slow resting heart rate (<60 bpm)", traps: ["Abnormally fast heart rate", "Inflammation of the liver", "High blood sugar"], tier: 1 },
   { term: "Tachycardia", breakdown: "tachy- (fast) + cardia (heart)", meaning: "Abnormally fast resting heart rate (>100 bpm)", traps: ["Abnormally slow heart rate", "Low blood pressure", "Shortness of breath"], tier: 1 },
   { term: "Dermatitis", breakdown: "dermat- (skin) + -itis (inflammation)", meaning: "Inflammation of the skin", traps: ["Surgical removal of a mole", "Disease of the bones", "Nerve pain"], tier: 1 },
   { term: "Nephritis", breakdown: "nephr- (kidney) + -itis (inflammation)", meaning: "Inflammation of the kidneys", traps: ["Inflammation of the brain nerves", "Liver enlargement", "Joint stiffness"], tier: 2 },
   { term: "Hepatomegaly", breakdown: "hepato- (liver) + -megaly (enlargement)", meaning: "Abnormal enlargement of the liver", traps: ["Inflammation of the stomach", "Shrinkage of the spleen", "Blood clotting disorder"], tier: 2 },
   { term: "Appendectomy", breakdown: "append- (appendix) + -ectomy (surgical removal)", meaning: "Surgical removal of the appendix", traps: ["Visual exam of the stomach", "Inflammation of the appendix", "Puncture of the lung"], tier: 1 },
   { term: "Neuralgia", breakdown: "neur- (nerve) + -algia (pain)", meaning: "Sharp pain along the pathway of a nerve", traps: ["Loss of memory", "Paralysis of muscle", "Brain inflammation"], tier: 2 },
   { term: "Osteoporosis", breakdown: "osteo- (bone) + -porosis (porous condition)", meaning: "Progressive thinning and weakening of bone density", traps: ["Bone fracture healing", "Joint cartilage swelling", "Excess bone growth"], tier: 1 },
   { term: "Hematology", breakdown: "hemato- (blood) + -logy (study of)", meaning: "Medical study of blood and blood disorders", traps: ["Study of the liver", "Study of hormones", "Study of skin"], tier: 1 },
   { term: "Dyspnea", breakdown: "dys- (difficult) + -pnea (breathing)", meaning: "Labored or difficult breathing (shortness of breath)", traps: ["Difficulty swallowing", "Loss of voice", "Rapid eye movement"], tier: 3 },
   { term: "Ophthalmologist", breakdown: "ophthalmo- (eye) + -logist (specialist)", meaning: "Medical doctor specializing in eye diseases and surgery", traps: ["Ear and hearing specialist", "Bone and joint surgeon", "Kidney specialist"], tier: 2 },
   { term: "Cholecystectomy", breakdown: "chole- (bile) + cyst (sac) + -ectomy (removal)", meaning: "Surgical removal of the gallbladder", traps: ["Surgical removal of the colon", "Kidney stone removal", "Spleen biopsy"], tier: 4 },
   { term: "Thrombocytopenia", breakdown: "thrombocyte (platelet) + -penia (deficiency)", meaning: "Abnormally low blood platelet count", traps: ["Excess red blood cells", "Blood clot formation in a vein", "High white blood cell count"], tier: 4 },
   { term: "Anosmia", breakdown: "an- (without) + osme (smell)", meaning: "Partial or complete loss of the sense of smell", traps: ["Loss of taste", "Inability to sleep", "Double vision"], tier: 3 },
];

export const anatMedicalRootsSpec: ArchetypeSpec<"anat_medical_roots"> = {
   id: "anat_medical_roots",
   weight: 0.95,
   generate(tier, rng) {
      const pool = MED_ROOTS.filter((m) => m.tier <= tier + 1);
      const item = pick(pool.length >= 4 ? pool : MED_ROOTS, rng);
      const choices = finalizeChoices(item.meaning, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: `Using Greek/Latin medical roots, what does the clinical term "${item.term}" mean?`,
         choices,
         answer: item.meaning,
         explanation: `${item.term}: ${item.breakdown} → ${item.meaning}.`,
         conceptKey: `anat_root_${item.term.toLowerCase()}`,
      };
   },
};

// ── 12. anat_conditions_reflexes ─────────────────────────────
export const anatConditionsReflexesSpec: ArchetypeSpec<"anat_conditions_reflexes"> = {
   id: "anat_conditions_reflexes",
   weight: 0.9,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "A severe deficiency of Vitamin C (ascorbic acid) impairs collagen synthesis and causes which historical disease?", answer: "Scurvy", distractors: ["Rickets", "Beriberi", "Pellagra"], explanation: "Vitamin C is essential for stable collagen fibers; citrus fruits famously cured sailors' scurvy.", key: "anat_vit_c_scurvy" },
         { tier: 1, prompt: "A deficiency of Vitamin D impairs calcium absorption and causes soft, bowed bones in children — known as:", answer: "Rickets", distractors: ["Scurvy", "Anemia", "Goiter"], explanation: "Sunlight triggers skin synthesis of Vitamin D, vital for intestinal calcium uptake and bone mineralization.", key: "anat_vit_d_rickets" },
         { tier: 1, prompt: "Why can you pull your hand off a hot stove BEFORE you consciously feel the burn?", answer: "A spinal reflex arc routes directly through the spinal cord before signals reach the cerebral cortex", distractors: ["Muscles have tiny brains inside the fingers", "Pain travels faster than electricity", "The skin automatically repels heat"], explanation: "Sensory neuron → spinal interneuron → motor neuron triggers immediate withdrawal while the pain signal is still ascending to the brain.", key: "anat_reflex_arc" },
         { tier: 2, prompt: "Which vitamin is essential for synthesizing retinal rhodopsin — with deficiency causing night blindness?", answer: "Vitamin A", distractors: ["Vitamin K", "Vitamin B12", "Vitamin E"], explanation: "Beta-carotene (in carrots/leafy greens) converts to Vitamin A (retinal) for rod-cell dim-light vision.", key: "anat_vit_a_night" },
         { tier: 2, prompt: "Which fat-soluble vitamin is essential for synthesizing liver blood-clotting factors?", answer: "Vitamin K", distractors: ["Vitamin A", "Vitamin C", "Vitamin B6"], explanation: "Named from German 'Koagulationsvitamin', Vitamin K activates clotting factors II, VII, IX, and X.", key: "anat_vit_k_clot" },
         { tier: 2, prompt: "What term describes the body's dynamic maintenance of a stable internal environment (temperature, pH, blood sugar)?", answer: "Homeostasis", distractors: ["Metamorphosis", "Apoptosis", "Peristalsis"], explanation: "Negative-feedback loops (like sweating when hot or insulin after eating) keep homeostasis in tight balance.", key: "anat_homeostasis" },
         { tier: 3, prompt: "A dietary lack of IODINE causes painless enlargement of the neck's thyroid gland, known as:", answer: "Goiter", distractors: ["Gout", "Jaundice", "Edema"], explanation: "Without iodine to build T3/T4, elevated pituitary TSH continuously stimulates thyroid tissue growth.", key: "anat_cond_goiter" },
         { tier: 3, prompt: "Yellowing of the skin and whites of the eyes (jaundice) is caused by buildup of which yellow heme-breakdown pigment?", answer: "Bilirubin", distractors: ["Melanin", "Myoglobin", "Keratin"], explanation: "When the liver or bile ducts cannot clear bilirubin from recycled red blood cells, it tints tissues yellow.", key: "anat_cond_bilirubin" },
         { tier: 4, prompt: "What distinguishes Type 1 Diabetes from Type 2 Diabetes?", answer: "Type 1 is autoimmune destruction of pancreatic beta cells (no insulin); Type 2 is primarily peripheral insulin resistance", distractors: [
            "Type 1 only affects adults over 60",
            "Type 2 is caused by excess Vitamin C",
            "Type 1 produces too much insulin",
         ], explanation: "Type 1 requires exogenous insulin replacement; Type 2 involves cellular resistance to insulin signaling.", key: "anat_cond_t1_t2" },
      ];
      const eligible = bank.filter(
         (b) => b.tier <= tier + 1 && b.tier >= Math.max(1, tier - 2),
      );
      const item = pick(eligible.length ? eligible : bank, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: item.key,
      };
   },
};
