// Human Body & Anatomy Pillar 2: Vital Organ Systems (3 archetypes)
// - anat_cardiovascular
// - anat_respiratory_digestive
// - anat_nervous_brain

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 4. anat_cardiovascular ───────────────────────────────────
export const anatCardiovascularSpec: ArchetypeSpec<"anat_cardiovascular"> = {
   id: "anat_cardiovascular",
   weight: 1.0,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "Which massive artery receives oxygenated blood directly from the left ventricle to supply the whole body?", answer: "Aorta", distractors: ["Vena cava", "Pulmonary artery", "Jugular vein"], explanation: "The aorta is the body's largest artery, arching out of the left ventricle under high pressure.", key: "anat_cv_aorta" },
         { tier: 1, prompt: "Which chamber of the human heart has the THICKEST muscular wall because it pumps blood to the entire body?", answer: "Left ventricle", distractors: ["Right ventricle", "Left atrium", "Right atrium"], explanation: "The left ventricle overcomes high systemic resistance, making its myocardium ~3× thicker than the right ventricle's.", key: "anat_cv_lv_thick" },
         { tier: 2, prompt: "Which blood vessel is the rare ARTERY in adults that carries DEOXYGENATED blood away from the heart?", answer: "Pulmonary artery", distractors: ["Aorta", "Pulmonary vein", "Coronary artery"], explanation: "Arteries carry blood AWAY from the heart; the pulmonary artery sends oxygen-poor blood from right ventricle to lungs!", key: "anat_cv_pulm_art_trap" },
         { tier: 2, prompt: "Which blood vessel returns freshly OXYGENATED blood from the lungs into the heart's left atrium?", answer: "Pulmonary vein", distractors: ["Superior vena cava", "Pulmonary artery", "Inferior vena cava"], explanation: "Veins return blood TO the heart; the four pulmonary veins deliver oxygen-rich blood to the left atrium.", key: "anat_cv_pulm_vein" },
         { tier: 2, prompt: "Which cluster of specialized cells in the right atrium acts as the heart's natural electrical pacemaker?", answer: "Sinoatrial (SA) node", distractors: ["Bundle of His", "Purkinje fibers", "Mitral valve"], explanation: "The SA node fires spontaneously ~60–100 times/min to initiate every normal sinus heartbeat.", key: "anat_cv_sa_node" },
         { tier: 2, prompt: "Which microscopic single-cell-thick vessels allow oxygen, CO2, and nutrients to diffuse directly into tissues?", answer: "Capillaries", distractors: ["Arterioles", "Venules", "Lymph nodes"], explanation: "Capillaries form vast single-endothelial-cell exchange beds between arterioles and venules.", key: "anat_cv_capillaries" },
         { tier: 3, prompt: "What is the name of the two-cusp (bicuspid) heart valve separating the LEFT atrium from the LEFT ventricle?", answer: "Mitral valve", distractors: ["Tricuspid valve", "Aortic valve", "Pulmonary valve"], explanation: "Right side = Tricuspid ('Try before you Buy'); Left side = Bicuspid / Mitral valve.", key: "anat_cv_mitral" },
         { tier: 3, prompt: "In a blood pressure reading of `120/80 mmHg`, what does the top number (`120`) measure?", answer: "Systolic pressure (peak pressure during ventricular contraction)", distractors: ["Diastolic pressure (heart at rest)", "Resting heart rate per minute", "Venous return pressure"], explanation: "Systolic = contraction peak; diastolic = relaxation trough between beats.", key: "anat_cv_systolic" },
         { tier: 4, prompt: "On a standard ECG (electrocardiogram), what physiological event does the sharp `QRS complex` represent?", answer: "Ventricular depolarization (triggering ventricular contraction)", distractors: ["Atrial depolarization", "Ventricular repolarization", "Closing of the aortic valve"], explanation: "P wave = atrial depolarization; QRS = ventricular depolarization; T wave = ventricular repolarization.", key: "anat_cv_ecg_qrs" },
         { tier: 4, prompt: "Which dedicated arteries branch straight off the base of the aorta to nourish the heart muscle itself?", answer: "Coronary arteries", distractors: ["Carotid arteries", "Subclavian arteries", "Renal arteries"], explanation: "Blockage of a coronary artery starves myocardium of oxygen, causing a myocardial infarction (heart attack).", key: "anat_cv_coronary" },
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

