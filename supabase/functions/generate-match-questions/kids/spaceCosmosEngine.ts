// Kid-Friendly Visual Topic #1: Space & Solar System (`space_cosmos`)
// 0ms SVG Planet cards, Moon Phases, Star Constellations + procedural order/size + cosmic trivia.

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

export interface SpaceBodyEntry {
   id: string;
   name: string;
   orderFromSun: number; // 0 = Sun, 1..8 planets, 9 = Pluto, 10 = Moon
   tier: ProceduralTier;
   kind: "star" | "rocky" | "gas_giant" | "ice_giant" | "dwarf" | "moon";
   nickname: string;
   moonsLabel: string;
   fact: string;
   primaryColor: string;
   secondaryColor: string;
   hasRings?: boolean;
}

export const SPACE_BODIES: readonly SpaceBodyEntry[] = [
   { id: "sun", name: "The Sun", orderFromSun: 0, tier: 1, kind: "star", nickname: "Our Star", moonsLabel: "8 planets", fact: "The Sun holds 99.86% of the Solar System's entire mass!", primaryColor: "#F59E0B", secondaryColor: "#FEF08A" },
   { id: "mercury", name: "Mercury", orderFromSun: 1, tier: 1, kind: "rocky", nickname: "The Swift Planet", moonsLabel: "0 moons", fact: "Mercury is the closest planet to the Sun and finishes a year in just 88 Earth days.", primaryColor: "#94A3B8", secondaryColor: "#64748B" },
   { id: "venus", name: "Venus", orderFromSun: 2, tier: 1, kind: "rocky", nickname: "Earth's Hot Twin", moonsLabel: "0 moons", fact: "Venus is the hottest planet (~465°C) due to its thick greenhouse atmosphere.", primaryColor: "#FBBF24", secondaryColor: "#D97706" },
   { id: "earth", name: "Earth", orderFromSun: 3, tier: 1, kind: "rocky", nickname: "The Blue Marble", moonsLabel: "1 moon", fact: "Earth is the third planet from the Sun and the only known world with liquid surface oceans and life.", primaryColor: "#2563EB", secondaryColor: "#22C55E" },
   { id: "mars", name: "Mars", orderFromSun: 4, tier: 1, kind: "rocky", nickname: "The Red Planet", moonsLabel: "2 moons", fact: "Iron oxide dust gives Mars its red glow; it is home to Olympus Mons, the tallest volcano.", primaryColor: "#DC2626", secondaryColor: "#991B1B" },
   { id: "jupiter", name: "Jupiter", orderFromSun: 5, tier: 1, kind: "gas_giant", nickname: "King of Planets", moonsLabel: "95+ moons", fact: "Jupiter is the largest planet — its Great Red Spot is a storm wider than Earth!", primaryColor: "#EA580C", secondaryColor: "#FDE68A" },
   { id: "saturn", name: "Saturn", orderFromSun: 6, tier: 1, kind: "gas_giant", nickname: "The Ringed Jewel", moonsLabel: "146+ moons", fact: "Saturn's dazzling rings are made of billions of ice and rock chunks; it could float in water!", primaryColor: "#EAB308", secondaryColor: "#FEF3C7", hasRings: true },
   { id: "uranus", name: "Uranus", orderFromSun: 7, tier: 2, kind: "ice_giant", nickname: "The Sideways Planet", moonsLabel: "28 moons", fact: "Uranus rotates sideways on a 98° tilt, making it roll around the Sun like a barrel.", primaryColor: "#38BDF8", secondaryColor: "#BAE6FD", hasRings: true },
   { id: "neptune", name: "Neptune", orderFromSun: 8, tier: 2, kind: "ice_giant", nickname: "The Windy Giant", moonsLabel: "16 moons", fact: "Neptune is the farthest major planet from the Sun, with supersonic winds over 2,000 km/h.", primaryColor: "#1D4ED8", secondaryColor: "#60A5FA" },
   { id: "pluto", name: "Pluto", orderFromSun: 9, tier: 2, kind: "dwarf", nickname: "The Heart Dwarf Planet", moonsLabel: "5 moons", fact: "Reclassified as a dwarf planet in 2006, Pluto features a giant nitrogen-ice heart (Tombaugh Regio).", primaryColor: "#D6D3D1", secondaryColor: "#A8A29E" },
   { id: "moon", name: "Earth's Moon", orderFromSun: 10, tier: 1, kind: "moon", nickname: "Luna", moonsLabel: "Orbits Earth", fact: "The Moon's gravity drives Earth's ocean tides and is the only other world humans have walked on.", primaryColor: "#CBD5E1", secondaryColor: "#94A3B8" },
];

