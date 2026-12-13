// Human Body & Anatomy Pillar 1: Bones, Muscles & Anatomical Directions (3 archetypes)
// - anat_skeletal_bones
// - anat_muscles_movement
// - anat_regions_planes

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 1. anat_skeletal_bones ───────────────────────────────────
interface BoneEntry {
   scientific: string;
   common: string;
   region: string;
   tier: ProceduralTier;
   note: string;
}

const BONES: BoneEntry[] = [
   { scientific: "Femur", common: "Thigh bone", region: "Upper leg", tier: 1, note: "The femur is the longest, heaviest, and strongest bone in the human body." },
   { scientific: "Patella", common: "Kneecap", region: "Knee joint", tier: 1, note: "The patella is the body's largest sesamoid bone, embedded inside the quadriceps tendon." },
   { scientific: "Clavicle", common: "Collarbone", region: "Shoulder girdle", tier: 1, note: "The S-shaped clavicle links the sternum to the scapula and is one of the most commonly fractured bones." },
   { scientific: "Scapula", common: "Shoulder blade", region: "Upper back", tier: 1, note: "The flat triangular scapula provides attachment points for rotator cuff and shoulder muscles." },
   { scientific: "Sternum", common: "Breastbone", region: "Center of the chest", tier: 1, note: "The sternum anchors the true ribs anteriorly, protecting the heart and lungs." },
   { scientific: "Mandible", common: "Lower jawbone", region: "Skull / Face", tier: 1, note: "The mandible is the largest and ONLY freely movable bone of the human skull." },
   { scientific: "Humerus", common: "Upper arm bone", region: "Upper arm", tier: 1, note: "Runs from the shoulder socket (glenoid) down to the elbow hinge." },
   { scientific: "Tibia", common: "Shinbone", region: "Lower leg (medial)", tier: 1, note: "The tibia bears almost all lower-leg weight; the slender fibula runs beside it laterally." },
   { scientific: "Stapes", common: "Stirrup bone", region: "Middle ear", tier: 2, note: "Measuring ~3 mm, the stapes is the smallest and lightest bone in the entire human body!" },
   { scientific: "Radius", common: "Thumb-side forearm bone", region: "Forearm (lateral)", tier: 2, note: "The radius pivots over the ulna to allow palm-up (supination) and palm-down (pronation) rotation." },
   { scientific: "Ulna", common: "Pinky-side forearm bone", region: "Forearm (medial)", tier: 2, note: "The ulna's olecranon process forms the bony point of your elbow." },
   { scientific: "Phalanges", common: "Finger and toe bones", region: "Hands & feet", tier: 2, note: "Each finger/toe has 3 phalanges except the thumb and big toe, which have 2." },
   { scientific: "Calcaneus", common: "Heel bone", region: "Foot (tarsal)", tier: 3, note: "The calcaneus is the largest tarsal bone and anchors the powerful Achilles tendon." },
   { scientific: "Hyoid", common: "U-shaped throat bone", region: "Anterior neck", tier: 3, note: "The hyoid is unique — the ONLY human bone that does not articulate directly with any other bone!" },
   { scientific: "Sacrum", common: "Triangular base of spine", region: "Posterior pelvis", tier: 3, note: "Formed from five fused vertebrae wedged between the two hip bones." },
   { scientific: "Maxilla", common: "Upper jawbone", region: "Mid-face", tier: 3, note: "Fused paired maxillae hold the upper teeth and form the floor of the eye sockets." },
   { scientific: "Coccyx", common: "Tailbone", region: "Base of vertebral column", tier: 2, note: "Composed of 3–5 tiny fused vestigial vertebrae at the inferior tip of the spine." },
];

