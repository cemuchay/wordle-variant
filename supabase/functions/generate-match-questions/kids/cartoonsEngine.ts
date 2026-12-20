// Kid-Friendly & Nostalgia Topic #4: Cartoons & Animated Worlds (`cartoons_animation`)
// Disney, Pixar, Pokémon, SpongeBob, Tom & Jerry, Bluey, Avatar, Shrek & Studio Ghibli.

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

export type CartoonsArchetype =
   | "toon_emoji_clue"
   | "toon_character"
   | "toon_world_show"
   | "toon_sidekick_villain"
   | "toon_studio_classic";

interface ToonEmojiPuzzle {
   id: string;
   emojis: string;
   bgTop: string;
   bgBot: string;
   answer: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}

const TOON_EMOJI_PUZZLES: readonly ToonEmojiPuzzle[] = [
   { id: "lion_king", emojis: "🦁👑🌅", bgTop: "#9A3412", bgBot: "#451A03", answer: "The Lion King", traps: ["Madagascar", "Jungle Book", "Tarzan"], tier: 1, note: "Simba rises at Pride Rock to become king of the Pride Lands!" },
   { id: "frozen", emojis: "❄️👸⛄", bgTop: "#0284C7", bgBot: "#1E3A8A", answer: "Frozen", traps: ["Tangled", "Brave", "Moana"], tier: 1, note: "Elsa, Anna, and snowman Olaf star in Disney's Frozen." },
   { id: "finding_nemo", emojis: "🐠🔍🌊", bgTop: "#0369A1", bgBot: "#082F49", answer: "Finding Nemo", traps: ["Shark Tale", "Luca", "Moana"], tier: 1, note: "Marlin crosses the ocean with Dory to find his clownfish son Nemo." },
   { id: "spongebob", emojis: "🧽🍍🦀", bgTop: "#CA8A04", bgBot: "#0369A1", answer: "SpongeBob SquarePants", traps: ["Finding Nemo", "Adventure Time", "Gumball"], tier: 1, note: "Who lives in a pineapple under the sea? SpongeBob SquarePants!" },
   { id: "ratatouille", emojis: "🐀👨‍🍳🇫🇷", bgTop: "#7C2D12", bgBot: "#1E293B", answer: "Ratatouille", traps: ["The Aristocats", "Bolt", "Zootopia"], tier: 1, note: "Remy dreams of becoming Paris's greatest chef in Pixar's Ratatouille." },
   { id: "up", emojis: "🎈🏠👴", bgTop: "#2563EB", bgBot: "#1E1B4B", answer: "Up", traps: ["Inside Out", "Soul", "Coco"], tier: 1, note: "Carl ties thousands of balloons to his house to fly to Paradise Falls." },
   { id: "toy_story", emojis: "🤠🚀🧸", bgTop: "#1D4ED8", bgBot: "#7C2D12", answer: "Toy Story", traps: ["Monsters, Inc.", "Cars", "Wreck-It Ralph"], tier: 1, note: "Woody and Buzz Lightyear lead Andy's secret living toys!" },
   { id: "shrek", emojis: "👹🐴🏰", bgTop: "#365314", bgBot: "#1A2E05", answer: "Shrek", traps: ["Kung Fu Panda", "How to Train Your Dragon", "Tangled"], tier: 1, note: "An ogre and his talking Donkey set off to rescue Princess Fiona." },
   { id: "cars", emojis: "🏎️⚡🏁", bgTop: "#991B1B", bgBot: "#1F2937", answer: "Cars", traps: ["Turbo", "Planes", "Big Hero 6"], tier: 1, note: "Lightning McQueen speeds into Radiator Springs in Pixar's Cars." },
   { id: "kung_fu_panda", emojis: "🐼🥋🍜", bgTop: "#B45309", bgBot: "#1C1917", answer: "Kung Fu Panda", traps: ["Mulan", "Turning Red", "Raya"], tier: 1, note: "Noodle-loving panda Po becomes the legendary Dragon Warrior!" },
   { id: "moana", emojis: "🌊⛵🌺", bgTop: "#0F766E", bgBot: "#0C4A6E", answer: "Moana", traps: ["Lilo & Stitch", "Encanto", "Luca"], tier: 1, note: "Moana sails across the Pacific with demigod Maui to restore Te Fiti's heart." },
   { id: "pokemon", emojis: "⚡🐭🔴", bgTop: "#A16207", bgBot: "#1E293B", answer: "Pokémon", traps: ["Digimon", "Sonic", "Naruto"], tier: 1, note: "Pikachu, Poké Balls, and Ash Ketchum's quest to catch 'em all!" },
   { id: "coco", emojis: "🎸💀🌼", bgTop: "#6B21A8", bgBot: "#431407", answer: "Coco", traps: ["Encanto", "The Book of Life", "Soul"], tier: 2, note: "Miguel journeys through the marigold-lit Land of the Dead in Pixar's Coco." },
   { id: "wall_e", emojis: "🤖🌱🚀", bgTop: "#475569", bgBot: "#0F172A", answer: "WALL-E", traps: ["Big Hero 6", "The Iron Giant", "Robots"], tier: 2, note: "A lonely trash-compacting robot discovers a living plant on future Earth." },
   { id: "spirited_away", emojis: "🐉🛁👧", bgTop: "#0F766E", bgBot: "#3B0764", answer: "Spirited Away", traps: ["My Neighbor Totoro", "Howl's Moving Castle", "Ponyo"], tier: 2, note: "Chihiro works at a magical spirit bathhouse in Hayao Miyazaki's masterpiece." },
   { id: "encanto", emojis: "🕯️🦋🏡", bgTop: "#9D174D", bgBot: "#3B0764", answer: "Encanto", traps: ["Coco", "Tangled", "Wish"], tier: 2, note: "Mirabel fights to save the magical Casita candle of the Madrigal family!" },
   { id: "inside_out", emojis: "😊😢😡", bgTop: "#4F46E5", bgBot: "#1E1B4B", answer: "Inside Out", traps: ["Soul", "Elemental", "Turning Red"], tier: 2, note: "Joy, Sadness, Anger, Fear, and Disgust run headquarters inside Riley's mind." },
   { id: "avatar_tla", emojis: "💨🌊🪨🔥", bgTop: "#0369A1", bgBot: "#7C2D12", answer: "Avatar: The Last Airbender", traps: ["Ben 10", "Dragon Ball Z", "Teen Titans"], tier: 2, note: "Aang must master Air, Water, Earth, and Fire to restore balance to the four nations." },
];