// ── 5. anat_respiratory_digestive ────────────────────────────
export const anatRespiratoryDigestiveSpec: ArchetypeSpec<"anat_respiratory_digestive"> = {
   id: "anat_respiratory_digestive",
   weight: 0.95,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "In the lungs, tiny grape-like air sacs where oxygen enters the blood and CO2 leaves are called:", answer: "Alveoli", distractors: ["Bronchioles", "Villi", "Nephrons"], explanation: "Roughly 300–500 million alveoli give the lungs ~70 m² of gas-exchange surface area.", key: "anat_resp_alveoli" },
         { tier: 1, prompt: "Which leaf-shaped cartilage flap closes over the windpipe (trachea) when you swallow so food doesn't enter the lungs?", answer: "Epiglottis", distractors: ["Uvula", "Larynx", "Pharynx"], explanation: "The epiglottis folds downward during swallowing to route food safely down the esophagus.", key: "anat_resp_epiglottis" },
         { tier: 1, prompt: "Which organ PRODUCES bile to emulsify dietary fats (even though the gallbladder stores it)?", answer: "Liver", distractors: ["Gallbladder", "Pancreas", "Stomach"], explanation: "Killer anatomy trap: hepatocytes in the LIVER manufacture bile; the gallbladder only concentrates and stores it!", key: "anat_dig_liver_bile" },
         { tier: 1, prompt: "In which organ of the digestive tract does the vast majority of nutrient absorption into the bloodstream take place?", answer: "Small intestine", distractors: ["Stomach", "Large intestine", "Esophagus"], explanation: "Finger-like villi and microvilli line the small intestine, maximizing absorption of sugars, amino acids, and fats.", key: "anat_dig_small_int" },
         { tier: 2, prompt: "Which digestive enzyme in human saliva starts breaking starch down into maltose right inside the mouth?", answer: "Amylase", distractors: ["Pepsin", "Lipase", "Trypsin"], explanation: "Salivary amylase begins carbohydrate digestion immediately while chewing.", key: "anat_dig_amylase" },
         { tier: 2, prompt: "Which enzyme activated by stomach HCl begins breaking dietary proteins into shorter peptides?", answer: "Pepsin", distractors: ["Amylase", "Lactase", "Bile"], explanation: "Chief cells secrete pepsinogen, which stomach acid converts into active pepsin.", key: "anat_dig_pepsin" },
         { tier: 2, prompt: "What is the primary physiological role of the large intestine (colon)?", answer: "Reabsorbing water and electrolytes while forming feces", distractors: ["Digesting proteins with HCl", "Pumping bile into the blood", "Filtering urea from blood"], explanation: "The colon reclaims water/salts and hosts beneficial gut bacteria that synthesize vitamin K.", key: "anat_dig_colon_water" },
         { tier: 3, prompt: "Which microscopic functional filtration unit inside the kidney cleans blood plasma and forms urine (~1 million per kidney)?", answer: "Nephron", distractors: ["Alveolus", "Neuron", "Sarcomere"], explanation: "Each nephron filters plasma in the glomerulus and reabsorbs vital water/glucose along its tubules.", key: "anat_ren_nephron" },
         { tier: 3, prompt: "What rhythmic wave-like smooth muscle contraction pushes food down the esophagus and through the intestines?", answer: "Peristalsis", distractors: ["Osmosis", "Diastole", "Mitosis"], explanation: "Peristalsis works even if you swallow upside down against gravity!", key: "anat_dig_peristalsis" },
         { tier: 4, prompt: "What lipoprotein-rich fluid coats the inside of lung alveoli to reduce surface tension and prevent lung collapse?", answer: "Pulmonary surfactant", distractors: ["Synovial fluid", "Cerebrospinal fluid", "Bile salts"], explanation: "Type II alveolar cells secrete surfactant; its absence in premature infants causes respiratory distress syndrome.", key: "anat_resp_surfactant" },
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

