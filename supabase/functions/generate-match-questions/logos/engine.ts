// Pure-TS 8-Archetype Procedural Logos Visual Match Director
// Shared between Supabase Edge Functions and client offline fallback.
// Uses opaque anti-cheat `logo:<id>` tokens backed by bundled multi-layer SVGs (0ms load, offline-ready).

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
import { BRAND_LOGOS, getBrandLogoById } from "./brandCatalog.ts";
import {
   buildLogoToken,
   type BrandLogoEntry,
   type LogoSector,
} from "./brandTypes.ts";

export type LogoArchetype =
   | "logo_identify"
   | "logo_reverse_grid"
   | "logo_silhouette_hard"
   | "logo_color_trap"
   | "logo_country_origin"
   | "logo_industry_sector"
   | "logo_parent_owner"
   | "logo_meaning_story";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

function brandsForTier(
   tier: ProceduralTier,
   predicate?: (b: BrandLogoEntry) => boolean,
): BrandLogoEntry[] {
   const base = predicate ? BRAND_LOGOS.filter(predicate) : BRAND_LOGOS;
   const minT = tier <= 2 ? 1 : tier - 2;
   const maxT = tier;
   const narrowed = base.filter((b) => b.tier >= minT && b.tier <= maxT);
   return narrowed.length >= 6 ? narrowed : base;
}

/** Picks 3 sector/visual-rival distractor brands for a target brand */
function pickRivalBrands(
   target: BrandLogoEntry,
   rng: () => number,
   symbolOnlyRequired: boolean = true,
): BrandLogoEntry[] {
   const chosen: BrandLogoEntry[] = [];
   const usedIds = new Set<string>([target.id]);
   const usedNames = new Set<string>([target.name.toLowerCase()]);

   const tryAdd = (b: BrandLogoEntry | undefined) => {
      if (!b || usedIds.has(b.id) || usedNames.has(b.name.toLowerCase())) return;
      if (symbolOnlyRequired && !b.symbolOnly) return;
      usedIds.add(b.id);
      usedNames.add(b.name.toLowerCase());
      chosen.push(b);
   };

   if (target.similarIds?.length) {
      for (const sid of seededShuffle(target.similarIds, rng)) {
         if (chosen.length >= 3) break;
         tryAdd(getBrandLogoById(sid));
      }
   }

   if (chosen.length < 3) {
      const sameSector = seededShuffle(
         BRAND_LOGOS.filter(
            (b) =>
               b.sector === target.sector &&
               b.id !== target.id &&
               (!symbolOnlyRequired || b.symbolOnly),
         ),
         rng,
      );
      for (const b of sameSector) {
         if (chosen.length >= 3) break;
         tryAdd(b);
      }
   }

   if (chosen.length < 3) {
      const anyPool = seededShuffle(
         BRAND_LOGOS.filter(
            (b) => b.id !== target.id && (!symbolOnlyRequired || b.symbolOnly),
         ),
         rng,
      );
      for (const b of anyPool) {
         if (chosen.length >= 3) break;
         tryAdd(b);
      }
   }

   return chosen;
}

// ── 1. logo_identify (30% weight) ────────────────────────────
const IDENTIFY_PROMPTS = [
   "Which brand does this logo belong to?",
   "Identify this iconic brand emblem:",
   "Name the brand represented by this logo:",
   "Spot the brand behind this mark:",
];

const logoIdentifySpec: ArchetypeSpec<"logo_identify"> = {
   id: "logo_identify",
   weight: 2.8,
   generate(tier, rng) {
      const pool = brandsForTier(tier, (b) => b.symbolOnly);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalBrands(target, rng, true);
      const choices = finalizeChoices(
         target.name,
         rivals.map((r) => r.name),
         rng,
      );
      if (!choices) return null;
      return {
         prompt: pick(IDENTIFY_PROMPTS, rng),
         imageUrl: buildLogoToken(target.id, "normal"),
         choices,
         answer: target.name,
         explanation: `${target.name} (${target.sector}, founded in ${target.country}, ${target.foundedYear}). ${target.storyFact}`,
         conceptKey: `logo_id_${target.id}`,
      };
   },
};

