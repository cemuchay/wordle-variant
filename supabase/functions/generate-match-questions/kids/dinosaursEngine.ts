// Kid-Friendly Visual Topic #2: Dinosaurs & Prehistoric World (`dinosaurs`)
// 0ms stylized SVG dinosaur silhouettes & 2x2 grids + diet, era, name-meaning & fossil trivia.

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export interface DinoEntry {
   id: string;
   name: string;
   tier: ProceduralTier;
   diet: "Carnivore" | "Herbivore" | "Omnivore";
   era: "Triassic" | "Jurassic" | "Cretaceous" | "Ice Age";
   meaning: string;
   signatureTrait: string;
   fact: string;
   bgTop: string;
   bgBot: string;
   fill: string;
   /** Stylized recognizable silhouette path in 0..160 x 0..100 viewBox */
   path: string;
}

export const DINOSAURS: readonly DinoEntry[] = [
   {
      id: "trex",
      name: "Tyrannosaurus rex",
      tier: 1,
      diet: "Carnivore",
      era: "Cretaceous",
      meaning: "Tyrant Lizard King",
      signatureTrait: "Massive jaws & tiny two-fingered arms",
      fact: "T. rex had one of the strongest bite forces of any land animal — enough to crush solid bone!",
      bgTop: "#7F1D1D",
      bgBot: "#1C1917",
      fill: "#FCA5A5",
      path: "M12 60 Q40 56 62 46 L76 34 Q86 24 102 20 L132 18 Q144 20 144 29 L124 33 L140 38 Q134 45 112 44 L96 52 L104 60 L98 63 L90 56 L84 62 L88 86 L98 88 L98 92 L76 92 L72 68 L62 68 L58 88 L68 90 L68 94 L48 94 L50 66 Q30 68 12 60 Z",
   },
   {
      id: "triceratops",
      name: "Triceratops",
      tier: 1,
      diet: "Herbivore",
      era: "Cretaceous",
      meaning: "Three-Horned Face",
      signatureTrait: "Three facial horns & a bony neck frill",
      fact: "Triceratops used its huge shield-like frill and three sharp horns to defend itself from T. rex.",
      bgTop: "#14532D",
      bgBot: "#052E16",
      fill: "#86EFAC",
      path: "M14 68 Q34 52 56 46 Q78 42 96 48 L106 24 Q118 26 122 44 L144 36 L128 50 L146 52 L134 58 L142 66 L124 72 L106 70 L102 90 L90 90 L90 74 L60 74 L56 90 L44 90 L46 72 Q26 76 14 68 Z",
   },
   {
      id: "stegosaurus",
      name: "Stegosaurus",
      tier: 1,
      diet: "Herbivore",
      era: "Jurassic",
      meaning: "Roofed Lizard",
      signatureTrait: "Rows of diamond back plates & spiky tail",
      fact: "Stegosaurus had walnut-sized brainpower, two rows of kite-shaped plates, and a four-spiked 'thagomizer' tail.",
      bgTop: "#713F12",
      bgBot: "#1C1917",
      fill: "#FDE047",
      path: "M10 66 L22 52 L28 60 L38 42 L48 54 L60 26 L72 44 L86 22 L98 44 L112 34 L120 52 L136 58 Q146 62 142 68 L126 70 L116 68 L112 90 L100 90 L100 72 L64 72 L60 90 L48 90 L50 70 L28 70 L18 58 L10 66 Z",
   },
   {
      id: "brachiosaurus",
      name: "Brachiosaurus",
      tier: 1,
      diet: "Herbivore",
      era: "Jurassic",
      meaning: "Arm Lizard",
      signatureTrait: "Towering giraffe-like neck & longer front legs",
      fact: "Brachiosaurus held its head over 12 meters high to munch treetops other dinosaurs couldn't reach.",
      bgTop: "#064E3B",
      bgBot: "#022C22",
      fill: "#6EE7B7",
      path: "M10 82 Q34 68 56 58 Q74 52 88 54 L106 16 Q114 10 126 14 Q130 20 120 24 L114 24 L104 62 L104 92 L92 92 L92 68 L62 72 L60 92 L48 92 L50 72 Q28 78 10 82 Z",
   },
   {
      id: "spinosaurus",
      name: "Spinosaurus",
      tier: 1,
      diet: "Carnivore",
      era: "Cretaceous",
      meaning: "Spine Lizard",
      signatureTrait: "Giant semicircular sail along its back",
      fact: "Spinosaurus was even longer than T. rex and hunted giant fish in North African rivers!",
      bgTop: "#1E3A8A",
      bgBot: "#0F172A",
      fill: "#93C5FD",
      path: "M8 66 Q32 60 50 52 Q66 14 96 22 Q112 30 112 52 L128 48 L148 48 Q152 54 142 58 L122 60 L110 64 L104 88 L92 88 L94 68 L68 70 L64 88 L52 88 L54 68 Q28 74 8 66 Z",
   },
   {
      id: "pteranodon",
      name: "Pteranodon",
      tier: 1,
      diet: "Carnivore",
      era: "Cretaceous",
      meaning: "Winged and Toothless",
      signatureTrait: "Huge leathery wingspan & backward head crest",
      fact: "Pteranodon wasn't technically a dinosaur — it was a flying reptile (pterosaur) with a 6-meter wingspan!",
      bgTop: "#312E81",
      bgBot: "#0F172A",
      fill: "#C4B5FD",
      path: "M8 30 Q46 38 72 48 L62 24 L84 42 L106 38 L148 22 Q122 52 94 60 L116 64 L90 66 L76 74 L68 62 Q40 58 8 30 Z",
   },
   {
      id: "ankylosaurus",
      name: "Ankylosaurus",
      tier: 1,
      diet: "Herbivore",
      era: "Cretaceous",
      meaning: "Fused Lizard",
      signatureTrait: "Armored tank shell & heavy bone tail club",
      fact: "Ankylosaurus was a walking tank whose massive tail club could shatter a predator's ankle!",
      bgTop: "#78350F",
      bgBot: "#1C1917",
      fill: "#FDBA74",
      path: "M12 62 A10 8 0 1 1 28 66 L48 64 Q66 36 106 42 Q128 46 142 58 Q146 68 132 72 L120 72 L118 88 L106 88 L106 74 L66 74 L62 88 L50 88 L52 72 L26 70 A10 8 0 0 1 12 62 Z",
   },
   {
      id: "velociraptor",
      name: "Velociraptor",
      tier: 1,
      diet: "Carnivore",
      era: "Cretaceous",
      meaning: "Swift Thief",
      signatureTrait: "Curved sickle claw on each foot & feathers",
      fact: "Real Velociraptors were turkey-sized feathered predators armed with razor-sharp sickle toe claws!",
      bgTop: "#831843",
      bgBot: "#1F2937",
      fill: "#F9A8D4",
      path: "M10 46 Q46 50 74 48 L96 34 Q108 26 122 26 L138 30 L126 38 L112 40 L102 52 L112 60 L102 64 L92 56 L84 74 L94 84 L86 90 L76 80 L72 62 Q42 62 10 46 Z",
   },
   {
      id: "parasaurolophus",
      name: "Parasaurolophus",
      tier: 2,
      diet: "Herbivore",
      era: "Cretaceous",
      meaning: "Near Crested Lizard",
      signatureTrait: "Long hollow trombone-like tube crest on its head",
      fact: "Scientists think Parasaurolophus blew air through its hollow head crest to make deep foghorn calls!",
      bgTop: "#0E7490",
      bgBot: "#083344",
      fill: "#67E8F9",
      path: "M10 66 Q38 60 66 50 L88 38 L78 14 L88 12 L102 36 L124 38 L128 46 L110 50 L100 62 L98 90 L86 90 L86 70 L66 72 L62 90 L50 90 L52 68 Q30 74 10 66 Z",
   },
   {
      id: "diplodocus",
      name: "Diplodocus",
      tier: 2,
      diet: "Herbivore",
      era: "Jurassic",
      meaning: "Double Beam",
      signatureTrait: "Whip-like tail & long horizontal neck",
      fact: "Diplodocus stretched up to 27 meters long — its whip tail may have cracked faster than sound!",
      bgTop: "#365314",
      bgBot: "#1A2E05",
      fill: "#BEF264",
      path: "M6 68 Q34 62 60 52 Q84 44 104 52 L138 38 L148 40 L144 46 L110 62 L106 90 L94 90 L94 68 L66 70 L62 90 L50 90 L52 68 Q28 74 6 68 Z",
   },
   {
      id: "plesiosaurus",
      name: "Plesiosaurus",
      tier: 2,
      diet: "Carnivore",
      era: "Jurassic",
      meaning: "Near Lizard",
      signatureTrait: "Four paddle flippers & graceful serpentine neck",
      fact: "Plesiosaurus swam ancient oceans using four wing-like flippers — inspiring Nessie legends!",
      bgTop: "#0C4A6E",
      bgBot: "#082F49",
      fill: "#38BDF8",
      path: "M14 60 L44 54 Q66 44 92 52 Q112 36 124 22 Q132 18 140 24 L132 30 Q120 44 104 60 L114 82 L98 76 L88 66 L64 68 L52 84 L40 76 L46 64 L14 60 Z",
   },
   {
      id: "mammoth",
      name: "Woolly Mammoth",
      tier: 1,
      diet: "Herbivore",
      era: "Ice Age",
      meaning: "Earth-Horn Giant",
      signatureTrait: "Shaggy brown fur & massive curved ivory tusks",
      fact: "Woolly Mammoths lived alongside early humans during the Ice Age and are close cousins of Asian elephants!",
      bgTop: "#44403C",
      bgBot: "#1C1917",
      fill: "#D6D3D1",
      path: "M24 68 Q28 40 54 32 Q76 26 92 38 Q102 28 112 40 L118 68 Q128 68 136 52 Q144 58 132 74 Q120 82 108 74 L106 90 L92 90 L92 74 L56 74 L52 90 L38 90 L38 72 Z",
   },
   {
      id: "mosasaurus",
      name: "Mosasaurus",
      tier: 2,
      diet: "Carnivore",
      era: "Cretaceous",
      meaning: "Lizard of the Meuse River",
      signatureTrait: "Giant ocean jaws & shark-like tail fin",
      fact: "Mosasaurus was a 15-meter apex marine reptile ruling Late Cretaceous seas!",
      bgTop: "#134E4A",
      bgBot: "#042F2E",
      fill: "#5EEAD4",
      path: "M10 38 L32 54 L12 72 L40 60 Q72 44 114 48 L148 44 L134 56 L146 60 L112 64 L100 78 L88 66 L60 66 L48 76 L44 62 Z",
   },
   {
      id: "pachycephalosaurus",
      name: "Pachycephalosaurus",
      tier: 3,
      diet: "Herbivore",
      era: "Cretaceous",
      meaning: "Thick-Headed Lizard",
      signatureTrait: "25 cm thick solid-bone dome skull",
      fact: "Its bowling-ball skull dome was up to 25 cm (10 inches) of solid bone for head-butting rivals!",
      bgTop: "#581C87",
      bgBot: "#1E1B4B",
      fill: "#E9D5FF",
      path: "M12 64 Q42 58 68 50 L98 40 Q108 24 126 30 Q136 38 130 48 L112 52 L102 64 L96 90 L84 90 L84 70 L66 70 L62 90 L50 90 L54 68 Q30 74 12 64 Z",
   },
   {
      id: "carnotaurus",
      name: "Carnotaurus",
      tier: 3,
      diet: "Carnivore",
      era: "Cretaceous",
      meaning: "Meat-Eating Bull",
      signatureTrait: "Two bull-like brow horns & ultra-tiny arms",
      fact: "Discovered in Argentina, Carnotaurus had bull horns over its eyes and was built for sprinting!",
      bgTop: "#991B1B",
      bgBot: "#271414",
      fill: "#FDA4AF",
      path: "M12 62 Q42 58 66 48 L92 36 L104 20 L110 32 L120 22 L120 34 L138 38 L126 48 L104 54 L94 68 L96 90 L84 90 L82 70 L66 70 L62 90 L50 90 L54 68 Q30 72 12 62 Z",
   },
   {
      id: "archaeopteryx",
      name: "Archaeopteryx",
      tier: 3,
      diet: "Carnivore",
      era: "Jurassic",
      meaning: "Ancient Wing",
      signatureTrait: "Feathered bird-wings + dinosaur teeth & bony tail",
      fact: "Archaeopteryx is a famous 'missing link' fossil proving modern birds evolved from dinosaurs!",
      bgTop: "#0F766E",
      bgBot: "#042F2E",
      fill: "#99F6E4",
      path: "M14 58 L54 54 L44 26 Q72 24 92 42 L116 32 L134 36 L118 44 L100 54 L86 64 L90 86 L78 86 L74 66 L54 64 L14 66 Z",
   },
];

