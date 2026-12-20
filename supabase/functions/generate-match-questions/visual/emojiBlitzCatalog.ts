// Pure-TS catalog for Emoji Blitz (`emoji_blitz`) — 0ms native emoji visual puzzles.
// Uses opaque IDs (`e001`..`e120`) so tokens never leak answers.

export type EmojiCategory = "movie" | "place" | "compound" | "phrase" | "job";

export interface EmojiPuzzleEntry {
   id: string;
   emojis: string;
   answer: string;
   category: EmojiCategory;
   tier: 1 | 2 | 3 | 4 | 5;
   /** Optional "+" display between emojis for compound words */
   joinPlus?: boolean;
   accent: string;
   explanation: string;
}

export const EMOJI_PUZZLES: readonly EmojiPuzzleEntry[] = [
   // ── MOVIES & TV (32) ─────────────────────────────────────────
   { id: "e001", emojis: "🦁👑", answer: "The Lion King", category: "movie", tier: 1, accent: "#F59E0B", explanation: "Lion + Crown = Disney's The Lion King!" },
   { id: "e002", emojis: "🚢🧊💔", answer: "Titanic", category: "movie", tier: 1, accent: "#38BDF8", explanation: "Ship + Iceberg + Broken Heart = Titanic." },
   { id: "e003", emojis: "🕷️🧑🕸️", answer: "Spider-Man", category: "movie", tier: 1, accent: "#EF4444", explanation: "Spider + Hero + Web = Spider-Man." },
   { id: "e004", emojis: "🔎🐠🌊", answer: "Finding Nemo", category: "movie", tier: 1, accent: "#F97316", explanation: "Magnifying Glass + Clownfish + Ocean = Finding Nemo." },
   { id: "e005", emojis: "🦖🏞️", answer: "Jurassic Park", category: "movie", tier: 1, accent: "#22C55E", explanation: "T-Rex + National Park = Jurassic Park." },
   { id: "e006", emojis: "❄️👸⛄", answer: "Frozen", category: "movie", tier: 1, accent: "#60A5FA", explanation: "Snowflake + Queen Elsa + Olaf = Frozen." },
   { id: "e007", emojis: "🦇🧑🃏", answer: "The Dark Knight", category: "movie", tier: 1, accent: "#64748B", explanation: "Batman vs. the Joker = The Dark Knight." },
   { id: "e008", emojis: "⚡👓🦉", answer: "Harry Potter", category: "movie", tier: 1, accent: "#A855F7", explanation: "Lightning Scar + Glasses + Owl = Harry Potter." },
   { id: "e009", emojis: "🎈🏠👴", answer: "Up", category: "movie", tier: 1, accent: "#EC4899", explanation: "Balloons lifting Carl's house = Pixar's Up." },
   { id: "e010", emojis: "🦈🏖️", answer: "Jaws", category: "movie", tier: 1, accent: "#0EA5E9", explanation: "Great white shark off the beach = Jaws." },
   { id: "e011", emojis: "🧙‍♂️💍🌋", answer: "The Lord of the Rings", category: "movie", tier: 1, accent: "#EAB308", explanation: "Wizard + One Ring + Mount Doom = The Lord of the Rings." },
   { id: "e012", emojis: "🕶️💊🟢", answer: "The Matrix", category: "movie", tier: 2, accent: "#10B981", explanation: "Sunglasses + Red/Blue Pill + Green Code = The Matrix." },
   { id: "e013", emojis: "🐀👨‍🍳🇫🇷", answer: "Ratatouille", category: "movie", tier: 1, accent: "#FB923C", explanation: "A cooking rat in Paris = Ratatouille." },
   { id: "e014", emojis: "🐼🥋", answer: "Kung Fu Panda", category: "movie", tier: 1, accent: "#F59E0B", explanation: "Panda + Martial Arts = Kung Fu Panda." },
   { id: "e015", emojis: "👻🚫", answer: "Ghostbusters", category: "movie", tier: 1, accent: "#EF4444", explanation: "Ghost + Prohibited sign = Ghostbusters." },
   { id: "e016", emojis: "🏴‍☠️⚓🦜", answer: "Pirates of the Caribbean", category: "movie", tier: 1, accent: "#F59E0B", explanation: "Pirate Flag + Anchor + Parrot = Pirates of the Caribbean." },
   { id: "e017", emojis: "👽🚲🌕", answer: "E.T.", category: "movie", tier: 2, accent: "#6366F1", explanation: "Alien riding a bicycle across the full moon = E.T." },
   { id: "e018", emojis: "🤖❤️🌱", answer: "WALL-E", category: "movie", tier: 2, accent: "#22C55E", explanation: "Lonely robot protecting a tiny plant = WALL-E." },
   { id: "e019", emojis: "🚗⚡⏰", answer: "Back to the Future", category: "movie", tier: 2, accent: "#38BDF8", explanation: "DeLorean + 1.21 gigawatts lightning + Time travel = Back to the Future." },
   { id: "e020", emojis: "🦑🔴🟢", answer: "Squid Game", category: "movie", tier: 1, accent: "#EC4899", explanation: "Squid + Red Light, Green Light = Squid Game." },
   { id: "e021", emojis: "🧪⚗️🚐", answer: "Breaking Bad", category: "movie", tier: 2, accent: "#22C55E", explanation: "Chemistry lab + Desert RV = Breaking Bad." },
   { id: "e022", emojis: "🐉⚔️🪑", answer: "Game of Thrones", category: "movie", tier: 2, accent: "#94A3B8", explanation: "Dragons + Swords + Iron Throne = Game of Thrones." },
   { id: "e023", emojis: "🧸🤠🚀", answer: "Toy Story", category: "movie", tier: 1, accent: "#F59E0B", explanation: "Toys + Woody the Cowboy + Buzz Lightyear = Toy Story." },
   { id: "e024", emojis: "🌍🐒🦍", answer: "Planet of the Apes", category: "movie", tier: 2, accent: "#84CC16", explanation: "Planet + Apes = Planet of the Apes." },
   { id: "e025", emojis: "🍫🏭🎫", answer: "Charlie and the Chocolate Factory", category: "movie", tier: 2, accent: "#D97706", explanation: "Chocolate + Factory + Golden Ticket = Charlie and the Chocolate Factory." },
   { id: "e026", emojis: "🥊🔔🇺🇸", answer: "Rocky", category: "movie", tier: 2, accent: "#EF4444", explanation: "Boxing glove + Ring bell + Philadelphia = Rocky." },
   { id: "e027", emojis: "🛌🌀🏙️", answer: "Inception", category: "movie", tier: 3, accent: "#38BDF8", explanation: "Dreams within dreams + Folding city = Inception." },
   { id: "e028", emojis: "🐺📈💰", answer: "The Wolf of Wall Street", category: "movie", tier: 2, accent: "#EAB308", explanation: "Wolf + Rising Stock Chart + Money = The Wolf of Wall Street." },
   { id: "e029", emojis: "👹💚👑", answer: "Shrek", category: "movie", tier: 1, accent: "#22C55E", explanation: "Green Ogre + Princess Fiona's Crown = Shrek." },
   { id: "e030", emojis: "🏎️🔥💨", answer: "Fast & Furious", category: "movie", tier: 1, accent: "#F97316", explanation: "Race Car + Fire + Speed = Fast & Furious." },
   { id: "e031", emojis: "🏝️🏐🧔", answer: "Cast Away", category: "movie", tier: 3, accent: "#38BDF8", explanation: "Desert island + Wilson the volleyball = Cast Away." },
   { id: "e032", emojis: "🎭💰🏦", answer: "Money Heist", category: "movie", tier: 2, accent: "#EF4444", explanation: "Dalí Mask + Cash + Royal Mint Bank = Money Heist (La Casa de Papel)." },

   // ── COUNTRIES & CITIES (28) ──────────────────────────────────
   { id: "e033", emojis: "🗼🥐🍷", answer: "France", category: "place", tier: 1, accent: "#3B82F6", explanation: "Eiffel Tower + Croissant + Wine = France!" },
   { id: "e034", emojis: "🍣🗻🏯", answer: "Japan", category: "place", tier: 1, accent: "#EF4444", explanation: "Sushi + Mount Fuji + Castle = Japan." },
   { id: "e035", emojis: "🍕🍝🏛️", answer: "Italy", category: "place", tier: 1, accent: "#22C55E", explanation: "Pizza + Pasta + Roman Ruins = Italy." },
   { id: "e036", emojis: "🐪🔺☀️", answer: "Egypt", category: "place", tier: 1, accent: "#F59E0B", explanation: "Camel + Pyramids + Desert Sun = Egypt." },
   { id: "e037", emojis: "🦘🐨🏄", answer: "Australia", category: "place", tier: 1, accent: "#0EA5E9", explanation: "Kangaroo + Koala + Surfing = Australia." },
   { id: "e038", emojis: "⚽🌴🎉", answer: "Brazil", category: "place", tier: 1, accent: "#22C55E", explanation: "Football + Tropical Palms + Carnival = Brazil." },
   { id: "e039", emojis: "🍁🏒🐻", answer: "Canada", category: "place", tier: 1, accent: "#EF4444", explanation: "Maple Leaf + Ice Hockey + Bear = Canada." },
   { id: "e040", emojis: "🌮🌵🎸", answer: "Mexico", category: "place", tier: 1, accent: "#10B981", explanation: "Taco + Cactus + Mariachi Guitar = Mexico." },
   { id: "e041", emojis: "🗽🚕🍎", answer: "New York", category: "place", tier: 1, accent: "#F59E0B", explanation: "Statue of Liberty + Yellow Cab + Big Apple = New York City." },
   { id: "e042", emojis: "👑☕🚌", answer: "London", category: "place", tier: 1, accent: "#EF4444", explanation: "Crown + Tea + Red Double-Decker Bus = London." },
   { id: "e043", emojis: "🕌🐘🍛", answer: "India", category: "place", tier: 1, accent: "#F97316", explanation: "Taj Mahal + Elephant + Curry = India." },
   { id: "e044", emojis: "🐼🏮🐉", answer: "China", category: "place", tier: 1, accent: "#EF4444", explanation: "Giant Panda + Red Lantern + Dragon = China." },
   { id: "e045", emojis: "🧀🏔️⌚", answer: "Switzerland", category: "place", tier: 1, accent: "#EF4444", explanation: "Swiss Cheese + Alps + Precision Watches = Switzerland." },
   { id: "e046", emojis: "🌷🚲🧀", answer: "Netherlands", category: "place", tier: 2, accent: "#F97316", explanation: "Tulips + Bicycles + Gouda Cheese = The Netherlands." },
   { id: "e047", emojis: "🫒🏛️🌊", answer: "Greece", category: "place", tier: 2, accent: "#38BDF8", explanation: "Olives + Parthenon + Aegean Sea = Greece." },
   { id: "e048", emojis: "🥁🦅🍲", answer: "Nigeria", category: "place", tier: 1, accent: "#10B981", explanation: "Talking Drum + Super Eagles + Jollof/Soup = Nigeria!" },
   { id: "e049", emojis: "🦁🦒🏃", answer: "Kenya", category: "place", tier: 2, accent: "#EAB308", explanation: "Maasai Mara Safari + Champion Distance Runners = Kenya." },
   { id: "e050", emojis: "🍫🧇🍟", answer: "Belgium", category: "place", tier: 2, accent: "#F59E0B", explanation: "Belgian Chocolate + Waffles + Fries = Belgium." },
   { id: "e051", emojis: "💃🐂🥘", answer: "Spain", category: "place", tier: 2, accent: "#EF4444", explanation: "Flamenco + Bull + Paella = Spain." },
   { id: "e052", emojis: "🥨🍺🚗", answer: "Germany", category: "place", tier: 1, accent: "#F59E0B", explanation: "Pretzel + Oktoberfest + Autobahn Cars = Germany." },
   { id: "e053", emojis: "🎤📱🍜", answer: "South Korea", category: "place", tier: 2, accent: "#6366F1", explanation: "K-Pop + Tech + Ramyeon = South Korea." },
   { id: "e054", emojis: "🌋🧊♨️", answer: "Iceland", category: "place", tier: 2, accent: "#38BDF8", explanation: "Volcanoes + Glaciers + Hot Springs = Iceland." },
   { id: "e055", emojis: "🦙🏔️☀️", answer: "Peru", category: "place", tier: 2, accent: "#EF4444", explanation: "Llamas + Andes / Machu Picchu + Incan Sun = Peru." },
   { id: "e056", emojis: "☘️🎻🍺", answer: "Ireland", category: "place", tier: 2, accent: "#22C55E", explanation: "Shamrock + Celtic Fiddle + Guinness = Ireland." },
   { id: "e057", emojis: "🕌🎈☕", answer: "Turkey", category: "place", tier: 2, accent: "#EF4444", explanation: "Blue Mosque + Cappadocia Hot-Air Balloons + Turkish Coffee = Turkey." },
   { id: "e058", emojis: "🌴🏙️💎", answer: "Dubai", category: "place", tier: 1, accent: "#FBBF24", explanation: "Palm Island + Skyscrapers + Luxury = Dubai." },
   { id: "e059", emojis: "🎰🎲🏜️", answer: "Las Vegas", category: "place", tier: 1, accent: "#EC4899", explanation: "Slot Machine + Dice + Mojave Desert = Las Vegas." },
   { id: "e060", emojis: "🎬🌴⭐", answer: "Hollywood", category: "place", tier: 1, accent: "#F59E0B", explanation: "Cinema Clapperboard + Palm Trees + Walk of Fame Star = Hollywood." },

   // ── COMPOUND WORDS & REBUS (30) ──────────────────────────────
   { id: "e061", emojis: "☀️🌸", answer: "Sunflower", category: "compound", tier: 1, joinPlus: true, accent: "#FACC15", explanation: "Sun + Flower = Sunflower!" },
   { id: "e062", emojis: "🔥🐶", answer: "Hot Dog", category: "compound", tier: 1, joinPlus: true, accent: "#F97316", explanation: "Hot + Dog = Hot Dog!" },
   { id: "e063", emojis: "🧈🪰", answer: "Butterfly", category: "compound", tier: 1, joinPlus: true, accent: "#FBBF24", explanation: "Butter + Fly = Butterfly!" },
   { id: "e064", emojis: "🌧️🎀", answer: "Rainbow", category: "compound", tier: 1, joinPlus: true, accent: "#EC4899", explanation: "Rain + Bow = Rainbow!" },
   { id: "e065", emojis: "⭐🐟", answer: "Starfish", category: "compound", tier: 1, joinPlus: true, accent: "#38BDF8", explanation: "Star + Fish = Starfish!" },
   { id: "e066", emojis: "❄️👨", answer: "Snowman", category: "compound", tier: 1, joinPlus: true, accent: "#60A5FA", explanation: "Snow + Man = Snowman!" },
   { id: "e067", emojis: "🔥🪰", answer: "Firefly", category: "compound", tier: 1, joinPlus: true, accent: "#F59E0B", explanation: "Fire + Fly = Firefly!" },
   { id: "e068", emojis: "👂💍", answer: "Earring", category: "compound", tier: 1, joinPlus: true, accent: "#A855F7", explanation: "Ear + Ring = Earring!" },
   { id: "e069", emojis: "🌊🐎", answer: "Seahorse", category: "compound", tier: 1, joinPlus: true, accent: "#06B6D4", explanation: "Sea + Horse = Seahorse!" },
   { id: "e070", emojis: "👣⚽", answer: "Football", category: "compound", tier: 1, joinPlus: true, accent: "#22C55E", explanation: "Foot + Ball = Football!" },
   { id: "e071", emojis: "🍳🎂", answer: "Pancake", category: "compound", tier: 1, joinPlus: true, accent: "#F59E0B", explanation: "Pan + Cake = Pancake!" },
   { id: "e072", emojis: "☕🎂", answer: "Cupcake", category: "compound", tier: 1, joinPlus: true, accent: "#F472B6", explanation: "Cup + Cake = Cupcake!" },
   { id: "e073", emojis: "💧🍈", answer: "Watermelon", category: "compound", tier: 1, joinPlus: true, accent: "#22C55E", explanation: "Water + Melon = Watermelon!" },
   { id: "e074", emojis: "🌲🍎", answer: "Pineapple", category: "compound", tier: 1, joinPlus: true, accent: "#EAB308", explanation: "Pine + Apple = Pineapple!" },
   { id: "e075", emojis: "🦷🖌️", answer: "Toothbrush", category: "compound", tier: 1, joinPlus: true, accent: "#38BDF8", explanation: "Tooth + Brush = Toothbrush!" },
   { id: "e076", emojis: "☀️👓", answer: "Sunglasses", category: "compound", tier: 1, joinPlus: true, accent: "#F59E0B", explanation: "Sun + Glasses = Sunglasses!" },
   { id: "e077", emojis: "🔑📋", answer: "Keyboard", category: "compound", tier: 2, joinPlus: true, accent: "#6366F1", explanation: "Key + Board = Keyboard!" },
   { id: "e078", emojis: "🐎👟", answer: "Horseshoe", category: "compound", tier: 2, joinPlus: true, accent: "#94A3B8", explanation: "Horse + Shoe = Horseshoe!" },
   { id: "e079", emojis: "🌙💡", answer: "Moonlight", category: "compound", tier: 2, joinPlus: true, accent: "#A78BFA", explanation: "Moon + Light = Moonlight!" },
   { id: "e080", emojis: "🏀", answer: "Basketball", category: "compound", tier: 1, accent: "#F97316", explanation: "The unmistakable orange ribbed Basketball!" },
   { id: "e081", emojis: "🔥🎇", answer: "Fireworks", category: "compound", tier: 1, joinPlus: true, accent: "#EC4899", explanation: "Fire + Sparks = Fireworks!" },
   { id: "e082", emojis: "🍯🌙", answer: "Honeymoon", category: "compound", tier: 2, joinPlus: true, accent: "#FBBF24", explanation: "Honey + Moon = Honeymoon!" },
   { id: "e083", emojis: "👄💄", answer: "Lipstick", category: "compound", tier: 2, joinPlus: true, accent: "#E11D48", explanation: "Lips + Cosmetic Stick = Lipstick!" },
   { id: "e084", emojis: "📖🐛", answer: "Bookworm", category: "compound", tier: 2, joinPlus: true, accent: "#10B981", explanation: "Book + Worm = Bookworm (an avid reader)!" },
   { id: "e085", emojis: "🧠🌩️", answer: "Brainstorm", category: "compound", tier: 2, joinPlus: true, accent: "#8B5CF6", explanation: "Brain + Storm = Brainstorm!" },
   { id: "e086", emojis: "👀⚽", answer: "Eyeball", category: "compound", tier: 2, joinPlus: true, accent: "#38BDF8", explanation: "Eye + Ball = Eyeball!" },
   { id: "e087", emojis: "🥜🧈", answer: "Peanut Butter", category: "compound", tier: 1, joinPlus: true, accent: "#D97706", explanation: "Peanut + Butter = Peanut Butter!" },
   { id: "e088", emojis: "🥛🤝", answer: "Milkshake", category: "compound", tier: 2, joinPlus: true, accent: "#F472B6", explanation: "Milk + Shake = Milkshake!" },
   { id: "e089", emojis: "🐉🪰", answer: "Dragonfly", category: "compound", tier: 2, joinPlus: true, accent: "#14B8A6", explanation: "Dragon + Fly = Dragonfly!" },
   { id: "e090", emojis: "🐄👦", answer: "Cowboy", category: "compound", tier: 1, joinPlus: true, accent: "#D97706", explanation: "Cow + Boy = Cowboy!" },

   // ── IDIOMS & PHRASES (20) ────────────────────────────────────
   { id: "e091", emojis: "🌧️🐱🐶", answer: "Raining Cats and Dogs", category: "phrase", tier: 1, accent: "#38BDF8", explanation: "Means pouring down with very heavy rain!" },
   { id: "e092", emojis: "🍰✌️", answer: "Piece of Cake", category: "phrase", tier: 1, accent: "#F472B6", explanation: "A task that is effortless and super easy!" },
   { id: "e093", emojis: "🐘🏠", answer: "Elephant in the Room", category: "phrase", tier: 1, accent: "#94A3B8", explanation: "An obvious problem everyone avoids mentioning." },
   { id: "e094", emojis: "⏰💸", answer: "Time Is Money", category: "phrase", tier: 1, accent: "#22C55E", explanation: "Wasting time costs valuable opportunity." },
   { id: "e095", emojis: "🥶🦶", answer: "Cold Feet", category: "phrase", tier: 2, accent: "#60A5FA", explanation: "Getting nervous right before a big commitment." },
   { id: "e096", emojis: "🫘🗣️", answer: "Spill the Beans", category: "phrase", tier: 2, accent: "#D97706", explanation: "Accidentally or eagerly revealing a secret." },
   { id: "e097", emojis: "🧊🔨", answer: "Break the Ice", category: "phrase", tier: 2, accent: "#38BDF8", explanation: "Ease awkwardness when meeting new people." },
   { id: "e098", emojis: "🐷✈️", answer: "When Pigs Fly", category: "phrase", tier: 2, accent: "#F472B6", explanation: "Something so unlikely it will never happen!" },
   { id: "e099", emojis: "🔵🌙", answer: "Once in a Blue Moon", category: "phrase", tier: 2, accent: "#3B82F6", explanation: "Something that happens very rarely." },
   { id: "e100", emojis: "💡🧠", answer: "Bright Idea", category: "phrase", tier: 1, accent: "#FACC15", explanation: "Lightbulb + Brain = A clever or bright idea!" },
   { id: "e101", emojis: "🍎👁️", answer: "Apple of My Eye", category: "phrase", tier: 2, accent: "#EF4444", explanation: "Someone cherished above everyone else." },
   { id: "e102", emojis: "🤫🤐", answer: "Zip Your Lip", category: "phrase", tier: 1, accent: "#F59E0B", explanation: "Keep quiet and don't tell anyone!" },
   { id: "e103", emojis: "🐦🌅🪱", answer: "Early Bird Gets the Worm", category: "phrase", tier: 2, accent: "#F97316", explanation: "Starting early gives you the best chance of success." },
   { id: "e104", emojis: "🔥🌉", answer: "Burn Your Bridges", category: "phrase", tier: 3, accent: "#EF4444", explanation: "Permanently destroy a relationship or path back." },
   { id: "e105", emojis: "🍋🥤", answer: "Make Lemonade", category: "phrase", tier: 2, accent: "#FACC15", explanation: "Turn a sour situation into something sweet!" },
   { id: "e106", emojis: "🐱🛍️", answer: "Let the Cat Out of the Bag", category: "phrase", tier: 3, accent: "#A855F7", explanation: "Reveal a secret prematurely." },
   { id: "e107", emojis: "🎯🐂👁️", answer: "Hit the Bullseye", category: "phrase", tier: 2, accent: "#EF4444", explanation: "Get something 100% spot-on!" },
   { id: "e108", emojis: "☁️9️⃣", answer: "On Cloud Nine", category: "phrase", tier: 2, accent: "#38BDF8", explanation: "Feeling pure bliss and excitement." },
   { id: "e109", emojis: "🤐💰", answer: "Hush Money", category: "phrase", tier: 3, accent: "#10B981", explanation: "Payment made to keep someone quiet." },
   { id: "e110", emojis: "🧊🏔️", answer: "Tip of the Iceberg", category: "phrase", tier: 2, accent: "#0EA5E9", explanation: "Only a tiny visible fraction of a much larger issue." },

   // ── PROFESSIONS & ROLES (14) ─────────────────────────────────
   { id: "e111", emojis: "🚀🌕🛰️", answer: "Astronaut", category: "job", tier: 1, accent: "#6366F1", explanation: "Rocket + Moon + Satellite = Astronaut!" },
   { id: "e112", emojis: "🚒🔥🪜", answer: "Firefighter", category: "job", tier: 1, accent: "#EF4444", explanation: "Fire engine + Flame + Ladder = Firefighter." },
   { id: "e113", emojis: "🩺🏥💉", answer: "Doctor", category: "job", tier: 1, accent: "#10B981", explanation: "Stethoscope + Hospital + Syringe = Doctor." },
   { id: "e114", emojis: "🔪🍲🍳", answer: "Chef", category: "job", tier: 1, accent: "#F97316", explanation: "Knife + Stew Pot + Skillet = Chef." },
   { id: "e115", emojis: "✈️☁️🧭", answer: "Pilot", category: "job", tier: 1, accent: "#38BDF8", explanation: "Airplane + Clouds + Compass = Pilot." },
   { id: "e116", emojis: "⚖️🔨📜", answer: "Judge", category: "job", tier: 1, accent: "#F59E0B", explanation: "Scales + Gavel + Law Scroll = Judge." },
   { id: "e117", emojis: "🧬🔬🧪", answer: "Scientist", category: "job", tier: 1, accent: "#A855F7", explanation: "DNA + Microscope + Test Tube = Scientist." },
   { id: "e118", emojis: "📸🌅🖼️", answer: "Photographer", category: "job", tier: 1, accent: "#EC4899", explanation: "Camera + Sunrise + Framed Photo = Photographer." },
   { id: "e119", emojis: "🦷🪥💺", answer: "Dentist", category: "job", tier: 1, accent: "#38BDF8", explanation: "Tooth + Brush + Clinic Chair = Dentist." },
   { id: "e120", emojis: "🏗️📐🏢", answer: "Architect", category: "job", tier: 2, accent: "#F59E0B", explanation: "Crane + Drafting Ruler + Building = Architect." },
   { id: "e121", emojis: "🚜🌾🐄", answer: "Farmer", category: "job", tier: 1, accent: "#22C55E", explanation: "Tractor + Wheat + Cow = Farmer." },
   { id: "e122", emojis: "🔎🕵️‍♂️👣", answer: "Detective", category: "job", tier: 1, accent: "#94A3B8", explanation: "Magnifier + Sleuth + Footprints = Detective." },
   { id: "e123", emojis: "🎻🎼🥁", answer: "Musician", category: "job", tier: 1, accent: "#F472B6", explanation: "Violin + Sheet Music + Drums = Musician." },
   { id: "e124", emojis: "💻⌨️🐛", answer: "Software Engineer", category: "job", tier: 2, accent: "#10B981", explanation: "Laptop + Keyboard + Squashing Bugs = Software Engineer!" },
];

const EMOJI_BY_ID = new Map<string, EmojiPuzzleEntry>(
   EMOJI_PUZZLES.map((e) => [e.id, e]),
);

export function getEmojiPuzzleById(id: string): EmojiPuzzleEntry | undefined {
   return EMOJI_BY_ID.get(id);
}

export function buildEmojiToken(id: string): string {
   return `emoji:${id}`;
}

export function parseEmojiToken(token: string | undefined | null): string | null {
   if (!token || !token.startsWith("emoji:")) return null;
   const id = token.slice(6).trim();
   return id || null;
}
