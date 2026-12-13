-- ============================================================================
-- 157_add_logos_topic.sql
-- Wave 2 QuizUp Launch — Logos (`logos`):
--   1. Register `logos` ("Logos") in `public.topics` (procedural_weight = 1.0,
--      handcrafted_weave_probability = 0.12, crisp emblem SVG).
--   2. Seed `wordup_topic_telemetry` human-speed prior for `logos`.
--   3. Seed 40 unique tiered showcase Brand & Logo Design gems (8/tier, T1-T5)
--      with explicit `question_type` tags.
-- ============================================================================

INSERT INTO public.topics (
    slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
    emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES (
    'logos',
    'Logos',
    1.0,
    0.12,
    '{3,2,1,2,0,1,1,0,0}',
    '🎨',
    'from-rose-950/40 via-fuchsia-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(244,63,94,0.20)]',
    'border-rose-500/50 text-rose-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/><path d="M12 7.5a5.5 5.5 0 0 0 0 9"/></svg>',
    'Lightning-fast visual brand recognition — name 150+ iconic emblems, conquer 2×2 logo grids, monochrome silhouettes, color traps, and hidden design stories.',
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
        VALUES ('logos', 25, 1.75, 1.05, 1.60, 2.35, 0.820)
        ON CONFLICT (category) DO NOTHING;
    END IF;
END $$;

-- Seed 40 unique tiered Logos & Brand Identity showcase questions (T1-T5)
INSERT INTO public.wordup_handcrafted_questions
    (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- ── LOGOS TIER 1 (8 items) ──────────────────────────────────────────────────
('logos', 'What hidden shape appears in the negative space between the letters "E" and "x" in the FedEx logo?', ARRAY['A forward-pointing arrow', 'A delivery truck', 'A parcel box', 'A lightning bolt'], 'A forward-pointing arrow', 'Designer Lindon Leader engineered the Futura/Univers kerning so an arrow forms between E and x, symbolizing speed and precision.', 1, 'logo_meaning_story'),
('logos', 'Which fast-food chain is instantly recognized worldwide by its Golden Arches forming an "M"?', ARRAY['McDonald''s', 'Burger King', 'Wendy''s', 'Subway'], 'McDonald''s', 'McDonald''s Golden Arches originated from two giant neon structural arches built on its first 1953 franchised restaurant.', 1, 'logo_meaning_story'),
('logos', 'Which streaming giant uses a folded crimson ribbon shaped like the letter "N" as its app icon?', ARRAY['Netflix', 'Disney+', 'Hulu', 'Paramount+'], 'Netflix', 'Introduced in 2016, the folded crimson N ribbon gives Netflix an unmistakable miniature icon on mobile and TV tiles.', 1, 'logo_meaning_story'),
('logos', 'Which tech company''s famous green robot mascot is nicknamed "Bugdroid"?', ARRAY['Android', 'Spotify', 'NVIDIA', 'Duolingo'], 'Android', 'Designer Irina Blok created Android''s green robot icon in 2007 under an open Creative Commons license.', 1, 'logo_meaning_story'),
('logos', 'How many interlocking rings appear on the official Olympic Games emblem?', ARRAY['5', '4', '6', '7'], '5', 'Five rings (blue, yellow, black, green, red) represent the union of the five inhabited continents.', 1, 'logo_meaning_story'),
('logos', 'Which iconic sportswear brand paid graphic design student Carolyn Davidson $35 for its Swoosh in 1971?', ARRAY['Nike', 'Adidas', 'Puma', 'Reebok'], 'Nike', 'Nike later gifted Carolyn Davidson a diamond Swoosh ring and stock shares worth millions.', 1, 'logo_meaning_story'),
('logos', 'What animal appears on the yellow-and-black emblem of luxury carmaker Ferrari?', ARRAY['A prancing horse', 'A charging bull', 'A roaring lion', 'A leaping jaguar'], 'A prancing horse', 'The Cavallino Rampante (prancing horse) sits over Modena''s signature canary yellow shield.', 1, 'logo_meaning_story'),
('logos', 'Which global coffee chain features a crowned twin-tailed green mermaid (siren) on every cup?', ARRAY['Starbucks', 'Costa Coffee', 'Dunkin''', 'Tim Hortons'], 'Starbucks', 'Starbucks'' twin-tailed siren comes from a 16th-century Norse maritime woodcut honoring Seattle''s seaport history.', 1, 'logo_meaning_story'),

-- ── LOGOS TIER 2 (8 items) ──────────────────────────────────────────────────
('logos', 'What hidden animal can you spot inside the snowy Matterhorn mountain on every Toblerone bar?', ARRAY['A bear', 'An eagle', 'A wolf', 'An ibex'], 'A bear', 'Toblerone hails from Bern, Switzerland — famously nicknamed the "City of Bears"!', 2, 'logo_meaning_story'),
('logos', 'Which famous NBA player served as the silhouette model for the red, white, and blue NBA logo?', ARRAY['Jerry West', 'Michael Jordan', 'Magic Johnson', 'Kareem Abdul-Jabbar'], 'Jerry West', 'Designer Alan Siegel traced a photograph of Lakers guard Jerry West dribbling in 1969.', 2, 'logo_meaning_story'),
('logos', 'Which luxury carmaker''s emblem features three crossed tuning forks from its musical-instrument roots?', ARRAY['Yamaha', 'Suzuki', 'Honda', 'Kawasaki'], 'Yamaha', 'Torakusu Yamaha founded the company in 1887 repairing reed organs before expanding into motorcycles.', 2, 'logo_meaning_story'),
('logos', 'Which automaker''s six-star emblem depicts the Pleiades star cluster?', ARRAY['Subaru', 'Mitsubishi', 'Nissan', 'Mazda'], 'Subaru', '"Subaru" is the Japanese name for the Pleiades constellation, symbolizing five companies merging into one larger parent.', 2, 'logo_meaning_story'),
('logos', 'What do the three dots on Domino''s Pizza''s red-and-blue tile commemorate?', ARRAY['The chain''s original three store locations', 'Three signature toppings', 'A 30-minute delivery promise', 'Three founding brothers'], 'The chain''s original three store locations', 'Founder Tom Monaghan originally planned to add a dot for each new store, but stopped at three as Domino''s exploded!', 2, 'logo_meaning_story'),
('logos', 'What everyday hardware symbol doubles as the Bluetooth logo''s secret origin?', ARRAY['Two Norse runes (H and B) for King Harald Bluetooth', 'A stylized bow tie', 'Two crossed radio antennas', 'A bitten pixel tooth'], 'Two Norse runes (H and B) for King Harald Bluetooth', 'The Bluetooth bind rune merges Younger Futhark Hagall (ᚼ) and Bjarkan (ᛒ) for the 10th-century Danish king who united tribes.', 2, 'logo_meaning_story'),
('logos', 'Which iconic green-and-gold leaping animal has branded John Deere tractors since 1876?', ARRAY['A deer (stag)', 'A stallion', 'A greyhound', 'A mountain lion'], 'A deer (stag)', 'John Deere''s leaping deer trademark is one of the oldest continuously used corporate emblems in North America.', 2, 'logo_meaning_story'),
('logos', 'Which car brand''s emblem uses the ancient alchemical symbol for iron (a circle with an upward-right arrow)?', ARRAY['Volvo', 'Opel', 'Saab', 'Renault'], 'Volvo', 'Volvo adopted the ancient iron/Mars symbol in 1927 to showcase the strength of Swedish steel.', 2, 'logo_meaning_story'),

-- ── LOGOS TIER 3 (8 items) ──────────────────────────────────────────────────
('logos', 'What secret number is hidden inside the pink-and-blue "B" and "R" of the Baskin-Robbins logo?', ARRAY['31', '24', '50', '18'], '31', 'The pink parts of the B and R spell "31" — one signature ice cream flavor for every day of the month!', 3, 'logo_meaning_story'),
('logos', 'Which French automaker''s double chevron emblem directly illustrates patented herringbone gear teeth?', ARRAY['Citroën', 'Peugeot', 'Renault', 'Bugatti'], 'Citroën', 'Before building cars, André Citroën purchased a Polish patent for double-helical chevron gears.', 3, 'logo_meaning_story'),
('logos', 'In the Tour de France wordmark, what clever visual detail is hidden in the letters "o", "u", and "r"?', ARRAY['A cyclist riding a yellow-wheeled bicycle', 'The Eiffel Tower', 'A trophy cup', 'A checkered flag'], 'A cyclist riding a yellow-wheeled bicycle', 'The "R" forms a bent-over cyclist, the "o" is the rear wheel, and a yellow circle forms the front wheel!', 3, 'logo_meaning_story'),
('logos', 'What two letters are hidden inside the isometric purple cube logo of the Nintendo GameCube?', ARRAY['G and C', 'N and G', 'N and C', 'G and 3'], 'G and C', 'The outer purple ribbon forms a "G" while the negative space inside creates a crisp "C" for GameCube.', 3, 'logo_meaning_story'),
('logos', 'Which airline''s century-old logo features a stylized crane flying inside a ring, designed in 1918?', ARRAY['Lufthansa', 'KLM', 'Qantas', 'Air France'], 'Lufthansa', 'Architect Otto Firle created the Lufthansa crane in 1918 for its predecessor Deutsche Luft-Reederei.', 3, 'logo_meaning_story'),
('logos', 'Which fashion house''s iconic crocodile emblem came from founder René Lacoste''s tennis nickname?', ARRAY['Lacoste', 'Ralph Lauren', 'Gucci', 'Burberry'], 'Lacoste', 'The press dubbed champion René Lacoste "The Crocodile" after a 1923 bet over an alligator-skin suitcase.', 3, 'logo_meaning_story'),
('logos', 'Which iconic Italian carmaker''s trident badge was modeled after the Fountain of Neptune in Bologna?', ARRAY['Maserati', 'Alfa Romeo', 'Lamborghini', 'Pagani'], 'Maserati', 'Artist Mario Maserati sketched the trident from Bologna''s Piazza Maggiore statue in 1920.', 3, 'logo_meaning_story'),
('logos', 'Which open-source media player uses an orange traffic cone as its logo because of a French student prank?', ARRAY['VLC Media Player', 'Blender', 'Audacity', 'OBS Studio'], 'VLC Media Player', 'Students at École Centrale Paris who built VideoLAN kept a notorious collection of traffic cones in their dorm!', 3, 'logo_meaning_story'),

-- ── LOGOS TIER 4 (8 items) ──────────────────────────────────────────────────
('logos', 'Why is the "L" in the classic Google wordmark green while all other letters use primary colors (blue, red, yellow)?', ARRAY['To signal that Google does not strictly follow the rules', 'Because green was Larry Page''s favorite color', 'To honor the Stanford University tree', 'Because it was an accidental printing error'], 'To signal that Google does not strictly follow the rules', 'Designer Ruth Kedar broke the primary-color sequence with a single secondary green "L" to convey playful rule-breaking.', 4, 'logo_meaning_story'),
('logos', 'Which famous brand originally debuted in 1976 with a detailed woodcut illustration of Isaac Newton under an apple tree?', ARRAY['Apple', 'Penguin Books', 'IBM', 'Cambridge Press'], 'Apple', 'Co-founder Ronald Wayne drew Apple''s intricate Newton crest before Rob Janoff replaced it in 1977 with the minimalist bitten apple.', 4, 'logo_meaning_story'),
('logos', 'What quirky hidden asymmetry exists on Bentley''s famous winged "B" hood emblem?', ARRAY['The left wing has 10 feathers and the right wing has 11', 'The B is tilted 4 degrees backward', 'One wing is gold and the other silver', 'The feathers spell BENTLEY in Morse code'], 'The left wing has 10 feathers and the right wing has 11', 'Bentley intentionally gave the wings 10 and 11 feathers partly as an anti-counterfeiting signature!', 4, 'logo_meaning_story'),
('logos', 'Which global bank''s 1961 blue octagon by Chermayeff & Geismar pioneered abstract non-literal corporate logos?', ARRAY['Chase', 'HSBC', 'Barclays', 'Citibank'], 'Chase', 'Chase''s abstract geometric octagon broke away from literal shields and columns, shaping modern corporate identity.', 4, 'logo_meaning_story'),
('logos', 'What two symbols combine inside the iconic circular badge of Alfa Romeo?', ARRAY['Milan''s red cross and the Visconti crowned serpent', 'A roaring lion and a golden crown', 'Two crossed swords and a laurel wreath', 'The Roman wolf and a trident'], 'Milan''s red cross and the Visconti crowned serpent', 'Left half: the red cross of Milan; right half: the Biscione serpent from the noble Visconti family crest.', 4, 'logo_meaning_story'),
('logos', 'In the classic VAIO laptop logo, what hidden mathematical pairing do "VA" and "IO" represent?', ARRAY['An analog sine wave (VA) and digital binary 1/0 (IO)', 'Voltage and Amps', 'Video Audio Input Output', 'Vector Axis Index Zero'], 'An analog sine wave (VA) and digital binary 1/0 (IO)', 'Designer Teiyu Goto shaped "VA" like a continuous analog wave transitioning seamlessly into digital binary "1" and "0"!', 4, 'logo_meaning_story'),
('logos', 'Which outdoor apparel brand''s three curved quarter-domes abstract Yosemite''s iconic Half Dome monolith?', ARRAY['The North Face', 'Patagonia', 'Columbia', 'Arc''teryx'], 'The North Face', 'Designer David Alcorn modeled the three curved bands directly on Half Dome''s sheer northwest rock face.', 4, 'logo_meaning_story'),
('logos', 'Which sports-car emblem displays a leaping bull because its founder''s astrological sign was Taurus?', ARRAY['Lamborghini', 'Ferrari', 'Dodge', 'Maserati'], 'Lamborghini', 'Ferruccio Lamborghini was born April 28 (Taurus) and admired legendary Spanish Miura fighting bulls.', 4, 'logo_meaning_story'),

-- ── LOGOS TIER 5 (8 items) ──────────────────────────────────────────────────
('logos', 'Who designed the iconic 1961 UPS shield, IBM eight-bar stripe logo, and ABC circle mark?', ARRAY['Paul Rand', 'Saul Bass', 'Milton Glaser', 'Massimo Vignelli'], 'Paul Rand', 'Paul Rand is widely hailed as the father of American modernist corporate logo design.', 5, 'logo_meaning_story'),
('logos', 'What real 1900s Japanese samurai-inspired creature is the mascot of GitLab''s low-poly orange icon?', ARRAY['A tanuki (Japanese raccoon dog)', 'A kitsune (nine-tailed fox)', 'A red panda', 'A Shiba Inu'], 'A tanuki (Japanese raccoon dog)', 'GitLab''s geometric orange icon depicts a tanuki — known in Japanese folklore as smart, resourceful, and collaborative.', 5, 'logo_meaning_story'),
('logos', 'Which ancient prehistoric winged-dinosaur fossil serves as the skeleton logo of outdoor brand Arc''teryx?', ARRAY['Archaeopteryx', 'Pterodactyl', 'Velociraptor', 'Triceratops'], 'Archaeopteryx', 'Arc''teryx takes both its name and fossilized skeleton emblem from Archaeopteryx lithographica, the first known feathered transition to flight.', 5, 'logo_meaning_story'),
('logos', 'In the classic 1990s Formula 1 logo (before the 2017 redesign), where was the numeral "1" cleverly hidden?', ARRAY['In the white negative space between the black F and red speed lines', 'Inside the stem of the F', 'Tilted horizontally underneath the F', 'Formed by checkered flag squares'], 'In the white negative space between the black F and red speed lines', 'Carter Wong''s 1993 F1 mark became a textbook masterpiece of figure–ground negative space design.', 5, 'logo_meaning_story'),
('logos', 'What clever typographic illusion made the classic 1982 Sun Microsystems diamond logo famous?', ARRAY['An ambigram diamond spelling "SUN" in all four directions', 'A rising golden sun over Silicon Valley', 'Three stacked CPU wafers', 'A stylized sunflower'], 'An ambigram diamond spelling "SUN" in all four directions', 'Stanford professor Vaughan Pratt crafted Sun''s legendary rotational ambigram using only stylized "u" and "n" shapes.', 5, 'logo_meaning_story'),
('logos', 'Which legendary graphic designer created the classic AT&T globe, Minolta, and United Airlines "tulip" logos?', ARRAY['Saul Bass', 'Paul Rand', 'Paula Scher', 'Ivan Chermayeff'], 'Saul Bass', 'Besides iconic Hitchcock movie titles, Saul Bass designed some of the 20th century''s most durable corporate logos.', 5, 'logo_meaning_story'),
('logos', 'What real-world scientific diagram inspired the colorful overlapping petals of the classic NBC Peacock?', ARRAY['Six tail feathers celebrating NBC''s six original color-TV divisions', 'Newton''s optical prism wheel', 'A cinema color-calibration chart', 'An Indian royal textile stamp'], 'Six tail feathers celebrating NBC''s six original color-TV divisions', 'Debuted in 1956 to promote RCA color televisions, the streamlined 1986 peacock keeps six colorful feathers looking right ("looking forward").', 5, 'logo_meaning_story'),
('logos', 'Which brand''s logo hides a smiling face winking when you tilt it sideways — actually showing two people sharing a tortilla chip over a bowl of salsa?', ARRAY['Tostitos', 'Doritos', 'Pringles', 'Lay''s'], 'Tostitos', 'In the Tostitos wordmark, the two middle "t"s are two friends holding a yellow tortilla chip over the "i" dotted with a red salsa bowl!', 5, 'logo_meaning_story')
ON CONFLICT (prompt) DO UPDATE SET
    category = EXCLUDED.category,
    choices = EXCLUDED.choices,
    answer = EXCLUDED.answer,
    explanation = EXCLUDED.explanation,
    difficulty = EXCLUDED.difficulty,
    question_type = EXCLUDED.question_type;

NOTIFY pgrst, 'reload schema';