const toonEmojiClueSpec: ArchetypeSpec<"toon_emoji_clue"> = {
   id: "toon_emoji_clue",
   weight: 1.25,
   generate(tier, rng) {
      const pool = TOON_EMOJI_PUZZLES.filter((p) => p.tier <= Math.max(2, tier));
      const item = pick(pool.length ? pool : TOON_EMOJI_PUZZLES, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: "Name this animated movie or cartoon from the emoji clue:",
         choices,
         answer: item.answer,
         imageUrl: `card:${item.bgTop.slice(1)}:${item.bgBot.slice(1)}:${item.emojis}`,
         explanation: item.note,
         conceptKey: `toon_emoji_${item.id}`,
      };
   },
};

const TOON_CHARACTERS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which yellow electric Pokémon is Ash Ketchum's iconic best friend?", answer: "Pikachu", traps: ["Charmander", "Squirtle", "Bulbasaur"], note: "Pikachu is Pokémon #025 and the global mascot of the franchise!", key: "toon_c_pikachu" },
   { tier: 1, prompt: "Which classic cartoon cat spends every episode chasing a clever brown mouse named Jerry?", answer: "Tom", traps: ["Sylvester", "Garfield", "Felix"], note: "Tom & Jerry debuted in 1940 and won 7 Academy Awards for Best Animated Short.", key: "toon_c_tom" },
   { tier: 1, prompt: "In 'Toy Story', what is the name of the space ranger who shouts 'To infinity and beyond!'?", answer: "Buzz Lightyear", traps: ["Woody", "Rex", "Slinky"], note: "Buzz Lightyear was named after Apollo 11 astronaut Buzz Aldrin!", key: "toon_c_buzz" },
   { tier: 1, prompt: "Which cheerful blue Australian Heeler puppy stars with her sister Bingo in a beloved kids' series?", answer: "Bluey", traps: ["Peppa Pig", "Chase", "Scooby-Doo"], note: "Bluey is set in Brisbane, Australia and adored by kids and parents alike!", key: "toon_c_bluey" },
   { tier: 1, prompt: "Which carrot-munching rabbit asks 'Eh, what's up, Doc?'?", answer: "Bugs Bunny", traps: ["Daffy Duck", "Roger Rabbit", "Peter Rabbit"], note: "Bugs Bunny is the iconic star of Warner Bros.' Looney Tunes.", key: "toon_c_bugs" },
   { tier: 1, prompt: "In 'Finding Nemo', what kind of fish is Nemo?", answer: "Clownfish", traps: ["Blue Tang", "Goldfish", "Pufferfish"], note: "Nemo is an orange-and-white clownfish; Dory is a royal blue tang!", key: "toon_c_nemo" },
   { tier: 1, prompt: "Which mystery-solving Great Dane loves 'Scooby Snacks'?", answer: "Scooby-Doo", traps: ["Pluto", "Snoopy", "Clifford"], note: "Scooby-Doo and Shaggy travel with the Mystery Inc. gang in the Mystery Machine.", key: "toon_c_scooby" },
   { tier: 2, prompt: "Which 10-year-old hero uses an alien watch called the Omnitrix to transform into 10 aliens?", answer: "Ben 10 (Ben Tennyson)", traps: ["Danny Phantom", "Jake Long", "Rex Salazar"], note: "Created by Man of Action for Cartoon Network, Ben 10 debuted in 2005.", key: "toon_c_ben10" },
   { tier: 2, prompt: "Which forgetful blue fish helps Marlin cross the ocean in 'Finding Nemo'?", answer: "Dory", traps: ["Crush", "Gill", "Pearl"], note: "Dory got her own Pixar sequel, 'Finding Dory', in 2016.", key: "toon_c_dory" },
   { tier: 2, prompt: "In 'Zootopia', what species is Officer Judy Hopps?", answer: "Rabbit", traps: ["Fox", "Sloth", "Cheetah"], note: "Judy Hopps is Zootopia's first bunny police officer, teamed up with fox Nick Wilde.", key: "toon_c_judy" },
   { tier: 2, prompt: "Which inflatable white healthcare robot says 'Hello, I am Baymax'?", answer: "Baymax (Big Hero 6)", traps: ["WALL-E", "EVE", "Bender"], note: "Tadashi created Baymax to care for Hiro in Disney's 'Big Hero 6'.", key: "toon_c_baymax" },
   { tier: 3, prompt: "In 'Avatar: The Last Airbender', what is the name of Aang's giant six-legged flying bison?", answer: "Appa", traps: ["Momo", "Naga", "Pabu"], note: "'Yip yip!' gets Appa airborne; Momo is Aang's winged lemur.", key: "toon_c_appa" },
   { tier: 3, prompt: "Which famous Studio Ghibli forest spirit waits at a rainy bus stop with an umbrella?", answer: "Totoro", traps: ["No-Face", "Calcifer", "Ponyo"], note: "My Neighbor Totoro (1988) is Studio Ghibli's official company mascot!", key: "toon_c_totoro" },
   { tier: 4, prompt: "In 'Phineas and Ferb', what is Perry the Platypus's secret spy codename?", answer: "Agent P", traps: ["Agent X", "Agent 007", "Agent O"], note: "When Perry puts on his fedora, he battles Dr. Doofenshmirtz as Agent P!", key: "toon_c_agentp" },
];