// ── 6. anat_nervous_brain ────────────────────────────────────
export const anatNervousBrainSpec: ArchetypeSpec<"anat_nervous_brain"> = {
   id: "anat_nervous_brain",
   weight: 1.0,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "Which posterior lobe of the cerebral cortex is the brain's primary visual processing center?", answer: "Occipital lobe", distractors: ["Frontal lobe", "Temporal lobe", "Parietal lobe"], explanation: "Vision is processed at the very back of the brain in the occipital lobe.", key: "anat_brain_occipital" },
         { tier: 1, prompt: "Which 'little brain' structure at the back base of the skull coordinates balance, posture, and smooth motor precision?", answer: "Cerebellum", distractors: ["Hippocampus", "Thalamus", "Corpus callosum"], explanation: "The cerebellum holds over half of all neurons in the brain and fine-tunes coordinated movement.", key: "anat_brain_cerebellum" },
         { tier: 1, prompt: "Which lobe at the front of the brain governs planning, decision-making, impulse control, and voluntary movement?", answer: "Frontal lobe", distractors: ["Occipital lobe", "Temporal lobe", "Parietal lobe"], explanation: "The prefrontal cortex inside the frontal lobe drives executive reasoning and personality.", key: "anat_brain_frontal" },
         { tier: 2, prompt: "Which brainstem region automatically regulates vital involuntary functions like breathing, heart rate, and blood pressure?", answer: "Medulla oblongata", distractors: ["Cerebellum", "Amygdala", "Pineal gland"], explanation: "Located right above the spinal cord, the medulla keeps vital autonomic rhythms running.", key: "anat_brain_medulla" },
         { tier: 2, prompt: "Which seahorse-shaped structure deep in the temporal lobe is essential for converting short-term memories into long-term memory?", answer: "Hippocampus", distractors: ["Amygdala", "Pons", "Hypothalamus"], explanation: "Named after the Greek word for seahorse, the hippocampus also builds spatial navigation maps.", key: "anat_brain_hippocampus" },
         { tier: 2, prompt: "What fatty insulating layer wraps around neuron axons to dramatically speed up electrical nerve impulses?", answer: "Myelin sheath", distractors: ["Dendrite", "Synaptic cleft", "Sarcomere"], explanation: "Myelin enables saltatory conduction — impulses leap rapidly from Node of Ranvier to Node of Ranvier.", key: "anat_nerve_myelin" },
         { tier: 2, prompt: "Which almond-shaped limbic structure plays the central role in processing fear, threat detection, and emotional memory?", answer: "Amygdala", distractors: ["Cerebellum", "Pituitary gland", "Medulla"], explanation: "The amygdala triggers rapid emotional and fight-or-flight alarm responses.", key: "anat_brain_amygdala" },
         { tier: 3, prompt: "What thick white-matter bundle of ~200 million nerve fibers connects the brain's LEFT and RIGHT cerebral hemispheres?", answer: "Corpus callosum", distractors: ["Sciatic nerve", "Vagus nerve", "Basal ganglia"], explanation: "The corpus callosum lets both hemispheres communicate seamlessly in real time.", key: "anat_brain_callosum" },
         { tier: 3, prompt: "Which tenth cranial nerve (CN X) wanders from the brainstem down to control heart rate, lungs, and gut digestion?", answer: "Vagus nerve", distractors: ["Optic nerve", "Trigeminal nerve", "Olfactory nerve"], explanation: "From Latin 'vagus' (wandering), CN X is the main parasympathetic highway of the body.", key: "anat_cn_vagus" },
         { tier: 3, prompt: "Which branch of the autonomic nervous system drives the 'fight-or-flight' response (dilated pupils, racing heart)?", answer: "Sympathetic nervous system", distractors: ["Parasympathetic nervous system", "Somatic nervous system", "Enteric reflex only"], explanation: "Sympathetic = fight-or-flight; Parasympathetic = 'rest-and-digest'.", key: "anat_ans_symp" },
         { tier: 4, prompt: "Damage to Broca's area (typically in the left frontal lobe) primarily impairs which ability?", answer: "Producing fluent spoken speech (expressive aphasia)", distractors: ["Seeing colors", "Hearing high pitches", "Maintaining balance while standing"], explanation: "Broca's area produces speech; Wernicke's area (temporal lobe) governs language comprehension.", key: "anat_brain_broca" },
         { tier: 5, prompt: "Which cranial nerve (CN I) transmits the sense of smell directly to the brain without first routing through the thalamus?", answer: "Olfactory nerve (CN I)", distractors: ["Optic nerve (CN II)", "Facial nerve (CN VII)", "Trochlear nerve (CN IV)"], explanation: "Smell is the ONLY human sense that bypasses the thalamic relay directly to the olfactory cortex and limbic system!", key: "anat_cn_olfactory" },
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