const DINO_MAP = new Map(DINOSAURS.map((d) => [d.id, d]));

export function getDinoById(id: string): DinoEntry | undefined {
   return DINO_MAP.get(id);
}

export function parseDinoToken(token: string): { id: string; silhouette: boolean } | null {
   if (!token || !token.startsWith("dino:")) return null;
   const parts = token.split(":");
   const id = parts[1];
   if (!id || !DINO_MAP.has(id)) return null;
   return { id, silhouette: parts[2] === "sil" };
}

export type DinosaurArchetype =
   | "dino_identify"
   | "dino_reverse_grid"
   | "dino_diet_trait"
   | "dino_era_fossil"
   | "dino_prehistoric_facts";

const dinoIdentifySpec: ArchetypeSpec<"dino_identify"> = {
   id: "dino_identify",
   weight: 1.3,
   generate(tier, rng) {
      const pool = DINOSAURS.filter((d) => d.tier <= tier);
      const target = pick(pool.length ? pool : DINOSAURS, rng);
      const distractors = seededShuffle(DINOSAURS.filter((d) => d.id !== target.id), rng)
         .slice(0, 3)
         .map((d) => d.name);
      const choices = finalizeChoices(target.name, distractors, rng);
      if (!choices) return null;
      const silSuffix = tier >= 3 && rng() < 0.4 ? ":sil" : "";
      return {
         prompt: silSuffix ? "Name this mystery prehistoric silhouette:" : "Name this prehistoric creature:",
         choices,
         answer: target.name,
         imageUrl: `dino:${target.id}${silSuffix}`,
         explanation: target.fact,
         conceptKey: `dino_id_${target.id}`,
      };
   },
};

