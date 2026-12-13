// World Mythology Pillar 1: Classical Greek & Roman (3 archetypes)
// - myth_olympian_domain
// - myth_roman_counterpart
// - myth_heroes_quests

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";
import { seededShuffle } from "../utils.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

interface GreekDeity {
   name: string;
   roman: string;
   domain: string;
   symbol: string;
   tier: ProceduralTier;
   note: string;
}

const GREEK_DEITIES: GreekDeity[] = [
   { name: "Zeus", roman: "Jupiter", domain: "Sky, thunder, and king of the gods", symbol: "Thunderbolt & eagle", tier: 1, note: "Zeus ruled Mount Olympus as king of the gods, wielding the thunderbolt." },
   { name: "Poseidon", roman: "Neptune", domain: "The sea, earthquakes, and horses", symbol: "Trident", tier: 1, note: "Known as the 'Earth-Shaker', Poseidon ruled the oceans with his three-pronged trident." },
   { name: "Hades", roman: "Pluto", domain: "The Underworld and subterranean wealth", symbol: "Helm of Darkness & Cerberus", tier: 1, note: "Hades ruled the realm of the dead and owned the earth's hidden gems and metals." },
   { name: "Athena", roman: "Minerva", domain: "Wisdom, strategic warfare, and crafts", symbol: "Owl & olive tree", tier: 1, note: "Patron goddess of Athens, born armored from Zeus's forehead." },
   { name: "Apollo", roman: "Apollo", domain: "Music, prophecy, healing, and the sun", symbol: "Golden lyre & laurel wreath", tier: 1, note: "Twin brother of Artemis and oracle god of Delphi." },
   { name: "Artemis", roman: "Diana", domain: "The hunt, wilderness, and the moon", symbol: "Silver bow & stag", tier: 1, note: "Twin sister of Apollo and fierce protector of wild animals." },
   { name: "Ares", roman: "Mars", domain: "Brutal war, bloodshed, and battle fury", symbol: "Spear, shield & vulture", tier: 1, note: "Unlike strategic Athena, Ares embodied the raw fury and chaos of combat." },
   { name: "Aphrodite", roman: "Venus", domain: "Love, beauty, and desire", symbol: "Dove, rose & scallop shell", tier: 1, note: "Born from the sea foam off Cyprus, Aphrodite inspired passion among gods and mortals." },
   { name: "Hermes", roman: "Mercury", domain: "Messengers, travelers, trade, and thieves", symbol: "Winged sandals & Caduceus", tier: 1, note: "Swift-footed messenger of Olympus who also guided souls to the Underworld." },
   { name: "Hera", roman: "Juno", domain: "Marriage, queenship, and family", symbol: "Peacock & diadem", tier: 1, note: "Queen of Olympus and wife of Zeus, whose sacred bird is the peacock." },
   { name: "Hephaestus", roman: "Vulcan", domain: "Fire, metalworking, and divine forging", symbol: "Anvil, hammer & tongs", tier: 2, note: "Master blacksmith of Olympus who forged Achilles' shield and Zeus's thunderbolts." },
   { name: "Demeter", roman: "Ceres", domain: "Harvest, agriculture, and grain", symbol: "Wheat sheaf & cornucopia", tier: 2, note: "Her grief during Persephone's time in the Underworld explained the barren winter season." },
   { name: "Dionysus", roman: "Bacchus", domain: "Wine, festivity, and theater", symbol: "Grapevine & thyrsus staff", tier: 2, note: "God of viticulture and ecstatic drama, celebrated at Athens' Great Dionysia." },
   { name: "Hestia", roman: "Vesta", domain: "The hearth, home, and sacred flame", symbol: "Hearth fire", tier: 3, note: "Gentle eldest Olympian who tended Olympus's eternal flame; honored in Rome by Vestal Virgins." },
   { name: "Persephone", roman: "Proserpina", domain: "Spring growth and Queen of the Underworld", symbol: "Pomegranate & spring blossoms", tier: 2, note: "Daughter of Demeter whose annual descent and return marked autumn and spring." },
   { name: "Eros", roman: "Cupid", domain: "Romantic desire and attraction", symbol: "Bow and golden arrows", tier: 2, note: "Winged companion of Aphrodite whose arrows sparked instant infatuation." },
   { name: "Kronos", roman: "Saturn", domain: "Leader of the Titans and harvest time", symbol: "Sickle / scythe", tier: 3, note: "Father of Zeus who swallowed his children before being overthrown in the Titanomachy." },
   { name: "Nike", roman: "Victoria", domain: "Victory in war and athletics", symbol: "Wings & laurel wreath", tier: 2, note: "Winged personification of triumph who inspired modern sportswear's iconic name." },
   { name: "Nemesis", roman: "Invidia", domain: "Divine retribution against hubris", symbol: "Balance scales & sword", tier: 4, note: "Enforced cosmic justice against arrogant mortals who tempted the gods." },
   { name: "Morpheus", roman: "Somnius", domain: "Shaping mortal dreams", symbol: "Poppy & wings", tier: 4, note: "Son of Hypnos (Sleep) who could take any human form inside dreams." },
];

