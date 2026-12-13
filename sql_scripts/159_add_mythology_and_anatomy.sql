-- ============================================================================
-- 159_add_mythology_and_anatomy.sql
-- Wave 4 QuizUp Launch — World Mythology (`mythology`) &
-- Human Body & Anatomy (`anatomy`):
--   1. Register `mythology` ("World Mythology") and `anatomy`
--      ("Human Body & Anatomy") in `public.topics` (procedural_weight = 1.0,
--      handcrafted_weave_probability = 0.15).
--   2. Seed `wordup_topic_telemetry` calibrated human-speed priors.
--   3. Seed 50 unique tiered World Mythology showcase questions (10/tier, T1-T5)
--      + 50 unique tiered Human Body & Anatomy showcase questions (10/tier, T1-T5)
--      with explicit `question_type` tags.
-- ============================================================================

INSERT INTO public.topics (
    slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
    emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES
(
    'mythology',
    'World Mythology',
    1.0,
    0.15,
    '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
    '⚡',
    'from-amber-950/40 via-yellow-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(245,158,11,0.20)]',
    'border-amber-500/50 text-amber-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8z"/></svg>',
    'Explore global pantheons across 12 disciplines — Greek & Roman gods, Norse realms, Egyptian deities, Yoruba & African folklore, Hindu, Shinto, Aztec, Celtic myths, monsters, and relics.',
    true,
    false,
    false
),
(
    'anatomy',
    'Human Body & Anatomy',
    1.0,
    0.15,
    '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
    '🫀',
    'from-rose-950/40 via-red-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(244,63,94,0.20)]',
    'border-rose-500/50 text-rose-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
    'Master the human body across 12 clinical disciplines — bones, muscles, anatomical planes, heart & circulation, lungs, brain, hormones, ABO blood rules, senses, medical roots, and reflexes.',
    true,
    false,
    false
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    procedural_weight = EXCLUDED.procedural_weight,
    handcrafted_weave_probability = EXCLUDED.handcrafted_weave_probability,
    emoji = EXCLUDED.emoji,
    gradient = EXCLUDED.gradient,
    glow = EXCLUDED.glow,
    border = EXCLUDED.border,
    svg = EXCLUDED.svg,
    description = EXCLUDED.description,
    is_active = true,
    is_suspended = false;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'wordup_topic_telemetry') THEN
        INSERT INTO public.wordup_topic_telemetry (
            category, sample_count, avg_time_taken, p25_time_taken, median_time_taken, p75_time_taken, avg_accuracy
        )
        VALUES
            ('mythology', 25, 2.20, 1.35, 2.05, 2.95, 0.770),
            ('anatomy',   25, 2.35, 1.45, 2.20, 3.15, 0.750)
        ON CONFLICT (category) DO NOTHING;
    END IF;
END $$;

-- ============================================================================
-- Seed 50 unique tiered World Mythology showcase questions (10/tier, T1-T5)
-- + 50 unique tiered Human Body & Anatomy showcase questions (10/tier, T1-T5)
-- ============================================================================
INSERT INTO public.wordup_handcrafted_questions
    (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- ── WORLD MYTHOLOGY TIER 1 (10 items) ───────────────────────────────────────
('mythology', 'Who is the king of the Olympian gods and wielder of the thunderbolt in Greek mythology?', ARRAY['Zeus', 'Poseidon', 'Apollo', 'Ares'], 'Zeus', 'Zeus ruled the sky and Mount Olympus after overthrowing the Titans.', 1, 'myth_olympian_domain'),
('mythology', 'What is the name of the magical hammer wielded by the Norse thunder god Thor?', ARRAY['Mjölnir', 'Gungnir', 'Excalibur', 'Stormbreaker'], 'Mjölnir', 'Forged by the dwarves Sindri and Brokkr, Mjölnir always returns to Thor''s hand.', 1, 'myth_symbols_weapons'),
('mythology', 'Which ancient Egyptian god of mummification is depicted with the head of a jackal?', ARRAY['Anubis', 'Horus', 'Ra', 'Sobek'], 'Anubis', 'Anubis guided souls to the Hall of Two Truths and oversaw the weighing of the heart.', 1, 'myth_egyptian_pantheon'),
('mythology', 'In Greek myth, which snake-haired Gorgon turned anyone who met her gaze to stone?', ARRAY['Medusa', 'Scylla', 'Charybdis', 'Echidna'], 'Medusa', 'Perseus defeated Medusa by watching her reflection in Athena''s polished bronze shield.', 1, 'myth_monsters_beasts'),
('mythology', 'Who is the clever spider trickster celebrated across Akan and West African folklore?', ARRAY['Anansi', 'Sango', 'Ogun', 'Amadioha'], 'Anansi', 'Anansi won all the stories of the world from sky god Nyame through pure wit.', 1, 'myth_african_folklore'),
('mythology', 'What is the Roman counterpart of the Greek sea god Poseidon?', ARRAY['Neptune', 'Mars', 'Jupiter', 'Mercury'], 'Neptune', 'The Romans equated Poseidon with Neptune, lending his name to the eighth planet.', 1, 'myth_roman_counterpart'),
('mythology', 'Which three-headed hound guards the gates of the Greek Underworld?', ARRAY['Cerberus', 'Fenrir', 'Orthrus', 'Chimera'], 'Cerberus', 'Capturing Cerberus alive without weapons was the twelfth and final Labor of Heracles.', 1, 'myth_underworld_afterlife'),
('mythology', 'Which winged horse sprang from the blood of Medusa in Greek mythology?', ARRAY['Pegasus', 'Sleipnir', 'Chiron', 'Bucephalus'], 'Pegasus', 'Bellerophon rode Pegasus to defeat the fire-breathing Chimera.', 1, 'myth_monsters_beasts'),
('mythology', 'In Greek myth, which hero spent ten years trying to sail home to Ithaca after the Trojan War?', ARRAY['Odysseus', 'Achilles', 'Jason', 'Perseus'], 'Odysseus', 'Homer''s Odyssey recounts Odysseus''s encounters with the Cyclops, Circe, and the Sirens.', 1, 'myth_heroes_quests'),
('mythology', 'Which English weekday is named after the Norse god of thunder?', ARRAY['Thursday', 'Wednesday', 'Friday', 'Tuesday'], 'Thursday', 'Thursday derives from Old English Þūnresdæg — "Thor''s Day".', 1, 'myth_etymology_echoes'),

-- ── WORLD MYTHOLOGY TIER 2 (10 items) ───────────────────────────────────────
('mythology', 'In Yoruba mythology, which Orisha of thunder and lightning wields a double-headed axe called the Oshe?', ARRAY['Sango', 'Ogun', 'Obatala', 'Orunmila'], 'Sango', 'Sango (Shango), legendary fourth Alaafin of Oyo, commands thunder, fire, and swift justice.', 2, 'myth_african_folklore'),
('mythology', 'Which colossal ash tree connects all Nine Realms of Norse cosmology?', ARRAY['Yggdrasil', 'Bifröst', 'Valhalla', 'Muspelheim'], 'Yggdrasil', 'Yggdrasil''s roots reach Asgard, Jotunheim, and Helheim, while the dragon Níðhöggr gnaws below.', 2, 'myth_norse_cosmos'),
('mythology', 'In Greek mythology, who was the ferryman paid a coin to carry dead souls across the River Styx?', ARRAY['Charon', 'Thanatos', 'Minos', 'Hypnos'], 'Charon', 'Ancient Greeks placed an obol coin under the deceased''s tongue as Charon''s fare.', 2, 'myth_underworld_afterlife'),
('mythology', 'Which Greek goddess of wisdom sprang fully armored from Zeus''s forehead?', ARRAY['Athena', 'Artemis', 'Hera', 'Demeter'], 'Athena', 'Athena''s sacred symbols include the owl, the olive tree, and the Aegis shield.', 2, 'myth_parentage_lineage'),
('mythology', 'Which Hindu deity with an elephant head is revered as the remover of obstacles?', ARRAY['Ganesha', 'Hanuman', 'Shiva', 'Vishnu'], 'Ganesha', 'Son of Shiva and Parvati, Ganesha is invoked at the start of new ventures and journeys.', 2, 'myth_world_pantheons'),
('mythology', 'In Greek myth, what was the single vulnerable spot on the body of the hero Achilles?', ARRAY['His heel', 'His left shoulder', 'His throat', 'His wrist'], 'His heel', 'His mother Thetis held him by the heel while dipping him into the River Styx, inspiring "Achilles'' heel".', 2, 'myth_heroes_quests'),
('mythology', 'What is the Roman name for the Greek goddess of love and beauty, Aphrodite?', ARRAY['Venus', 'Juno', 'Minerva', 'Diana'], 'Venus', 'Venus became the Roman goddess of love, fertility, and the namesake of the second planet.', 2, 'myth_roman_counterpart'),
('mythology', 'Who is the golden-feathered Egyptian falcon god of kingship whose eye became a protective amulet?', ARRAY['Horus', 'Thoth', 'Osiris', 'Set'], 'Horus', 'The Eye of Horus (Wadjet) symbolized royal protection, healing, and restoration.', 2, 'myth_egyptian_pantheon'),
('mythology', 'Which Norse trickster god is the father of Fenrir the wolf, Jörmungandr, and Hel?', ARRAY['Loki', 'Odin', 'Baldr', 'Heimdall'], 'Loki', 'Loki''s three monstrous children with the giantess Angrboða play decisive roles at Ragnarök.', 2, 'myth_parentage_lineage'),
('mythology', 'Which English word for a terrifying, sudden fear derives from the Greek woodland god Pan?', ARRAY['Panic', 'Phobia', 'Pandemic', 'Paranoia'], 'Panic', 'Greeks believed Pan''s sudden shout in lonely hills caused herds and armies to flee in "panikon" terror.', 2, 'myth_etymology_echoes'),

-- ── WORLD MYTHOLOGY TIER 3 (10 items) ───────────────────────────────────────
('mythology', 'In Igbo mythology, who is the thunder-and-lightning deity of justice whose wrath strikes oath-breakers?', ARRAY['Amadioha', 'Ani', 'Ikenga', 'Chukwu'], 'Amadioha', 'Amadioha (Kamalu) represents collective will and swift justice through thunderbolts and white rams.', 3, 'myth_african_folklore'),
('mythology', 'In Egyptian afterlife judgment, a deceased person''s heart was weighed on a scale against whose feather of truth?', ARRAY['Ma''at', 'Isis', 'Nephthys', 'Hathor'], 'Ma''at', 'If the heart was heavier than Ma''at''s ostrich feather, the demoness Ammit devoured it.', 3, 'myth_underworld_afterlife'),
('mythology', 'Which Japanese Shinto sun goddess retreated into a heavenly cave, plunging the world into darkness?', ARRAY['Amaterasu', 'Izanami', 'Inari', 'Tsukuyomi'], 'Amaterasu', 'The gods lured Amaterasu out of Ama-no-Iwato using a sacred mirror and Ame-no-Uzume''s dance.', 3, 'myth_world_pantheons'),
('mythology', 'What is the name of the fiery, feathered serpent god of wind and learning in Aztec mythology?', ARRAY['Quetzalcoatl', 'Tezcatlipoca', 'Huitzilopochtli', 'Tlaloc'], 'Quetzalcoatl', 'Quetzalcoatl (Kukulkan to the Maya) brought maize, arts, and calendars to humanity.', 3, 'myth_world_pantheons'),
('mythology', 'Which two ravens fly across the Nine Realms each day to bring news to Odin?', ARRAY['Huginn and Muninn', 'Geri and Freki', 'Sköll and Hati', 'Tanngrisnir and Tanngnjóstr'], 'Huginn and Muninn', 'Huginn means "Thought" and Muninn means "Memory" — Odin fears losing Muninn even more than Huginn.', 3, 'myth_norse_cosmos'),
('mythology', 'In Yoruba tradition, which Orisha is the divine guardian of crossroads, messengers, and choices?', ARRAY['Eshu', 'Oshun', 'Oya', 'Yemoja'], 'Eshu', 'Eshu (Elegba) sits at every threshold and delivers prayers between mortals and the heavens.', 3, 'myth_african_folklore'),
('mythology', 'Which ship carried Jason and his fifty Greek heroes on their quest for the Golden Fleece?', ARRAY['The Argo', 'The Trireme', 'The Naglfar', 'The Skidbladnir'], 'The Argo', 'Built with Athena''s guidance, the Argo featured a prophetic oak beam from Dodona in its prow.', 3, 'myth_heroes_quests'),
('mythology', 'What magical spear, crafted by dwarves and guaranteed never to miss its mark, belongs to Odin?', ARRAY['Gungnir', 'Gram', 'Hofund', 'Laevateinn'], 'Gungnir', 'Odin casts Gungnir over armies to dedicate the fallen to himself and spark the first war.', 3, 'myth_symbols_weapons'),
('mythology', 'Which giant Norse wolf breaks free from the magic ribbon Gleipnir to swallow Odin at Ragnarök?', ARRAY['Fenrir', 'Jörmungandr', 'Garmr', 'Níðhöggr'], 'Fenrir', 'Tyr sacrificed his right hand inside Fenrir''s jaws so the gods could bind the wolf.', 3, 'myth_monsters_beasts'),
('mythology', 'The English word "tantalize" comes from King Tantalus, whose underworld punishment was what?', ARRAY['Standing in receding water beneath unreachable fruit', 'Rolling a boulder uphill forever', 'Having his liver eaten daily by an eagle', 'Carrying water in a leaking sieve'], 'Standing in receding water beneath unreachable fruit', 'For his hubris against the Olympians, Tantalus endured eternal hunger and thirst just inches from relief.', 3, 'myth_etymology_echoes'),

-- ── WORLD MYTHOLOGY TIER 4 (10 items) ───────────────────────────────────────
('mythology', 'Which Norse watchdog of the Bifröst rainbow bridge will blow the Gjallarhorn to announce Ragnarök?', ARRAY['Heimdall', 'Tyr', 'Bragi', 'Vidar'], 'Heimdall', 'Heimdall can hear grass grow on earth and wool grow on sheep across a hundred leagues.', 4, 'myth_norse_cosmos'),
('mythology', 'In Greek mythology, which river of the Underworld caused souls who drank from it to forget their past lives?', ARRAY['Lethe', 'Acheron', 'Phlegethon', 'Cocytus'], 'Lethe', 'Lethe ("oblivion") also gives English the word "lethargy" — a sleepy forgetfulness.', 4, 'myth_underworld_afterlife'),
('mythology', 'Who is the Egyptian ibis-headed god of writing, magic, astronomy, and divine record-keeping?', ARRAY['Thoth', 'Ptah', 'Khonsu', 'Khepri'], 'Thoth', 'Thoth recorded the verdict of the weighing of the heart and invented hieroglyphics in Egyptian lore.', 4, 'myth_egyptian_pantheon'),
('mythology', 'Which Celtic Irish hero earned the name "Hound of Culann" after slaying a giant guard dog as a boy?', ARRAY['Cú Chulainn', 'Fionn mac Cumhaill', 'Lugh', 'Nuada'], 'Cú Chulainn', 'Born Sétanta, he offered to guard Culann''s home himself until a replacement pup grew, earning his famed title.', 4, 'myth_heroes_quests'),
('mythology', 'In Yoruba cosmogony, which Orisha was entrusted with molding human bodies from clay?', ARRAY['Obatala', 'Ogun', 'Orunmila', 'Osanyin'], 'Obatala', 'Wearing pure white, Obatala (Orishanla) is the sculptor of humanity and patron of wisdom and peace.', 4, 'myth_african_folklore'),
('mythology', 'Which Titan was condemned by Zeus to hold up the celestial heavens on his shoulders?', ARRAY['Atlas', 'Prometheus', 'Epimetheus', 'Hyperion'], 'Atlas', 'Atlas holds up the sky (not the Earth!) and gave his name to the Atlantic Ocean and map atlases.', 4, 'myth_olympian_domain'),
('mythology', 'What mythical ship of Norse Ragnarök is constructed entirely from the fingernails and toenails of the dead?', ARRAY['Naglfar', 'Skíðblaðnir', 'Hringhorni', 'Ellida'], 'Naglfar', 'Old Norse folklore urged trimming the nails of the deceased so Naglfar would take longer to finish.', 4, 'myth_norse_cosmos'),
('mythology', 'Which Hindu monkey-faced devotee leaped across the ocean to Lanka to rescue Sita in the Ramayana?', ARRAY['Hanuman', 'Garuda', 'Indra', 'Kartikeya'], 'Hanuman', 'Son of wind god Vayu, Hanuman even carried an entire Himalayan mountain of healing herbs to save Lakshmana.', 4, 'myth_world_pantheons'),
('mythology', 'What is the name of the swift eight-legged steed ridden by Odin across land, sea, and sky?', ARRAY['Sleipnir', 'Guldfaxe', 'Skinfaxi', 'Svadilfari'], 'Sleipnir', 'Sleipnir can gallop across land, sea, and air, and even carry riders down to Helheim.', 4, 'myth_monsters_beasts'),
('mythology', 'Which Roman god of beginnings, doors, and transitions is depicted with two faces looking forward and back?', ARRAY['Janus', 'Saturn', 'Vulcan', 'Quirinus'], 'Janus', 'Janus has no direct Greek equivalent and gave his name to January, the threshold of the new year.', 4, 'myth_roman_counterpart'),

-- ── WORLD MYTHOLOGY TIER 5 (10 items) ───────────────────────────────────────
('mythology', 'In Sumerian and Babylonian mythology, who is the fierce queen of the underworld Kur and elder sister of Inanna?', ARRAY['Ereshkigal', 'Tiamat', 'Ishtar', 'Ninhursag'], 'Ereshkigal', 'When Inanna descended through seven gates to visit Ereshkigal, she had to surrender a garment at each gate.', 5, 'myth_underworld_afterlife'),
('mythology', 'Which Norse god avenges Odin at Ragnarök by ripping Fenrir''s jaws apart with a shoe made of leather scraps?', ARRAY['Víðarr', 'Váli', 'Ullr', 'Forseti'], 'Víðarr', 'Silent god Víðarr survives Ragnarök alongside his half-brother Váli and Thor''s sons Móði and Magni.', 5, 'myth_norse_cosmos'),
('mythology', 'In the Zulu creation myth, from what did the primordial creator Unkulunkulu emerge?', ARRAY['A bed of reeds (Uhlanga)', 'A cosmic golden egg', 'The foam of the Indian Ocean', 'A sacred baobab tree'], 'A bed of reeds (Uhlanga)', 'Unkulunkulu ("The Great-Great One") broke forth from the primeval reed bed Uhlanga and brought humanity with him.', 5, 'myth_african_folklore'),
('mythology', 'In the Mayan Popol Vuh, what is the feared subterranean realm ruled by the Lords of Death, One Death and Seven Death?', ARRAY['Xibalba', 'Mictlan', 'Duat', 'Naraka'], 'Xibalba', 'The Hero Twins Hunahpu and Xbalanque outwitted the Lords of Xibalba in a deadly sacred ballgame.', 5, 'myth_underworld_afterlife'),
('mythology', 'Which Primordial Greek deity — mother of Thanatos, Hypnos, and Nemesis — was feared even by Zeus himself?', ARRAY['Nyx', 'Gaia', 'Erebus', 'Hemera'], 'Nyx', 'In the Iliad, Zeus abruptly halts his chase of Hypnos when Sleep takes refuge with his mother Nyx (Night).', 5, 'myth_parentage_lineage'),
('mythology', 'Which weapon of the Irish god Lugh was a blazing spear that had to be kept submerged in a cauldron of poppy water to stop it burning cities?', ARRAY['Lúin of Celtchar (Spear of Lugh)', 'Fragarach', 'Caladbolg', 'Gáe Bulg'], 'Lúin of Celtchar (Spear of Lugh)', 'One of the Four Treasures of the Tuatha Dé Danann, the spear thirsted for battle on its own.', 5, 'myth_symbols_weapons'),
('mythology', 'In Egyptian theology of Heliopolis, which primordial mound rose first from the watery chaos of Nun?', ARRAY['Benben', 'Duat', 'Aaru', 'Khem'], 'Benben', 'The Benben stone inspired the pyramidion capstone atop Egyptian pyramids and obelisks.', 5, 'myth_egyptian_pantheon'),
('mythology', 'What are the exact six impossible ingredients used by Norse dwarves to forge the ribbon Gleipnir that bound Fenrir?', ARRAY['Cat''s footsteps, woman''s beard, mountain roots, bear''s sinews, fish''s breath, bird''s spittle', 'Dragon scales, starlight, shadow thread, thunder, ice, and iron', 'Odin''s hair, gold dust, wolf fangs, mist, sea foam, and oak bark', 'Spider silk, giant bone, frost, raven feathers, copper, and dew'], 'Cat''s footsteps, woman''s beard, mountain roots, bear''s sinews, fish''s breath, bird''s spittle', 'The Prose Edda jokes that these six things no longer exist today because the dwarves used them all up!', 5, 'myth_symbols_weapons'),
('mythology', 'In Greek myth, who were the two primordial monsters known as the "Mother of All Monsters" and her serpentine consort?', ARRAY['Echidna and Typhon', 'Gorgon and Ladon', 'Scylla and Ceto', 'Medusa and Orthrus'], 'Echidna and Typhon', 'Together Echidna and Typhon spawned Cerberus, the Lernaean Hydra, the Chimera, and the Nemean Lion.', 5, 'myth_parentage_lineage'),
('mythology', 'The modern word "cereal" derives from which Roman goddess of agriculture and grain harvests?', ARRAY['Ceres', 'Flora', 'Pomona', 'Vesta'], 'Ceres', 'Ceres (Roman counterpart of Greek Demeter) also names the largest dwarf planet in the asteroid belt.', 5, 'myth_etymology_echoes'),

-- ── HUMAN BODY & ANATOMY TIER 1 (10 items) ──────────────────────────────────
('anatomy', 'How many bones are in the typical adult human skeleton?', ARRAY['206', '186', '256', '300'], '206', 'Babies are born with ~270 bones, many of which fuse during growth to reach 206 in adulthood.', 1, 'anat_body_numbers'),
('anatomy', 'What is the longest and strongest bone in the human body?', ARRAY['Femur', 'Tibia', 'Humerus', 'Pelvis'], 'Femur', 'The thigh bone (femur) supports body weight and accounts for roughly a quarter of a person''s height.', 1, 'anat_skeletal_bones'),
('anatomy', 'How many chambers make up the human heart?', ARRAY['4', '2', '3', '6'], '4', 'Two upper receiving atria (left & right) and two lower pumping ventricles (left & right).', 1, 'anat_cardiovascular'),
('anatomy', 'Which organ is the largest internal organ and plays a central role in detoxifying blood and making bile?', ARRAY['Liver', 'Stomach', 'Kidney', 'Spleen'], 'Liver', 'Weighing ~1.5 kg, the liver performs over 500 metabolic, storage, and detoxification functions.', 1, 'anat_respiratory_digestive'),
('anatomy', 'What is the largest organ of the human body overall by surface area and mass?', ARRAY['Skin', 'Liver', 'Lungs', 'Small intestine'], 'Skin', 'The integumentary system (skin) covers ~1.8–2.0 m² in adults and forms our frontline immune barrier.', 1, 'anat_regions_planes'),
('anatomy', 'Which gas do human lungs absorb from inhaled air into the bloodstream?', ARRAY['Oxygen (O₂)', 'Nitrogen (N₂)', 'Carbon dioxide (CO₂)', 'Argon (Ar)'], 'Oxygen (O₂)', 'Alveoli diffuse O₂ into hemoglobin while expelling metabolic waste CO₂.', 1, 'anat_respiratory_digestive'),
('anatomy', 'Which dome-shaped muscle beneath the lungs contracts and flattens to pull air in during inhalation?', ARRAY['Diaphragm', 'Deltoid', 'Pectoralis major', 'Rectus abdominis'], 'Diaphragm', 'When the diaphragm contracts downward, thoracic volume expands and pressure drops, drawing air in.', 1, 'anat_muscles_movement'),
('anatomy', 'Which blood cells carry oxygen throughout the body using the iron-rich protein hemoglobin?', ARRAY['Red blood cells (erythrocytes)', 'White blood cells (leukocytes)', 'Platelets (thrombocytes)', 'Plasma cells'], 'Red blood cells (erythrocytes)', 'Mature human red blood cells lack a nucleus to maximize space for hemoglobin.', 1, 'anat_blood_immunity'),
('anatomy', 'What does the medical root "cardio-" refer to?', ARRAY['Heart', 'Brain', 'Lung', 'Kidney'], 'Heart', 'From Greek "kardia", seen in cardiology, electrocardiogram (ECG), and myocardium.', 1, 'anat_medical_roots'),
('anatomy', 'Which colored ring of muscle in the eye expands and contracts to regulate how much light enters the pupil?', ARRAY['Iris', 'Cornea', 'Retina', 'Sclera'], 'Iris', 'Smooth muscle fibers in the iris adjust pupil diameter in bright or dim light.', 1, 'anat_sensory_organs'),

-- ── HUMAN BODY & ANATOMY TIER 2 (10 items) ──────────────────────────────────
('anatomy', 'Which universal red blood cell donor type lacks A, B, and Rh surface antigens?', ARRAY['O negative (O−)', 'AB positive (AB+)', 'O positive (O+)', 'A negative (A−)'], 'O negative (O−)', 'Without A, B, or Rh(D) antigens, O− red cells trigger no ABO/Rh antibody reaction in emergencies.', 2, 'anat_blood_immunity'),
('anatomy', 'Which hormone secreted by beta cells of the pancreas lowers blood glucose levels after a meal?', ARRAY['Insulin', 'Glucagon', 'Adrenaline', 'Melatonin'], 'Insulin', 'Insulin signals muscle, liver, and fat cells to absorb glucose from the bloodstream.', 2, 'anat_endocrine_hormones'),
('anatomy', 'Which region at the back of the brain coordinates balance, posture, and fine motor precision?', ARRAY['Cerebellum', 'Hippocampus', 'Medulla oblongata', 'Hypothalamus'], 'Cerebellum', 'Latin for "little brain", the cerebellum holds over half of all neurons in the entire brain.', 2, 'anat_nervous_brain'),
('anatomy', 'What is the medical name for the kneecap?', ARRAY['Patella', 'Clavicle', 'Scapula', 'Fibula'], 'Patella', 'The patella is the largest sesamoid bone, embedded within the quadriceps tendon to boost knee leverage.', 2, 'anat_skeletal_bones'),
('anatomy', 'Which blood vessels ALWAYS carry blood AWAY from the heart (regardless of oxygen content)?', ARRAY['Arteries', 'Veins', 'Venules', 'Lymphatics'], 'Arteries', 'Arteries carry blood away (A = Away); the pulmonary artery is the famous exception carrying deoxygenated blood.', 2, 'anat_cardiovascular'),
('anatomy', 'What does the medical prefix "hepato-" refer to?', ARRAY['Liver', 'Blood', 'Bone', 'Stomach'], 'Liver', 'From Greek "hepar", used in hepatitis (liver inflammation) and hepatocyte (liver cell).', 2, 'anat_medical_roots'),
('anatomy', 'Where in the human body are the three tiniest bones — the malleus, incus, and stapes — located?', ARRAY['Middle ear', 'Fingertips', 'Nose bridge', 'Spine'], 'Middle ear', 'The auditory ossicles amplify eardrum vibrations into the fluid-filled cochlea of the inner ear.', 2, 'anat_sensory_organs'),
('anatomy', 'Which anatomical direction term means "toward the front (belly side) of the body"?', ARRAY['Anterior (ventral)', 'Posterior (dorsal)', 'Inferior (caudal)', 'Lateral'], 'Anterior (ventral)', 'The sternum is anterior to the heart; the spine is posterior.', 2, 'anat_regions_planes'),
('anatomy', 'How many pairs of ribs do most humans have?', ARRAY['12 pairs (24 ribs)', '10 pairs (20 ribs)', '14 pairs (28 ribs)', '8 pairs (16 ribs)'], '12 pairs (24 ribs)', '7 true pairs, 3 false pairs, and 2 floating pairs protect the heart and lungs.', 2, 'anat_body_numbers'),
('anatomy', 'Which flap of cartilage closes over the trachea when swallowing so food goes down the esophagus instead?', ARRAY['Epiglottis', 'Uvula', 'Glottis', 'Pharynx'], 'Epiglottis', 'The leaf-shaped epiglottis folds back reflexively during every swallow to prevent aspiration.', 2, 'anat_respiratory_digestive'),

-- ── HUMAN BODY & ANATOMY TIER 3 (10 items) ──────────────────────────────────
('anatomy', 'Which chamber of the heart has the thickest muscular wall because it pumps blood to the entire body?', ARRAY['Left ventricle', 'Right ventricle', 'Left atrium', 'Right atrium'], 'Left ventricle', 'The left ventricle''s myocardium is ~3× thicker than the right ventricle''s to generate systemic arterial pressure.', 3, 'anat_cardiovascular'),
('anatomy', 'Which anatomical plane divides the body vertically into left and right halves?', ARRAY['Sagittal plane', 'Coronal (frontal) plane', 'Transverse (axial) plane', 'Oblique plane'], 'Sagittal plane', 'A midsagittal (median) plane bisects the body into symmetrical left and right sides.', 3, 'anat_regions_planes'),
('anatomy', 'What is the natural pacemaker cluster in the right atrium that initiates every normal heartbeat?', ARRAY['Sinoatrial (SA) node', 'Atrioventricular (AV) node', 'Purkinje fibers', 'Bundle of His'], 'Sinoatrial (SA) node', 'The SA node fires spontaneously at ~60–100 bpm, setting normal sinus rhythm.', 3, 'anat_cardiovascular'),
('anatomy', 'Which brain structure is essential for consolidating short-term experiences into long-term episodic memories?', ARRAY['Hippocampus', 'Amygdala', 'Cerebellum', 'Pons'], 'Hippocampus', 'Named for its seahorse shape, bilateral hippocampal damage prevents forming new declarative memories.', 3, 'anat_nervous_brain'),
('anatomy', 'Which hormone secreted by the pineal gland rises in darkness to regulate circadian sleep-wake cycles?', ARRAY['Melatonin', 'Cortisol', 'Oxytocin', 'Thyroxine (T4)'], 'Melatonin', 'Blue light suppresses pineal melatonin release via the retina–suprachiasmatic nucleus pathway.', 3, 'anat_endocrine_hormones'),
('anatomy', 'Which photoreceptor cells in the retina excel at low-light night vision and motion detection rather than color?', ARRAY['Rods', 'Cones', 'Bipolar cells', 'Ganglion cells'], 'Rods', 'Humans have ~120 million rods (scotopic vision) vs ~6 million cones (color & high acuity in the fovea).', 3, 'anat_sensory_organs'),
('anatomy', 'What is the longest nerve in the human body, running from the lower spine down the back of each leg?', ARRAY['Sciatic nerve', 'Vagus nerve', 'Phrenic nerve', 'Median nerve'], 'Sciatic nerve', 'Formed from spinal roots L4–S3, irritation of the sciatic nerve produces radiating leg pain (sciatica).', 3, 'anat_nervous_brain'),
('anatomy', 'What does the medical suffix "-ectomy" indicate in surgical terms like appendectomy?', ARRAY['Surgical removal of a structure', 'Inflammation of a tissue', 'Visual examination with a scope', 'Surgical repair or molding'], 'Surgical removal of a structure', '"-ectomy" = cut out; "-otomy" = cut into; "-ostomy" = create a permanent opening.', 3, 'anat_medical_roots'),
('anatomy', 'What is the functional microscopic filtering unit of the kidney (around 1 million per kidney)?', ARRAY['Nephron', 'Alveolus', 'Hepatocyte', 'Sarcomere'], 'Nephron', 'Each nephron filters plasma in the glomerulus and fine-tunes water and electrolytes along its tubules.', 3, 'anat_respiratory_digestive'),
('anatomy', 'Which muscle group on the anterior thigh is the primary extensor of the knee joint?', ARRAY['Quadriceps femoris', 'Hamstrings', 'Gastrocnemius', 'Gluteus maximus'], 'Quadriceps femoris', 'Rectus femoris and the three vastus muscles converge on the patellar tendon to straighten the knee.', 3, 'anat_muscles_movement'),

-- ── HUMAN BODY & ANATOMY TIER 4 (10 items) ──────────────────────────────────
('anatomy', 'Which heart valve separates the left atrium from the left ventricle?', ARRAY['Mitral (bicuspid) valve', 'Tricuspid valve', 'Aortic semilunar valve', 'Pulmonary valve'], 'Mitral (bicuspid) valve', 'Remember "Try before you Buy": Tricuspid on the right, Bicuspid (mitral) on the left.', 4, 'anat_cardiovascular'),
('anatomy', 'How many pairs of cranial nerves emerge directly from the brain and brainstem?', ARRAY['12 pairs', '10 pairs', '14 pairs', '31 pairs'], '12 pairs', '12 cranial nerve pairs (CN I Olfactory through CN XII Hypoglossal) vs 31 spinal nerve pairs.', 4, 'anat_body_numbers'),
('anatomy', 'Which major cranial nerve (CN X) supplies most parasympathetic "rest-and-digest" signals to the heart and gut?', ARRAY['Vagus nerve', 'Trigeminal nerve', 'Facial nerve', 'Accessory nerve'], 'Vagus nerve', 'Latin for "wandering", the vagus nerve travels from the brainstem down through the thorax and abdomen.', 4, 'anat_nervous_brain'),
('anatomy', 'Which bone in the human neck is unique because it does NOT articulate directly with any other bone?', ARRAY['Hyoid bone', 'Atlas (C1)', 'Vomer', 'Coccyx'], 'Hyoid bone', 'Suspended by muscles and ligaments above the larynx, the U-shaped hyoid anchors the tongue.', 4, 'anat_skeletal_bones'),
('anatomy', 'Which hormone produced by the posterior pituitary increases water reabsorption in kidney collecting ducts?', ARRAY['Antidiuretic hormone (ADH / vasopressin)', 'Aldosterone', 'Parathyroid hormone (PTH)', 'Calcitonin'], 'Antidiuretic hormone (ADH / vasopressin)', 'ADH inserts aquaporin-2 water channels into collecting ducts to concentrate urine when dehydrated.', 4, 'anat_endocrine_hormones'),
('anatomy', 'In an ECG (electrocardiogram), what electrical event does the QRS complex represent?', ARRAY['Ventricular depolarization (contraction trigger)', 'Atrial depolarization', 'Ventricular repolarization', 'AV nodal delay'], 'Ventricular depolarization (contraction trigger)', 'P wave = atrial depolarization; QRS = ventricular depolarization; T wave = ventricular repolarization.', 4, 'anat_cardiovascular'),
('anatomy', 'Which speech area in the left inferior frontal lobe causes hesitant, effortful speech when damaged (while comprehension stays mostly intact)?', ARRAY['Broca''s area', 'Wernicke''s area', 'Primary visual cortex', 'Angular gyrus'], 'Broca''s area', 'Broca''s = expressive ("broken") speech production; Wernicke''s = fluent but nonsensical comprehension.', 4, 'anat_conditions_reflexes'),
('anatomy', 'Which four muscles form the shoulder''s Rotator Cuff (mnemonic SITS)?', ARRAY['Supraspinatus, Infraspinatus, Teres minor, Subscapularis', 'Sartorius, Iliacus, Trapezius, Soleus', 'Sternocleidomastoid, Intercostals, Triceps, Serratus', 'Supraspinatus, Infraspinatus, Teres major, Deltoid'], 'Supraspinatus, Infraspinatus, Teres minor, Subscapularis', 'The SITS tendons wrap around the humeral head to stabilize the shallow glenohumeral shoulder joint.', 4, 'anat_muscles_movement'),
('anatomy', 'Which normal arterial blood pH range is tightly defended by lungs and kidneys?', ARRAY['7.35 – 7.45', '6.80 – 7.00', '7.00 – 7.15', '7.65 – 7.85'], '7.35 – 7.45', 'Below 7.35 is acidemia; above 7.45 is alkalemia — tightly buffered by bicarbonate, respiration, and renal excretion.', 4, 'anat_body_numbers'),
('anatomy', 'What fluid-filled spiral structure in the inner ear converts mechanical sound waves into auditory nerve impulses?', ARRAY['Cochlea', 'Semicircular canals', 'Eustachian tube', 'Tympanic membrane'], 'Cochlea', 'Hair cells along the cochlea''s basilar membrane map high pitches near the base and low pitches near the apex.', 4, 'anat_sensory_organs'),

-- ── HUMAN BODY & ANATOMY TIER 5 (10 items) ──────────────────────────────────
('anatomy', 'In the patellar (knee-jerk) reflex, what makes it a monosynaptic stretch reflex?', ARRAY['A single synapse connects the sensory Ia afferent directly to the alpha motor neuron in the spinal cord', 'It routes through the cerebellum before firing', 'It requires two interneurons in the brainstem', 'It only involves smooth muscle fibers'], 'A single synapse connects the sensory Ia afferent directly to the alpha motor neuron in the spinal cord', 'Bypassing interneurons gives the stretch reflex ultra-fast millisecond latency (~30 ms).', 5, 'anat_conditions_reflexes'),
('anatomy', 'Which arterial ring at the base of the brain provides collateral blood-flow backup between the carotid and vertebrobasilar systems?', ARRAY['Circle of Willis', 'Foramen of Monro', 'Islets of Langerhans', 'Loop of Henle'], 'Circle of Willis', 'The Circle of Willis helps preserve cerebral perfusion if one feeder artery narrows or occludes.', 5, 'anat_cardiovascular'),
('anatomy', 'Which class of antibody (immunoglobulin) is the ONLY one that crosses the human placenta to give newborns passive immunity?', ARRAY['IgG', 'IgM', 'IgA', 'IgE'], 'IgG', 'IgG crosses via FcRn receptors; IgA protects via breast milk and mucosa; IgM is the first acute responder.', 5, 'anat_blood_immunity'),
('anatomy', 'What is the exact vertebral count breakdown from neck down to tailbone in a typical human spine?', ARRAY['7 cervical, 12 thoracic, 5 lumbar, 5 fused sacral, 4 fused coccygeal', '5 cervical, 12 thoracic, 7 lumbar, 5 sacral, 3 coccygeal', '7 cervical, 10 thoracic, 7 lumbar, 5 sacral, 4 coccygeal', '8 cervical, 12 thoracic, 5 lumbar, 4 sacral, 4 coccygeal'], '7 cervical, 12 thoracic, 5 lumbar, 5 fused sacral, 4 fused coccygeal', 'Classic mealtime mnemonic: breakfast at 7 (C), lunch at 12 (T), dinner at 5 (L)!', 5, 'anat_body_numbers'),
('anatomy', 'Which specialized neuroglial cells produce the insulating myelin sheath around axons in the CENTRAL nervous system?', ARRAY['Oligodendrocytes', 'Schwann cells', 'Astrocytes', 'Microglia'], 'Oligodendrocytes', 'Oligodendrocytes myelinate multiple CNS axons; Schwann cells myelinate individual axons in the peripheral nervous system.', 5, 'anat_nervous_brain'),
('anatomy', 'Which nerve travels through the carpal tunnel of the wrist alongside nine flexor tendons and causes thumb-side numbness when compressed?', ARRAY['Median nerve', 'Ulnar nerve', 'Radial nerve', 'Musculocutaneous nerve'], 'Median nerve', 'Carpal tunnel syndrome compresses the median nerve, affecting sensation in the thumb, index, middle, and half of the ring finger.', 5, 'anat_conditions_reflexes'),
('anatomy', 'In skeletal muscle contraction, which regulatory protein binds calcium ions ($Ca^{2+}$) to shift tropomyosin off actin binding sites?', ARRAY['Troponin (specifically Troponin C)', 'Myosin', 'Titin', 'Dystrophin'], 'Troponin (specifically Troponin C)', 'Calcium binding to Troponin C exposes actin''s active sites so myosin heads can form cross-bridges.', 5, 'anat_muscles_movement'),
('anatomy', 'Which type of alveolar lung cell secretes pulmonary surfactant to lower surface tension and keep alveoli from collapsing?', ARRAY['Type II pneumocytes', 'Type I pneumocytes', 'Alveolar macrophages', 'Goblet cells'], 'Type II pneumocytes', 'Type I cells perform gas exchange (95% of area), while cuboidal Type II cells secrete surfactant and regenerate epithelium.', 5, 'anat_respiratory_digestive'),
('anatomy', 'Which hormone from the adrenal cortex (zona glomerulosa) stimulates renal sodium reabsorption and potassium excretion?', ARRAY['Aldosterone', 'Cortisol', 'Epinephrine', 'Erythropoietin'], 'Aldosterone', 'Activated by the RAAS system (renin–angiotensin–aldosterone), aldosterone raises blood volume and arterial pressure.', 5, 'anat_endocrine_hormones'),
('anatomy', 'What does the clinical triad "bradycardia, hypertension, and irregular respirations" (Cushing''s triad) warn of?', ARRAY['Dangerously elevated intracranial pressure (ICP)', 'Acute hypoglycemia', 'Pulmonary embolism', 'Hyperthyroidism (thyroid storm)'], 'Dangerously elevated intracranial pressure (ICP)', 'Cushing''s triad reflects brainstem compression and is a critical neurosurgical emergency.', 5, 'anat_conditions_reflexes')
ON CONFLICT (prompt) DO UPDATE SET
    category = EXCLUDED.category,
    choices = EXCLUDED.choices,
    answer = EXCLUDED.answer,
    explanation = EXCLUDED.explanation,
    difficulty = EXCLUDED.difficulty,
    question_type = EXCLUDED.question_type;

NOTIFY pgrst, 'reload schema';