const dinoReverseGridSpec: ArchetypeSpec<"dino_reverse_grid"> = {
   id: "dino_reverse_grid",
   weight: 1.15,
   generate(tier, rng) {
      const pool = DINOSAURS.filter((d) => d.tier <= Math.max(2, tier));
      const picked = seededShuffle(pool.length >= 4 ? [...pool] : [...DINOSAURS], rng).slice(0, 4);
      const target = picked[0];
      const shuffled = seededShuffle(picked, rng);
      return {
         prompt: `Spot the ${target.name}:`,
         choices: shuffled.map((d) => d.name),
         answer: target.name,
         imageUrls: shuffled.map((d) => `dino:${d.id}`),
         explanation: `${target.name} (${target.meaning}) — ${target.signatureTrait}.`,
         conceptKey: `dino_grid_${target.id}`,
      };
   },
};

const dinoDietTraitSpec: ArchetypeSpec<"dino_diet_trait"> = {
   id: "dino_diet_trait",
   weight: 1.0,
   generate(tier, rng) {
      const pool = DINOSAURS.filter((d) => d.tier <= tier + 1);
      const target = pick(pool, rng);
      if (rng() < 0.55) {
         const distractors = seededShuffle(DINOSAURS.filter((d) => d.id !== target.id), rng)
            .slice(0, 3)
            .map((d) => d.name);
         const choices = finalizeChoices(target.name, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `Which prehistoric giant is famous for: "${target.signatureTrait}"?`,
            choices,
            answer: target.name,
            explanation: target.fact,
            conceptKey: `dino_trait_${target.id}`,
         };
      }
      const choices = finalizeChoices(target.diet, ["Carnivore", "Herbivore", "Omnivore", "Insectivore"], rng);
      if (!choices) return null;
      return {
         prompt: `What kind of eater was ${target.name}?`,
         choices,
         answer: target.diet,
         imageUrl: `dino:${target.id}`,
         explanation: `${target.name} was a ${target.diet.toLowerCase()} — ${target.fact}`,
         conceptKey: `dino_diet_${target.id}`,
      };
   },
};

