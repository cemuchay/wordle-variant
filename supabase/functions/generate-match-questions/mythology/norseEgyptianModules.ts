// World Mythology Pillar 2: Norse Cosmos & Egyptian Pantheon (2 archetypes)
// - myth_norse_cosmos
// - myth_egyptian_pantheon

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 4. myth_norse_cosmos ─────────────────────────────────────
export const mythNorseCosmosSpec: ArchetypeSpec<"myth_norse_cosmos"> = {
   id: "myth_norse_cosmos",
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
         { tier: 1, prompt: "What is the name of the colossal sacred ash tree that connects all Nine Worlds in Norse mythology?", answer: "Yggdrasil", distractors: ["Bifröst", "Valhalla", "Mímisbrunnr"], explanation: "Yggdrasil's branches and roots bind Asgard, Midgard, Jotunheim, Helheim, and the other realms.", key: "myth_norse_yggdrasil" },
         { tier: 1, prompt: "What is the name of the burning rainbow bridge connecting Midgard (Earth) to Asgard?", answer: "Bifröst", distractors: ["Gjallarbrú", "Yggdrasil", "Ginnungagap"], explanation: "Watchman god Heimdall stands eternal guard over the shimmering Bifröst bridge.", key: "myth_norse_bifrost" },
         { tier: 1, prompt: "What are the names of Odin's two ravens who fly across the world each day bringing him news?", answer: "Huginn and Muninn (Thought & Memory)", distractors: ["Geri and Freki", "Sköll and Hati", "Tanngrisnir and Tanngnjóstr"], explanation: "Huginn ('Thought') and Muninn ('Memory') perch on Odin's shoulders; Geri and Freki are his wolves.", key: "myth_norse_ravens" },
         { tier: 1, prompt: "In Norse mythology, what is the prophesied final battle and twilight of the gods called?", answer: "Ragnarök", distractors: ["Fimbulwinter", "Valhalla", "Blót"], explanation: "Ragnarök foretells the clash of gods and giants, the world's submersion, and its verdant rebirth.", key: "myth_norse_ragnarok" },
         { tier: 2, prompt: "Which Norse god of war sacrificed his right hand inside the jaws of the monstrous wolf Fenrir so the gods could bind him?", answer: "Týr", distractors: ["Thor", "Baldr", "Heimdall"], explanation: "Fenrir demanded a god place a hand in his mouth as a pledge; only courageous Týr stepped forward.", key: "myth_norse_tyr_hand" },
         { tier: 2, prompt: "What is the name of Odin's legendary eight-legged steed?", answer: "Sleipnir", distractors: ["Fenrir", "Gullinbursti", "Ratatoskr"], explanation: "Sleipnir can gallop across air and sea — and is bizarrely one of Loki's shapeshifted offspring!", key: "myth_norse_sleipnir" },
         { tier: 2, prompt: "Which plant was the ONLY thing in creation that could harm the shining god Baldr?", answer: "Mistletoe", distractors: ["Rowan wood", "Yew bark", "Nightshade"], explanation: "Frigg asked every creature and plant to swear not to harm Baldr, overlooking 'too young' mistletoe — which Loki exploited.", key: "myth_norse_baldr_mistletoe" },
         { tier: 2, prompt: "In Norse cosmology, what is the name of the middle realm inhabited by mortal humans?", answer: "Midgard", distractors: ["Asgard", "Jötunheimr", "Vanaheimr"], explanation: "Midgard ('Middle Enclosure') is encircled by the world-serpent Jörmungandr.", key: "myth_norse_midgard" },
         { tier: 3, prompt: "What did Odin sacrifice at Mímir's Well in exchange for cosmic wisdom?", answer: "One of his eyes", distractors: ["His right hand", "His spear Gungnir", "His immortality"], explanation: "Odin plucked out his own eye and dropped it into Mímisbrunnr to drink from the waters of wisdom.", key: "myth_norse_odin_eye" },
         { tier: 3, prompt: "Which sharp-eyed Norse god blows the Gjallarhorn to announce the start of Ragnarök?", answer: "Heimdall", distractors: ["Bragi", "Njörðr", "Forseti"], explanation: "Heimdall needs less sleep than a bird and can hear grass growing from his watchtower Himinbjörg.", key: "myth_norse_heimdall" },
         { tier: 3, prompt: "Which goddess of love, beauty, and seidr magic receives HALF of all warriors slain in battle in her meadow Fólkvangr?", answer: "Freyja", distractors: ["Frigg", "Sif", "Skaði"], explanation: "While Odin takes half the slain to Valhalla, Freyja actually gets FIRST pick for Fólkvangr!", key: "myth_norse_freyja_folkvangr" },
         { tier: 4, prompt: "What mischievous squirrel scampers up and down Yggdrasil trading insults between the eagle at the top and the dragon Níðhöggr at the roots?", answer: "Ratatoskr", distractors: ["Hraesvelgr", "Garmr", "Fafnir"], explanation: "Ratatoskr ('Drill-Tooth') delights in keeping the cosmic feud alive along Yggdrasil's trunk.", key: "myth_norse_ratatoskr" },
         { tier: 4, prompt: "What magical silky fetter crafted by dwarves from impossible ingredients (a cat's footstep, a bird's spittle) finally bound Fenrir?", answer: "Gleipnir", distractors: ["Draupnir", "Brísingamen", "Skíðblaðnir"], explanation: "After Fenrir snapped iron chains Leyding and Dromi, Gleipnir held him until Ragnarök.", key: "myth_norse_gleipnir" },
         { tier: 5, prompt: "What is the name of the three-year endless winter with no summers that immediately precedes Ragnarök?", answer: "Fimbulwinter (Fimbulvetr)", distractors: ["Niflheimr", "Jötunnfrost", "Ginnungagap"], explanation: "Fimbulwinter brings bitter winds and moral collapse for three consecutive winters before Ragnarök.", key: "myth_norse_fimbulwinter" },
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

// ── 5. myth_egyptian_pantheon ────────────────────────────────
interface EgyptianDeity {
   name: string;
   head: string;
   domain: string;
   tier: ProceduralTier;
   note: string;
}

const EGYPTIAN_DEITIES: EgyptianDeity[] = [
   { name: "Anubis", head: "Black jackal", domain: "Mummification, embalming, and guiding dead souls", tier: 1, note: "Anubis weighed each deceased soul's heart on the scales of Ma'at." },
   { name: "Ra", head: "Falcon crowned with a sun disk", domain: "The sun and creation", tier: 1, note: "Ra sailed his solar barque across the sky by day and battled Apophis in the underworld by night." },
   { name: "Horus", head: "Falcon", domain: "Kingship, the sky, and protection", tier: 1, note: "Son of Isis and Osiris whose healed eye (Wedjat) became Egypt's foremost protective amulet." },
   { name: "Thoth", head: "Ibis (or baboon)", domain: "Wisdom, writing, magic, and the moon", tier: 2, note: "Divine scribe credited with inventing hieroglyphs and recording the Weighing of the Heart." },
   { name: "Bastet", head: "Domestic cat (or lioness)", domain: "Home protection, joy, and cats", tier: 1, note: "Revered in Bubastis as guardian of households and defender against venomous pests." },
   { name: "Sobek", head: "Nile crocodile", domain: "The Nile's power, fertility, and military might", tier: 2, note: "Crocodile-headed god worshipped along the Nile and in the Fayum oasis." },
   { name: "Sekhmet", head: "Lioness", domain: "Fierce warfare, solar fire, and healing plagues", tier: 3, note: "Known as the 'Powerful One', sent as the fiery Eye of Ra before being calmed with red beer." },
   { name: "Hathor", head: "Cow (or woman with cow horns & sun disk)", domain: "Music, dance, joy, and motherhood", tier: 3, note: "Goddess of love and festivity closely linked with the turquoise mines of Sinai." },
   { name: "Set", head: "Mysterious red 'Set animal'", domain: "Deserts, storms, chaos, and foreign lands", tier: 2, note: "Slayer of Osiris who nonetheless helped defend Ra's solar boat from the chaos serpent Apophis." },
   { name: "Osiris", head: "Green-skinned mummified pharaoh", domain: "Resurrection, fertility, and Judge of the Dead", tier: 1, note: "Green skin symbolized rebirth along the fertile Nile; murdered by Set and revived by Isis." },
   { name: "Isis", head: "Woman crowned with a throne or sun disk", domain: "Magic, healing, and devoted motherhood", tier: 1, note: "Mistress of magic who reassembled Osiris and protected young Horus in the Nile marshes." },
   { name: "Ma'at", head: "Woman with an ostrich feather on her head", domain: "Cosmic truth, balance, order, and justice", tier: 2, note: "Her single ostrich feather balanced against mortal hearts in the Hall of Two Truths." },
   { name: "Khepri", head: "Scarab beetle", domain: "The rising morning sun and renewal", tier: 4, note: "Depicted rolling the morning sun across the eastern horizon just as a scarab rolls its ball." },
   { name: "Khnum", head: "Ram", domain: "Source of the Nile and sculpting humans on a potter's wheel", tier: 5, note: "Ram-headed creator god who shaped each child's body and ka-spirit from Nile clay." },
];

export const mythEgyptianPantheonSpec: ArchetypeSpec<"myth_egyptian_pantheon"> = {
   id: "myth_egyptian_pantheon",
   weight: 1.0,
   generate(tier, rng) {
      const pool = EGYPTIAN_DEITIES.filter((d) => d.tier <= tier + 1);
      const target = pick(pool.length >= 4 ? pool : EGYPTIAN_DEITIES, rng);
      const roll = rng();

      if (roll < 0.45 && !target.head.startsWith("Woman") && !target.head.startsWith("Green")) {
         // Animal head -> Deity
         const others = seededShuffle(
            EGYPTIAN_DEITIES.filter((d) => d.name !== target.name).map((d) => d.name),
            rng,
         );
         const choices = finalizeChoices(target.name, others, rng);
         if (!choices) return null;
         return {
            prompt: `Which ancient Egyptian deity was famously depicted with the head of a ${target.head.toLowerCase()}?`,
            choices,
            answer: target.name,
            explanation: `${target.name} (${target.domain.toLowerCase()}). ${target.note}`,
            conceptKey: `myth_eg_head_${target.name}`,
         };
      }

      // Domain -> Deity
      const others = seededShuffle(
         EGYPTIAN_DEITIES.filter((d) => d.name !== target.name).map((d) => d.name),
         rng,
      );
      const choices = finalizeChoices(target.name, others, rng);
      if (!choices) return null;
      return {
         prompt: `In ancient Egyptian mythology, which deity presided over "${target.domain}"?`,
         choices,
         answer: target.name,
         explanation: `${target.name} — ${target.note}`,
         conceptKey: `myth_eg_dom_${target.name}`,
      };
   },
};
