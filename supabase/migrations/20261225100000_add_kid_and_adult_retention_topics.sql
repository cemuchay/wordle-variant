-- ============================================================================
-- 168_add_kid_and_adult_retention_topics.sql
-- Launches 13 Kid-Friendly & Adult-Friendly High-Retention WordUp Topics:
--   Kid-Friendly Suite (6):
--     1. space_cosmos       ("Space & Solar System")
--     2. dinosaurs          ("Dinosaurs")
--     3. shapes_time        ("Clocks & Shapes")
--     4. cartoons_animation ("Cartoons & Animation")
--     5. world_foods        ("World Foods & Treats")
--     6. superheroes        ("Superheroes & Comics")
--   Adult-Friendly High-Retention Suite (7):
--     7. movies             ("Movies & Cinema" — revived & upgraded)
--     8. music              ("Music & Hit Lyrics" — revived & upgraded)
--     9. naija_culture      ("Afrobeats & Naija")
--    10. car_brands         ("Car Badges & Auto")
--    11. business_finance   ("Money & Business")
--    12. psychology_mind    ("Psychology & Mind")
--    13. health_fitness     ("Health & Fitness")
--
--   1. Register / upgrade all 13 topics in `public.topics` with custom SVGs &
--      balanced procedural + handcrafted weave weights.
--   2. Seed 130 crisp tiered handcrafted showcase questions (10 per topic).
--   3. Seed `wordup_topic_telemetry` rows cleanly for all 13 topics.
-- ============================================================================

