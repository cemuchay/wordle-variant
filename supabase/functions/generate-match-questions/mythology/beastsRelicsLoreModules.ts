// World Mythology Pillar 4: Beasts, Relics, Lineage, Underworld & Etymology (5 archetypes)
// - myth_monsters_beasts
// - myth_symbols_weapons
// - myth_parentage_lineage
// - myth_underworld_afterlife
// - myth_etymology_echoes

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 8. myth_monsters_beasts ──────────────────────────────────
export const mythMonstersBeastsSpec: ArchetypeSpec<"myth_monsters_beasts"> = {
   id: "myth_monsters_beasts",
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
         { tier: 1, prompt: "Which three-headed hound guards the gates of the Greek Underworld so dead spirits cannot leave?", answer: "Cerberus", distractors: ["Orthrus", "Fenrir", "Chimera"], explanation: "Cerberus greeted arriving shades warmly but ferociously blocked anyone trying to escape Hades.", key: "myth_beast_cerberus" },
         { tier: 1, prompt: "Which serpentine Greek monster grew TWO new heads every time one was severed until Iolaus cauterized the necks with fire?", answer: "The Lernaean Hydra", distractors: ["Medusa", "Scylla", "Echidna"], explanation: "Slaying the Hydra was Heracles' Second Labor, accomplished only by sealing each cut neck with a burning torch.", key: "myth_beast_hydra" },
         { tier: 1, prompt: "Which fire-breathing Greek hybrid had the body of a lion, a goat's head rising from its back, and a serpent for a tail?", answer: "Chimera", distractors: ["Manticore", "Griffin", "Sphinx"], explanation: "The Chimera terrorized Lycia until Bellerophon defeated it from Pegasus's back.", key: "myth_beast_chimera" },
         { tier: 1, prompt: "What riddle-posing winged creature with a lion's body and human head guarded the road to Thebes until Oedipus answered her?", answer: "The Sphinx", distractors: ["Harpy", "Gorgon", "Siren"], explanation: "Oedipus solved her riddle ('What walks on 4 legs in morning, 2 at noon, 3 at evening?' → Man).", key: "myth_beast_sphinx" },
         { tier: 2, prompt: "In Norse myth, what colossal sea serpent circles the entire ocean of Midgard biting its own tail?", answer: "Jörmungandr (the Midgard Serpent)", distractors: ["Níðhöggr", "Fafnir", "Kraken"], explanation: "Thor's arch-nemesis Jörmungandr releases its tail at Ragnarök, unleashing giant tidal waves.", key: "myth_beast_jormungandr" },
         { tier: 2, prompt: "In Egyptian afterlife judgment, what crocodile-lion-hippo beast devoured hearts heavier than Ma'at's feather?", answer: "Ammit", distractors: ["Apophis", "Sobek", "Sekhmet"], explanation: "Ammit ('Devourer of the Dead') combined Egypt's three most feared animals — crocodile head, lion forequarters, hippo hindquarters.", key: "myth_beast_ammit" },
         { tier: 3, prompt: "In Japanese folklore, what shape-shifting fox spirit grows up to NINE tails as it gains centuries of wisdom and magic?", answer: "Kitsune", distractors: ["Tanuki", "Tengu", "Kappa"], explanation: "Nine-tailed kitsune (kyūbi no kitsune) can weave illusions and possess fur that turns gold or white.", key: "myth_beast_kitsune" },
         { tier: 3, prompt: "What two hazards flanked a narrow sea strait in Homer's Odyssey, forcing Odysseus to choose losing 6 men over his whole ship?", answer: "Scylla (six-headed monster) and Charybdis (giant whirlpool)", distractors: ["Medusa and Pegasus", "Cerberus and Hydra", "Polyphemus and Circe"], explanation: "Choosing the lesser evil between Scylla and Charybdis inspired the phrase 'between a rock and a hard place'.", key: "myth_beast_scylla_charybdis" },
         { tier: 4, prompt: "In Greek myth, which monster was called the 'Mother of All Monsters', birthing Cerberus, the Hydra, the Chimera, and the Sphinx?", answer: "Echidna", distractors: ["Medusa", "Lamia", "Hecate"], explanation: "Half-woman, half-serpent Echidna and her mate Typhon parented almost every iconic Greek beast.", key: "myth_beast_echidna" },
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

// ── 9. myth_symbols_weapons ──────────────────────────────────
export const mythSymbolsWeaponsSpec: ArchetypeSpec<"myth_symbols_weapons"> = {
   id: "myth_symbols_weapons",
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
         { tier: 1, prompt: "What is the name of Thor's dwarven-forged hammer that returns to his hand after being thrown?", answer: "Mjölnir", distractors: ["Gungnir", "Stormbreaker", "Gram"], explanation: "Forged by dwarves Brokkr and Eitri (with a slightly short handle due to Loki's horsefly interference!).", key: "myth_relic_mjolnir" },
         { tier: 1, prompt: "What is the winged staff entwined with TWO snakes carried by Greek messenger god Hermes?", answer: "Caduceus", distractors: ["Thyrsus", "Aegis", "Trident"], explanation: "The two-snake Caduceus is Hermes' emblem (while medicine's true classical symbol is Asclepius's single-snake rod!).", key: "myth_relic_caduceus" },
         { tier: 1, prompt: "What ancient Egyptian looped-cross hieroglyph symbolizes eternal life?", answer: "Ankh", distractors: ["Djed", "Was scepter", "Cartouche"], explanation: "Egyptian deities are frequently shown holding the Ankh ('Key of Life') to pharaohs' lips.", key: "myth_relic_ankh" },
         { tier: 2, prompt: "What is the name of Odin's enchanted spear that NEVER misses its target?", answer: "Gungnir", distractors: ["Mjölnir", "Skofnung", "Hofund"], explanation: "Crafted by the Sons of Ivaldi, Gungnir carries runes on its tip and always strikes true.", key: "myth_relic_gungnir" },
         { tier: 2, prompt: "What fearsome goatskin shield or breastplate bearing Medusa's head was carried by Zeus and Athena?", answer: "The Aegis", distractors: ["The Palladium", "The Cornucopia", "The Labrys"], explanation: "Shaking the Aegis struck terror into armies — giving English the phrase 'under the aegis of' (protection).", key: "myth_relic_aegis" },
         { tier: 2, prompt: "What double-headed ritual axe is the signature sacred emblem of Yoruba thunder Orisha Shango?", answer: "Oshe (Oṣé Ṣàngó)", distractors: ["Ankh", "Vajra", "Labrys"], explanation: "The carved wooden oshe depicts a balancing double-bladed thunderbolt axe carried by Shango's devotees.", key: "myth_relic_oshe" },
         { tier: 3, prompt: "In Hindu and Buddhist mythology, what indestructible diamond thunderbolt weapon is wielded by sky king Indra?", answer: "Vajra", distractors: ["Trishula", "Sudarshana Chakra", "Gada"], explanation: "The Vajra combines the hardness of diamond with the irresistible force of lightning.", key: "myth_relic_vajra" },
         { tier: 3, prompt: "What pinecone-topped fennel staff wrapped in ivy was carried by Dionysus and his followers?", answer: "Thyrsus", distractors: ["Caduceus", "Trident", "Sistrum"], explanation: "The thyrsus symbolized abundance, ecstasy, and Dionysian theater festivals.", key: "myth_relic_thyrsus" },
         { tier: 4, prompt: "What magical golden arm-ring belonging to Odin dripped EIGHT identical gold rings every ninth night?", answer: "Draupnir", distractors: ["Brísingamen", "Andvaranaut", "Gleipnir"], explanation: "Forged by dwarves Brokkr and Eitri, Draupnir ('The Dripper') symbolized endless royal wealth.", key: "myth_relic_draupnir" },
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

// ── 10. myth_parentage_lineage ───────────────────────────────
export const mythParentageLineageSpec: ArchetypeSpec<"myth_parentage_lineage"> = {
   id: "myth_parentage_lineage",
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
         { tier: 1, prompt: "According to Greek myth, how was the wisdom goddess Athena miraculously born?", answer: "She sprang fully armored from Zeus's forehead", distractors: ["She rose from sea foam off Cyprus", "She emerged from a golden egg", "Hephaestus sculpted her from marble"], explanation: "After Zeus swallowed pregnant Metis, Hephaestus split Zeus's aching head with an axe and out leaped Athena!", key: "myth_lin_athena_birth" },
         { tier: 1, prompt: "In Norse mythology, which trickster deity is the biological parent of Fenrir, Jörmungandr, AND Hel?", answer: "Loki", distractors: ["Odin", "Thor", "Surtr"], explanation: "Loki and the giantess Angrboða parented the three fateful monsters of Ragnarök.", key: "myth_lin_loki_kids" },
         { tier: 1, prompt: "In Egyptian mythology, falcon-headed Horus is the son of which royal divine couple?", answer: "Osiris and Isis", distractors: ["Ra and Nut", "Set and Nephthys", "Ptah and Sekhmet"], explanation: "Isis raised Horus in secret in the Nile Delta reeds so he could reclaim his father Osiris's throne from Set.", key: "myth_lin_horus_parents" },
         { tier: 2, prompt: "Which Greek sea nymph dipped her infant son Achilles into the River Styx to make him invulnerable (except his heel)?", answer: "Thetis", distractors: ["Hera", "Amphitrite", "Calypso"], explanation: "Thetis held baby Achilles by his ankle, leaving the famous unwashed spot on his heel.", key: "myth_lin_thetis_achilles" },
         { tier: 2, prompt: "Who was the famous twin sister of Greek sun-and-music god Apollo?", answer: "Artemis", distractors: ["Athena", "Aphrodite", "Persephone"], explanation: "Leto gave birth to twins Artemis and Apollo on the sacred island of Delos.", key: "myth_lin_apollo_artemis" },
         { tier: 3, prompt: "From whose severed blood did the winged horse Pegasus spring into existence?", answer: "Medusa", distractors: ["The Chimera", "The Minotaur", "Cerberus"], explanation: "When Perseus beheaded Medusa (pregnant by Poseidon), both Pegasus and warrior Chrysaor leaped forth.", key: "myth_lin_pegasus_medusa" },
         { tier: 4, prompt: "In Greek myth, which two Titan parents gave birth to the first six Olympians (Zeus, Hera, Poseidon, Demeter, Hestia, Hades)?", answer: "Kronos and Rhea", distractors: ["Uranus and Gaia", "Hyperion and Theia", "Oceanus and Tethys"], explanation: "Rhea saved baby Zeus from being swallowed by Kronos by feeding Kronos a swaddled stone instead.", key: "myth_lin_kronos_rhea" },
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

// ── 11. myth_underworld_afterlife ────────────────────────────
export const mythUnderworldAfterlifeSpec: ArchetypeSpec<"myth_underworld_afterlife"> = {
   id: "myth_underworld_afterlife",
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
         { tier: 1, prompt: "Who is the skeletal ferryman who rows newly deceased souls across the rivers Styx and Acheron in exchange for a coin?", answer: "Charon", distractors: ["Thanatos", "Minos", "Hermes"], explanation: "Ancient Greeks placed an obol coin under a deceased person's tongue to pay Charon's fare.", key: "myth_uw_charon" },
         { tier: 1, prompt: "In Greek myth, which clever king was condemned in Tartarus to roll a giant boulder uphill only for it to roll back down forever?", answer: "Sisyphus", distractors: ["Tantalus", "Prometheus", "Ixion"], explanation: "Sisyphus cheated Death twice, earning eternal futile labor — inspiring the word 'Sisyphean'.", key: "myth_uw_sisyphus" },
         { tier: 2, prompt: "Which Greek Underworld river erased all earthly memories from any soul who drank its waters?", answer: "Lethe", distractors: ["Styx", "Phlegethon", "Cocytus"], explanation: "Lethe ('Oblivion') inspired the English word 'lethargic'.", key: "myth_uw_lethe" },
         { tier: 2, prompt: "In ancient Egyptian belief, what was a deceased person's heart weighed against to enter the Field of Reeds?", answer: "The ostrich feather of Ma'at (Truth)", distractors: ["A golden scarab", "Anubis's staff", "A drop of Nile water"], explanation: "Only a heart lighter than or equal to Ma'at's feather earned eternal peace in Aaru.", key: "myth_uw_feather_maat" },
         { tier: 2, prompt: "Which Greek hero/king stood waist-deep in water beneath hanging fruit that always pulled away when he reached — inspiring 'tantalize'?", answer: "Tantalus", distractors: ["Sisyphus", "Midas", "Orpheus"], explanation: "Tantalus's eternal unreachable food and drink gave English the verb 'tantalize'.", key: "myth_uw_tantalus" },
         { tier: 3, prompt: "What was the paradise section of the Greek Underworld reserved for heroic and virtuous souls?", answer: "Elysium (Elysian Fields)", distractors: ["Tartarus", "Asphodel Meadows", "Erebus"], explanation: "Tartarus punished the wicked, Asphodel housed ordinary souls, and Elysium rewarded great heroes.", key: "myth_uw_elysium" },
         { tier: 4, prompt: "In Aztec cosmology, what was the nine-level underworld realm through which ordinary souls journeyed for four years guided by a dog?", answer: "Mictlan", distractors: ["Xibalba", "Duat", "Yomi"], explanation: "Ruled by Mictlantecuhtli, Mictlan required a Xoloitzcuintli hairless dog to swim souls across the dark river.", key: "myth_uw_mictlan" },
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

// ── 12. myth_etymology_echoes ────────────────────────────────
const ETYM_ECHOES: Array<{
   word: string;
   figure: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}> = [
   { word: "Thursday", figure: "Thor (Norse god of thunder)", traps: ["Týr", "Odin", "Freyja"], tier: 1, note: "Old English 'Þūnresdæg' literally means 'Thor's Day'." },
   { word: "Wednesday", figure: "Odin / Woden (Norse Allfather)", traps: ["Thor", "Loki", "Týr"], tier: 1, note: "'Wōdnesdæg' = Woden's (Odin's) Day." },
   { word: "Tuesday", figure: "Týr (Norse god of war & law)", traps: ["Thor", "Odin", "Baldr"], tier: 2, note: "'Tīwesdæg' honors Germanic war god Tiw / Týr (paralleling French Mardi → Mars!)." },
   { word: "January", figure: "Janus (Roman two-faced god of beginnings)", traps: ["Jupiter", "Juno", "Mars"], tier: 1, note: "Two-faced Janus looks backward to the old year and forward to the new." },
   { word: "Volcano", figure: "Vulcan (Roman god of fire & forge)", traps: ["Mars", "Neptune", "Pluto"], tier: 1, note: "Romans believed Mount Etna and Vulcano Island housed Vulcan's subterranean forge." },
   { word: "Cereal", figure: "Ceres (Roman goddess of grain & harvest)", traps: ["Vesta", "Diana", "Minerva"], tier: 2, note: "Latin 'cerealis' ('of grain') comes directly from harvest goddess Ceres." },
   { word: "Panic", figure: "Pan (Greek god of wild woods & flocks)", traps: ["Ares", "Hades", "Deimos"], tier: 2, note: "Pan's sudden eerie shout in lonely forests triggered sudden irrational terror — 'panikos'." },
   { word: "Atlas (book of maps)", figure: "Atlas (Titan who held up the heavens)", traps: ["Prometheus", "Hermes", "Helios"], tier: 1, note: "Mercator placed an engraving of Titan Atlas bearing the celestial sphere on his 1595 map cover." },
   { word: "Narcissism", figure: "Narcissus (youth enamored with his own reflection)", traps: ["Adonis", "Eros", "Icarus"], tier: 1, note: "Nemesis led vain Narcissus to a clear pool where he fell helplessly in love with his own reflection." },
   { word: "Morphine", figure: "Morpheus (Greek god of dreams)", traps: ["Hypnos", "Asclepius", "Dionysus"], tier: 3, note: "Pharmacist Friedrich Sertürner named the sleep-inducing analgesic after dream god Morpheus in 1804." },
   { word: "Jovial (cheerful)", figure: "Jupiter / Jove (Roman sky king)", traps: ["Bacchus", "Venus", "Mercury"], tier: 3, note: "Astrologers linked those born under planet Jupiter (Jove) with sunny, merry temperaments." },
   { word: "Martial (warlike)", figure: "Mars (Roman god of war)", traps: ["Mercury", "Vulcan", "Saturn"], tier: 2, note: "'Martial arts' and 'court-martial' derive from Latin 'Martialis' ('of Mars')." },
];

export const mythEtymologyEchoesSpec: ArchetypeSpec<"myth_etymology_echoes"> = {
   id: "myth_etymology_echoes",
   weight: 0.9,
   generate(tier, rng) {
      const pool = ETYM_ECHOES.filter((e) => e.tier <= tier + 1);
      const item = pick(pool.length ? pool : ETYM_ECHOES, rng);
      const choices = finalizeChoices(item.figure, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: `The English word "${item.word}" takes its name directly from which mythological figure?`,
         choices,
         answer: item.figure,
         explanation: item.note,
         conceptKey: `myth_etym_${item.word.toLowerCase()}`,
      };
   },
};