// ── 1. myth_olympian_domain ──────────────────────────────────
export const mythOlympianDomainSpec: ArchetypeSpec<"myth_olympian_domain"> = {
   id: "myth_olympian_domain",
   weight: 1.0,
   generate(tier, rng) {
      const pool = GREEK_DEITIES.filter((d) => d.tier <= tier + 1);
      const target = pick(pool.length >= 4 ? pool : GREEK_DEITIES, rng);

      if (rng() < 0.55) {
         const others = seededShuffle(
            GREEK_DEITIES.filter((d) => d.name !== target.name).map((d) => d.name),
            rng,
         );
         const choices = finalizeChoices(target.name, others, rng);
         if (!choices) return null;
         return {
            prompt: `Which Greek deity presided over "${target.domain}"?`,
            choices,
            answer: target.name,
            explanation: `${target.name} (Roman: ${target.roman}) — ${target.note}`,
            conceptKey: `myth_dom_to_god_${target.name}`,
         };
      }

      const otherDomains = seededShuffle(
         GREEK_DEITIES.filter((d) => d.name !== target.name).map((d) => d.domain),
         rng,
      );
      const choices = finalizeChoices(target.domain, otherDomains, rng);
      if (!choices) return null;
      return {
         prompt: `In Greek mythology, what was ${target.name}'s primary domain?`,
         choices,
         answer: target.domain,
         explanation: `${target.name} (${target.symbol}) governed ${target.domain.toLowerCase()}.`,
         conceptKey: `myth_god_to_dom_${target.name}`,
      };
   },
};

// ── 2. myth_roman_counterpart ────────────────────────────────
const COUNTERPART_PAIRS = GREEK_DEITIES.filter((d) => d.name !== d.roman);

export const mythRomanCounterpartSpec: ArchetypeSpec<"myth_roman_counterpart"> = {
   id: "myth_roman_counterpart",
   weight: 1.0,
   generate(tier, rng) {
      const pool = COUNTERPART_PAIRS.filter((d) => d.tier <= tier + 1);
      const target = pick(pool.length >= 4 ? pool : COUNTERPART_PAIRS, rng);

      if (rng() < 0.5) {
         const otherRomans = seededShuffle(
            COUNTERPART_PAIRS.filter((d) => d.roman !== target.roman).map((d) => d.roman),
            rng,
         );
         const choices = finalizeChoices(target.roman, otherRomans, rng);
         if (!choices) return null;
         return {
            prompt: `Who is the Roman mythological counterpart of the Greek deity ${target.name}?`,
            choices,
            answer: target.roman,
            explanation: `Roman ${target.roman} corresponds directly to Greek ${target.name} (${target.domain.toLowerCase()}).`,
            conceptKey: `myth_grk2rom_${target.name}`,
         };
      }

      const otherGreeks = seededShuffle(
         COUNTERPART_PAIRS.filter((d) => d.name !== target.name).map((d) => d.name),
         rng,
      );
      const choices = finalizeChoices(target.name, otherGreeks, rng);
      if (!choices) return null;
      return {
         prompt: `Who is the Greek mythological counterpart of the Roman deity ${target.roman}?`,
         choices,
         answer: target.name,
         explanation: `Greek ${target.name} corresponds to Roman ${target.roman} (${target.domain.toLowerCase()}).`,
         conceptKey: `myth_rom2grk_${target.roman}`,
      };
   },
};

