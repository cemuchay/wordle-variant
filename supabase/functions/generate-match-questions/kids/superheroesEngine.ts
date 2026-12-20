// Kid-Friendly & Teen/Adult Bridge Topic #6: Superheroes & Comics (`superheroes`)
// 0ms minimalist geometric SVG Hero Emblems (`hero:<id>`) + secret identities, cities, villains & powers!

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

export interface HeroEntry {
   id: string;
   heroName: string;
   realName: string;
   universe: "Marvel" | "DC";
   cityOrHome: string;
   villain: string;
   tier: ProceduralTier;
   bg: string;
   accent: string;
   secondary: string;
   motif:
      | "web"
      | "bat"
      | "shield_star"
      | "bolt"
      | "arc"
      | "hammer"
      | "diamond_s"
      | "trident"
      | "panther"
      | "ring"
      | "claws"
      | "tiara"
      | "eye_portal"
      | "fist";
   fact: string;
}

export const HERO_CATALOG: readonly HeroEntry[] = [
   { id: "spiderman", heroName: "Spider-Man", realName: "Peter Parker", universe: "Marvel", cityOrHome: "Queens, New York", villain: "Green Goblin", tier: 1, bg: "#B91C1C", accent: "#0F172A", secondary: "#FFFFFF", motif: "web", fact: "Bitten by a radioactive spider, Peter Parker lives by 'With great power comes great responsibility.'" },
   { id: "batman", heroName: "Batman", realName: "Bruce Wayne", universe: "DC", cityOrHome: "Gotham City", villain: "The Joker", tier: 1, bg: "#0F172A", accent: "#FACC15", secondary: "#1E293B", motif: "bat", fact: "Billionaire Bruce Wayne has no superpowers — relying on detective genius, martial arts, and gadgets." },
   { id: "superman", heroName: "Superman", realName: "Clark Kent", universe: "DC", cityOrHome: "Metropolis", villain: "Lex Luthor", tier: 1, bg: "#1D4ED8", accent: "#DC2626", secondary: "#FACC15", motif: "diamond_s", fact: "Born Kal-El on Krypton, Earth's yellow sun gives Superman flight, heat vision, and super-strength." },
   { id: "ironman", heroName: "Iron Man", realName: "Tony Stark", universe: "Marvel", cityOrHome: "Malibu / New York", villain: "The Mandarin", tier: 1, bg: "#991B1B", accent: "#38BDF8", secondary: "#FACC15", motif: "arc", fact: "Genius inventor Tony Stark powers his armored suits with a miniature Arc Reactor." },
   { id: "captain_america", heroName: "Captain America", realName: "Steve Rogers", universe: "Marvel", cityOrHome: "Brooklyn, New York", villain: "Red Skull", tier: 1, bg: "#1E3A8A", accent: "#DC2626", secondary: "#FFFFFF", motif: "shield_star", fact: "Steve Rogers wields a nearly indestructible circular Vibranium shield." },
   { id: "flash", heroName: "The Flash", realName: "Barry Allen", universe: "DC", cityOrHome: "Central City", villain: "Reverse-Flash", tier: 1, bg: "#DC2626", accent: "#FACC15", secondary: "#FFFFFF", motif: "bolt", fact: "Forensic scientist Barry Allen taps into the Speed Force to become the Fastest Man Alive!" },
   { id: "thor", heroName: "Thor", realName: "Thor Odinson", universe: "Marvel", cityOrHome: "Asgard", villain: "Loki", tier: 1, bg: "#1E293B", accent: "#38BDF8", secondary: "#CBD5E1", motif: "hammer", fact: "The Norse God of Thunder commands lightning with his enchanted hammer Mjolnir." },
   { id: "black_panther", heroName: "Black Panther", realName: "T'Challa", universe: "Marvel", cityOrHome: "Wakanda", villain: "Erik Killmonger", tier: 1, bg: "#18181B", accent: "#A855F7", secondary: "#E2E8F0", motif: "panther", fact: "King T'Challa protects the hidden high-tech African nation of Wakanda with Vibranium kinetic armor." },
   { id: "wonder_woman", heroName: "Wonder Woman", realName: "Diana Prince", universe: "DC", cityOrHome: "Themyscira", villain: "Cheetah", tier: 1, bg: "#991B1B", accent: "#FACC15", secondary: "#1D4ED8", motif: "tiara", fact: "Amazon princess Diana wields the golden Lasso of Truth and indestructible Bracelets of Submission." },
   { id: "aquaman", heroName: "Aquaman", realName: "Arthur Curry", universe: "DC", cityOrHome: "Atlantis", villain: "Black Manta", tier: 2, bg: "#0E7490", accent: "#F59E0B", secondary: "#22C55E", motif: "trident", fact: "King of Atlantis Arthur Curry commands the seven seas with his golden Trident." },
   { id: "green_lantern", heroName: "Green Lantern", realName: "Hal Jordan", universe: "DC", cityOrHome: "Coast City", villain: "Sinestro", tier: 2, bg: "#064E3B", accent: "#4ADE80", secondary: "#FFFFFF", motif: "ring", fact: "Powered by pure willpower, a Green Lantern's Power Ring conjures anything the wearer imagines!" },
   { id: "wolverine", heroName: "Wolverine", realName: "Logan (James Howlett)", universe: "Marvel", cityOrHome: "X-Mansion / Canada", villain: "Sabretooth", tier: 2, bg: "#CA8A04", accent: "#0F172A", secondary: "#E2E8F0", motif: "claws", fact: "Logan has an instant healing factor and a skeleton bonded with unbreakable Adamantium claws." },
   { id: "hulk", heroName: "The Hulk", realName: "Bruce Banner", universe: "Marvel", cityOrHome: "Dayton / Gamma Base", villain: "Abomination", tier: 1, bg: "#14532D", accent: "#4ADE80", secondary: "#7E22CE", motif: "fist", fact: "Gamma radiation transforms mild-mannered physicist Bruce Banner into the unstoppable green Hulk!" },
   { id: "doctor_strange", heroName: "Doctor Strange", realName: "Stephen Strange", universe: "Marvel", cityOrHome: "Sanctum Sanctorum", villain: "Dormammu", tier: 2, bg: "#312E81", accent: "#F59E0B", secondary: "#EF4444", motif: "eye_portal", fact: "Former surgeon Stephen Strange guards reality as the Sorcerer Supreme with the Cloak of Levitation." },
];

