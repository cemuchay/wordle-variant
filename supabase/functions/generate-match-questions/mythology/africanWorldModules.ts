// World Mythology Pillar 3: African Folklore & Global Pantheons (2 archetypes)
// - myth_african_folklore (Yoruba Orishas, Akan, Igbo, Zulu, Pan-African epics)
// - myth_world_pantheons (Hindu, Japanese Shinto, Mesoamerican, Celtic, Mesopotamian, Polynesian)

import {
   finalizeChoices,
   type ArchetypeSpec,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

// ── 6. myth_african_folklore ─────────────────────────────────
export const mythAfricanFolkloreSpec: ArchetypeSpec<"myth_african_folklore"> = {
   id: "myth_african_folklore",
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
         {
            tier: 1,
            prompt: "In West African Akan folklore, what clever trickster figure won all the world's stories from sky god Nyame?",
            answer: "Anansi the Spider",
            distractors: ["Sundiata the Lion", "Eshu the Messenger", "Kalulu the Hare"],
            explanation: "Anansi outwitted the python, hornets, and leopard to earn the golden box of stories — becoming 'Anansesem' (spider tales).",
            key: "myth_afr_anansi",
         },
         {
            tier: 1,
            prompt: "In Yoruba mythology, which powerful Orisha (and legendary Alaafin of Oyo) commands thunder, lightning, and fire?",
            answer: "Shango (Ṣàngó)",
            distractors: ["Ogun", "Orunmila", "Obatala"],
            explanation: "Shango wields the double-headed axe (oshe) and symbolizes justice, passion, and storm fire.",
            key: "myth_afr_shango",
         },
         {
            tier: 1,
            prompt: "In Yoruba cosmology, which Orisha is the patron of iron, metalworking, war, and clearing new paths?",
            answer: "Ogun (Ògún)",
            distractors: ["Shango", "Oshun", "Eshu"],
            explanation: "Ogun forged the first iron tools to clear the primordial forest, making him patron of blacksmiths, warriors, and modern engineers.",
            key: "myth_afr_ogun",
         },
         {
            tier: 1,
            prompt: "Which beloved Yoruba river Orisha symbolizes sweet fresh water, beauty, fertility, and honey?",
            answer: "Oshun (Ọ̀ṣun)",
            distractors: ["Oya", "Yemoja", "Ala"],
            explanation: "Oshun rules the Osun River (whose Sacred Grove in Osogbo is a UNESCO World Heritage site) and loves brass, mirrors, and honey.",
            key: "myth_afr_oshun",
         },
         {
            tier: 2,
            prompt: "In Igbo cosmology, who is the thunder-and-lightning deity of justice associated with white rams?",
            answer: "Amadioha",
            distractors: ["Ikenga", "Chukwu", "Anyanwu"],
            explanation: "Amadioha (also Kamalu) embodies righteous justice and thunder across Igboland.",
            key: "myth_afr_amadioha",
         },
         {
            tier: 2,
            prompt: "In Yoruba mythology, which Orisha guards the crossroads, speaks all languages, and serves as divine messenger?",
            answer: "Eshu (Èṣù / Elegba)",
            distractors: ["Obatala", "Ogun", "Olokun"],
            explanation: "Eshu tests mortals' character at every crossroads and delivers prayers between humanity and the Orishas.",
            key: "myth_afr_eshu",
         },
         {
            tier: 2,
            prompt: "Which Yoruba Orisha commands fierce winds, tempests, transformation, and the mighty River Niger?",
            answer: "Oya (Ọya)",
            distractors: ["Oshun", "Yemoja", "Aje"],
            explanation: "Oya is the tempestuous warrior goddess of storms, tornadoes, and the market, revered along the River Niger (Odo Oya).",
            key: "myth_afr_oya",
         },
         {
            tier: 2,
            prompt: "In Igbo tradition, which earth goddess governs morality (Omenala), fertility, and the land?",
            answer: "Ala (Ani)",
            distractors: ["Amadioha", "Yemoja", "Oshun"],
            explanation: "Ala is the highest Alusi of the earth, guardian of harvest, creativity, and ethical community law.",
            key: "myth_afr_ala",
         },
         {
            tier: 2,
            prompt: "Which legendary water spirit, often depicted as a mermaid with a snake or mirror, appears across West and Central African folklore?",
            answer: "Mami Wata",
            distractors: ["Ninki Nanka", "Grootslang", "Inkanyamba"],
            explanation: "Mami Wata ('Mother of Water') represents the beauty, wealth, and unpredictable power of rivers and seas.",
            key: "myth_afr_mamiwata",
         },
         {
            tier: 3,
            prompt: "In Yoruba mythology, which Orisha of wisdom and destiny presides over the Ifá divination system?",
            answer: "Orunmila (Ọ̀rúnmìlà)",
            distractors: ["Shango", "Ogun", "Osoosi"],
            explanation: "Orunmila witnessed creation alongside Olodumare and revealed the 256 Odu Ifá verses of wisdom.",
            key: "myth_afr_orunmila",
         },
         {
            tier: 3,
            prompt: "In Yoruba creation myth, which gentle Orisha dressed in white sculpted human bodies out of clay before Olodumare breathed life into them?",
            answer: "Obatala (Ọbàtálá)",
            distractors: ["Oduduwa", "Eshu", "Ogun"],
            explanation: "Obatala is the father of purity and human form; Oduduwa later descended with the golden chain and five-toed rooster to spread earth at Ile-Ife.",
            key: "myth_afr_obatala",
         },
         {
            tier: 3,
            prompt: "In Zulu mythology, who is the primordial creator ancestor said to have emerged from a bed of reeds (uHlanga)?",
            answer: "Unkulunkulu",
            distractors: ["Nyame", "Olodumare", "Chukwu"],
            explanation: "Unkulunkulu ('The Greatest One') brought forth humanity, cattle, and language from the ancient reed bed.",
            key: "myth_afr_unkulunkulu",
         },
         {
            tier: 4,
            prompt: "In the famous West African Mandinka epic, who overcame childhood paralysis to defeat sorcerer-king Soumaoro Kanté and found the Mali Empire?",
            answer: "Sundiata Keita",
            distractors: ["Mansa Musa", "Askia Muhammad", "Shaka"],
            explanation: "The Epic of Sundiata, preserved by griots for 700+ years, celebrates the 'Lion Prince of Mali'.",
            key: "myth_afr_sundiata",
         },
         {
            tier: 4,
            prompt: "In Yoruba mythology, which maternal ocean Orisha is revered as mother of fishes and protector of mothers and sailors?",
            answer: "Yemoja (Yemọja)",
            distractors: ["Oya", "Oba", "Nana Buruku"],
            explanation: "Yemoja ('Mother whose children are the fishes') is venerated across West Africa and the Atlantic diaspora.",
            key: "myth_afr_yemoja",
         },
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

// ── 7. myth_world_pantheons ──────────────────────────────────
export const mythWorldPantheonsSpec: ArchetypeSpec<"myth_world_pantheons"> = {
   id: "myth_world_pantheons",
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
         { tier: 1, prompt: "In Hindu mythology, which elephant-headed deity is revered as the Remover of Obstacles and patron of beginnings?", answer: "Ganesha", distractors: ["Hanuman", "Indra", "Brahma"], explanation: "Son of Shiva and Parvati, Ganesha is traditionally invoked at the start of every new venture.", key: "myth_world_ganesha" },
         { tier: 1, prompt: "In Japanese Shinto mythology, who is the radiant goddess of the sun and ruler of the heavens?", answer: "Amaterasu", distractors: ["Susanoo", "Inari", "Izanami"], explanation: "When Amaterasu hid inside the heavenly rock cave Ama-no-Iwato, the world plunged into darkness until lured out with a mirror.", key: "myth_world_amaterasu" },
         { tier: 1, prompt: "In Polynesian mythology, which clever demigod slowed the sun with a lasso and fished islands up from the sea floor?", answer: "Māui", distractors: ["Tangaroa", "Tāne", "Lono"], explanation: "Māui is celebrated across Polynesia (Hawai'i, Aotearoa, Samoa, Tonga) as a heroic culture-bringer and trickster.", key: "myth_world_maui" },
         { tier: 2, prompt: "In Aztec and Mesoamerican mythology, who is the iconic Feathered Serpent god of wind, learning, and civilization?", answer: "Quetzalcoatl", distractors: ["Huitzilopochtli", "Tezcatlipoca", "Tlaloc"], explanation: "Known to the Maya as Kukulkan, Quetzalcoatl blended quetzal feathers (sky) with a serpent (earth).", key: "myth_world_quetzalcoatl" },
         { tier: 2, prompt: "In Hindu cosmology, the Trimurti unites Brahma (Creator), Vishnu (Preserver), and which third deity (Destroyer/Transformer)?", answer: "Shiva", distractors: ["Indra", "Agni", "Krishna"], explanation: "Shiva dances the cosmic Tandava, dissolving worn ages so creation can begin anew.", key: "myth_world_trimurti" },
         { tier: 2, prompt: "In Hawaiian mythology, who is the fierce goddess of volcanoes and fire residing in Kīlauea?", answer: "Pele", distractors: ["Poliʻahu", "Nāmaka", "Hiʻiaka"], explanation: "Pele shapes the Hawaiian Islands with molten lava — giving her name to volcanic glass strands ('Pele's hair').", key: "myth_world_pele" },
         { tier: 2, prompt: "Who is the legendary semi-divine king of Uruk in the ancient Mesopotamian epic — humanity's oldest surviving great poem?", answer: "Gilgamesh", distractors: ["Hammurabi", "Marduk", "Sargon"], explanation: "After his companion Enkidu dies, Gilgamesh quests for immortality before learning wisdom from Utnapishtim.", key: "myth_world_gilgamesh" },
         { tier: 3, prompt: "In Japanese Shinto tradition, which deity of rice, foxes, and prosperity is honored at shrines lined with thousands of vermilion torii gates?", answer: "Inari", distractors: ["Raijin", "Tsukuyomi", "Hachiman"], explanation: "Fushimi Inari-taisha in Kyoto is dedicated to Inari, whose swift messengers are white kitsune foxes.", key: "myth_world_inari" },
         { tier: 3, prompt: "In Irish Celtic mythology, which triple-aspect phantom goddess of war and fate often appeared over battlefields as a crow or raven?", answer: "The Morrígan", distractors: ["Brigid", "Danu", "Rhiannon"], explanation: "The Morrígan ('Phantom Queen') foretold warriors' doom and famously crossed paths with hero Cú Chulainn.", key: "myth_world_morrigan" },
         { tier: 3, prompt: "In Hindu mythology, which goddess of knowledge, music, arts, and speech is depicted playing the veena?", answer: "Saraswati", distractors: ["Lakshmi", "Durga", "Parvati"], explanation: "Saraswati wears white symbolizing purity and rides a swan (hamsa) representing discernment.", key: "myth_world_saraswati" },
         { tier: 4, prompt: "In Japanese mythology, which storm god slew the eight-headed serpent Yamata no Orochi and discovered the sacred sword Kusanagi inside its tail?", answer: "Susanoo", distractors: ["Amaterasu", "Izanagi", "Fujin"], explanation: "Susanoo tricked Orochi with eight vats of strong sake and gifted the Kusanagi sword to reconcile with sister Amaterasu.", key: "myth_world_susanoo" },
         { tier: 4, prompt: "In Babylonian mythology, which patron god of Babylon defeated the primordial ocean dragon Tiamat to fashion heaven and earth in the Enūma Eliš?", answer: "Marduk", distractors: ["Enlil", "Shamash", "Anu"], explanation: "Marduk trapped Tiamat in a storm net and split her body to create the sky vault and earth.", key: "myth_world_marduk" },
         { tier: 5, prompt: "In Irish Ulster Cycle legend, what is the 'warp-spasm' (ríastrad) battle frenzy famously unleashed by hero Cú Chulainn?", answer: "A terrifying monstrous transformation that made him unstoppable in single combat", distractors: ["A spell turning enemies into swans", "A magical harp melody that puts armies to sleep", "Summoning a storm of lightning crows"], explanation: "During his ríastrad, Cú Chulainn's body contorted and a pillar of light shot from his forehead as he defended Ulster.", key: "myth_world_cuchulainn" },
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