// ── 3. myth_heroes_quests ────────────────────────────────────
export const mythHeroesQuestsSpec: ArchetypeSpec<"myth_heroes_quests"> = {
   id: "myth_heroes_quests",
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
         { tier: 1, prompt: "Which cunning Greek hero conceived the wooden Trojan Horse to breach the walls of Troy?", answer: "Odysseus", distractors: ["Achilles", "Perseus", "Theseus"], explanation: "Odysseus, King of Ithaca, devised the hollow horse ploy before his ten-year journey home.", key: "myth_hero_trojan_horse" },
         { tier: 1, prompt: "Which Greek hero was tasked with completing Twelve Labors, beginning with the Nemean Lion?", answer: "Heracles (Hercules)", distractors: ["Jason", "Achilles", "Orpheus"], explanation: "King Eurystheus assigned Heracles Twelve Labors, including the Hydra, Augean Stables, and Cerberus.", key: "myth_hero_12labors" },
         { tier: 1, prompt: "Who flew too close to the sun on wax-and-feather wings crafted by his father Daedalus?", answer: "Icarus", distractors: ["Phaethon", "Perseus", "Bellerophon"], explanation: "Ignoring Daedalus's warning, Icarus soared upward until the sun melted the wax holding his feathers.", key: "myth_hero_icarus" },
         { tier: 1, prompt: "Which hero navigated King Minos's Cretan Labyrinth using Ariadne's ball of thread to slay the Minotaur?", answer: "Theseus", distractors: ["Perseus", "Odysseus", "Heracles"], explanation: "Princess Ariadne gave Theseus golden thread so he could trace his way back out of Daedalus's maze.", key: "myth_hero_theseus_maze" },
         { tier: 2, prompt: "Which hero used a mirrored bronze shield from Athena to behead Medusa without looking directly at her?", answer: "Perseus", distractors: ["Theseus", "Jason", "Achilles"], explanation: "Perseus watched Medusa's reflection in Athena's polished shield to avoid turning to stone.", key: "myth_hero_perseus_medusa" },
         { tier: 2, prompt: "Which leader of the Argonauts sailed aboard the Argo in search of the Golden Fleece in Colchis?", answer: "Jason", distractors: ["Odysseus", "Aeneas", "Cadmus"], explanation: "Jason and the Argonauts retrieved the Golden Fleece with crucial magical aid from Medea.", key: "myth_hero_jason_fleece" },
         { tier: 2, prompt: "How did Odysseus listen safely to the deadly enchanting song of the Sirens?", answer: "He plugged his crew's ears with beeswax and had himself tied tightly to the ship's mast", distractors: ["He drowned them out with Apollo's golden lyre", "He sailed underwater using Poseidon's conch", "He put on Hades' Helm of Darkness"], explanation: "Beeswax shielded his crew while ropes kept Odysseus from leaping overboard.", key: "myth_hero_sirens" },
         { tier: 3, prompt: "Which legendary musician charmed Hades and Persephone with his lyre to rescue Eurydice — only to look back too soon?", answer: "Orpheus", distractors: ["Apollo", "Pan", "Amphion"], explanation: "Orpheus glanced back one step before leaving the Underworld, losing Eurydice forever.", key: "myth_hero_orpheus" },
         { tier: 3, prompt: "What clever false name did Odysseus tell the Cyclops Polyphemus before blinding his eye?", answer: '"Nobody" (Outis)', distractors: ['"Poseidon"', '"Achilles"', '"A Stranger"'], explanation: "When Polyphemus screamed 'Nobody is hurting me!', his fellow Cyclopes ignored him!", key: "myth_hero_outis" },
         { tier: 4, prompt: "Which hero tamed the winged horse Pegasus with a golden bridle to defeat the fire-breathing Chimera?", answer: "Bellerophon", distractors: ["Perseus", "Meleager", "Diomedes"], explanation: "Bellerophon rode Pegasus above the Chimera and drove a lead-tipped spear down its fiery throat.", key: "myth_hero_bellerophon" },
         { tier: 4, prompt: "Which Trojan hero fled burning Troy and founded the Roman lineage in Virgil's epic poem?", answer: "Aeneas", distractors: ["Hector", "Paris", "Priam"], explanation: "Virgil's Aeneid traces Aeneas's voyage from Troy to Latium, ancestor of Romulus and Remus.", key: "myth_hero_aeneas" },
         { tier: 5, prompt: "Which fleet-footed Greek huntress agreed to marry only a suitor who beat her in a race — until Hippomenes dropped three golden apples?", answer: "Atalanta", distractors: ["Hippolyta", "Penthesilea", "Cassandra"], explanation: "Aphrodite gave Hippomenes three golden apples that tempted Atalanta to pause and pick them up.", key: "myth_hero_atalanta" },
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