const HERO_MAP = new Map(HERO_CATALOG.map((h) => [h.id, h]));

export function getHeroById(id: string): HeroEntry | undefined {
   return HERO_MAP.get(id);
}

export function parseHeroToken(token: string): { id: string } | null {
   if (!token || !token.startsWith("hero:")) return null;
   const id = token.slice(5);
   if (!HERO_MAP.has(id)) return null;
   return { id };
}

export type SuperheroesArchetype =
   | "hero_emblem"
   | "hero_identity"
   | "hero_city_team"
   | "hero_villain"
   | "hero_powers_gear";

const heroEmblemSpec: ArchetypeSpec<"hero_emblem"> = {
   id: "hero_emblem",
   weight: 1.25,
   generate(tier, rng) {
      const pool = HERO_CATALOG.filter((h) => h.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const others = seededShuffle(HERO_CATALOG.filter((h) => h.id !== target.id), rng).slice(0, 3);
      if (rng() < 0.4) {
         const items = seededShuffle([target, ...others], rng);
         return {
            prompt: `Spot the emblem representing ${target.heroName}:`,
            choices: items.map((h) => h.heroName),
            answer: target.heroName,
            imageUrls: items.map((h) => `hero:${h.id}`),
            explanation: target.fact,
            conceptKey: `hero_grid_${target.id}`,
         };
      }
      const choices = finalizeChoices(target.heroName, others.map((h) => h.heroName), rng);
      if (!choices) return null;
      return {
         prompt: "Which superhero does this emblem represent?",
         choices,
         answer: target.heroName,
         imageUrl: `hero:${target.id}`,
         explanation: target.fact,
         conceptKey: `hero_emblem_${target.id}`,
      };
   },
};

const heroIdentitySpec: ArchetypeSpec<"hero_identity"> = {
   id: "hero_identity",
   weight: 1.15,
   generate(tier, rng) {
      const pool = HERO_CATALOG.filter((h) => h.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const askHero = rng() < 0.5;
      if (askHero) {
         const traps = seededShuffle(HERO_CATALOG.filter((h) => h.id !== target.id), rng)
            .slice(0, 3)
            .map((h) => h.heroName);
         const choices = finalizeChoices(target.heroName, traps, rng);
         if (!choices) return null;
         return {
            prompt: `"${target.realName}" is the secret identity of which superhero?`,
            choices,
            answer: target.heroName,
            explanation: target.fact,
            conceptKey: `hero_id_to_hero_${target.id}`,
         };
      }
      const traps = seededShuffle(HERO_CATALOG.filter((h) => h.id !== target.id), rng)
         .slice(0, 3)
         .map((h) => h.realName);
      const choices = finalizeChoices(target.realName, traps, rng);
      if (!choices) return null;
      return {
         prompt: `What is ${target.heroName}'s civilian secret identity?`,
         choices,
         answer: target.realName,
         explanation: target.fact,
         conceptKey: `hero_hero_to_id_${target.id}`,
      };
   },
};

const heroCityTeamSpec: ArchetypeSpec<"hero_city_team"> = {
   id: "hero_city_team",
   weight: 0.95,
   generate(tier, rng) {
      if (rng() < 0.55) {
         const pool = HERO_CATALOG.filter((h) => h.tier <= tier + 1);
         const target = pick(pool, rng);
         const traps = seededShuffle(
            HERO_CATALOG.filter((h) => h.id !== target.id && h.cityOrHome !== target.cityOrHome),
            rng,
         )
            .slice(0, 3)
            .map((h) => h.cityOrHome);
         const choices = finalizeChoices(target.cityOrHome, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which city or realm is ${target.heroName} most famous for protecting?`,
            choices,
            answer: target.cityOrHome,
            explanation: `${target.heroName} protects ${target.cityOrHome} (${target.universe}).`,
            conceptKey: `hero_city_${target.id}`,
         };
      }
      const teams: readonly { prompt: string; answer: string; traps: string[]; note: string; key: string }[] = [
         { prompt: "Which superhero team unites Iron Man, Captain America, Thor, and Hulk?", answer: "The Avengers", traps: ["Justice League", "X-Men", "Teen Titans"], note: "Stan Lee and Jack Kirby debuted The Avengers in 1963!", key: "hero_team_avengers" },
         { prompt: "Which DC super-team unites Batman, Superman, Wonder Woman, and The Flash?", answer: "Justice League", traps: ["The Avengers", "Fantastic Four", "Guardians of the Galaxy"], note: "The Justice League of America first teamed up in 1960.", key: "hero_team_jl" },
         { prompt: "Professor Charles Xavier leads which team of gifted mutant heroes?", answer: "X-Men", traps: ["Avengers", "Suicide Squad", "Watchmen"], note: "Wolverine, Storm, Cyclops, and Jean Grey fight for mutant-human peace as the X-Men.", key: "hero_team_xmen" },
         { prompt: "Star-Lord, Gamora, Rocket Raccoon, and Groot form which cosmic team?", answer: "Guardians of the Galaxy", traps: ["Fantastic Four", "Justice League", "Inhumans"], note: "'I am Groot!' — the misfit cosmic heroes debuted in 2014's smash hit movie.", key: "hero_team_gotg" },
         { prompt: "Robin, Starfire, Raven, Cyborg, and Beast Boy belong to which young hero team?", answer: "Teen Titans", traps: ["X-Men", "Young Avengers", "Runaways"], note: "The Teen Titans live in the giant T-shaped Titans Tower!", key: "hero_team_titans" },
      ];
      const item = pick(teams, rng);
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

const heroVillainSpec: ArchetypeSpec<"hero_villain"> = {
   id: "hero_villain",
   weight: 0.95,
   generate(tier, rng) {
      const pool = HERO_CATALOG.filter((h) => h.tier <= tier + 1);
      const target = pick(pool, rng);
      const traps = seededShuffle(HERO_CATALOG.filter((h) => h.id !== target.id), rng)
         .slice(0, 3)
         .map((h) => h.heroName);
      const choices = finalizeChoices(target.heroName, traps, rng);
      if (!choices) return null;
      return {
         prompt: `"${target.villain}" is an iconic arch-villain of which superhero?`,
         choices,
         answer: target.heroName,
         explanation: `${target.villain} famously clashes with ${target.heroName} in ${target.universe} comics!`,
         conceptKey: `hero_vil_${target.id}`,
      };
   },
};

const HERO_GEAR_FACTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What rare Wakandan metal absorbs vibrations and forms Captain America's shield?", answer: "Vibranium", traps: ["Kryptonite", "Titanium", "Uru"], note: "A giant Vibranium meteorite crashed into Wakanda millennia ago!", key: "hero_g_vibranium" },
   { tier: 1, prompt: "Which glowing green mineral from Superman's homeworld drains his powers?", answer: "Kryptonite", traps: ["Vibranium", "Adamantium", "Unobtanium"], note: "Kryptonite comes from radioactive fragments of the destroyed planet Krypton.", key: "hero_g_kryptonite" },
   { tier: 1, prompt: "What is the name of Thor's enchanted hammer that only 'the worthy' can lift?", answer: "Mjolnir", traps: ["Stormbreaker", "Excalibur", "Gungnir"], note: "Forged in the heart of a dying star, Mjolnir returns straight to Thor's hand!", key: "hero_g_mjolnir" },
   { tier: 1, prompt: "How many Infinity Stones did Thanos collect to snap half the universe?", answer: "6 stones", traps: ["4 stones", "5 stones", "8 stones"], note: "Space, Mind, Reality, Power, Time, and Soul — all 6 fit the Infinity Gauntlet!", key: "hero_g_6stones" },
   { tier: 2, prompt: "Which virtually indestructible fictional metal coats Wolverine's claws and skeleton?", answer: "Adamantium", traps: ["Vibranium", "Kryptonite", "Mithril"], note: "Weapon X bonded liquid Adamantium to Logan's bones.", key: "hero_g_adamantium" },
   { tier: 2, prompt: "What golden weapon forces anyone bound by Wonder Woman to tell the truth?", answer: "Lasso of Truth", traps: ["Golden Whip", "Sword of Light", "Chain of Zeus"], note: "Forged by Hephaestus from Aphrodite's Golden Girdle, it compels absolute honesty.", key: "hero_g_lasso" },
   { tier: 2, prompt: "Which young Brooklyn hero shares the Spider-Man mantle with invisibility and 'venom blast' shocks?", answer: "Miles Morales", traps: ["Miguel O'Hara", "Ben Reilly", "Eddie Brock"], note: "Miles Morales stars in the Oscar-winning 'Spider-Man: Into the Spider-Verse'!", key: "hero_g_miles" },
   { tier: 3, prompt: "Which legendary Marvel Comics writer co-created Spider-Man, X-Men, Hulk, and the Avengers?", answer: "Stan Lee", traps: ["Bob Kane", "Alan Moore", "Frank Miller"], note: "Stan Lee's joyful cameos became a beloved tradition across Marvel movies ('Excelsior!').", key: "hero_g_stanlee" },
   { tier: 3, prompt: "What technology allows Ant-Man and The Wasp to shrink to insect size or grow into giants?", answer: "Pym Particles", traps: ["Gamma Rays", "Cosmic Rays", "Chaos Magic"], note: "Discovered by Dr. Hank Pym, Pym Particles alter the space between atoms!", key: "hero_g_pym" },
];

const heroPowersGearSpec: ArchetypeSpec<"hero_powers_gear"> = {
   id: "hero_powers_gear",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = HERO_GEAR_FACTS.filter((g) => g.tier <= tier);
      const item = pick(eligible.length ? eligible : HERO_GEAR_FACTS, rng);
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

export const SUPERHEROES_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<SuperheroesArchetype>> = [
   heroEmblemSpec,
   heroIdentitySpec,
   heroCityTeamSpec,
   heroVillainSpec,
   heroPowersGearSpec,
];

export type SuperheroesQuestion = ProceduralQuestion<SuperheroesArchetype>;

export function generateSuperheroesRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): SuperheroesQuestion {
   return runMatchDirectorRound(SUPERHEROES_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateSuperheroesMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): SuperheroesQuestion[] {
   return runMatchDirectorMatch(seed, count, SUPERHEROES_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