export interface MoonPhaseEntry {
   id: string;
   name: string;
   tier: ProceduralTier;
   note: string;
}

export const MOON_PHASES: readonly MoonPhaseEntry[] = [
   { id: "full", name: "Full Moon", tier: 1, note: "The entire Earth-facing side of the Moon is illuminated by the Sun." },
   { id: "new", name: "New Moon", tier: 1, note: "The Moon sits between Earth and the Sun, leaving its near side dark." },
   { id: "first_quarter", name: "First Quarter", tier: 1, note: "The right half of the Moon is lit as it grows (waxes) toward Full Moon." },
   { id: "last_quarter", name: "Third (Last) Quarter", tier: 2, note: "The left half is lit as the Moon shrinks (wanes) back toward New Moon." },
   { id: "waxing_crescent", name: "Waxing Crescent", tier: 2, note: "A slim bright sliver on the right side just after New Moon." },
   { id: "waning_crescent", name: "Waning Crescent", tier: 3, note: "The final shrinking sliver on the left side just before New Moon." },
   { id: "waxing_gibbous", name: "Waxing Gibbous", tier: 3, note: "More than half lit on the right, growing toward a Full Moon." },
   { id: "waning_gibbous", name: "Waning Gibbous", tier: 4, note: "More than half lit on the left, just past Full Moon." },
];

export interface ConstellationEntry {
   id: string;
   name: string;
   nickname: string;
   tier: ProceduralTier;
   stars: readonly [number, number, number][]; // x, y, r in 0..120 x 0..90
   edges: readonly [number, number][];
   fact: string;
}