const toonCharacterSpec: ArchetypeSpec<"toon_character"> = {
   id: "toon_character",
   weight: 1.15,
   generate(tier, rng) {
      const eligible = TOON_CHARACTERS.filter((c) => c.tier <= tier && c.tier >= Math.max(1, tier - 2));
      const fallback = TOON_CHARACTERS.filter((c) => c.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : TOON_CHARACTERS, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const TOON_WORLDS: readonly { place: string; show: string; tier: ProceduralTier; note: string }[] = [
   { place: "Bikini Bottom", show: "SpongeBob SquarePants", tier: 1, note: "Home of the Krusty Krab, Jellyfish Fields, and SpongeBob's pineapple!" },
   { place: "Arendelle", show: "Frozen", tier: 1, note: "Elsa and Anna's fjord kingdom inspired by Norway." },
   { place: "Pride Rock", show: "The Lion King", tier: 1, note: "The sweeping rock overlook where Rafiki presents newborn Simba." },
   { place: "Radiator Springs", show: "Cars", tier: 1, note: "The cozy Route 66 desert town where Lightning McQueen meets Mater." },
   { place: "Hundred Acre Wood", show: "Winnie the Pooh", tier: 1, note: "Where Pooh, Piglet, Tigger, and Eeyore go on honey adventures." },
   { place: "Springfield", show: "The Simpsons", tier: 1, note: "Home of Homer, Marge, Bart, Lisa, and Maggie Simpson." },
   { place: "Adventure Bay", show: "PAW Patrol", tier: 1, note: "Ryder and his rescue pups protect Adventure Bay!" },
   { place: "Monstropolis", show: "Monsters, Inc.", tier: 2, note: "The monster city powered first by screams and later by kids' laughter!" },
   { place: "Kanto Region", show: "Pokémon", tier: 2, note: "Ash Ketchum's home region starting in Pallet Town." },
   { place: "Isle of Berk", show: "How to Train Your Dragon", tier: 2, note: "Where Hiccup befriends Toothless the Night Fury." },
   { place: "Ba Sing Se", show: "Avatar: The Last Airbender", tier: 3, note: "The massive walled capital of the Earth Kingdom." },
   { place: "Gravity Falls", show: "Gravity Falls", tier: 3, note: "The mysterious Oregon town where Dipper and Mabel stay at the Mystery Shack." },
];

const toonWorldShowSpec: ArchetypeSpec<"toon_world_show"> = {
   id: "toon_world_show",
   weight: 1.0,
   generate(tier, rng) {
      const pool = TOON_WORLDS.filter((w) => w.tier <= tier);
      const target = pick(pool.length ? pool : TOON_WORLDS, rng);
      const distractors = seededShuffle(TOON_WORLDS.filter((w) => w.show !== target.show), rng)
         .slice(0, 3)
         .map((w) => w.show);
      const choices = finalizeChoices(target.show, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `Which cartoon or animated film is set in "${target.place}"?`,
         choices,
         answer: target.show,
         explanation: target.note,
         conceptKey: `toon_world_${target.place}`,
      };
   },
};

const TOON_DUOS_VILLAINS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "In 'The Lion King', which meerkat & warthog duo teach Simba 'Hakuna Matata'?", answer: "Timon & Pumbaa", traps: ["Zazu & Rafiki", "Shenzi & Banzai", "Woody & Buzz"], note: "Hakuna Matata means 'no worries' in Swahili!", key: "toon_v_timon" },
   { tier: 1, prompt: "Who is the tiny green villain constantly trying to steal the Krabby Patty secret formula?", answer: "Plankton", traps: ["Squidward", "Patrick Star", "Mr. Krabs"], note: "Sheldon J. Plankton runs the rival Chum Bucket across the street!", key: "toon_v_plankton" },
   { tier: 1, prompt: "Who is Simba's scheming uncle in 'The Lion King'?", answer: "Scar", traps: ["Jafar", "Gaston", "Hades"], note: "Scar's villain song 'Be Prepared' is one of Disney's most iconic!", key: "toon_v_scar" },
   { tier: 1, prompt: "In 'Pokémon', which bumbling trio (with talking Meowth) always tries to steal Pikachu?", answer: "Team Rocket", traps: ["Team Magma", "Team Aqua", "Team Plasma"], note: "Jessie, James, and Meowth blast off again in nearly every classic episode!", key: "toon_v_rocket" },
   { tier: 2, prompt: "Who is the sea witch who steals Ariel's voice in 'The Little Mermaid'?", answer: "Ursula", traps: ["Maleficent", "Cruella de Vil", "Mother Gothel"], note: "Ursula sings 'Poor Unfortunate Souls' in exchange for human legs.", key: "toon_v_ursula" },
   { tier: 2, prompt: "Who is the super-fan-turned-villain in Pixar's 'The Incredibles'?", answer: "Syndrome", traps: ["Vector", "Megamind", "Lotso"], note: "Buddy Pine grew up into Syndrome — and learned Edna Mode's rule: 'No capes!'", key: "toon_v_syndrome" },
   { tier: 2, prompt: "In 'Aladdin', who is the hilarious blue Genie's magical home?", answer: "A golden oil lamp", traps: ["A flying carpet", "A crystal ball", "A treasure chest"], note: "Rubbing the magic lamp grants three wishes (with a few clever Genie rules).", key: "toon_v_genie" },
   { tier: 3, prompt: "In 'The Lion King', which wise mandrill holds baby Simba aloft on Pride Rock?", answer: "Rafiki", traps: ["Zazu", "Mufasa", "Kovu"], note: "'Rafiki' literally means 'friend' in Swahili!", key: "toon_v_rafiki" },
   { tier: 3, prompt: "In 'Despicable Me', what yellow gibberish-speaking helpers work for Gru?", answer: "Minions", traps: ["Smurfs", "Oompa Loompas", "Gremlins"], note: "Kevin, Stuart, and Bob love bananas and speak hilarious 'Minionese'!", key: "toon_v_minions" },
];

const toonSidekickVillainSpec: ArchetypeSpec<"toon_sidekick_villain"> = {
   id: "toon_sidekick_villain",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = TOON_DUOS_VILLAINS.filter((v) => v.tier <= tier);
      const item = pick(eligible.length ? eligible : TOON_DUOS_VILLAINS, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const TOON_STUDIO_FACTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which iconic animated character is Walt Disney's official mascot?", answer: "Mickey Mouse", traps: ["Donald Duck", "Goofy", "Pluto"], note: "Mickey Mouse debuted in 'Steamboat Willie' in 1928 — one of the first sound cartoons!", key: "toon_s_mickey" },
   { tier: 1, prompt: "Which famous Pixar film (1995) was the WORLD'S FIRST fully computer-animated feature movie?", answer: "Toy Story", traps: ["Shrek", "Finding Nemo", "Monsters, Inc."], note: "Toy Story revolutionized cinema and launched Pixar's legendary streak.", key: "toon_s_toystory" },
   { tier: 2, prompt: "Which animation studio is famous for its jumping desk lamp mascot ('Luxo Jr.')?", answer: "Pixar", traps: ["DreamWorks", "Illumination", "Studio Ghibli"], note: "Luxo Jr. hops on top of the letter 'I' in Pixar's opening logo!", key: "toon_s_pixar" },
   { tier: 2, prompt: "Which animation studio's logo shows a boy fishing from a crescent moon?", answer: "DreamWorks", traps: ["Pixar", "Sony Pictures", "Blue Sky"], note: "DreamWorks created Shrek, Kung Fu Panda, Madagascar, and How to Train Your Dragon.", key: "toon_s_dreamworks" },
   { tier: 2, prompt: "Which Disney song became a worldwide anthem sung by Elsa on an ice mountain?", answer: "Let It Go", traps: ["A Whole New World", "How Far I'll Go", "Circle of Life"], note: "'Let It Go' won the Academy Award for Best Original Song in 2014.", key: "toon_s_letitgo" },
   { tier: 3, prompt: "Who co-founded Japan's legendary Studio Ghibli and directed 'Spirited Away'?", answer: "Hayao Miyazaki", traps: ["Akira Toriyama", "Makoto Shinkai", "Osamu Tezuka"], note: "'Spirited Away' became the first hand-drawn non-English film to win Best Animated Feature!", key: "toon_s_miyazaki" },
   { tier: 3, prompt: "Which 1937 film was Walt Disney's very FIRST full-length animated feature movie?", answer: "Snow White and the Seven Dwarfs", traps: ["Pinocchio", "Cinderella", "Bambi"], note: "Snow White won an honorary Oscar — one full-size statuette plus seven tiny ones!", key: "toon_s_snowwhite" },
   { tier: 4, prompt: "What animation technique takes photos one tiny movement at a time using clay or puppets (like 'Wallace & Gromit')?", answer: "Stop-motion", traps: ["Rotoscoping", "Cel shading", "Motion capture"], note: "Stop-motion animators move physical models millimeters per frame (24 frames = 1 second!).", key: "toon_s_stopmotion" },
];

const toonStudioClassicSpec: ArchetypeSpec<"toon_studio_classic"> = {
   id: "toon_studio_classic",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = TOON_STUDIO_FACTS.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : TOON_STUDIO_FACTS, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

export const CARTOONS_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<CartoonsArchetype>> = [
   toonEmojiClueSpec,
   toonCharacterSpec,
   toonWorldShowSpec,
   toonSidekickVillainSpec,
   toonStudioClassicSpec,
];

export type CartoonsQuestion = ProceduralQuestion<CartoonsArchetype>;

export function generateCartoonsRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): CartoonsQuestion {
   return runMatchDirectorRound(CARTOONS_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateCartoonsMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): CartoonsQuestion[] {
   return runMatchDirectorMatch(seed, count, CARTOONS_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