INSERT INTO public.topics (
   slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
   emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES
(
   'space_cosmos',
   'Space & Solar System',
   1.0,
   0.25,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🪐',
   'from-indigo-950/40 via-violet-900/25 to-slate-950/40',
   'shadow-[0_0_20px_rgba(99,102,241,0.22)]',
   'border-indigo-400/50 text-indigo-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5.5"/><path d="M2.5 15.5c2.2 2 7.5 1.2 12.2-1.7s6.9-6.6 4.8-8.6c-1.4-1.3-4.3-1.2-7.4.1"/></svg>',
   'Explore vibrant SVG planets, moon phases, star constellations, solar order, astronauts, and cosmic wonders.',
   true, false, false
),
(
   'dinosaurs',
   'Dinosaurs',
   1.0,
   0.25,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🦖',
   'from-lime-950/40 via-emerald-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(132,204,22,0.22)]',
   'border-lime-500/50 text-lime-400',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18c3 0 5-2 7-5l2-6c1-2 3-3 6-3h2v4h-3l-2 4 2 2-2 2v4h-3v-4h-3v4H8v-3c-2 1-3 1-5 1z"/></svg>',
   'Identify iconic dinosaur silhouettes, 2×2 fossil grids, carnivores vs. herbivores, prehistoric eras, and dino name meanings.',
   true, false, false
),
(
   'shapes_time',
   'Clocks & Shapes',
   1.0,
   0.15,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '⏰',
   'from-sky-950/40 via-amber-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(56,189,248,0.22)]',
   'border-sky-400/50 text-sky-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M5 3 2 6"/><path d="m22 6-3-3"/></svg>',
   'Kid-friendly visual brain play — read analog SVG clocks, spot 2D & 3D shapes, compass directions, and fun number patterns.',
   true, false, false
),
(
   'cartoons_animation',
   'Cartoons & Animation',
   1.0,
   0.35,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '✨',
   'from-pink-950/40 via-amber-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(236,72,153,0.22)]',
   'border-pink-400/50 text-pink-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/></svg>',
   'Disney, Pixar, Pokémon, SpongeBob, Tom & Jerry, Bluey, Avatar, Shrek, and Studio Ghibli emoji clues & characters.',
   true, false, false
),
(
   'world_foods',
   'World Foods & Treats',
   1.0,
   0.30,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🍛',
   'from-orange-950/40 via-amber-900/25 to-slate-950/40',
   'shadow-[0_0_20px_rgba(249,115,22,0.22)]',
   'border-orange-400/50 text-orange-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M7 11V7"/><path d="M12 11V5"/><path d="M17 11V7"/><path d="M5 20h14"/></svg>',
   'Match Jollof Rice, Suya, Sushi, Tacos, Croissants & global dishes to their roots, ingredients, fruits, and spices.',
   true, false, false
),
(
   'superheroes',
   'Superheroes & Comics',
   1.0,
   0.30,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🦸',
   'from-blue-950/40 via-rose-900/25 to-slate-950/40',
   'shadow-[0_0_20px_rgba(59,130,246,0.22)]',
   'border-blue-400/50 text-blue-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polygon points="12 7.5 13.4 10.6 16.8 11 14.2 13.2 14.9 16.5 12 14.8 9.1 16.5 9.8 13.2 7.2 11 10.6 10.6 12 7.5"/></svg>',
   'Crack minimalist hero emblems, secret identities, Wakanda & Gotham lore, arch-villains, and legendary powers.',
   true, false, false
),
(
   'movies',
   'Movies & Cinema',
   1.0,
   0.40,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🎬',
   'from-rose-950/40 via-red-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(244,63,94,0.20)]',
   'border-rose-500/50 text-rose-400',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16"/><path d="M17 4v16"/><path d="M2 8h5"/><path d="M2 16h5"/><path d="M17 8h5"/><path d="M17 16h5"/></svg>',
   'Blockbusters, emoji-plot clues, iconic quotes, Oscars, Hollywood & Nollywood directors, and cinema legends.',
   true, false, false
),
(
   'music',
   'Music & Hit Lyrics',
   1.0,
   0.40,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🎵',
   'from-cyan-950/40 via-blue-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(6,182,212,0.20)]',
   'border-cyan-500/50 text-cyan-400',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
   'Finish iconic lyrics, name global hitmakers, legendary albums, visual instruments, and music history.',
   true, false, false
),
(
   'naija_culture',
   'Afrobeats & Naija',
   1.0,
   0.40,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🇳🇬',
   'from-emerald-950/40 via-green-900/25 to-slate-950/40',
   'shadow-[0_0_20px_rgba(16,185,129,0.22)]',
   'border-emerald-500/50 text-emerald-400',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
   'Afrobeats anthems, Nollywood legends, Nigerian states & slogans, iconic slang, street food, and heritage.',
   true, false, false
),
(
   'car_brands',
   'Car Badges & Auto',
   1.0,
   0.25,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🏎️',
   'from-red-950/40 via-slate-900/30 to-slate-950/40',
   'shadow-[0_0_20px_rgba(239,68,68,0.20)]',
   'border-red-500/50 text-red-400',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.5V21"/><path d="M3.5 10.5 9.8 11.5"/><path d="M20.5 10.5 14.2 11.5"/></svg>',
   'Instant visual car emblem blitz, 2×2 badge grids, glowing dashboard warning lights, iconic models, and F1 trivia.',
   true, false, false
),
(
   'business_finance',
   'Money & Business',
   1.0,
   0.35,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '💰',
   'from-emerald-950/40 via-teal-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(16,185,129,0.22)]',
   'border-emerald-400/50 text-emerald-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>',
   'Smart personal finance, Rule of 72 & ROI math, stock tickers, famous founders, and practical real-world economics.',
   true, false, false
),
(
   'psychology_mind',
   'Psychology & Mind',
   1.0,
   0.35,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '🧠',
   'from-purple-950/40 via-fuchsia-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(168,85,247,0.22)]',
   'border-purple-400/50 text-purple-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2Z"/></svg>',
   'Decode cognitive biases, famous experiments, logical fallacies, memory & sleep science, and social behavior.',
   true, false, false
),
(
   'health_fitness',
   'Health & Fitness',
   1.0,
   0.35,
   '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
   '💪',
   'from-teal-950/40 via-emerald-900/20 to-slate-950/40',
   'shadow-[0_0_20px_rgba(20,184,166,0.22)]',
   'border-teal-400/50 text-teal-300',
   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
   'Everyday wellness — vitamins, nutrition macros, muscle & workout science, sleep recovery, and fitness myth-busters.',
   true, false, false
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

-- ── SEED 130 CRISP TIERED HANDCRAFTED SHOWCASE QUESTIONS (10 PER TOPIC) ──────
INSERT INTO public.wordup_handcrafted_questions
   (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- 1. SPACE & SOLAR SYSTEM (10)
('space_cosmos', 'Which planet is famous for its giant swirling storm called the Great Red Spot?', ARRAY['Jupiter', 'Mars', 'Saturn', 'Neptune'], 'Jupiter', 'Jupiter''s Great Red Spot is an anticyclone storm wider than Earth!', 1, 'space_missions_facts'),
('space_cosmos', 'What is the name of the famous bright star located almost directly above Earth''s North Pole?', ARRAY['Polaris (North Star)', 'Sirius', 'Betelgeuse', 'Vega'], 'Polaris (North Star)', 'Sailors have navigated north by Polaris for centuries.', 1, 'space_constellation'),
('space_cosmos', 'Which space agency launched the Apollo missions that landed astronauts on the Moon?', ARRAY['NASA', 'ESA', 'JAXA', 'ISRO'], 'NASA', 'NASA''s Apollo 11 landed Neil Armstrong and Buzz Aldrin on the Moon in July 1969.', 1, 'space_missions_facts'),
('space_cosmos', 'Which planet spins BACKWARDS (clockwise) compared to most other planets?', ARRAY['Venus', 'Earth', 'Mars', 'Jupiter'], 'Venus', 'On Venus, the Sun rises in the West and sets in the East!', 2, 'space_solar_order'),
('space_cosmos', 'What colorful ribbons of light dance near Earth''s polar skies when solar wind hits the atmosphere?', ARRAY['Aurora (Northern/Southern Lights)', 'Comet tails', 'Supernovas', 'Meteor showers'], 'Aurora (Northern/Southern Lights)', 'Charged solar particles collide with oxygen and nitrogen to paint glowing green and violet curtains!', 2, 'space_missions_facts'),
('space_cosmos', 'What are "shooting stars" actually made of?', ARRAY['Tiny space rocks burning up in Earth''s air', 'Distant stars falling down', 'Exploding moons', 'Passing satellites'], 'Tiny space rocks burning up in Earth''s air', 'Most meteors are only the size of a grain of sand moving at 40+ km/s!', 1, 'space_missions_facts'),
('space_cosmos', 'Which icy moon of Jupiter hides a vast subsurface saltwater ocean under its frozen crust?', ARRAY['Europa', 'Phobos', 'Titan', 'Deimos'], 'Europa', 'Europa is one of the top candidates for finding microbial life beyond Earth!', 3, 'space_missions_facts'),
('space_cosmos', 'What is the nearest MAJOR spiral galaxy to our Milky Way?', ARRAY['Andromeda Galaxy', 'Sombrero Galaxy', 'Whirlpool Galaxy', 'Cartwheel Galaxy'], 'Andromeda Galaxy', 'Andromeda sits 2.5 million light-years away and is visible to the naked eye on dark nights.', 3, 'space_missions_facts'),
('space_cosmos', 'Which 2023 Indian lunar mission became the first to softly land near the Moon''s South Pole?', ARRAY['Chandrayaan-3', 'Apollo 17', 'Artemis 1', 'Chang''e 3'], 'Chandrayaan-3', 'ISRO''s Chandrayaan-3 Vikram lander touched down cleanly near the lunar South Pole in August 2023!', 4, 'space_missions_facts'),
('space_cosmos', 'What ultra-dense spinning corpse of a massive star sweeps lighthouse-like radio beams across space?', ARRAY['Pulsar (Neutron Star)', 'White Dwarf', 'Red Giant', 'Nebula'], 'Pulsar (Neutron Star)', 'A single teaspoon of neutron star matter weighs billions of tons!', 5, 'space_missions_facts'),

-- 2. DINOSAURS (10)
('dinosaurs', 'Which dinosaur''s famous fossil skeleton in Chicago is nicknamed "Sue"?', ARRAY['Tyrannosaurus rex', 'Triceratops', 'Stegosaurus', 'Brachiosaurus'], 'Tyrannosaurus rex', 'Discovered by Sue Hendrickson in 1990, Sue is one of the largest and most complete T. rex skeletons ever found!', 1, 'dino_prehistoric_facts'),
('dinosaurs', 'Did humans and non-bird dinosaurs ever live at the same time?', ARRAY['No — separated by ~65 million years', 'Yes, in the Ice Age', 'Yes, in ancient Egypt', 'Only in Africa'], 'No — separated by ~65 million years', 'Non-avian dinosaurs vanished 66 million years ago; modern humans appeared ~300,000 years ago.', 1, 'dino_prehistoric_facts'),
('dinosaurs', 'What did long-necked sauropods like Brachiosaurus eat?', ARRAY['Plants and tree leaves (Herbivore)', 'Smaller dinosaurs', 'Ocean sharks', 'Insects only'], 'Plants and tree leaves (Herbivore)', 'Sauropods swallowed stones (gastroliths) to help grind up huge volumes of tough leaves!', 1, 'dino_diet_trait'),
('dinosaurs', 'What did the Velociraptor have on each hind foot to slash prey?', ARRAY['A curved sickle-shaped toe claw', 'Webbed swimming flippers', 'Steel spikes', 'Hooves'], 'A curved sickle-shaped toe claw', 'Raptors held their sickle claws off the ground while running to keep them razor-sharp.', 2, 'dino_diet_trait'),
('dinosaurs', 'Which famous armored dinosaur had a solid bone club at the end of its tail?', ARRAY['Ankylosaurus', 'Stegosaurus', 'Diplodocus', 'Allosaurus'], 'Ankylosaurus', 'Ankylosaurus even had armored eyelids to protect its eyes from predators!', 1, 'dino_diet_trait'),
('dinosaurs', 'Were giant flying reptiles like Pteranodon technically dinosaurs?', ARRAY['No — they were flying reptiles (Pterosaurs)', 'Yes — bird dinosaurs', 'Yes — winged mammals', 'They were giant bats'], 'No — they were flying reptiles (Pterosaurs)', 'Pterosaurs and marine Mosasaurs were close reptilian cousins living alongside dinosaurs.', 2, 'dino_prehistoric_facts'),
('dinosaurs', 'Which giant dinosaur had a towering crocodile-like snout and a massive sail on its back?', ARRAY['Spinosaurus', 'Triceratops', 'Iguanodon', 'Carnotaurus'], 'Spinosaurus', 'Spinosaurus fossils come from North Africa (Egypt & Morocco) and show aquatic tail adaptations!', 2, 'dino_diet_trait'),
('dinosaurs', 'What are fossilized dinosaur footprints called by paleontologists?', ARRAY['Trace fossils', 'Amber fossils', 'Crystal tracks', 'Shadow prints'], 'Trace fossils', 'Trace fossils (tracks, nests, and burrows) reveal how fast dinosaurs walked and whether they traveled in herds!', 3, 'dino_era_fossil'),
('dinosaurs', 'Which dinosaur''s fossils were the FIRST ever scientifically named in 1824?', ARRAY['Megalosaurus', 'Tyrannosaurus rex', 'Velociraptor', 'Stegosaurus'], 'Megalosaurus', 'William Buckland named Megalosaurus ("Great Lizard") in England 18 years before the word "dinosaur" existed!', 4, 'dino_era_fossil'),
('dinosaurs', 'Which tiny pigeon-sized dinosaur was once famed as one of the smallest dinosaurs ever found?', ARRAY['Compsognathus / Microraptor', 'Brachiosaurus', 'Argentinosaurus', 'Spinosaurus'], 'Compsognathus / Microraptor', 'Not all dinosaurs were giants — many nimble feathered theropods were smaller than a house cat!', 3, 'dino_prehistoric_facts'),

-- 3. CLOCKS & SHAPES (10)
('shapes_time', 'On an analog clock, which hand is the SHORTER hand?', ARRAY['The Hour hand', 'The Minute hand', 'The Second hand', 'The Alarm hand'], 'The Hour hand', 'The short hand points to the Hour; the long hand counts Minutes!', 1, 'play_read_clock'),
('shapes_time', 'How many equal sides does a Hexagon have?', ARRAY['6 sides', '5 sides', '7 sides', '8 sides'], '6 sides', 'Honeybees build hexagonal cells because 6-sided tiles fit together with zero gaps!', 1, 'play_name_shape'),
('shapes_time', 'If the minute hand points straight down to the 6, how many minutes past the hour is it?', ARRAY['30 minutes (half past)', '15 minutes', '6 minutes', '45 minutes'], '30 minutes (half past)', 'Each clock number counts 5 minutes: 6 × 5 = 30 minutes!', 1, 'play_read_clock'),
('shapes_time', 'Which 3D shape is shaped like a classic basketball or globe?', ARRAY['Sphere', 'Cube', 'Cylinder', 'Cone'], 'Sphere', 'A sphere is perfectly round in all three dimensions with zero flat edges or corners.', 1, 'play_name_shape'),
('shapes_time', 'What is the opposite compass direction of East?', ARRAY['West', 'North', 'South', 'North-West'], 'West', 'North ↔ South and East ↔ West are opposite compass pairs!', 1, 'play_compass_dir'),
('shapes_time', 'How many faces does a standard 6-sided gaming die (Cube) have?', ARRAY['6 square faces', '4 faces', '8 faces', '12 faces'], '6 square faces', 'A cube has 6 faces, 12 edges, and 8 corners (vertices).', 1, 'play_name_shape'),
('shapes_time', 'If it is 2:45 now, what time will it be 15 minutes later?', ARRAY['3:00', '2:60', '3:15', '2:30'], '3:00', '45 + 15 = 60 minutes, rolling cleanly over to 3:00!', 2, 'play_read_clock'),
('shapes_time', 'Which polygon has 10 straight sides?', ARRAY['Decagon', 'Octagon', 'Pentagon', 'Dodecagon'], 'Decagon', 'Just like a Decade has 10 years, a Decagon has 10 sides!', 2, 'play_name_shape'),
('shapes_time', 'How many degrees are in ONE complete full circle turn?', ARRAY['360°', '180°', '90°', '270°'], '360°', 'A quarter turn is 90°, a half-turn is 180°, and a full spin is 360°!', 2, 'play_brain_pattern'),
('shapes_time', 'What do we call two straight lines that stay the exact same distance apart and NEVER cross?', ARRAY['Parallel lines', 'Perpendicular lines', 'Diagonal lines', 'Curved arcs'], 'Parallel lines', 'Think of railway tracks — parallel lines run side by side forever without meeting!', 3, 'play_name_shape'),

-- 4. CARTOONS & ANIMATION (10)
('cartoons_animation', 'What kind of animal is SpongeBob''s best friend Patrick Star?', ARRAY['Starfish (Sea Star)', 'Crab', 'Octopus', 'Squirrel'], 'Starfish (Sea Star)', 'Patrick Star lives right under a rock next door to Squidward and SpongeBob!', 1, 'toon_character'),
('cartoons_animation', 'In "Frozen", what is the name of the cheerful snowman who dreams of summer?', ARRAY['Olaf', 'Sven', 'Kristoff', 'Hans'], 'Olaf', 'Elsa magically created Olaf, and Sven is Kristoff''s loyal reindeer!', 1, 'toon_character'),
('cartoons_animation', 'Which famous Disney princess loses a glass slipper at midnight?', ARRAY['Cinderella', 'Belle', 'Ariel', 'Jasmine'], 'Cinderella', 'Her Fairy Godmother''s spell wears off at the stroke of midnight!', 1, 'toon_character'),
('cartoons_animation', 'What color is Sonic the Hedgehog?', ARRAY['Blue', 'Red', 'Yellow', 'Green'], 'Blue', 'Sonic zooms at supersonic speed collecting golden rings to stop Dr. Eggman!', 1, 'toon_character'),
('cartoons_animation', 'In "Toy Story", what is the name of the boy who owns Woody and Buzz?', ARRAY['Andy', 'Sid', 'Riley', 'Miguel'], 'Andy', 'Woody even has "ANDY" written across the bottom of his cowboy boot!', 1, 'toon_character'),
('cartoons_animation', 'Which clever cartoon roadrunner always outsmarts Wile E. Coyote with "Beep Beep!"?', ARRAY['Road Runner', 'Tweety Bird', 'Woody Woodpecker', 'Daffy Duck'], 'Road Runner', 'Wile E. Coyote''s ACME gadgets almost always backfire hilariously!', 2, 'toon_sidekick_villain'),
('cartoons_animation', 'In "Shrek", what animal is Shrek''s nonstop-talking best friend?', ARRAY['Donkey', 'Dragon', 'Cat', 'Frog'], 'Donkey', 'Voiced by Eddie Murphy, Donkey even insists "In the morning, I''m making waffles!"', 1, 'toon_sidekick_villain'),
('cartoons_animation', 'In "How to Train Your Dragon", what is the name of Hiccup''s black Night Fury dragon?', ARRAY['Toothless', 'Smaug', 'Mushu', 'Spyro'], 'Toothless', 'Toothless has retractable teeth and flies thanks to the custom tail fin Hiccup built!', 2, 'toon_character'),
('cartoons_animation', 'In "Monsters, Inc.", what do monsters switch to collecting at the end because it is 10× more powerful than screams?', ARRAY['Kids'' laughter', 'Nightmares', 'Tears', 'Applause'], 'Kids'' laughter', 'Sulley and Mike Wazowski turn Monsters, Inc. into a comedy powerhouse!', 2, 'toon_studio_classic'),
('cartoons_animation', 'Which animated anime film by Makoto Shinkai follows two teens mysteriously swapping bodies across time?', ARRAY['Your Name (Kimi no Na wa)', 'Spirited Away', 'Akira', 'Princess Mononoke'], 'Your Name (Kimi no Na wa)', 'Released in 2016, "Your Name" became one of Japan''s highest-grossing animated films ever!', 4, 'toon_studio_classic'),

-- 5. WORLD FOODS & TREATS (10)
('world_foods', 'Which country is the home of Sushi, Ramen, and Tempura?', ARRAY['Japan', 'China', 'Thailand', 'South Korea'], 'Japan', 'Japanese cuisine celebrates seasonal ingredients, delicate umami broths, and precision craft.', 1, 'food_origin'),
('world_foods', 'Which tropical fruit is dried to make Raisins?', ARRAY['Grapes', 'Plums', 'Dates', 'Apples'], 'Grapes', 'Dried grapes become raisins, while dried plums become prunes!', 1, 'food_ingredient'),
('world_foods', 'What is the #1 key ingredient of spicy Nigerian Suya spice powder ("Yaji")?', ARRAY['Roasted ground peanuts (groundnuts)', 'Cocoa powder', 'Cinnamon', 'Coconut milk'], 'Roasted ground peanuts (groundnuts)', 'Kuli-kuli (defatted roasted peanut cake) mixed with ginger, cayenne, and cloves creates signature Yaji!', 1, 'food_ingredient'),
('world_foods', 'Which country gave the world crispy buttery Croissants and Baguettes?', ARRAY['France', 'Spain', 'Germany', 'Greece'], 'France', 'French boulangeries bake fresh baguettes daily (protected on UNESCO''s cultural heritage list!).', 1, 'food_origin'),
('world_foods', 'Which popular Italian coffee dessert literally translates to "Pick me up"?', ARRAY['Tiramisu', 'Gelato', 'Cannoli', 'Panna Cotta'], 'Tiramisu', 'Espresso-soaked ladyfingers layered with mascarpone cream give Tiramisu its energizing kick!', 2, 'food_kitchen_facts'),
('world_foods', 'What traditional Japanese soup is made from fermented soybean paste?', ARRAY['Miso Soup', 'Ramen', 'Pho', 'Tom Yum'], 'Miso Soup', 'Savory miso paste dissolved in dashi broth with tofu and seaweed is a Japanese daily staple.', 2, 'food_ingredient'),
('world_foods', 'Which creamy Greek yogurt dip combines grated cucumber, garlic, dill, and olive oil?', ARRAY['Tzatziki', 'Hummus', 'Guacamole', 'Salsa'], 'Tzatziki', 'Cool, tangy Tzatziki pairs perfectly with warm pita bread and grilled gyros!', 2, 'food_origin'),
('world_foods', 'What sweet spice comes from the seed pods of a tropical orchid vine?', ARRAY['Vanilla', 'Cinnamon', 'Cloves', 'Nutmeg'], 'Vanilla', 'Vanilla is the only widely eaten fruit of the orchid family and the second most expensive spice after saffron!', 3, 'food_spice_fruit'),
('world_foods', 'Which famous fermented cabbage dish is served at nearly every Korean meal?', ARRAY['Kimchi', 'Sauerkraut', 'Pickled ginger', 'Coleslaw'], 'Kimchi', 'There are over 180 regional varieties of Kimchi across Korea!', 1, 'food_origin'),
('world_foods', 'Which fiery West African dish mixes pounded melon seeds with leafy vegetables and palm oil?', ARRAY['Egusi Soup', 'Jollof Rice', 'Bole', 'Akara'], 'Egusi Soup', 'Nutty Egusi Soup is beloved across Nigeria and West Africa alongside pounded yam, eba, or fufu!', 1, 'food_origin'),

-- 6. SUPERHEROES & COMICS (10)
('superheroes', 'What is Spider-Man''s famous aunt''s name?', ARRAY['Aunt May', 'Aunt Sarah', 'Aunt Martha', 'Aunt Peggy'], 'Aunt May', 'Aunt May and Uncle Ben raised Peter Parker in Queens, New York.', 1, 'hero_identity'),
('superheroes', 'Who is Batman''s loyal butler and father figure at Wayne Manor?', ARRAY['Alfred Pennyworth', 'Jarvis', 'Happy Hogan', 'Commissioner Gordon'], 'Alfred Pennyworth', 'Alfred patches Bruce Wayne''s wounds, runs the Batcave, and delivers unmatched dry wit!', 1, 'hero_identity'),
('superheroes', 'What is the name of Superman''s birth planet that exploded when he was a baby?', ARRAY['Krypton', 'Asgard', 'Wakanda', 'Titan'], 'Krypton', 'Jor-El rocketed baby Kal-El from doomed Krypton to Smallville, Kansas.', 1, 'hero_city_team'),
('superheroes', 'What is the name of Iron Man''s original AI butler voice inside his helmet?', ARRAY['J.A.R.V.I.S.', 'S.H.I.E.L.D.', 'CORTANA', 'HAL 9000'], 'J.A.R.V.I.S.', 'Just A Rather Very Intelligent System — later evolving into Vision!', 1, 'hero_powers_gear'),
('superheroes', 'Which hidden African kingdom is the world''s richest source of Vibranium?', ARRAY['Wakanda', 'Genosha', 'Latveria', 'Sokovia'], 'Wakanda', 'Ruled by Black Panther, Wakanda shielded its futuristic cities from the outside world for centuries.', 1, 'hero_city_team'),
('superheroes', 'What is the name of the daily newspaper where Clark Kent works as a reporter?', ARRAY['The Daily Planet', 'The Daily Bugle', 'Gotham Gazette', 'Metropolis Times'], 'The Daily Planet', 'Clark Kent and Lois Lane report for The Daily Planet; Peter Parker shoots photos for The Daily Bugle!', 2, 'hero_city_team'),
('superheroes', 'Which mutant weather goddess from Kenya is one of the X-Men''s most powerful leaders?', ARRAY['Storm (Ororo Munroe)', 'Jean Grey', 'Rogue', 'Mystique'], 'Storm (Ororo Munroe)', 'Ororo Munroe commands lightning, hurricanes, and blizzards — and even briefly ruled Wakanda!', 2, 'hero_identity'),
('superheroes', 'Who is the armored ruler of Latveria and the arch-nemesis of the Fantastic Four?', ARRAY['Doctor Doom (Victor von Doom)', 'Magneto', 'Thanos', 'Ultron'], 'Doctor Doom (Victor von Doom)', 'Master of both dark sorcery and super-science, Doctor Doom is one of comics'' greatest villains.', 3, 'hero_villain'),
('superheroes', 'Which cosmic supervillain snaps his fingers using the Infinity Gauntlet to erase half of all life?', ARRAY['Thanos', 'Darkseid', 'Loki', 'Galactus'], 'Thanos', 'The Mad Titan from Titan carried out "The Blip" in Avengers: Infinity War (2018).', 1, 'hero_villain'),
('superheroes', 'Which DC vigilante team of antiheroes is assembled by Amanda Waller for black-ops missions?', ARRAY['Suicide Squad (Task Force X)', 'Justice Society', 'Teen Titans', 'Birds of Prey'], 'Suicide Squad (Task Force X)', 'Harley Quinn, Deadshot, and King Shark famously serve on Task Force X in exchange for reduced sentences.', 3, 'hero_city_team'),

-- 7. MOVIES & CINEMA (10)
('movies', 'Which 1994 prison drama starring Tim Robbins & Morgan Freeman sits #1 on IMDb''s Top 250?', ARRAY['The Shawshank Redemption', 'The Godfather', 'Pulp Fiction', 'Forrest Gump'], 'The Shawshank Redemption', 'Though quiet at the 1994 box office, word-of-mouth made Shawshank cinema''s most beloved classic!', 1, 'movie_oscars_boxoffice'),
('movies', 'In "The Matrix", which colored pill wakes Neo up to see the real world?', ARRAY['The Red Pill', 'The Blue Pill', 'The Green Pill', 'The Yellow Pill'], 'The Red Pill', 'Blue pill = stay peacefully asleep; Red pill = "see how deep the rabbit hole goes."', 1, 'movie_iconic_quote'),
('movies', 'Who played the iconic role of Tony Stark / Iron Man across the Marvel Cinematic Universe?', ARRAY['Robert Downey Jr.', 'Chris Evans', 'Chris Hemsworth', 'Mark Ruffalo'], 'Robert Downey Jr.', 'RDJ''s 2008 Iron Man comeback launched the highest-grossing film franchise in history!', 1, 'movie_director_star'),
('movies', 'In "Harry Potter", what sport is played flying on broomsticks?', ARRAY['Quidditch', 'Bludger Ball', 'Gobstones', 'Wizard Chess'], 'Quidditch', 'Catching the Golden Snitch awards 150 points and ends the Quidditch match!', 1, 'movie_world_cinema'),
('movies', 'Which iconic 2016 Nollywood rom-com directed by Kemi Adetiba starred Banky W and Adesua Etomi?', ARRAY['The Wedding Party', 'Chief Daddy', 'Sugar Rush', 'Merry Men'], 'The Wedding Party', 'Not only did it break Nigerian box-office records, Banky W and Adesua married in real life too!', 2, 'movie_world_cinema'),
('movies', 'Which legendary film composer wrote the unforgettable themes for Star Wars, Jaws, Jurassic Park, and Harry Potter?', ARRAY['John Williams', 'Hans Zimmer', 'Danny Elfman', 'Alan Silvestri'], 'John Williams', 'John Williams holds an astonishing 54 Academy Award nominations — the most of any living person!', 2, 'movie_director_star'),
('movies', 'In "Inception", what spinning metal object does Dom Cobb use as his reality-check totem?', ARRAY['A spinning top', 'A chess piece', 'A gold coin', 'A pocket watch'], 'A spinning top', 'If it spins endlessly without wobbling, Cobb knows he is still inside a dream!', 2, 'movie_iconic_quote'),
('movies', 'Who won the Best Actor Oscar in 2024 for playing J. Robert Oppenheimer?', ARRAY['Cillian Murphy', 'Leonardo DiCaprio', 'Bradley Cooper', 'Ryan Gosling'], 'Cillian Murphy', 'Irish actor Cillian Murphy collaborated with Christopher Nolan on 6 films before winning for Oppenheimer!', 2, 'movie_oscars_boxoffice'),
('movies', 'Which landmark 1941 film directed by Orson Welles opens with the mysterious last word "Rosebud"?', ARRAY['Citizen Kane', 'Casablanca', 'Vertigo', 'Psycho'], 'Citizen Kane', 'At age 25, Orson Welles co-wrote, directed, and starred in Citizen Kane, reinventing cinematography!', 3, 'movie_world_cinema'),
('movies', 'What cinema term describes a single continuous shot filmed with ZERO visible cuts (like in "1917")?', ARRAY['Long take / Oner', 'Montage', 'Jump cut', 'Match cut'], 'Long take / Oner', 'Sam Mendes''s "1917" seamlessly stitched long takes to feel like one unbroken real-time mission.', 4, 'movie_world_cinema'),

-- 8. MUSIC & HIT LYRICS (10)
('music', 'Who is universally nicknamed the "King of Pop"?', ARRAY['Michael Jackson', 'Elvis Presley', 'Prince', 'Justin Timberlake'], 'Michael Jackson', 'Elvis is the King of Rock & Roll; Michael Jackson is the King of Pop!', 1, 'music_awards_history'),
('music', 'Which British singer-songwriter released the mega-hit albums "19", "21", "25", and "30"?', ARRAY['Adele', 'Amy Winehouse', 'Dua Lipa', 'Sam Smith'], 'Adele', 'Adele traditionally titles her studio albums after her age when she began writing them!', 1, 'music_era_album'),
('music', 'Which 4-member South Korean girl group broke global records with "How You Like That" and "Pink Venom"?', ARRAY['BLACKPINK', 'TWICE', 'BTS', 'NewJeans'], 'BLACKPINK', 'Jisoo, Jennie, Rosé, and Lisa made history headlining Coachella!', 1, 'music_hit_artist'),
('music', 'Which iconic song by Queen features the dramatic operatic line "Galileo, Galileo, Figaro"?', ARRAY['Bohemian Rhapsody', 'We Will Rock You', 'Don''t Stop Me Now', 'Another One Bites the Dust'], 'Bohemian Rhapsody', 'Queen overdubbed their own voices ~180 times to create that massive choir sound!', 1, 'music_finish_lyric'),
('music', 'Which 7-member K-pop superstars released English smash hits "Dynamite" and "Butter"?', ARRAY['BTS', 'EXO', 'Stray Kids', 'SEVENTEEN'], 'BTS', 'BTS became the first Korean act to top the US Billboard Hot 100!', 1, 'music_hit_artist'),
('music', 'Which Barbados-born superstar launched Fenty Beauty AND performed the 2023 Super Bowl Halftime Show?', ARRAY['Rihanna', 'Beyoncé', 'Nicki Minaj', 'Alicia Keys'], 'Rihanna', 'Rihanna has 14 Billboard Hot 100 #1 singles — third-most in history!', 1, 'music_hit_artist'),
('music', 'Which musical term describes how FAST or SLOW a song is played?', ARRAY['Tempo', 'Pitch', 'Timbre', 'Chord'], 'Tempo', 'Measured in BPM (Beats Per Minute), Tempo sets the energy and pace of any track.', 2, 'music_instruments'),
('music', 'Which classical composer continued writing masterpieces like Symphony No. 9 even AFTER going completely deaf?', ARRAY['Ludwig van Beethoven', 'Wolfgang Amadeus Mozart', 'Johann Sebastian Bach', 'Frédéric Chopin'], 'Ludwig van Beethoven', 'Beethoven had to be turned around at his 9th Symphony premiere to see the roaring standing ovation!', 2, 'music_awards_history'),
('music', 'Who produced Michael Jackson''s legendary albums "Off the Wall", "Thriller", and "Bad"?', ARRAY['Quincy Jones', 'Dr. Dre', 'Timbaland', 'Pharrell Williams'], 'Quincy Jones', 'Musical titan Quincy Jones won 28 Grammy Awards across a 70-year career!', 3, 'music_awards_history'),
('music', 'How many semitones (half-steps) make up one full Octave on a piano keyboard?', ARRAY['12 semitones', '7 semitones', '8 semitones', '10 semitones'], '12 semitones', 'Doubling a note''s frequency jumps exactly one octave (12 chromatic half-steps)!', 4, 'music_instruments'),

-- 9. AFROBEATS & NAIJA CULTURE (10)
('naija_culture', 'Which Nigerian superstar is widely known by the nickname "Starboy" and released "Made in Lagos"?', ARRAY['Wizkid', 'Davido', 'Burna Boy', 'Olamide'], 'Wizkid', 'Ayodeji Balogun (Wizkid) founded Starboy Entertainment and made "Made in Lagos" a global classic!', 1, 'naija_afrobeats_hits'),
('naija_culture', 'What is Davido''s famous fan-club and label mantra ("30 ___")?', ARRAY['30BG (30 Billion Gang)', '30NG', '30MG', '30SG'], '30BG (30 Billion Gang)', 'Inspired by his 2017 smash "If" ("30 billion for the account oh!"), 30BG became a movement!', 1, 'naija_afrobeats_hits'),
('naija_culture', 'Which famous Lagos landmark bridge connects Lagos Mainland directly to Lagos Island (once Africa''s longest)?', ARRAY['Third Mainland Bridge', 'Carter Bridge', 'Eko Bridge', 'Lekki-Ikoyi Link Bridge'], 'Third Mainland Bridge', 'Stretching ~11.8 km across Lagos Lagoon, Third Mainland Bridge is an icon of Lagos life!', 1, 'naija_heritage_icons'),
('naija_culture', 'Which Nigerian record label founded by Don Jazzy launched Rema, Ayra Starr, and Tiwa Savage?', ARRAY['Mavin Records', 'YBNL Nation', 'DMW', 'Spaceship'], 'Mavin Records', 'Don Jazzy launched Mavin Records in 2012 — becoming Africa''s premier hitmaking powerhouse!', 1, 'naija_afrobeats_hits'),
('naija_culture', 'Which iconic Nigerian hip-hop & Afrobeats boss founded YBNL Nation (launching Fireboy DML & Asake)?', ARRAY['Olamide (Baddo)', 'MI Abaga', 'Phyno', 'Falz'], 'Olamide (Baddo)', 'Olamide''s eye for raw street-pop talent reshaped modern Nigerian music!', 1, 'naija_afrobeats_hits'),
('naija_culture', 'What is the name of the annual December homecoming party & concert season in Lagos?', ARRAY['Detty December', 'Lagos Summer', 'Harmattan Fest', 'Jollof Week'], 'Detty December', 'Every December, diaspora Nigerians and global tourists flood Lagos for concerts, beaches, and nightlife!', 1, 'naija_slang_food'),
('naija_culture', 'In 1991, Nigeria officially moved its federal capital from Lagos to which centrally planned city?', ARRAY['Abuja', 'Kano', 'Ibadan', 'Port Harcourt'], 'Abuja', 'Abuja became Nigeria''s official capital on December 12, 1991!', 1, 'naija_states_capitals'),
('naija_culture', 'What famous Nigerian annual carnival in Cross River State is dubbed "Africa''s Biggest Street Party"?', ARRAY['Calabar Carnival', 'Argungu Festival', 'Osun-Osogbo', 'Durbar Festival'], 'Calabar Carnival', 'Held every December in Calabar with dazzling feathered costumes, floats, and music!', 2, 'naija_heritage_icons'),
('naija_culture', 'Which Nigerian sprinter shattered the Women''s 100m Hurdles World Record (12.12s) in 2022?', ARRAY['Tobi Amusan', 'Blessing Okagbare', 'Chioma Ajunwa', 'Ese Brume'], 'Tobi Amusan', 'Tobi Amusan stunned the world at the 2022 World Championships in Oregon to take gold!', 2, 'naija_heritage_icons'),
('naija_culture', 'Which ancient Benin Kingdom artworks (famed worldwide for exquisite lost-wax metal casting) come from Edo State?', ARRAY['The Benin Bronzes', 'Nok Terracottas', 'Igbo-Ukwu Vessels', 'Ife Heads'], 'The Benin Bronzes', 'Crafted from the 13th century onward for the Oba''s Palace in Benin City, the Benin Bronzes are global treasures!', 3, 'naija_heritage_icons'),

-- 10. CAR BADGES & AUTOMOTIVE (10)
('car_brands', 'Which German luxury carmaker''s logo is a three-pointed star inside a circle?', ARRAY['Mercedes-Benz', 'BMW', 'Audi', 'Porsche'], 'Mercedes-Benz', 'Gottlieb Daimler''s star represents engines conquering land, sea, and air!', 1, 'car_badge_identify'),
('car_brands', 'Which automaker''s logo features four interlocking silver rings?', ARRAY['Audi', 'Volkswagen', 'Subaru', 'Mazda'], 'Audi', 'The four rings represent Audi, DKW, Horch, and Wanderer merging into Auto Union in 1932.', 1, 'car_badge_identify'),
('car_brands', 'Which Japanese automaker builds the legendary ultra-reliable Hilux pickup and Land Cruiser?', ARRAY['Toyota', 'Nissan', 'Honda', 'Suzuki'], 'Toyota', 'Both the Hilux and Land Cruiser are famed worldwide for conquering the toughest roads on Earth!', 1, 'car_country_origin'),
('car_brands', 'On a car''s fuel gauge, what does the tiny triangle arrow next to the gas-pump icon tell you?', ARRAY['Which side of the car the fuel cap is on', 'Which way is North', 'Whether the tire is flat', 'When to change oil'], 'Which side of the car the fuel cap is on', 'The "Moylan Arrow" saves drivers from pulling up to the wrong side of the gas pump!', 1, 'car_dashboard_light'),
('car_brands', 'Which iconic Italian supercar maker puts a charging golden BULL on its badge?', ARRAY['Lamborghini', 'Ferrari', 'Alfa Romeo', 'Maserati'], 'Lamborghini', 'Founder Ferruccio Lamborghini was a Taurus and named models after legendary fighting bulls!', 1, 'car_badge_identify'),
('car_brands', 'Which automaker builds the iconic rear-engine 911 sports car?', ARRAY['Porsche', 'Ferrari', 'Aston Martin', 'McLaren'], 'Porsche', 'Since 1964, the Porsche 911 has kept its unmistakable sloping roofline and flat-six engine!', 2, 'car_country_origin'),
('car_brands', 'What does a `Hybrid` car (like the Toyota Prius) combine?', ARRAY['Both a gasoline engine and an electric motor', 'Two gasoline engines', 'Solar panels and wind sails', 'Diesel and steam'], 'Both a gasoline engine and an electric motor', 'Hybrids recapture braking energy into a battery to boost city fuel economy dramatically!', 1, 'car_auto_trivia'),
('car_brands', 'Which car company builds the rugged off-road Defender and luxury Range Rover?', ARRAY['Land Rover', 'Jeep', 'Volvo', 'Jaguar'], 'Land Rover', 'British icon Land Rover debuted in 1948 and pioneered luxury SUVs with the 1970 Range Rover.', 2, 'car_country_origin'),
('car_brands', 'In a car engine, what does `RPM` on the tachometer stand for?', ARRAY['Revolutions Per Minute', 'Roads Per Mile', 'Rapid Power Mode', 'Rear Piston Motion'], 'Revolutions Per Minute', 'RPM counts how many thousand times per minute the engine crankshaft is spinning.', 2, 'car_auto_trivia'),
('car_brands', 'Which Chinese automaker surged past Tesla in quarterly battery-EV sales in late 2023 ("Build Your Dreams")?', ARRAY['BYD', 'NIO', 'Geely', 'Chery'], 'BYD', 'Started as a rechargeable battery company in 1995, BYD became the world''s largest plug-in EV maker!', 3, 'car_auto_trivia'),

-- 11. MONEY & BUSINESS (10)
('business_finance', 'What does `ROI` stand for when judging whether a business investment paid off?', ARRAY['Return on Investment', 'Rate of Inflation', 'Risk of Income', 'Reserve of Interest'], 'Return on Investment', 'ROI = (Net Profit ÷ Cost of Investment) × 100%.', 1, 'biz_personal_finance'),
('business_finance', 'What is a `Bear Market` in stocks?', ARRAY['A sustained drop of 20%+ from recent highs', 'A fast booming rally', 'A holiday market shutdown', 'A market with zero taxes'], 'A sustained drop of 20%+ from recent highs', 'Bears swipe downwards (falling prices); Bulls thrust upwards (rising prices)!', 1, 'biz_personal_finance'),
('business_finance', 'What does `CEO` stand for at the top of a corporation?', ARRAY['Chief Executive Officer', 'Central Equity Organizer', 'Chief Economics Official', 'Corporate Earnings Owner'], 'Chief Executive Officer', 'The CEO is the highest-ranking executive responsible for overall company strategy.', 1, 'biz_founders_stories'),
('business_finance', 'What is an `ETF` (Exchange-Traded Fund) popular with everyday long-term investors?', ARRAY['A basket of many stocks/bonds traded like one share', 'A single risky cryptocurrency', 'A high-fee payday loan', 'A printed savings coupon'], 'A basket of many stocks/bonds traded like one share', 'Buying one S&P 500 ETF instantly gives you tiny ownership stakes in 500 top companies!', 2, 'biz_personal_finance'),
('business_finance', 'In business accounting, what is the difference between `Revenue` and `Profit`?', ARRAY['Revenue = total sales; Profit = sales minus all costs', 'Profit is always bigger than Revenue', 'They mean the exact same thing', 'Revenue only counts cash tips'], 'Revenue = total sales; Profit = sales minus all costs', 'A company can make $10M in Revenue and still lose money if its expenses are $12M!', 1, 'biz_economics'),
('business_finance', 'Which famous business rule warns that 80% of results often come from just 20% of efforts?', ARRAY['The Pareto Principle (80/20 Rule)', 'The Rule of 72', 'Moore''s Law', 'Parkinson''s Law'], 'The Pareto Principle (80/20 Rule)', 'Italian economist Vilfredo Pareto noticed 80% of Italy''s land was owned by 20% of people — and it shows up everywhere!', 2, 'biz_economics'),
('business_finance', 'What is a `Monopoly` in economics?', ARRAY['A single seller controlling an entire market', 'A market with thousands of tiny shops', 'A government tax refund', 'A board-game company only'], 'A single seller controlling an entire market', 'Without competition, monopolies can raise prices freely — which is why antitrust laws regulate them.', 1, 'biz_economics'),
('business_finance', 'What does `B2B` vs `B2C` stand for in startup business models?', ARRAY['Business-to-Business vs Business-to-Consumer', 'Bank-to-Bank vs Buyer-to-Cash', 'Brand-to-Brand vs Budget-to-Cost', 'Back-to-Back vs Base-to-Core'], 'Business-to-Business vs Business-to-Consumer', 'Slack & Stripe are largely B2B; Netflix & Nike are classic B2C!', 2, 'biz_economics'),
('business_finance', 'What does `Dollar-Cost Averaging (DCA)` mean when investing?', ARRAY['Investing a fixed amount regularly regardless of price', 'Waiting to buy at the exact bottom once', 'Putting everything into cash forever', 'Borrowing money to day-trade'], 'Investing a fixed amount regularly regardless of price', 'DCA removes emotion and automatically buys more shares when prices dip and fewer when prices peak!', 3, 'biz_personal_finance'),
('business_finance', 'What is `EBITDA` commonly used to measure in corporate finance?', ARRAY['Operating earnings before interest, taxes & depreciation', 'Total cash sitting in bank vaults', 'Annual employee salaries', 'Customer support response time'], 'Operating earnings before interest, taxes & depreciation', 'EBITDA strips out financing and accounting differences to compare core business profitability.', 4, 'biz_economics'),

-- 12. PSYCHOLOGY & MIND (10)
('psychology_mind', 'What does `EQ` stand for in psychology and leadership?', ARRAY['Emotional Intelligence (Quotient)', 'Energy Quality', 'Equilibrium Index', 'Executive Quickness'], 'Emotional Intelligence (Quotient)', 'EQ measures self-awareness, empathy, and emotional regulation — often predicting career success better than IQ!', 1, 'psych_social_mind'),
('psychology_mind', 'What is the uncanny feeling that you have ALREADY lived through the exact present moment before?', ARRAY['Déjà vu', 'Amnesia', 'Placebo', 'Lucid dreaming'], 'Déjà vu', 'French for "already seen" — likely caused by a brief memory-recognition hiccup in the temporal lobe!', 1, 'psych_brain_sleep'),
('psychology_mind', 'In psychology, what does `Fight-or-Flight` describe?', ARRAY['Your body''s instant adrenaline response to perceived danger', 'Choosing a vacation airline', 'A sleepwalking disorder', 'How toddlers learn to talk'], 'Your body''s instant adrenaline response to perceived danger', 'Your sympathetic nervous system spikes heart rate and focus to confront or escape threats.', 1, 'psych_brain_sleep'),
('psychology_mind', 'What is the `Mandela Effect`?', ARRAY['Large groups vividly sharing the same false memory', 'Forgetting someone''s name immediately', 'Learning while asleep', 'Copying a friend''s accent'], 'Large groups vividly sharing the same false memory', 'Examples include misremembering the Monopoly Man as wearing a monocle (he never did!).', 2, 'psych_cognitive_bias'),
('psychology_mind', 'What is `Active Listening` in strong human communication?', ARRAY['Fully focusing, reflecting back & understanding before replying', 'Waiting silently just to interrupt', 'Multitasking on your phone while nodding', 'Speaking louder than everyone else'], 'Fully focusing, reflecting back & understanding before replying', 'Summarizing what you heard makes the other person feel genuinely understood and slashes conflict!', 1, 'psych_social_mind'),
('psychology_mind', 'Why does breaking a scary big goal into tiny 5-minute first steps beat procrastination?', ARRAY['Lowers initial emotional friction & triggers momentum', 'Increases perfectionism', 'Eliminates the need for sleep', 'Tricks your muscles into lifting more'], 'Lowers initial emotional friction & triggers momentum', 'Procrastination is rarely laziness — it is emotional avoidance; starting small disarms the brain''s threat alarm!', 2, 'psych_social_mind'),
('psychology_mind', 'What is the `Recency Effect` in memory psychology?', ARRAY['Remembering the LAST items in a list best', 'Only remembering childhood events', 'Forgetting everything after 5 seconds', 'Memorizing numbers by color'], 'Remembering the LAST items in a list best', 'Together with the Primacy Effect (first items), we remember beginnings and endings best — and forget the middle!', 2, 'psych_brain_sleep'),
('psychology_mind', 'Which psychologist pioneered Psychoanalysis, the unconscious mind, and concepts of Id, Ego & Superego?', ARRAY['Sigmund Freud', 'B.F. Skinner', 'Carl Rogers', 'Jean Piaget'], 'Sigmund Freud', 'Though many modern methods moved past Freud, his ideas shaped how culture talks about the unconscious!', 2, 'psych_experiments'),
('psychology_mind', 'What is `Loss Aversion` discovered by Nobel laureate Daniel Kahneman & Amos Tversky?', ARRAY['Losing $100 hurts roughly TWICE as much as winning $100 feels good', 'People love losing bets', 'We ignore all risks completely', 'Money has zero emotional impact'], 'Losing $100 hurts roughly TWICE as much as winning $100 feels good', 'Prospect Theory proved humans are wired far more strongly to avoid losses than chase equal gains!', 3, 'psych_cognitive_bias'),
('psychology_mind', 'What is the `Fundamental Attribution Error`?', ARRAY['Blaming others'' mistakes on their character, but ours on circumstances', 'Forgetting to cite a research paper', 'Misreading facial expressions in the dark', 'Overestimating your IQ'], 'Blaming others'' mistakes on their character, but ours on circumstances', 'When someone cuts us off in traffic they are "rude"; when we do it, we were "late for an emergency"!', 4, 'psych_cognitive_bias'),

-- 13. HEALTH & FITNESS (10)
('health_fitness', 'What simple daily habit is the #1 fastest way to prevent spreading most infectious germs?', ARRAY['Washing hands thoroughly with soap & water', 'Holding your breath indoors', 'Drinking cold water', 'Skipping breakfast'], 'Washing hands thoroughly with soap & water', 'Soap dissolves the fatty outer envelope of viruses and lifts bacteria cleanly off skin in 20 seconds!', 1, 'health_sleep_habits'),
('health_fitness', 'Which vital organ pumps oxygen-rich blood through ~100,000 km of blood vessels every day?', ARRAY['The Heart', 'The Liver', 'The Kidneys', 'The Pancreas'], 'The Heart', 'Your heart beats roughly 100,000 times per day — regular aerobic exercise makes each beat stronger and calmer!', 1, 'health_workout_body'),
('health_fitness', 'What does `BMI` stand for in basic health screenings?', ARRAY['Body Mass Index', 'Bone Mineral Intake', 'Blood Muscle Indicator', 'Basal Metabolic Input'], 'Body Mass Index', 'BMI estimates weight relative to height (kg/m²), though muscular athletes can register high despite low body fat.', 1, 'health_macros_food'),
('health_fitness', 'What are `Electrolytes` (like Sodium, Potassium & Magnesium) essential for during heavy sweating?', ARRAY['Fluid balance, nerve signals & preventing muscle cramps', 'Making hair grow faster', 'Blocking UV sunlight', 'Digesting cellulose'], 'Fluid balance, nerve signals & preventing muscle cramps', 'Replacing lost electrolytes alongside water keeps muscles and nerves firing cleanly in heat!', 2, 'health_vitamins'),
('health_fitness', 'Which form of exercise directly strengthens BONE DENSITY as you age, helping prevent osteoporosis?', ARRAY['Resistance / Strength training & weight-bearing impact', 'Sitting motionless all day', 'Only floating in a pool', 'Skipping protein'], 'Resistance / Strength training & weight-bearing impact', 'Mechanical tension signals bone cells (osteoblasts) to lay down denser, stronger mineral structure!', 2, 'health_workout_body'),
('health_fitness', 'What is a healthy average `Resting Heart Rate` for most non-athlete adults?', ARRAY['60–100 beats per minute', '20–30 beats per minute', '140–180 beats per minute', '200+ beats per minute'], '60–100 beats per minute', 'Well-trained endurance athletes can drop down into the 40s–50s because their hearts pump so efficiently!', 2, 'health_workout_body'),
('health_fitness', 'Which nutrient is your brain''s and sprinting muscles'' fastest preferred quick-energy fuel?', ARRAY['Carbohydrates (Glucose / Glycogen)', 'Calcium', 'Vitamin K', 'Cholesterol'], 'Carbohydrates (Glucose / Glycogen)', 'Muscles and the liver store carbohydrates as glycogen for rapid bursts of athletic power.', 2, 'health_macros_food'),
('health_fitness', 'What does `NEAT` stand for in metabolism & weight-management science?', ARRAY['Non-Exercise Activity Thermogenesis (walking, fidgeting, stairs)', 'Nightly Energy Absorption Test', 'Natural Enzyme Active Transport', 'Nutrition Energy Audit Total'], 'Non-Exercise Activity Thermogenesis (walking, fidgeting, stairs)', 'Daily steps and standing often burn MORE calories across a week than 3 structured gym sessions!', 3, 'health_workout_body'),
('health_fitness', 'How does aerobic exercise (like brisk walking or cycling) differ from anaerobic exercise (like heavy max-lift sprints)?', ARRAY['Aerobic uses oxygen for sustained pace; anaerobic powers short intense bursts', 'Anaerobic uses more oxygen', 'Aerobic burns zero calories', 'Anaerobic means swimming underwater only'], 'Aerobic uses oxygen for sustained pace; anaerobic powers short intense bursts', 'Blending both (Zone 2 cardio + resistance training) gives the biggest longevity boost!', 3, 'health_workout_body'),
('health_fitness', 'What is the proven medical name for the protective lipid-protein packages often dubbed "good" cholesterol?', ARRAY['HDL (High-Density Lipoprotein)', 'LDL', 'Triglyceride', 'Cortisol'], 'HDL (High-Density Lipoprotein)', 'HDL acts like a cleanup truck, carrying excess cholesterol away from arteries back to the liver!', 3, 'health_macros_food')
ON CONFLICT (prompt) DO UPDATE SET
   category = EXCLUDED.category,
   choices = EXCLUDED.choices,
   answer = EXCLUDED.answer,
   explanation = EXCLUDED.explanation,
   difficulty = EXCLUDED.difficulty,
   question_type = EXCLUDED.question_type;

-- ── SEED TELEMETRY ROWS FOR ALL 13 TOPICS (IF TABLE EXISTS) ─────────────────
DO $$
BEGIN
   IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'wordup_topic_telemetry'
   ) THEN
      INSERT INTO public.wordup_topic_telemetry (
         category, sample_count, avg_time_taken, p25_time_taken, median_time_taken, p75_time_taken, avg_accuracy
      )
      VALUES
         ('space_cosmos',       25, 1.95, 1.15, 1.75, 2.55, 0.810),
         ('dinosaurs',          25, 1.85, 1.05, 1.65, 2.40, 0.820),
         ('shapes_time',        25, 1.75, 1.00, 1.60, 2.30, 0.840),
         ('cartoons_animation', 25, 1.90, 1.10, 1.75, 2.50, 0.820),
         ('world_foods',        25, 1.95, 1.15, 1.80, 2.60, 0.800),
         ('superheroes',        25, 1.90, 1.10, 1.75, 2.50, 0.810),
         ('movies',             25, 2.00, 1.20, 1.85, 2.65, 0.790),
         ('music',              25, 2.00, 1.20, 1.85, 2.65, 0.790),
         ('naija_culture',      25, 1.85, 1.05, 1.70, 2.45, 0.830),
         ('car_brands',         25, 1.75, 1.00, 1.60, 2.30, 0.820),
         ('business_finance',   25, 2.30, 1.40, 2.15, 3.05, 0.760),
         ('psychology_mind',    25, 2.35, 1.45, 2.20, 3.15, 0.760),
         ('health_fitness',     25, 2.15, 1.30, 2.00, 2.85, 0.790)
      ON CONFLICT (category) DO NOTHING;
   END IF;
END $$;

NOTIFY pgrst, 'reload schema';
