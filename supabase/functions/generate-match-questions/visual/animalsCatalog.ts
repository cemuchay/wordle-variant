// Pure-TS visual catalog for Animals & Wildlife (`animals`).
// Combines crisp wildlife emblem cards, true monochrome silhouettes (`:silhouette`),
// and 16 procedural SVG animal coat/shell/wing pattern zoom cards (`animal:pat:<id>`).

export type AnimalGroup = "Mammal" | "Bird" | "Marine" | "Reptile" | "Insect";

export interface AnimalEntry {
   id: string;
   name: string;
   group: AnimalGroup;
   habitat: string;
   babyName?: string;
   collective?: string;
   tier: 1 | 2 | 3 | 4 | 5;
   emoji: string;
   bgTop: string;
   bgBottom: string;
   accentHex: string;
   explanation: string;
}

export type AnimalCoatPattern =
   | "zebra"
   | "giraffe"
   | "tiger"
   | "leopard"
   | "cheetah"
   | "dalmatian"
   | "clownfish"
   | "peacock"
   | "honeybee"
   | "turtle"
   | "coral_snake"
   | "monarch"
   | "cow"
   | "panda"
   | "ladybug"
   | "snow_leopard";

export interface AnimalPatternEntry {
   id: string;
   animal: string;
   pattern: AnimalCoatPattern;
   tier: 1 | 2 | 3 | 4;
   explanation: string;
}

