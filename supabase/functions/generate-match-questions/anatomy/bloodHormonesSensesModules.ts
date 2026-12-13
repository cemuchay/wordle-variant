// Human Body & Anatomy Pillar 3: Hormones, Blood/Immunity & Sensory Organs (3 archetypes)
// - anat_endocrine_hormones
// - anat_blood_immunity (includes 100% procedural ABO/Rh transfusion engine!)
// - anat_sensory_organs

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 7. anat_endocrine_hormones ───────────────────────────────
interface HormoneEntry {
   hormone: string;
   gland: string;
   effect: string;
   tier: ProceduralTier;
   note: string;
}

const HORMONES: HormoneEntry[] = [
   { hormone: "Insulin", gland: "Pancreas (beta cells)", effect: "Lowers blood glucose by promoting cellular uptake", tier: 1, note: "Pancreatic beta cells release insulin after meals; alpha cells release glucagon to raise blood sugar." },
   { hormone: "Glucagon", gland: "Pancreas (alpha cells)", effect: "Raises blood glucose by triggering liver glycogen breakdown", tier: 2, note: "Glucagon opposes insulin when blood sugar falls during fasting." },
   { hormone: "Adrenaline (Epinephrine)", gland: "Adrenal medulla", effect: "Triggers acute fight-or-flight (faster heart rate, dilated airways)", tier: 1, note: "Released within seconds by the adrenal glands perched atop each kidney." },
   { hormone: "Melatonin", gland: "Pineal gland", effect: "Regulates circadian sleep–wake cycles in response to darkness", tier: 1, note: "The tiny pineal gland in the brain increases melatonin secretion at night." },
   { hormone: "Thyroxine (T4)", gland: "Thyroid gland", effect: "Sets the body's basal metabolic rate and heat production", tier: 2, note: "The butterfly-shaped thyroid gland in the neck requires dietary iodine to make T3 and T4." },
   { hormone: "Cortisol", gland: "Adrenal cortex", effect: "Manages long-term stress response, blood sugar, and inflammation", tier: 2, note: "Often called the body's primary stress steroid hormone." },
   { hormone: "Oxytocin", gland: "Posterior pituitary (made in hypothalamus)", effect: "Stimulates uterine contractions, milk let-down, and social bonding", tier: 2, note: "Synthesized in the hypothalamus and released via the posterior pituitary." },
   { hormone: "Antidiuretic Hormone (ADH / Vasopressin)", gland: "Posterior pituitary", effect: "Signals kidneys to conserve water and concentrate urine", tier: 3, note: "Alcohol inhibits ADH, explaining why drinking increases urination and dehydration!" },
   { hormone: "Growth Hormone (GH)", gland: "Anterior pituitary", effect: "Stimulates bone, cartilage, and muscle growth", tier: 2, note: "The pituitary is nicknamed the 'master gland' for controlling many downstream endocrine organs." },
   { hormone: "Parathyroid Hormone (PTH)", gland: "Parathyroid glands", effect: "Raises blood calcium levels via bone, kidney, and gut action", tier: 4, note: "Four tiny pea-sized parathyroid glands sit on the back of the thyroid." },
   { hormone: "Erythropoietin (EPO)", gland: "Kidneys", effect: "Stimulates red bone marrow to produce more red blood cells", tier: 4, note: "Low oxygen (e.g., high altitude) triggers renal EPO secretion to boost O₂ carrying capacity." },
];

export const anatEndocrineHormonesSpec: ArchetypeSpec<"anat_endocrine_hormones"> = {
   id: "anat_endocrine_hormones",
   weight: 0.95,
   generate(tier, rng) {
      const pool = HORMONES.filter((h) => h.tier <= tier + 1);
      const target = pick(pool.length >= 4 ? pool : HORMONES, rng);

      if (rng() < 0.5) {
         const otherHormones = seededShuffle(
            HORMONES.filter((h) => h.hormone !== target.hormone).map((h) => h.hormone),
            rng,
         );
         const choices = finalizeChoices(target.hormone, otherHormones, rng);
         if (!choices) return null;
         return {
            prompt: `Which hormone ${target.effect.charAt(0).toLowerCase() + target.effect.slice(1)}?`,
            choices,
            answer: target.hormone,
            explanation: `${target.hormone} (${target.gland}). ${target.note}`,
            conceptKey: `anat_horm_eff_${target.hormone}`,
         };
      }

      const uniqueGlands = Array.from(new Set(HORMONES.map((h) => h.gland))).filter(
         (g) => g !== target.gland,
      );
      const choices = finalizeChoices(target.gland, seededShuffle(uniqueGlands, rng), rng);
      if (!choices) return null;
      return {
         prompt: `Which endocrine gland primarily releases ${target.hormone}?`,
         choices,
         answer: target.gland,
         explanation: `${target.hormone} is released by the ${target.gland.toLowerCase()}. ${target.note}`,
         conceptKey: `anat_horm_gland_${target.hormone}`,
      };
   },
};