// ── 2. logo_reverse_grid (20% weight — 2×2 visual logo choices!) ──
const logoReverseGridSpec: ArchetypeSpec<"logo_reverse_grid"> = {
   id: "logo_reverse_grid",
   weight: 1.9,
   generate(tier, rng) {
      const pool = brandsForTier(tier, (b) => b.symbolOnly);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalBrands(target, rng, true);
      if (rivals.length < 3) return null;

      const quartet = seededShuffle([target, ...rivals.slice(0, 3)], rng);
      return {
         prompt: `Which emblem belongs to ${target.name}?`,
         choices: quartet.map((b) => b.name),
         imageUrls: quartet.map((b) => buildLogoToken(b.id, "normal")),
         answer: target.name,
         explanation: `${target.name}'s emblem — ${target.storyFact}`,
         conceptKey: `logo_rev_${target.id}`,
      };
   },
};

// ── 3. logo_silhouette_hard (15% weight — monochrome shape test) ──
const logoSilhouetteHardSpec: ArchetypeSpec<"logo_silhouette_hard"> = {
   id: "logo_silhouette_hard",
   weight: 1.35,
   minTier: 2,
   generate(tier, rng) {
      const pool = brandsForTier(tier, (b) => b.symbolOnly);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const rivals = pickRivalBrands(target, rng, true);
      const choices = finalizeChoices(
         target.name,
         rivals.map((r) => r.name),
         rng,
      );
      if (!choices) return null;
      return {
         prompt: "Silhouette Mode — identify this brand with its color removed:",
         imageUrl: buildLogoToken(target.id, "mono"),
         choices,
         answer: target.name,
         explanation: `That silhouette is ${target.name} (signature color: ${target.colorName}). ${target.storyFact}`,
         conceptKey: `logo_mono_${target.id}`,
      };
   },
};

// ── 4. logo_color_trap (10% weight — 4-color 2×2 brand-hue trap!) ──
const COLOR_PALETTE: Array<{ name: string; hex: string }> = [
   { name: "Vibrant Red", hex: "#E11D48" },
   { name: "Electric Blue", hex: "#2563EB" },
   { name: "Emerald Green", hex: "#16A34A" },
   { name: "Royal Purple", hex: "#7C3AED" },
   { name: "Bright Orange", hex: "#EA580C" },
   { name: "Golden Yellow", hex: "#EAB308" },
   { name: "Deep Teal", hex: "#0D9488" },
   { name: "Hot Pink", hex: "#DB2777" },
];

function hexRgb(hex: string): [number, number, number] {
   const h = hex.replace("#", "");
   return [
      parseInt(h.slice(0, 2), 16) || 0,
      parseInt(h.slice(2, 4), 16) || 0,
      parseInt(h.slice(4, 6), 16) || 0,
   ];
}