export const ANIMALS_CATALOG: readonly AnimalEntry[] = [
   // Mammals (22)
   { id: "a001", name: "African Elephant", group: "Mammal", habitat: "African Savanna", babyName: "Calf", collective: "Herd", tier: 1, emoji: "🐘", bgTop: "#1E293B", bgBottom: "#475569", accentHex: "#94A3B8", explanation: "The largest living land animal, instantly recognized by its sweeping ears and prehensile trunk." },
   { id: "a002", name: "Giraffe", group: "Mammal", habitat: "African Savanna", babyName: "Calf", collective: "Tower", tier: 1, emoji: "🦒", bgTop: "#78350F", bgBottom: "#F59E0B", accentHex: "#FBBF24", explanation: "The tallest land mammal on Earth — a group of giraffes is wonderfully called a 'tower'!" },
   { id: "a003", name: "Kangaroo", group: "Mammal", habitat: "Australian Outback", babyName: "Joey", collective: "Mob", tier: 1, emoji: "🦘", bgTop: "#7C2D12", bgBottom: "#EA580C", accentHex: "#FB923C", explanation: "Australia's iconic marsupial cannot walk backward and carries its joey in a front pouch." },
   { id: "a004", name: "Lion", group: "Mammal", habitat: "African Savanna", babyName: "Cub", collective: "Pride", tier: 1, emoji: "🦁", bgTop: "#713F12", bgBottom: "#CA8A04", accentHex: "#FACC15", explanation: "The only truly social big cat, living in family groups called prides." },
   { id: "a005", name: "Zebra", group: "Mammal", habitat: "African Savanna", babyName: "Foal", collective: "Dazzle", tier: 1, emoji: "🦓", bgTop: "#0F172A", bgBottom: "#334155", accentHex: "#F8FAFC", explanation: "Every zebra's stripe pattern is as unique as a human fingerprint — and a herd is called a 'dazzle'!" },
   { id: "a006", name: "Giant Panda", group: "Mammal", habitat: "Bamboo Forests", babyName: "Cub", collective: "Embarrassment", tier: 1, emoji: "🐼", bgTop: "#064E3B", bgBottom: "#10B981", accentHex: "#34D399", explanation: "Native to central China's mountain bamboo forests, spending over 12 hours a day eating bamboo." },
   { id: "a007", name: "Rhinoceros", group: "Mammal", habitat: "African & Asian Grasslands", babyName: "Calf", collective: "Crash", tier: 1, emoji: "🦏", bgTop: "#1E293B", bgBottom: "#64748B", accentHex: "#CBD5E1", explanation: "Its horn is made of compacted keratin (like hair and fingernails), and a group is called a 'crash'!" },
   { id: "a008", name: "Hippopotamus", group: "Mammal", habitat: "African Rivers", babyName: "Calf", collective: "Bloat", tier: 1, emoji: "🦛", bgTop: "#0C4A6E", bgBottom: "#0284C7", accentHex: "#38BDF8", explanation: "Greek for 'river horse', hippos secrete a natural reddish oily 'sunscreen' to stay moist." },
   { id: "a009", name: "Camel", group: "Mammal", habitat: "Arid Deserts", babyName: "Calf", collective: "Caravan", tier: 1, emoji: "🐪", bgTop: "#78350F", bgBottom: "#D97706", accentHex: "#FBBF24", explanation: "Camel humps store energy-rich fat (not water!), letting them cross scorching deserts." },
   { id: "a010", name: "Koala", group: "Mammal", habitat: "Eucalyptus Forests", babyName: "Joey", tier: 1, emoji: "🐨", bgTop: "#064E3B", bgBottom: "#059669", accentHex: "#6EE7B7", explanation: "An Australian arboreal marsupial (not a bear!) that sleeps up to 20 hours a day in eucalyptus trees." },
   { id: "a011", name: "Tiger", group: "Mammal", habitat: "Asian Jungles", babyName: "Cub", collective: "Streak", tier: 1, emoji: "🐅", bgTop: "#7C2D12", bgBottom: "#EA580C", accentHex: "#F97316", explanation: "The largest big cat species — even a tiger's skin underneath its fur is striped!" },
   { id: "a012", name: "Gorilla", group: "Mammal", habitat: "Central African Rainforests", babyName: "Infant", collective: "Troop", tier: 1, emoji: "🦍", bgTop: "#064E3B", bgBottom: "#14532D", accentHex: "#4ADE80", explanation: "The largest living primate, sharing roughly 98% of its DNA with humans." },
   { id: "a013", name: "Sloth", group: "Mammal", habitat: "Neotropical Rainforests", tier: 2, emoji: "🦥", bgTop: "#14532D", bgBottom: "#15803D", accentHex: "#86EFAC", explanation: "Moves so slowly that camouflaging green algae actually grows on its fur in humid rainforests." },
   { id: "a014", name: "Hedgehog", group: "Mammal", habitat: "Woodlands & Gardens", babyName: "Hoglet", collective: "Array", tier: 2, emoji: "🦔", bgTop: "#451A03", bgBottom: "#92400E", accentHex: "#FBBF24", explanation: "Curls into a spiky protective ball of 5,000+ hollow spines when startled." },
   { id: "a015", name: "Red Fox", group: "Mammal", habitat: "Forests & Tundra", babyName: "Kit", collective: "Skulk", tier: 1, emoji: "🦊", bgTop: "#7C2D12", bgBottom: "#C2410C", accentHex: "#FB923C", explanation: "Uses Earth's magnetic field to gauge pouncing distances when hunting under snow." },
   { id: "a016", name: "Polar Bear", group: "Mammal", habitat: "Arctic Sea Ice", babyName: "Cub", collective: "Sleuth", tier: 1, emoji: "🐻‍❄️", bgTop: "#0C4A6E", bgBottom: "#38BDF8", accentHex: "#E0F2FE", explanation: "Has jet-black skin beneath hollow translucent white fur to trap Arctic sunlight." },
   { id: "a017", name: "Bat", group: "Mammal", habitat: "Caves & Tropical Forests", babyName: "Pup", collective: "Colony", tier: 1, emoji: "🦇", bgTop: "#1E1B4B", bgBottom: "#312E81", accentHex: "#A78BFA", explanation: "The only mammal capable of true sustained flight, navigating darkness via ultrasonic echolocation." },
   { id: "a018", name: "Bison", group: "Mammal", habitat: "North American Plains", babyName: "Calf", collective: "Herd", tier: 2, emoji: "🦬", bgTop: "#451A03", bgBottom: "#78350F", accentHex: "#F59E0B", explanation: "North America's heaviest land mammal, capable of sprinting 55 km/h despite weighing nearly a ton." },

   // Birds (12)
   { id: "a019", name: "Flamingo", group: "Bird", habitat: "Alkaline Lagoons", babyName: "Chick", collective: "Flamboyance", tier: 1, emoji: "🦩", bgTop: "#831843", bgBottom: "#EC4899", accentHex: "#F472B6", explanation: "Born gray, flamingos turn bright pink from beta-carotene pigments in algae and brine shrimp — and a flock is a 'flamboyance'!" },
   { id: "a020", name: "Penguin", group: "Bird", habitat: "Southern Hemisphere Coasts", babyName: "Chick", collective: "Waddle", tier: 1, emoji: "🐧", bgTop: "#0C4A6E", bgBottom: "#0284C7", accentHex: "#7DD3FC", explanation: "Flightless tuxedo-patterned seabirds whose wings evolved into high-speed hydrodynamic flippers." },
   { id: "a021", name: "Peacock", group: "Bird", habitat: "South Asian Forests", babyName: "Peachick", collective: "Ostentation", tier: 1, emoji: "🦚", bgTop: "#064E3B", bgBottom: "#0D9488", accentHex: "#2DD4BF", explanation: "Male Indian peafowl fan out iridescent eye-spotted train feathers spanning over 1.5 meters." },
   { id: "a022", name: "Owl", group: "Bird", habitat: "Forests Worldwide", babyName: "Owlet", collective: "Parliament", tier: 1, emoji: "🦉", bgTop: "#1E1B4B", bgBottom: "#4338CA", accentHex: "#C4B5FD", explanation: "Can swivel its head up to 270 degrees and fly silently thanks to comb-edged wing feathers — a group is a 'parliament'!" },
   { id: "a023", name: "Bald Eagle", group: "Bird", habitat: "North American Rivers", babyName: "Eaglet", collective: "Convocation", tier: 1, emoji: "🦅", bgTop: "#1E3A8A", bgBottom: "#2563EB", accentHex: "#93C5FD", explanation: "Spots prey from over 3 km away with visual acuity roughly 4–5 times sharper than humans." },
   { id: "a024", name: "Swan", group: "Bird", habitat: "Temperate Lakes", babyName: "Cygnet", collective: "Bevy", tier: 1, emoji: "🦢", bgTop: "#0F172A", bgBottom: "#1E3A8A", accentHex: "#F8FAFC", explanation: "Graceful S-necked waterfowl whose young are called cygnets." },
   { id: "a025", name: "Parrot", group: "Bird", habitat: "Tropical Rainforests", collective: "Pandemonium", tier: 1, emoji: "🦜", bgTop: "#065F46", bgBottom: "#10B981", accentHex: "#FACC15", explanation: "Famous for hooked beaks, vibrant plumage, and vocal mimicry — a noisy flock is a 'pandemonium'!" },
   { id: "a026", name: "Turkey", group: "Bird", habitat: "North American Woodlands", babyName: "Poult", collective: "Rafter", tier: 2, emoji: "🦃", bgTop: "#78350F", bgBottom: "#B45309", accentHex: "#FDE68A", explanation: "Large fan-tailed ground birds capable of bursting into short flights at over 80 km/h." },

   // Marine Life (12)
   { id: "a027", name: "Shark", group: "Marine", habitat: "Global Oceans", babyName: "Pup", collective: "Shiver", tier: 1, emoji: "🦈", bgTop: "#082F49", bgBottom: "#0369A1", accentHex: "#38BDF8", explanation: "Cartilaginous apex predators older than trees on Earth — a group of sharks is called a 'shiver'!" },
   { id: "a028", name: "Octopus", group: "Marine", habitat: "Coral Reefs & Seabeds", collective: "Consortium", tier: 1, emoji: "🐙", bgTop: "#3B0764", bgBottom: "#7E22CE", accentHex: "#E879F9", explanation: "Has three hearts, copper-based blue blood, and nine brains (one central plus one in each arm)!" },
   { id: "a029", name: "Dolphin", group: "Marine", habitat: "Coastal & Open Oceans", babyName: "Calf", collective: "Pod", tier: 1, emoji: "🐬", bgTop: "#0C4A6E", bgBottom: "#0EA5E9", accentHex: "#7DD3FC", explanation: "Highly intelligent marine mammals that give each other unique signature whistles like names." },
   { id: "a030", name: "Blue Whale", group: "Marine", habitat: "Deep Open Oceans", babyName: "Calf", collective: "Pod", tier: 1, emoji: "🐋", bgTop: "#082F49", bgBottom: "#1D4ED8", accentHex: "#60A5FA", explanation: "The largest animal ever known to live on Earth, with a heart the size of a small car." },
   { id: "a031", name: "Jellyfish", group: "Marine", habitat: "All World Oceans", collective: "Smack", tier: 1, emoji: "🪼", bgTop: "#1E1B4B", bgBottom: "#6D28D9", accentHex: "#C084FC", explanation: "95% water with no brain, heart, or bones — a bloom of jellyfish is called a 'smack'!" },
   { id: "a032", name: "Crab", group: "Marine", habitat: "Shores & Coral Reefs", collective: "Cast", tier: 1, emoji: "🦀", bgTop: "#7F1D1D", bgBottom: "#DC2626", accentHex: "#FCA5A5", explanation: "Ten-legged crustaceans whose leg joints bend sideways, making sideways scuttling effortless." },
   { id: "a033", name: "Lobster", group: "Marine", habitat: "Rocky Ocean Floors", tier: 2, emoji: "🦞", bgTop: "#7F1D1D", bgBottom: "#991B1B", accentHex: "#F87171", explanation: "Marine crustaceans with one heavy crusher claw and one sharper pincer claw." },
   { id: "a034", name: "Pufferfish", group: "Marine", habitat: "Tropical Reefs", tier: 2, emoji: "🐡", bgTop: "#0E7490", bgBottom: "#06B6D4", accentHex: "#FDE047", explanation: "Swallows water to inflate into a spiky sphere up to triple its size when threatened." },
   { id: "a035", name: "Seal", group: "Marine", habitat: "Polar & Coastal Waters", babyName: "Pup", collective: "Colony", tier: 1, emoji: "🦭", bgTop: "#0F172A", bgBottom: "#0369A1", accentHex: "#93C5FD", explanation: "Streamlined pinnipeds able to hold their breath underwater for over 30 minutes." },

   // Reptiles & Amphibians (8)
   { id: "a036", name: "Crocodile", group: "Reptile", habitat: "Tropical Rivers & Swamps", collective: "Bask", tier: 1, emoji: "🐊", bgTop: "#064E3B", bgBottom: "#15803D", accentHex: "#4ADE80", explanation: "Apex ambush reptiles possessing the strongest measured bite force in the animal kingdom." },
   { id: "a037", name: "Sea Turtle", group: "Reptile", habitat: "Tropical & Subtropical Seas", collective: "Bale", tier: 1, emoji: "🐢", bgTop: "#065F46", bgBottom: "#0D9488", accentHex: "#5EEAD4", explanation: "Navigates thousands of miles across open ocean to nest on the exact beach where it hatched." },
   { id: "a038", name: "Cobra / Snake", group: "Reptile", habitat: "Forests, Grasslands & Deserts", tier: 1, emoji: "🐍", bgTop: "#14532D", bgBottom: "#16A34A", accentHex: "#86EFAC", explanation: "Snakes 'smell' the air by flicking their forked tongues to transfer scent particles to Jacobson's organ." },
   { id: "a039", name: "Chameleon / Lizard", group: "Reptile", habitat: "Madagascar & Tropical Forests", tier: 2, emoji: "🦎", bgTop: "#065F46", bgBottom: "#65A30D", accentHex: "#BEF264", explanation: "Chameleons move each eye independently and shift color using microscopic guanine crystals in their skin." },
   { id: "a040", name: "Frog", group: "Reptile", habitat: "Wetlands & Rainforests", babyName: "Tadpole", collective: "Army", tier: 1, emoji: "🐸", bgTop: "#14532D", bgBottom: "#22C55E", accentHex: "#86EFAC", explanation: "Absorbs water directly through permeable skin and starts life as an aquatic tadpole — a group is an 'army'!" },

   // Insects & Arachnids (8)
   { id: "a041", name: "Butterfly", group: "Insect", habitat: "Meadows & Rainforests", babyName: "Caterpillar", collective: "Kaleidoscope", tier: 1, emoji: "🦋", bgTop: "#1E3A8A", bgBottom: "#38BDF8", accentHex: "#7DD3FC", explanation: "Tastes flowers with chemical sensors on its feet — and a group of butterflies is called a 'kaleidoscope'!" },
   { id: "a042", name: "Honeybee", group: "Insect", habitat: "Meadows & Hives", collective: "Swarm", tier: 1, emoji: "🐝", bgTop: "#713F12", bgBottom: "#EAB308", accentHex: "#FDE047", explanation: "Communicates the exact direction and distance of flowers to hive-mates via a figure-eight 'waggle dance'!" },
   { id: "a043", name: "Ladybug", group: "Insect", habitat: "Gardens & Fields", tier: 1, emoji: "🐞", bgTop: "#7F1D1D", bgBottom: "#DC2626", accentHex: "#FCA5A5", explanation: "Bright red-and-black spotted beetle prized by gardeners for devouring plant-eating aphids." },
   { id: "a044", name: "Scorpion", group: "Insect", habitat: "Deserts & Dry Forests", tier: 2, emoji: "🦂", bgTop: "#451A03", bgBottom: "#B45309", accentHex: "#FBBF24", explanation: "Eight-legged arachnids with pincers and a curved stinger tail that glow bright cyan under ultraviolet light!" },
   { id: "a045", name: "Spider", group: "Insect", habitat: "Every Continent Except Antarctica", tier: 1, emoji: "🕷️", bgTop: "#1E1B4B", bgBottom: "#334155", accentHex: "#94A3B8", explanation: "Spins dragline silk that is pound-for-pound roughly five times stronger than steel." },
   { id: "a046", name: "Ant", group: "Insect", habitat: "Global Terrestrial Habitats", collective: "Colony", tier: 1, emoji: "🐜", bgTop: "#451A03", bgBottom: "#78350F", accentHex: "#F59E0B", explanation: "Can lift 20 to 50 times its own body weight and navigates via chemical pheromone trails." },
];