export const anatSkeletalBonesSpec: ArchetypeSpec<"anat_skeletal_bones"> = {
   id: "anat_skeletal_bones",
   weight: 1.0,
   generate(tier, rng) {
      if (rng() < 0.65) {
         const pool = BONES.filter((b) => b.tier <= tier + 1);
         const target = pick(pool.length >= 4 ? pool : BONES, rng);
         if (rng() < 0.55) {
            const others = seededShuffle(
               BONES.filter((b) => b.scientific !== target.scientific).map((b) => b.scientific),
               rng,
            );
            const choices = finalizeChoices(target.scientific, others, rng);
            if (!choices) return null;
            return {
               prompt: `What is the anatomical name for the "${target.common.toLowerCase()}" (${target.region.toLowerCase()})?`,
               choices,
               answer: target.scientific,
               explanation: `${target.scientific} = ${target.common}. ${target.note}`,
               conceptKey: `anat_bone_sci_${target.scientific}`,
            };
         }
         const otherCommons = seededShuffle(
            BONES.filter((b) => b.common !== target.common).map((b) => b.common),
            rng,
         );
         const choices = finalizeChoices(target.common, otherCommons, rng);
         if (!choices) return null;
         return {
            prompt: `Which body part is commonly known as the "${target.scientific}"?`,
            choices,
            answer: target.common,
            explanation: `${target.scientific} is the ${target.common.toLowerCase()}. ${target.note}`,
            conceptKey: `anat_bone_com_${target.scientific}`,
         };
      }

      const jointFacts = [
         {
            prompt: "What tough fibrous connective tissue connects BONE to BONE across a joint?",
            answer: "Ligament",
            distractors: ["Tendon", "Cartilage", "Fascia"],
            explanation: "Ligaments link bone-to-bone (stabilizing joints); tendons link muscle-to-bone!",
            key: "anat_ligament_vs_tendon",
         },
         {
            prompt: "What type of synovial joint is the human shoulder (glenohumeral) and hip joint, permitting 360° multi-axis rotation?",
            answer: "Ball-and-socket joint",
            distractors: ["Hinge joint", "Pivot joint", "Gliding joint"],
            explanation: "Ball-and-socket joints offer the widest range of motion in the human body.",
            key: "anat_ball_socket",
         },
         {
            prompt: "Which bone is the ONLY bone in the adult human body that does NOT articulate directly with another bone?",
            answer: "Hyoid bone",
            distractors: ["Patella", "Stapes", "Clavicle"],
            explanation: "Suspended by muscles and ligaments in the neck, the U-shaped hyoid anchors the tongue.",
            key: "anat_hyoid_unique",
         },
         {
            prompt: "What type of living tissue inside bone cavities (such as the sternum and pelvis) manufactures red and white blood cells?",
            answer: "Red bone marrow",
            distractors: ["Periosteum", "Synovial fluid", "Yellow fat marrow"],
            explanation: "Hematopoietic stem cells in red bone marrow produce erythrocytes, leukocytes, and platelets.",
            key: "anat_red_marrow",
         },
      ];
      const item = pick(jointFacts, rng);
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

// ── 2. anat_muscles_movement ─────────────────────────────────
export const anatMusclesMovementSpec: ArchetypeSpec<"anat_muscles_movement"> = {
   id: "anat_muscles_movement",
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
         { tier: 1, prompt: "Which dome-shaped skeletal muscle below the lungs contracts and flattens to draw air into the lungs?", answer: "Diaphragm", distractors: ["Trapezius", "Deltoid", "Pectoralis major"], explanation: "Diaphragm contraction expands thoracic volume, dropping lung pressure below atmospheric pressure.", key: "anat_mus_diaphragm" },
         { tier: 1, prompt: "Which muscle on the back of the upper arm acts as the antagonist to the biceps by EXTENDING the elbow?", answer: "Triceps brachii", distractors: ["Deltoid", "Brachioradialis", "Latissimus dorsi"], explanation: "Biceps flexes the elbow; triceps extends it — classic antagonistic muscle pairing.", key: "anat_mus_triceps" },
         { tier: 1, prompt: "What tough fibrous cord attaches skeletal MUSCLE to BONE (such as the Achilles attaching calf to heel)?", answer: "Tendon", distractors: ["Ligament", "Cartilage", "Meninges"], explanation: "Tendons transmit muscular pulling force directly onto bones; ligaments join bone to bone.", key: "anat_mus_tendon" },
         { tier: 1, prompt: "Which large muscle of the buttocks is the largest and heaviest muscle by volume in the human body?", answer: "Gluteus maximus", distractors: ["Latissimus dorsi", "Quadriceps femoris", "Pectoralis major"], explanation: "Gluteus maximus powers hip extension, stair climbing, and upright posture.", key: "anat_mus_glute" },
         { tier: 2, prompt: "Which rounded cap-shaped muscle forms the contour of the shoulder and abducts (raises) the arm sideways?", answer: "Deltoid", distractors: ["Pectoralis minor", "Serratus anterior", "Gastrocnemius"], explanation: "Named after the triangular Greek letter Delta (Δ), the deltoid lifts the arm away from the body.", key: "anat_mus_deltoid" },
         { tier: 2, prompt: "Which jaw muscle exerts the greatest bite force relative to its size in the human body?", answer: "Masseter", distractors: ["Buccinator", "Orbicularis oris", "Sternocleidomastoid"], explanation: "The thick masseter elevates the mandible during chewing, generating remarkable closing pressure.", key: "anat_mus_masseter" },
         { tier: 2, prompt: "Which four-muscle group on the front of the thigh straightens (extends) the knee joint?", answer: "Quadriceps femoris", distractors: ["Hamstrings", "Gastrocnemius", "Adductor longus"], explanation: "Rectus femoris plus the three vastus muscles extend the knee; the posterior hamstrings flex it.", key: "anat_mus_quads" },
         { tier: 2, prompt: "Which type of muscle tissue is striated, branched, involuntary, and found ONLY in the heart wall?", answer: "Cardiac muscle", distractors: ["Smooth muscle", "Skeletal muscle", "Visceral fascia"], explanation: "Cardiac myocytes link via intercalated discs so electrical impulses contract the heart in unison.", key: "anat_mus_cardiac" },
         { tier: 3, prompt: "Which strap-like muscle crossing obliquely down the thigh is the LONGEST muscle in the human body?", answer: "Sartorius", distractors: ["Femur", "Rectus abdominis", "Gracilis"], explanation: "Named from Latin 'sartor' (tailor) because it helps cross the legs in a seated tailor's position.", key: "anat_mus_sartorius" },
         { tier: 3, prompt: "Which prominent calf muscle joins with the soleus to insert into the heel via the Achilles tendon?", answer: "Gastrocnemius", distractors: ["Tibialis anterior", "Sartorius", "Biceps femoris"], explanation: "The two-headed gastrocnemius plantarflexes the foot when walking, running, or jumping.", key: "anat_mus_gastroc" },
         { tier: 4, prompt: "What is the TINY smallest skeletal muscle in the human body (~1 mm), which dampens loud vibrations on the stapes in the middle ear?", answer: "Stapedius", distractors: ["Ciliary muscle", "Lumbrical", "Risorius"], explanation: "The stapedius reflex tightens the stapes bone during loud noises to protect the inner ear.", key: "anat_mus_stapedius" },
         { tier: 4, prompt: "Inside a skeletal muscle sarcomere, which two protein filaments slide past each other during contraction?", answer: "Actin and Myosin", distractors: ["Collagen and Elastin", "Keratin and Fibrin", "Tubulin and Albumin"], explanation: "ATP-driven myosin cross-bridges pull thin actin filaments inward (sliding filament theory).", key: "anat_mus_actin_myosin" },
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

// ── 3. anat_regions_planes ───────────────────────────────────
export const anatRegionsPlanesSpec: ArchetypeSpec<"anat_regions_planes"> = {
   id: "anat_regions_planes",
   weight: 0.85,
   generate(tier, rng) {
      const bank: Array<{
         tier: ProceduralTier;
         prompt: string;
         answer: string;
         distractors: string[];
         explanation: string;
         key: string;
      }> = [
         { tier: 1, prompt: "In anatomical terminology, which term means 'toward the front (belly side)' of the body?", answer: "Anterior (Ventral)", distractors: ["Posterior (Dorsal)", "Inferior", "Lateral"], explanation: "Anterior/ventral = front; posterior/dorsal = back.", key: "anat_dir_anterior" },
         { tier: 1, prompt: "In anatomical terminology, which term means 'farther away from the midline' of the body?", answer: "Lateral", distractors: ["Medial", "Proximal", "Superior"], explanation: "The ears are lateral to the nose; the sternum is medial to the shoulders.", key: "anat_dir_lateral" },
         { tier: 2, prompt: "Relative to the elbow, the wrist is described anatomically as:", answer: "Distal", distractors: ["Proximal", "Medial", "Superior"], explanation: "On limbs, proximal = closer to trunk attachment; distal = farther from trunk attachment.", key: "anat_dir_distal" },
         { tier: 2, prompt: "Which anatomical plane divides the body vertically into LEFT and RIGHT halves?", answer: "Sagittal plane", distractors: ["Coronal (frontal) plane", "Transverse (axial) plane", "Oblique plane"], explanation: "Midsagittal splits left/right; coronal splits front/back; transverse splits upper/lower.", key: "anat_plane_sagittal" },
         { tier: 2, prompt: "Which anatomical plane slices horizontally to divide the body into SUPERIOR (upper) and INFERIOR (lower) portions?", answer: "Transverse (axial) plane", distractors: ["Sagittal plane", "Coronal plane", "Parasagittal plane"], explanation: "Classic CT/MRI 'axial' cross-sections follow the horizontal transverse plane.", key: "anat_plane_transverse" },
         { tier: 3, prompt: "Moving a limb AWAY from the body's midline (such as raising your arm straight out to the side) is called:", answer: "Abduction", distractors: ["Adduction", "Flexion", "Pronation"], explanation: "ABduction takes a limb away ('abduct'); ADduction brings it back toward ('add to') the midline.", key: "anat_mov_abduction" },
         { tier: 3, prompt: "Rotating your forearm so that the palm faces UPWARD (as if holding a bowl of soup) is called:", answer: "Supination", distractors: ["Pronation", "Inversion", "Dorsiflexion"], explanation: "Mnemonic: 'Supination holds a bowl of SOUP'; pronation turns the palm downward.", key: "anat_mov_supination" },
         { tier: 4, prompt: "Which serous membrane lines the thoracic cavity and tightly wraps the outside of the lungs?", answer: "Pleura", distractors: ["Peritoneum", "Pericardium", "Dura mater"], explanation: "Pleura wraps lungs, pericardium wraps the heart, and peritoneum lines the abdominal cavity.", key: "anat_mem_pleura" },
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