function colorDistance(a: string, b: string): number {
   const [r1, g1, b1] = hexRgb(a);
   const [r2, g2, b2] = hexRgb(b);
   return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

function isDistinctiveChromatic(hex: string): boolean {
   const [r, g, b] = hexRgb(hex);
   const max = Math.max(r, g, b);
   const min = Math.min(r, g, b);
   // Require genuine saturation (exclude black/white/gray brands from color-trap rounds)
   return max - min >= 75;
}

const logoColorTrapSpec: ArchetypeSpec<"logo_color_trap"> = {
   id: "logo_color_trap",
   weight: 0.95,
   generate(tier, rng) {
      const pool = brandsForTier(
         tier,
         (b) => b.symbolOnly && b.layers.length === 1 && isDistinctiveChromatic(b.primaryHex),
      );
      if (pool.length < 2) return null;
      const target = pick(pool, rng);

      const decoyColors = seededShuffle(
         COLOR_PALETTE.filter(
            (c) =>
               c.name.toLowerCase() !== target.colorName.toLowerCase() &&
               colorDistance(c.hex, target.primaryHex) >= 120,
         ),
         rng,
      ).slice(0, 3);
      if (decoyColors.length < 3) return null;

      const variants = seededShuffle(
         [
            { label: target.colorName, hex: target.primaryHex },
            ...decoyColors.map((d) => ({ label: d.name, hex: d.hex })),
         ],
         rng,
      );

      return {
         prompt: `Spot the authentic signature brand color of ${target.name}:`,
         choices: variants.map((v) => v.label),
         imageUrls: variants.map((v) => buildLogoToken(target.id, "tint", v.hex)),
         answer: target.colorName,
         explanation: `${target.name}'s authentic brand identity uses ${target.colorName} (${target.primaryHex.toUpperCase()}).`,
         conceptKey: `logo_color_${target.id}`,
      };
   },
};

// ── 5. logo_country_origin (8% weight) ───────────────────────
const ORIGIN_COUNTRIES = [
   "United States",
   "Japan",
   "Germany",
   "Sweden",
   "United Kingdom",
   "France",
   "Italy",
   "South Korea",
   "Switzerland",
   "Netherlands",
   "Canada",
   "China",
   "Finland",
   "Denmark",
   "Spain",
   "Australia",
];

const logoCountryOriginSpec: ArchetypeSpec<"logo_country_origin"> = {
   id: "logo_country_origin",
   weight: 0.75,
   generate(tier, rng) {
      const pool = brandsForTier(tier, (b) => b.symbolOnly);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const otherCountries = seededShuffle(
         ORIGIN_COUNTRIES.filter((c) => c !== target.country),
         rng,
      );
      const choices = finalizeChoices(target.country, otherCountries, rng);
      if (!choices) return null;
      return {
         prompt: "In which country was this brand originally founded?",
         imageUrl: buildLogoToken(target.id, "normal"),
         choices,
         answer: target.country,
         explanation: `${target.name} was founded in ${target.country} in ${target.foundedYear}.`,
         conceptKey: `logo_origin_${target.id}`,
      };
   },
};

// ── 6. logo_industry_sector (5% weight) ──────────────────────
const ALL_SECTORS: LogoSector[] = [
   "Tech & Apps",
   "Automotive",
   "Sportswear & Fashion",
   "Food & Drink",
   "Gaming & Media",
   "Finance & Retail",
   "Social & AI",
   "Aviation & Energy",
];

const logoIndustrySectorSpec: ArchetypeSpec<"logo_industry_sector"> = {
   id: "logo_industry_sector",
   weight: 0.55,
   minTier: 2,
   generate(tier, rng) {
      const pool = brandsForTier(tier, (b) => b.symbolOnly && b.tier >= 2);
      if (pool.length < 4) return null;
      const target = pick(pool, rng);
      const otherSectors = seededShuffle(
         ALL_SECTORS.filter((s) => s !== target.sector),
         rng,
      );
      const choices = finalizeChoices(target.sector, otherSectors, rng);
      if (!choices) return null;
      return {
         prompt: "Which industry sector is this brand primarily known for?",
         imageUrl: buildLogoToken(target.id, "normal"),
         choices,
         answer: target.sector,
         explanation: `${target.name} is a prominent brand in ${target.sector} (founded ${target.foundedYear}, ${target.country}).`,
         conceptKey: `logo_sector_${target.id}`,
      };
   },
};

// ── 7. logo_parent_owner (6% weight) ─────────────────────────
const PARENT_GROUPS = [
   "Meta",
   "Alphabet (Google)",
   "Microsoft",
   "Apple",
   "Amazon",
   "Volkswagen Group",
   "Sony",
   "Disney",
   "Nike",
   "Stellantis",
   "ByteDance",
   "Yum! Brands",
   "PepsiCo",
   "Coca-Cola Company",
   "LVMH",
   "Tencent",
];

const logoParentOwnerSpec: ArchetypeSpec<"logo_parent_owner"> = {
   id: "logo_parent_owner",
   weight: 0.65,
   generate(tier, rng) {
      const pool = brandsForTier(tier, (b) => Boolean(b.parentCompany));
      if (pool.length < 2) return null;
      const target = pick(pool, rng);
      const owner = target.parentCompany!;
      const distractors = seededShuffle(
         PARENT_GROUPS.filter((g) => g.toLowerCase() !== owner.toLowerCase()),
         rng,
      );
      const choices = finalizeChoices(owner, distractors, rng);
      if (!choices) return null;
      return {
         prompt: "Which parent company or conglomerate owns this brand?",
         imageUrl: buildLogoToken(target.id, "normal"),
         choices,
         answer: owner,
         explanation: `${target.name} is owned by ${owner}.`,
         conceptKey: `logo_parent_${target.id}`,
      };
   },
};

// ── 8. logo_meaning_story (6% weight) ────────────────────────
interface LogoStoryQuestion {
   brandId: string;
   prompt: string;
   answer: string;
   distractors: string[];
   explanation: string;
   tier: ProceduralTier;
}

const LOGO_STORY_BANK: LogoStoryQuestion[] = [
   {
      brandId: "b015",
      prompt: "What do the four interlocking rings in Audi's iconic emblem represent?",
      answer: "Four merged German automakers (Auto Union)",
      distractors: [
         "Four-wheel drive traction",
         "The four original Olympic medals",
         "Four founder brothers",
      ],
      explanation: "Audi's four rings symbolize the 1932 Auto Union merger of Audi, DKW, Horch, and Wanderer.",
      tier: 1,
   },
   {
      brandId: "b017",
      prompt: "Mercedes-Benz's three-pointed star symbolizes dominance across which three domains?",
      answer: "Land, sea, and air",
      distractors: [
         "Speed, luxury, and safety",
         "Europe, Asia, and America",
         "Steam, petrol, and electric",
      ],
      explanation: "Gottlieb Daimler's three-pointed star stood for motorization on land, on water, and in the air.",
      tier: 1,
   },
   {
      brandId: "b016",
      prompt: "What do the blue and white quadrants inside the BMW roundel represent?",
      answer: "The state colors of Bavaria",
      distractors: [
         "A spinning airplane propeller",
         "Sky and snow over Berlin",
         "The flags of Germany and Austria",
      ],
      explanation: "The blue-and-white checks honor the Free State of Bavaria (the propeller story was a later 1929 ad!).",
      tier: 2,
   },
   {
      brandId: "b018",
      prompt: "What is hidden inside the three overlapping ovals of the Toyota emblem?",
      answer: "Every letter in the word TOYOTA",
      distractors: [
         "A steering wheel and three gears",
         "Mount Fuji and the rising sun",
         "The founder's initials K.T.",
      ],
      explanation: "The three ellipses form a stylized 'T' and contain every letter of TOYOTA, plus the bond between customer and company.",
      tier: 2,
   },
   {
      brandId: "b001",
      prompt: "Why did designer Rob Janoff add a bite mark to Apple's famous fruit silhouette?",
      answer: "For scale — so it wouldn't be mistaken for a cherry",
      distractors: [
         "As a tribute to Alan Turing",
         "Because Steve Jobs liked bitten apples",
         "To represent a computer 'byte' only",
      ],
      explanation: "Janoff added the bite primarily so tiny versions still read as an apple rather than a cherry (the byte pun was a happy bonus).",
      tier: 2,
   },
   {
      brandId: "b029",
      prompt: "The Nike Swoosh was inspired by the wings of which ancient Greek goddess?",
      answer: "Nike, goddess of victory",
      distractors: [
         "Athena, goddess of wisdom",
         "Artemis, goddess of the hunt",
         "Hermes, messenger god",
      ],
      explanation: "Carolyn Davidson designed the Swoosh in 1971 (for $35) to evoke speed, motion, and the wing of Nike.",
      tier: 1,
   },
   {
      brandId: "b030",
      prompt: "In Adidas's three-stripe mountain emblem, what does the tilted triangle shape symbolize?",
      answer: "A mountain representing challenges and goals to overcome",
      distractors: [
         "A running shoe heel",
         "Three Olympic gold medals",
         "A pyramid in Egypt",
      ],
      explanation: "The three diagonal stripes form a mountain symbolizing athletic obstacles and ambition.",
      tier: 2,
   },
   {
      brandId: "b041",
      prompt: "What mythical sea creature appears at the center of the Starbucks emblem?",
      answer: "A twin-tailed siren (mermaid)",
      distractors: ["A sea dragon", "Poseidon with a trident", "A kraken"],
      explanation: "Inspired by Seattle's maritime roots and a 16th-century Norse woodcut of a twin-tailed siren.",
      tier: 1,
   },
   {
      brandId: "b019",
      prompt: "The slanted 'H' inside Hyundai's oval emblem is stylized to resemble:",
      answer: "Two people shaking hands (company and customer)",
      distractors: [
         "A highway suspension bridge",
         "A twin-cylinder engine piston",
         "A racing checkered flag",
      ],
      explanation: "Hyundai's tilted 'H' evokes a warm handshake between customer and representative inside a global oval.",
      tier: 3,
   },
   {
      brandId: "b020",
      prompt: "What does the Japanese name 'Mitsubishi' literally mean, matching its emblem?",
      answer: "Three diamonds (water chestnuts)",
      distractors: ["Three mountains", "Rising star", "Iron horse"],
      explanation: "'Mitsu' (three) + 'hishi' (diamond/water chestnut) gave Mitsubishi its iconic three-diamond crest.",
      tier: 2,
   },
   {
      brandId: "b009",
      prompt: "What clever dual symbol forms Airbnb's emblem (called the 'Bélo')?",
      answer: "A person, location pin, heart, and the letter 'A'",
      distractors: [
         "A paper clip and house key",
         "A cloud and airplane wing",
         "Two linked infinity rings",
      ],
      explanation: "The Bélo combines a person (people), pin (places), heart (love), and 'A' (Airbnb) for 'Belong Anywhere'.",
      tier: 3,
   },
   {
      brandId: "b055",
      prompt: "What is the famous name of Discord's game-controller mascot icon?",
      answer: "Clyde",
      distractors: ["Wumpus", "Pixel", "Blip"],
      explanation: "Discord's friendly controller emblem is named Clyde (Wumpus is Discord's leafy pig mascot!).",
      tier: 3,
   },
   {
      brandId: "b052",
      prompt: "What is the name of the famous 'P' pin symbol in Pinterest's logo?",
      answer: "A map thumbtack / pushpin",
      distractors: ["A paperclip", "A fountain pen nib", "A speech bubble"],
      explanation: "The stem of Pinterest's stylized 'P' doubles as a sharp pushpin for 'pinning' ideas to boards.",
      tier: 1,
   },
   {
      brandId: "b049",
      prompt: "What does the arrow beneath the Amazon wordmark visually communicate?",
      answer: "A smile pointing from A to Z (everything in store)",
      distractors: [
         "A river bend of the Amazon",
         "Next-day express flight path",
         "A barcode scanner beam",
      ],
      explanation: "The curved arrow connects A to Z — signaling complete selection and a satisfied customer smile.",
      tier: 1,
   },
   {
      brandId: "b011",
      prompt: "What iconic San Francisco landmark inspired the vertical bars in Cisco's logo?",
      answer: "The Golden Gate Bridge",
      distractors: [
         "Sound equalizer bars",
         "Radio broadcast towers",
         "A server rack front",
      ],
      explanation: "Cisco (short for San FranCISCO) models its digital wave bars directly on the Golden Gate Bridge towers.",
      tier: 3,
   },
   {
      brandId: "b025",
      prompt: "Which iconic Italian carmaker's prancing horse originally belonged to a WWI fighter ace?",
      answer: "Ferrari",
      distractors: ["Lamborghini", "Maserati", "Alfa Romeo"],
      explanation: "Countess Baracca suggested Enzo Ferrari adopt her son Francesco Baracca's prancing horse for good luck.",
      tier: 2,
   },
];

const logoMeaningStorySpec: ArchetypeSpec<"logo_meaning_story"> = {
   id: "logo_meaning_story",
   weight: 0.65,
   generate(tier, rng) {
      const validStories = LOGO_STORY_BANK.filter(
         (s) => Boolean(getBrandLogoById(s.brandId)) && s.tier <= tier + 1,
      );
      if (validStories.length === 0) return null;
      const item = pick(validStories, rng);
      const choices = finalizeChoices(item.answer, item.distractors, rng);
      if (!choices) return null;
      return {
         prompt: item.prompt,
         imageUrl: buildLogoToken(item.brandId, "normal"),
         choices,
         answer: item.answer,
         explanation: item.explanation,
         conceptKey: `logo_story_${item.brandId}`,
      };
   },
};

export const LOGO_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<LogoArchetype>> = [
   logoIdentifySpec,
   logoReverseGridSpec,
   logoSilhouetteHardSpec,
   logoColorTrapSpec,
   logoCountryOriginSpec,
   logoIndustrySectorSpec,
   logoParentOwnerSpec,
   logoMeaningStorySpec,
];

export type LogoQuestion = ProceduralQuestion<LogoArchetype>;

export function generateProceduralLogoRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): LogoQuestion {
   return runMatchDirectorRound(LOGO_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
   });
}

export function generateLogoMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): LogoQuestion[] {
   return runMatchDirectorMatch(seed, count, LOGO_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
   });
}