export const ANIMAL_PATTERNS: readonly AnimalPatternEntry[] = [
   { id: "p01", animal: "Zebra", pattern: "zebra", tier: 1, explanation: "High-contrast flowing black and white stripes help confuse biting flies and predators." },
   { id: "p02", animal: "Giraffe", pattern: "giraffe", tier: 1, explanation: "Warm brown polygonal patches separated by cream reticulated lines camouflage giraffes in dappled savanna shade." },
   { id: "p03", animal: "Tiger", pattern: "tiger", tier: 1, explanation: "Bold tapered vertical black stripes across fiery orange fur break up the tiger's outline in tall grass." },
   { id: "p04", animal: "Leopard", pattern: "leopard", tier: 1, explanation: "Hollow dark brown rosette rings (unlike a cheetah's solid spots!) blend seamlessly into tree canopy light." },
   { id: "p05", animal: "Cheetah", pattern: "cheetah", tier: 2, explanation: "Solid round black dots across golden tan fur distinguish cheetahs from spotted leopards and jaguars." },
   { id: "p06", animal: "Dalmatian", pattern: "dalmatian", tier: 1, explanation: "Crisp jet-black spots scattered on a pure white coat — puppies are actually born completely white!" },
   { id: "p07", animal: "Clownfish", pattern: "clownfish", tier: 1, explanation: "Vibrant tangerine orange crossed by bold white bars outlined in black." },
   { id: "p08", animal: "Peacock", pattern: "peacock", tier: 1, explanation: "Iridescent sapphire, turquoise, and gold 'ocelli' eye-spots shimmer across the peacock's tail fan." },
   { id: "p09", animal: "Honeybee", pattern: "honeybee", tier: 1, explanation: "Geometric golden hexagonal honeycomb cells store the maximum honey with the least beeswax." },
   { id: "p10", animal: "Turtle", pattern: "turtle", tier: 1, explanation: "Interlocking olive-and-emerald hexagonal scutes form the turtle's armored dome carapace." },
   { id: "p11", animal: "Coral Snake", pattern: "coral_snake", tier: 3, explanation: "'Red touches yellow, dangerous fellow' — vivid red, yellow, and black warning bands signal venom." },
   { id: "p12", animal: "Monarch Butterfly", pattern: "monarch", tier: 2, explanation: "Stained-glass bright orange wing cells framed by black veins dotted with white speckles." },
   { id: "p13", animal: "Holstein Cow", pattern: "cow", tier: 1, explanation: "Classic organic black patches over a bright white dairy cow coat." },
   { id: "p14", animal: "Giant Panda", pattern: "panda", tier: 1, explanation: "Bold monochrome black-and-white color blocking helps pandas blend into both snow and dark forest shadows." },
   { id: "p15", animal: "Ladybug", pattern: "ladybug", tier: 1, explanation: "Glossy crimson wing covers dotted with bold black spots warn birds of its bitter defense fluid." },
   { id: "p16", animal: "Snow Leopard", pattern: "snow_leopard", tier: 2, explanation: "Smoky silver-white fur patterned with charcoal rosettes camouflages it on snowy Himalayan cliffs." },
];