// ── 8. anat_blood_immunity (Procedural ABO/Rh Compatibility!) ─
const BLOOD_TYPES = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"] as const;
type BloodType = (typeof BLOOD_TYPES)[number];

export function canDonateRbc(donor: BloodType, recipient: BloodType): boolean {
   const dHasA = donor.includes("A");
   const dHasB = donor.includes("B");
   const dHasRh = donor.includes("+");

   const rHasA = recipient.includes("A");
   const rHasB = recipient.includes("B");
   const rHasRh = recipient.includes("+");

   if (dHasA && !rHasA) return false;
   if (dHasB && !rHasB) return false;
   if (dHasRh && !rHasRh) return false;
   return true;
}

export const anatBloodImmunitySpec: ArchetypeSpec<"anat_blood_immunity"> = {
   id: "anat_blood_immunity",
   weight: 1.0,
   generate(tier, rng) {
      if (rng() < 0.48) {
         // Procedural ABO/Rh RBC transfusion compatibility!
         const askSafe = rng() < 0.6;
         // Pick recipients that have both safe & unsafe options (exclude AB+ when asking unsafe, exclude O- when asking multi-safe)
         const candidates: BloodType[] = askSafe
            ? ["A-", "B-", "A+", "B+", "O+", "AB-"]
            : ["A+", "B+", "AB-"];
         const recipient = pick(candidates, rng);
         const safeDonors = BLOOD_TYPES.filter((d) => d !== recipient && canDonateRbc(d, recipient));
         const unsafeDonors = BLOOD_TYPES.filter((d) => d !== recipient && !canDonateRbc(d, recipient));

         if (askSafe && safeDonors.length >= 1 && unsafeDonors.length >= 3) {
            const ans = pick(safeDonors, rng);
            const traps = seededShuffle([...unsafeDonors], rng).slice(0, 3);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `A patient has blood type ${recipient}. Which of these red blood cell (RBC) donor types is SAFE to transfuse?`,
               choices,
               answer: ans,
               explanation: `A ${recipient} recipient can only receive RBCs carrying antigens they already possess (${safeDonors.join(", ")}, or ${recipient}).`,
               conceptKey: `anat_blood_safe_${recipient}_${ans}`,
            };
         }

         if (!askSafe && unsafeDonors.length >= 1 && safeDonors.length >= 3) {
            const ans = pick(unsafeDonors, rng);
            const traps = seededShuffle([...safeDonors], rng).slice(0, 3);
            const choices = finalizeChoices(ans, traps, rng);
            if (!choices) return null;
            return {
               prompt: `A patient has blood type ${recipient}. Which of these red blood cell (RBC) donor types would trigger an UNSAFE immune reaction?`,
               choices,
               answer: ans,
               explanation: `${ans} carries foreign surface antigens that ${recipient}'s immune antibodies will attack!`,
               conceptKey: `anat_blood_unsafe_${recipient}_${ans}`,
            };
         }
      }

      const bloodFacts: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "Which blood type is the UNIVERSAL RED BLOOD CELL DONOR (lacking A, B, and Rh antigens)?", answer: "O− (O negative)", distractors: ["AB+ (AB positive)", "O+ (O positive)", "AB− (AB negative)"], explanation: "O− RBCs carry zero A, B, or Rh antigens, so any patient can receive them in an emergency.", key: "anat_blood_univ_donor" },
         { tier: 1, prompt: "Which blood type is the UNIVERSAL RED BLOOD CELL RECIPIENT?", answer: "AB+ (AB positive)", distractors: ["O− (O negative)", "O+ (O positive)", "A+ (A positive)"], explanation: "AB+ individuals already express A, B, and Rh antigens, producing no anti-A, anti-B, or anti-Rh antibodies.", key: "anat_blood_univ_recip" },
         { tier: 1, prompt: "Which iron-containing protein inside red blood cells binds and transports oxygen from the lungs?", answer: "Hemoglobin", distractors: ["Insulin", "Keratin", "Collagen"], explanation: "Each hemoglobin tetramer holds four iron-bearing heme groups that bind up to 4 O₂ molecules.", key: "anat_blood_hemoglobin" },
         { tier: 1, prompt: "Which tiny cell fragments in the blood clump together to form clots and stop bleeding?", answer: "Platelets (thrombocytes)", distractors: ["Red blood cells", "T lymphocytes", "Alveoli"], explanation: "Platelets form an immediate plug and trigger the fibrin clotting cascade.", key: "anat_blood_platelets" },
         { tier: 2, prompt: "Which specialized white blood cells manufacture specific antibodies against invading pathogens?", answer: "B cells (plasma cells)", distractors: ["Erythrocytes", "Platelets", "Osteocytes"], explanation: "Activated B lymphocytes differentiate into plasma cells that secrete targeted immunoglobulins (antibodies).", key: "anat_imm_bcells" },
         { tier: 3, prompt: "Why do mature human red blood cells (erythrocytes) lack a cell nucleus?", answer: "To pack maximum hemoglobin and stay flexible enough to squeeze through tiny capillaries", distractors: ["Because they are actually bacteria", "So they can divide faster by mitosis", "Because iron dissolves DNA"], explanation: "Ejecting the nucleus maximizes O₂ space and creates the iconic biconcave disc (~120-day lifespan).", key: "anat_rbc_no_nucleus" },
         { tier: 3, prompt: "Which organ in the upper-left abdomen filters aged red blood cells and mounts immune responses to bloodborne pathogens?", answer: "Spleen", distractors: ["Gallbladder", "Pancreas", "Thyroid"], explanation: "The spleen recycles iron from old RBCs (~120 days) and acts as a major secondary lymphoid organ.", key: "anat_imm_spleen" },
         { tier: 4, prompt: "In which chest organ (just behind the sternum) do T-lymphocytes mature and undergo self-tolerance training?", answer: "Thymus", distractors: ["Thyroid", "Tonsils", "Liver"], explanation: "T cells are literally named 'T' for the Thymus gland where they mature!", key: "anat_imm_thymus" },
      ];
      const eligible = bloodFacts.filter((b) => b.tier <= tier + 1);
      const item = pick(eligible.length ? eligible : bloodFacts, rng);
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