const dinoEraFossilSpec: ArchetypeSpec<"dino_era_fossil"> = {
   id: "dino_era_fossil",
   weight: 0.9,
   generate(tier, rng) {
      const pool = DINOSAURS.filter((d) => d.tier <= tier + 1);
      const target = pick(pool, rng);
      if (rng() < 0.6) {
         const distractors = seededShuffle(DINOSAURS.filter((d) => d.id !== target.id), rng)
            .slice(0, 3)
            .map((d) => d.name);
         const choices = finalizeChoices(target.name, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `Which prehistoric creature's name literally means "${target.meaning}"?`,
            choices,
            answer: target.name,
            explanation: `${target.name} translates to "${target.meaning}"!`,
            conceptKey: `dino_meaning_${target.id}`,
         };
      }
      const choices = finalizeChoices(target.era, ["Triassic", "Jurassic", "Cretaceous", "Ice Age"], rng);
      if (!choices) return null;
      return {
         prompt: `In which prehistoric era did ${target.name} live?`,
         choices,
         answer: target.era,
         explanation: `${target.name} roamed Earth during the ${target.era} period.`,
         conceptKey: `dino_era_${target.id}`,
      };
   },
};

const DINO_FACTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   distractors: string[];
   explanation: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What do we call a scientist who studies dinosaur fossils?", answer: "Paleontologist", distractors: ["Astronomer", "Meteorologist", "Cardiologist"], explanation: "Paleontologists excavate and study ancient fossils to reconstruct prehistoric life.", key: "dino_f_paleo" },
   { tier: 1, prompt: "What does the Greek word 'Dinosaur' literally mean?", answer: "Terrible Lizard", distractors: ["Giant Dragon", "Stone Monster", "Ancient Bird"], explanation: "Sir Richard Owen coined 'Dinosauria' in 1842 from Greek 'deinos' (terrible) + 'sauros' (lizard).", key: "dino_f_word" },
   { tier: 1, prompt: "What catastrophic event wiped out non-avian dinosaurs 66 million years ago?", answer: "A giant asteroid impact", distractors: ["Humans hunting them", "A giant flood", "Sunburn"], explanation: "The Chicxulub asteroid hit Mexico's Yucatán Peninsula, triggering a global impact winter.", key: "dino_f_asteroid" },
   { tier: 1, prompt: "Which living animals today are direct descendants of small feathered dinosaurs?", answer: "Birds", distractors: ["Sharks", "Frogs", "Elephants"], explanation: "Every bird — from chickens to eagles — is literally a living theropod dinosaur!", key: "dino_f_birds" },
   { tier: 2, prompt: "What was the name of the single giant supercontinent when the first dinosaurs appeared?", answer: "Pangaea", distractors: ["Atlantis", "Gondwana", "Eurasia"], explanation: "During the Triassic period, all of Earth's landmasses were fused into Pangaea.", key: "dino_f_pangaea" },
   { tier: 2, prompt: "What is fossilized tree resin that sometimes traps prehistoric insects called?", answer: "Amber", distractors: ["Obsidian", "Marble", "Chalk"], explanation: "Amber preserves ancient mosquitoes, feathers, and lizards in golden detail!", key: "dino_f_amber" },
   { tier: 2, prompt: "In what order did the three Dinosaur Age periods occur?", answer: "Triassic → Jurassic → Cretaceous", distractors: ["Jurassic → Triassic → Cretaceous", "Cretaceous → Jurassic → Triassic", "Ice Age → Jurassic → Triassic"], explanation: "Dinosaurs rose in the Triassic, grew gigantic in the Jurassic, and peaked in the Cretaceous.", key: "dino_f_order" },
   { tier: 3, prompt: "Who was the pioneering 19th-century fossil hunter who found the first complete Plesiosaur in England?", answer: "Mary Anning", distractors: ["Marie Curie", "Jane Goodall", "Rosalind Franklin"], explanation: "Mary Anning discovered Ichthyosaur and Plesiosaur fossils along Lyme Regis cliffs as a teenager!", key: "dino_f_anning" },
   { tier: 3, prompt: "Which giant sauropod discovered in Argentina is among the heaviest land animals EVER?", answer: "Argentinosaurus", distractors: ["Velociraptor", "Compsognathus", "Triceratops"], explanation: "Argentinosaurus weighed an estimated 70+ metric tons — heavier than 10 African elephants!", key: "dino_f_argentino" },
   { tier: 4, prompt: "What rare metallic element found in a worldwide 66-million-year rock layer proved the asteroid impact?", answer: "Iridium", distractors: ["Sodium", "Aluminum", "Helium"], explanation: "Iridium is scarce in Earth's crust but abundant in asteroids — sealing the Alvarez impact theory.", key: "dino_f_iridium" },
];

const dinoPrehistoricFactsSpec: ArchetypeSpec<"dino_prehistoric_facts"> = {
   id: "dino_prehistoric_facts",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = DINO_FACTS.filter((q) => q.tier <= tier && q.tier >= Math.max(1, tier - 2));
      const fallback = DINO_FACTS.filter((q) => q.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : DINO_FACTS, rng);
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

export const DINOSAUR_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<DinosaurArchetype>> = [
   dinoIdentifySpec,
   dinoReverseGridSpec,
   dinoDietTraitSpec,
   dinoEraFossilSpec,
   dinoPrehistoricFactsSpec,
];

export type DinosaurQuestion = ProceduralQuestion<DinosaurArchetype>;

export function generateDinosaurRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): DinosaurQuestion {
   return runMatchDirectorRound(DINOSAUR_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateDinosaurMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): DinosaurQuestion[] {
   return runMatchDirectorMatch(seed, count, DINOSAUR_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