export const CONSTELLATIONS: readonly ConstellationEntry[] = [
   {
      id: "orion",
      name: "Orion",
      nickname: "The Hunter",
      tier: 1,
      stars: [[34, 16, 3.2], [86, 18, 2.8], [50, 44, 2.6], [60, 46, 2.6], [70, 48, 2.6], [38, 74, 2.8], [82, 72, 3.3]],
      edges: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
      fact: "Orion is famous for its 3 straight Belt stars and bright Betelgeuse and Rigel.",
   },
   {
      id: "big_dipper",
      name: "Big Dipper (Ursa Major)",
      nickname: "The Great Bear",
      tier: 1,
      stars: [[18, 36, 2.8], [38, 30, 2.8], [56, 38, 2.8], [72, 46, 2.8], [74, 68, 2.8], [102, 66, 2.8], [104, 44, 3.1]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      fact: "Its two outer bowl stars point straight to Polaris, the North Star!",
   },
   {
      id: "cassiopeia",
      name: "Cassiopeia",
      nickname: "The W-Shaped Queen",
      tier: 2,
      stars: [[18, 30, 3.0], [38, 62, 3.0], [60, 40, 3.1], [82, 66, 2.9], [104, 28, 3.0]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
      fact: "Cassiopeia's unmistakable 'W' (or 'M') shape circles opposite the Big Dipper.",
   },
   {
      id: "crux",
      name: "Southern Cross (Crux)",
      nickname: "Southern Navigator",
      tier: 2,
      stars: [[60, 16, 3.0], [60, 76, 3.4], [34, 44, 2.9], [86, 40, 3.0]],
      edges: [[0, 1], [2, 3]],
      fact: "Crux is the smallest constellation and appears on Australia's, Brazil's, and New Zealand's flags!",
   },
   {
      id: "scorpius",
      name: "Scorpius",
      nickname: "The Scorpion",
      tier: 2,
      stars: [[24, 20, 2.6], [34, 32, 2.6], [46, 30, 3.3], [58, 42, 2.6], [68, 56, 2.6], [82, 70, 2.6], [96, 66, 2.8], [94, 54, 2.8]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
      fact: "Scorpius features a curved stinger tail and the fiery red supergiant star Antares.",
   },
   {
      id: "cygnus",
      name: "Cygnus",
      nickname: "The Northern Cross / Swan",
      tier: 3,
      stars: [[60, 14, 3.2], [60, 42, 2.8], [60, 76, 2.9], [24, 38, 2.8], [96, 46, 2.8]],
      edges: [[0, 1], [1, 2], [3, 1], [1, 4]],
      fact: "Cygnus flies right down the Milky Way, anchored by the brilliant star Deneb.",
   },
   {
      id: "leo",
      name: "Leo",
      nickname: "The Lion",
      tier: 3,
      stars: [[26, 26, 2.6], [38, 18, 2.6], [48, 28, 2.6], [40, 42, 2.6], [42, 60, 3.3], [78, 56, 2.8], [96, 44, 3.0], [74, 40, 2.6]],
      edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3]],
      fact: "Leo's head forms a backwards question mark ('The Sickle') ending at bright star Regulus.",
   },
   {
      id: "gemini",
      name: "Gemini",
      nickname: "The Twins",
      tier: 3,
      stars: [[42, 16, 3.2], [78, 18, 3.2], [38, 42, 2.6], [76, 44, 2.6], [32, 72, 2.7], [82, 74, 2.7]],
      edges: [[0, 1], [0, 2], [2, 4], [1, 3], [3, 5], [2, 3]],
      fact: "Gemini's twin stick-figures are crowned by bright stars Castor and Pollux.",
   },
];

const BODY_MAP = new Map(SPACE_BODIES.map((b) => [b.id, b]));
const MOON_MAP = new Map(MOON_PHASES.map((m) => [m.id, m]));
const CONST_MAP = new Map(CONSTELLATIONS.map((c) => [c.id, c]));

export function getSpaceBodyById(id: string): SpaceBodyEntry | undefined {
   return BODY_MAP.get(id);
}
export function getMoonPhaseById(id: string): MoonPhaseEntry | undefined {
   return MOON_MAP.get(id);
}
export function getConstellationById(id: string): ConstellationEntry | undefined {
   return CONST_MAP.get(id);
}

export type ParsedSpaceToken =
   | { kind: "planet"; id: string }
   | { kind: "moon"; id: string }
   | { kind: "const"; id: string };

export function parseSpaceToken(token: string): ParsedSpaceToken | null {
   if (!token || !token.startsWith("space:")) return null;
   const parts = token.split(":");
   if (parts.length < 3) return null;
   const [, kind, id] = parts;
   if (kind === "planet" && BODY_MAP.has(id)) return { kind: "planet", id };
   if (kind === "moon" && MOON_MAP.has(id)) return { kind: "moon", id };
   if (kind === "const" && CONST_MAP.has(id)) return { kind: "const", id };
   return null;
}

export type SpaceCosmosArchetype =
   | "space_planet_visual"
   | "space_moon_phase"
   | "space_constellation"
   | "space_solar_order"
   | "space_missions_facts";

const spacePlanetVisualSpec: ArchetypeSpec<"space_planet_visual"> = {
   id: "space_planet_visual",
   weight: 1.25,
   generate(tier, rng) {
      const pool = SPACE_BODIES.filter((b) => b.tier <= tier + 1);
      const target = pick(pool, rng);
      const others = seededShuffle(SPACE_BODIES.filter((b) => b.id !== target.id), rng).slice(0, 3);
      const useGrid = rng() < 0.42;

      if (useGrid) {
         const items = seededShuffle([target, ...others], rng);
         const choices = items.map((i) => i.name);
         const imageUrls = items.map((i) => `space:planet:${i.id}`);
         return {
            prompt: `Tap the picture of ${target.name}:`,
            choices,
            answer: target.name,
            imageUrls,
            explanation: target.fact,
            conceptKey: `space_grid_${target.id}`,
         };
      }

      const choices = finalizeChoices(target.name, others.map((o) => o.name), rng);
      if (!choices) return null;
      return {
         prompt: "Which celestial body is shown here?",
         choices,
         answer: target.name,
         imageUrl: `space:planet:${target.id}`,
         explanation: target.fact,
         conceptKey: `space_vis_${target.id}`,
      };
   },
};

const spaceMoonPhaseSpec: ArchetypeSpec<"space_moon_phase"> = {
   id: "space_moon_phase",
   weight: 1.0,
   generate(tier, rng) {
      const pool = MOON_PHASES.filter((m) => m.tier <= tier);
      const target = pick(pool.length ? pool : MOON_PHASES, rng);
      const distractors = seededShuffle(MOON_PHASES.filter((m) => m.id !== target.id), rng)
         .slice(0, 3)
         .map((m) => m.name);
      const choices = finalizeChoices(target.name, distractors, rng);
      if (!choices) return null;
      return {
         prompt: "Which phase of the Moon is shown?",
         choices,
         answer: target.name,
         imageUrl: `space:moon:${target.id}`,
         explanation: target.note,
         conceptKey: `space_moon_${target.id}`,
      };
   },
};

const spaceConstellationSpec: ArchetypeSpec<"space_constellation"> = {
   id: "space_constellation",
   weight: 0.9,
   generate(tier, rng) {
      const pool = CONSTELLATIONS.filter((c) => c.tier <= Math.max(2, tier));
      const target = pick(pool.length ? pool : CONSTELLATIONS, rng);
      const distractors = seededShuffle(CONSTELLATIONS.filter((c) => c.id !== target.id), rng)
         .slice(0, 3)
         .map((c) => c.name);
      const choices = finalizeChoices(target.name, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `Spot this star pattern (${target.nickname}):`,
         choices,
         answer: target.name,
         imageUrl: `space:const:${target.id}`,
         explanation: target.fact,
         conceptKey: `space_const_${target.id}`,
      };
   },
};

const EIGHT_PLANETS = SPACE_BODIES.filter((b) => b.orderFromSun >= 1 && b.orderFromSun <= 8);
const ORDINALS = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

const spaceSolarOrderSpec: ArchetypeSpec<"space_solar_order"> = {
   id: "space_solar_order",
   weight: 1.05,
   generate(tier, rng) {
      const mode = Math.floor(rng() * 3);
      if (mode === 0) {
         const p = pick(EIGHT_PLANETS, rng);
         const distractors = seededShuffle(EIGHT_PLANETS.filter((o) => o.id !== p.id), rng)
            .slice(0, 3)
            .map((o) => o.name);
         const choices = finalizeChoices(p.name, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `Which planet is the ${ORDINALS[p.orderFromSun]} planet from the Sun?`,
            choices,
            answer: p.name,
            explanation: `Order from the Sun: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune (${p.name} is #${p.orderFromSun}).`,
            conceptKey: `space_order_${p.id}`,
         };
      }
      if (mode === 1) {
         const idx = Math.floor(rng() * (EIGHT_PLANETS.length - 1));
         const cur = EIGHT_PLANETS[idx];
         const next = EIGHT_PLANETS[idx + 1];
         const distractors = seededShuffle(
            EIGHT_PLANETS.filter((o) => o.id !== next.id && o.id !== cur.id),
            rng,
         )
            .slice(0, 3)
            .map((o) => o.name);
         const choices = finalizeChoices(next.name, distractors, rng);
         if (!choices) return null;
         return {
            prompt: `Moving outward from the Sun, which planet comes right AFTER ${cur.name}?`,
            choices,
            answer: next.name,
            explanation: `${next.name} (#${next.orderFromSun}) orbits immediately beyond ${cur.name} (#${cur.orderFromSun}).`,
            conceptKey: `space_after_${cur.id}`,
         };
      }
      const p = pick(EIGHT_PLANETS.filter((b) => b.tier <= tier + 1), rng);
      const distractors = seededShuffle(EIGHT_PLANETS.filter((o) => o.id !== p.id), rng)
         .slice(0, 3)
         .map((o) => o.name);
      const choices = finalizeChoices(p.name, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `Which planet is nicknamed "${p.nickname}"?`,
         choices,
         answer: p.name,
         explanation: p.fact,
         conceptKey: `space_nick_${p.id}`,
      };
   },
};

const COSMIC_TRIVIA: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   distractors: string[];
   explanation: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which galaxy is our Solar System located inside?", answer: "The Milky Way", distractors: ["Andromeda", "Whirlpool", "Sombrero"], explanation: "Earth orbits the Sun inside a spiral arm of the Milky Way galaxy.", key: "space_f_milkyway" },
   { tier: 1, prompt: "Who was the FIRST human to walk on the Moon in 1969?", answer: "Neil Armstrong", distractors: ["Yuri Gagarin", "Buzz Aldrin", "John Glenn"], explanation: "Neil Armstrong stepped onto the Moon during Apollo 11 on July 20, 1969.", key: "space_f_armstrong" },
   { tier: 1, prompt: "Which planet is the LARGEST in our Solar System?", answer: "Jupiter", distractors: ["Saturn", "Neptune", "Earth"], explanation: "Jupiter is so massive that over 1,300 Earths could fit inside it!", key: "space_f_largest" },
   { tier: 1, prompt: "What force keeps planets orbiting around the Sun?", answer: "Gravity", distractors: ["Magnetism", "Friction", "Wind"], explanation: "The Sun's immense gravitational pull keeps all 8 planets in orbit.", key: "space_f_gravity" },
   { tier: 1, prompt: "What happens during a Solar Eclipse?", answer: "The Moon blocks sunlight from reaching Earth", distractors: ["Earth blocks the Sun from Jupiter", "Mars hides the Moon", "The Sun turns off briefly"], explanation: "During a solar eclipse, the Moon passes directly between the Sun and Earth.", key: "space_f_solar_eclipse" },
   { tier: 1, prompt: "How long does it take Earth to complete ONE full orbit around the Sun?", answer: "1 year (365¼ days)", distractors: ["24 hours", "28 days", "10 years"], explanation: "One full revolution around the Sun defines an Earth year; one spin is 24 hours.", key: "space_f_year" },
   { tier: 2, prompt: "Who was the first human to travel into outer space (1961)?", answer: "Yuri Gagarin", distractors: ["Neil Armstrong", "Alan Shepard", "Valentina Tereshkova"], explanation: "Soviet cosmonaut Yuri Gagarin orbited Earth aboard Vostok 1 in April 1961.", key: "space_f_gagarin" },
   { tier: 2, prompt: "Which planet is the HOTTEST in our Solar System despite not being closest to the Sun?", answer: "Venus", distractors: ["Mercury", "Mars", "Jupiter"], explanation: "Venus's thick carbon dioxide clouds trap heat in a runaway greenhouse effect (~465°C).", key: "space_f_hottest" },
   { tier: 2, prompt: "Roughly how long does sunlight take to travel from the Sun to Earth?", answer: "8 minutes", distractors: ["1 second", "24 hours", "1 year"], explanation: "Light travels ~300,000 km/s across 150 million km in about 8 minutes 20 seconds.", key: "space_f_sunlight_8m" },
   { tier: 2, prompt: "What does a 'Light-Year' actually measure?", answer: "Distance", distractors: ["Time", "Star temperature", "Planet weight"], explanation: "A light-year is the distance light travels in one year (~9.46 trillion km).", key: "space_f_lightyear" },
   { tier: 2, prompt: "What is the giant ring of rocky asteroids orbiting between Mars and Jupiter called?", answer: "The Asteroid Belt", distractors: ["The Kuiper Ring", "The Milky Ring", "The Ozone Layer"], explanation: "Millions of rocky remnants orbit between Mars and Jupiter in the Asteroid Belt.", key: "space_f_asteroid_belt" },
   { tier: 2, prompt: "What is the name of the giant space laboratory orbiting ~400 km above Earth?", answer: "International Space Station (ISS)", distractors: ["Hubble Station", "Apollo Base", "Voyager Dock"], explanation: "Astronauts have lived continuously aboard the ISS since November 2000.", key: "space_f_iss" },
   { tier: 3, prompt: "What is the tallest volcano in the entire Solar System (3× Mt. Everest, on Mars)?", answer: "Olympus Mons", distractors: ["Mauna Kea", "Mount Vesuvius", "Maxwell Montes"], explanation: "Olympus Mons on Mars rises nearly 22 km high!", key: "space_f_olympus" },
   { tier: 3, prompt: "Which NASA infrared space telescope launched in 2021 to see the earliest galaxies?", answer: "James Webb Space Telescope", distractors: ["Hubble", "Kepler", "Voyager 1"], explanation: "JWST orbits 1.5 million km away with a 6.5-meter gold-coated hexagonal mirror.", key: "space_f_jwst" },
   { tier: 3, prompt: "Which giant moon of Saturn has a thick nitrogen atmosphere and liquid methane lakes?", answer: "Titan", distractors: ["Europa", "Phobos", "Triton"], explanation: "Titan is larger than Mercury and the only moon with a dense atmosphere and surface rivers.", key: "space_f_titan" },
   { tier: 4, prompt: "What is the closest star to Earth AFTER the Sun?", answer: "Proxima Centauri", distractors: ["Sirius", "Betelgeuse", "Polaris"], explanation: "Proxima Centauri is a red dwarf just 4.24 light-years away.", key: "space_f_proxima" },
   { tier: 4, prompt: "What is the boundary around a black hole beyond which even light cannot escape?", answer: "Event Horizon", distractors: ["Roche Limit", "Oort Cloud", "Corona"], explanation: "Once matter or light crosses the Event Horizon, escape velocity exceeds the speed of light.", key: "space_f_event_horizon" },
   { tier: 5, prompt: "Which spacecraft became the first human-made object to enter interstellar space in 2012?", answer: "Voyager 1", distractors: ["New Horizons", "Pioneer 10", "Cassini"], explanation: "Launched in 1977, Voyager 1 crossed the heliopause and still radios faint signals back!", key: "space_f_voyager1" },
];

const spaceMissionsFactsSpec: ArchetypeSpec<"space_missions_facts"> = {
   id: "space_missions_facts",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = COSMIC_TRIVIA.filter((q) => q.tier <= tier && q.tier >= Math.max(1, tier - 2));
      const fallback = COSMIC_TRIVIA.filter((q) => q.tier <= tier);
      const item = pick(eligible.length ? eligible : fallback.length ? fallback : COSMIC_TRIVIA, rng);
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

export const SPACE_COSMOS_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<SpaceCosmosArchetype>> = [
   spacePlanetVisualSpec,
   spaceMoonPhaseSpec,
   spaceConstellationSpec,
   spaceSolarOrderSpec,
   spaceMissionsFactsSpec,
];

export type SpaceCosmosQuestion = ProceduralQuestion<SpaceCosmosArchetype>;

export function generateSpaceCosmosRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): SpaceCosmosQuestion {
   return runMatchDirectorRound(SPACE_COSMOS_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateSpaceCosmosMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): SpaceCosmosQuestion[] {
   return runMatchDirectorMatch(seed, count, SPACE_COSMOS_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