// ── 9. anat_sensory_organs ───────────────────────────────────
export const anatSensoryOrgansSpec: ArchetypeSpec<"anat_sensory_organs"> = {
   id: "anat_sensory_organs",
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
         { tier: 1, prompt: "Which photoreceptor cells in the retina detect COLOR and sharp detail in bright light?", answer: "Cones", distractors: ["Rods", "Bipolar cells", "Hair cells"], explanation: "Mnemonic: 'Cones = Color' (3 types: red, green, blue); 'Rods' detect dim black-and-white night vision.", key: "anat_eye_cones" },
         { tier: 1, prompt: "Which colored muscular ring of the eye contracts or widens to control the size of the pupil?", answer: "Iris", distractors: ["Cornea", "Retina", "Sclera"], explanation: "The iris regulates how much light enters the eye through its central opening (the pupil).", key: "anat_eye_iris" },
         { tier: 1, prompt: "Which snail-shell-shaped fluid-filled spiral in the inner ear converts sound vibrations into nerve signals?", answer: "Cochlea", distractors: ["Semicircular canals", "Tympanic membrane", "Eustachian tube"], explanation: "Hair cells along the cochlea's basilar membrane decode sound pitch and loudness.", key: "anat_ear_cochlea" },
         { tier: 2, prompt: "Which three fluid-filled loops in the inner ear detect rotational head movement and balance?", answer: "Semicircular canals", distractors: ["Cochlea", "Auditory ossicles", "Pinna"], explanation: "Oriented along x, y, and z axes, the semicircular canals sense angular acceleration and equilibrium.", key: "anat_ear_semicircular" },
         { tier: 2, prompt: "What are the three tiny ossicle bones of the middle ear in order from eardrum to inner ear?", answer: "Malleus, Incus, Stapes (Hammer, Anvil, Stirrup)", distractors: ["Tibia, Fibula, Patella", "Radius, Ulna, Humerus", "Cochlea, Vestibule, Canal"], explanation: "The three ossicles amplify airborne eardrum vibrations to move fluid inside the cochlea.", key: "anat_ear_ossicles" },
         { tier: 2, prompt: "Which pigment produced by melanocytes in the epidermis protects skin DNA from ultraviolet radiation?", answer: "Melanin", distractors: ["Keratin", "Collagen", "Bilirubin"], explanation: "Melanin absorbs UV photons; keratin is the tough structural protein in skin, hair, and nails.", key: "anat_skin_melanin" },
         { tier: 3, prompt: "Why does every human eye have a natural 'blind spot' (the optic disc)?", answer: "No rods or cones exist where the optic nerve exits the back of the retina", distractors: ["The lens blocks the center of the eye", "The iris casts a permanent shadow", "Corneal blood vessels obscure vision"], explanation: "Your brain seamlessly fills in the blind spot using visual input from the opposite eye and surrounding pattern.", key: "anat_eye_blindspot" },
         { tier: 3, prompt: "Which tiny cone-packed pit at the center of the retina delivers your sharpest high-acuity central vision (for reading)?", answer: "Fovea centralis", distractors: ["Optic disc", "Ciliary body", "Choroid"], explanation: "The fovea inside the macula has the highest density of cone photoreceptors in the retina.", key: "anat_eye_fovea" },
         { tier: 4, prompt: "Which narrow canal connects the middle ear to the back of the throat (nasopharynx) to equalize ear pressure on airplanes?", answer: "Eustachian (auditory) tube", distractors: ["Cochlear aqueduct", "Lacrimal duct", "Carotid canal"], explanation: "Swallowing or yawning briefly opens the Eustachian tube, balancing middle-ear air pressure.", key: "anat_ear_eustachian" },
      ];
      const eligible = bank.filter((b) => b.tier <= tier + 1);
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