const ANIMAL_BY_ID = new Map<string, AnimalEntry>(
   ANIMALS_CATALOG.map((a) => [a.id, a]),
);
const PATTERN_BY_ID = new Map<string, AnimalPatternEntry>(
   ANIMAL_PATTERNS.map((p) => [p.id, p]),
);

export function getAnimalById(id: string): AnimalEntry | undefined {
   return ANIMAL_BY_ID.get(id);
}

export function getAnimalPatternById(id: string): AnimalPatternEntry | undefined {
   return PATTERN_BY_ID.get(id);
}

export type ParsedAnimalToken =
   | { kind: "portrait"; id: string; silhouette: boolean }
   | { kind: "pattern"; id: string };

export function buildAnimalToken(id: string, silhouette = false): string {
   return silhouette ? `animal:${id}:silhouette` : `animal:${id}`;
}

export function buildAnimalPatternToken(patternId: string): string {
   return `animal:pat:${patternId}`;
}

export function parseAnimalToken(token: string | undefined | null): ParsedAnimalToken | null {
   if (!token || !token.startsWith("animal:")) return null;
   const parts = token.slice(7).split(":");
   if (parts[0] === "pat" && parts[1]) {
      return { kind: "pattern", id: parts[1].trim() };
   }
   const id = parts[0]?.trim();
   if (!id) return null;
   return { kind: "portrait", id, silhouette: parts[1] === "silhouette" };
}
