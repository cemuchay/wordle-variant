import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pickCleanDistractors, selectTieredItem } from "../distractorUtils.ts";

interface PluralEntry {
   singular: string;
   plural: string;
   distractors: readonly [string, string, string];
   tier: DifficultyTier;
   rule: string;
}

// Strictly unambiguous plurals — NO dual-valid traps like "cactuses" or "octopuses" marked wrong!
const IRREGULAR_PLURALS: readonly PluralEntry[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   { singular: "child", plural: "children", distractors: ["childs", "childrens", "childes"], tier: 1, rule: `"Child" keeps an Old English -ren plural → "children".` },
   { singular: "mouse", plural: "mice", distractors: ["mouses", "mices", "mousen"], tier: 1, rule: `"Mouse" changes its interior vowel → "mice".` },
   { singular: "goose", plural: "geese", distractors: ["gooses", "geeses", "goosen"], tier: 1, rule: `"Goose" mutates oo → ee → "geese".` },
   { singular: "tooth", plural: "teeth", distractors: ["tooths", "teeths", "toothes"], tier: 1, rule: `"Tooth" mutates oo → ee → "teeth".` },
   { singular: "sheep", plural: "sheep", distractors: ["sheeps", "sheepes", "shoop"], tier: 1, rule: `"Sheep" is a zero-plural noun — singular and plural are identical.` },
   { singular: "deer", plural: "deer", distractors: ["deers", "deeres", "deeren"], tier: 1, rule: `"Deer" is unchanged in the plural ("one deer, ten deer").` },
   { singular: "knife", plural: "knives", distractors: ["knifes", "knive", "knifves"], tier: 1, rule: `Nouns ending in -fe commonly change f → v + es → "knives".` },
   { singular: "loaf", plural: "loaves", distractors: ["loafs", "loafes", "loavies"], tier: 1, rule: `"Loaf" changes f → v + es → "loaves".` },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   { singular: "ox", plural: "oxen", distractors: ["oxes", "oxs", "oxens"], tier: 2, rule: `"Ox" preserves the Old English -en plural → "oxen".` },
   { singular: "crisis", plural: "crises", distractors: ["crisises", "crisi", "crisae"], tier: 2, rule: `Greek nouns ending in -is shift to -es in the plural → "crises".` },
   { singular: "oasis", plural: "oases", distractors: ["oasises", "oasi", "oasae"], tier: 2, rule: `Greek -is → -es plural pattern: oasis → "oases".` },
   { singular: "thesis", plural: "theses", distractors: ["thesises", "thesi", "thesae"], tier: 2, rule: `Greek -is → -es plural pattern: thesis → "theses".` },
   { singular: "analysis", plural: "analyses", distractors: ["analysises", "analysi", "analysae"], tier: 2, rule: `Greek -is → -es plural pattern: analysis → "analyses".` },
   { singular: "aircraft", plural: "aircraft", distractors: ["aircrafts", "aircraftes", "aircreft"], tier: 2, rule: `"Aircraft" is invariable in the plural ("five aircraft").` },
   { singular: "species", plural: "species", distractors: ["specieses", "specii", "specia"], tier: 2, rule: `"Species" is the same in both singular and plural.` },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   { singular: "phenomenon", plural: "phenomena", distractors: ["phenomenons", "phenomenas", "phenomeni"], tier: 3, rule: `Greek -on → -a: one phenomenon, many "phenomena".` },
   { singular: "criterion", plural: "criteria", distractors: ["criterions", "criterias", "criterii"], tier: 3, rule: `Greek -on → -a: one criterion, several "criteria".` },
   { singular: "bacterium", plural: "bacteria", distractors: ["bacteriums", "bacterias", "bacterii"], tier: 3, rule: `Latin -um → -a: one bacterium, billions of "bacteria".` },
   { singular: "diagnosis", plural: "diagnoses", distractors: ["diagnosises", "diagnosi", "diagnosae"], tier: 3, rule: `Greek -is → -es: diagnosis → "diagnoses".` },
   { singular: "axis", plural: "axes", distractors: ["axises", "axi", "axae"], tier: 3, rule: `Latin/Greek -is → -es: axis → "axes" (pronounced AK-seez).` },
   { singular: "louse", plural: "lice", distractors: ["louses", "lices", "lousen"], tier: 3, rule: `Like "mouse → mice", "louse" mutates to "lice".` },
   { singular: "passerby", plural: "passersby", distractors: ["passerbys", "passerbies", "passersbys"], tier: 3, rule: `In compound nouns, pluralize the head noun ("passer") → "passersby".` },
   { singular: "mother-in-law", plural: "mothers-in-law", distractors: ["mother-in-laws", "mothers-in-laws", "mother-ins-law"], tier: 3, rule: `Pluralize the principal noun ("mother"), not "law" → "mothers-in-law".` },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   { singular: "stimulus", plural: "stimuli", distractors: ["stimuluses", "stimula", "stimulae"], tier: 4, rule: `Latin masculine -us → -i: stimulus → "stimuli".` },
   { singular: "alumnus", plural: "alumni", distractors: ["alumnuses", "alumna", "alumnii"], tier: 4, rule: `Latin masculine -us → -i: alumnus → "alumni" (male or mixed group).` },
   { singular: "alumna", plural: "alumnae", distractors: ["alumnas", "alumni", "alumnaes"], tier: 4, rule: `Latin feminine -a → -ae: alumna → "alumnae".` },
   { singular: "vertebra", plural: "vertebrae", distractors: ["vertebri", "vertebraes", "vertebrum"], tier: 4, rule: `Latin feminine -a → -ae: vertebra → "vertebrae".` },
   { singular: "larva", plural: "larvae", distractors: ["larvi", "larvaes", "larvum"], tier: 4, rule: `Latin feminine -a → -ae: larva → "larvae".` },
   { singular: "parenthesis", plural: "parentheses", distractors: ["parenthesises", "parenthesi", "parenthesae"], tier: 4, rule: `Greek -is → -es: parenthesis → "parentheses".` },
   { singular: "attorney general", plural: "attorneys general", distractors: ["attorney generals", "attorneys generals", "attornies general"], tier: 4, rule: `"Attorney" is the head noun ("general" is a postpositive adjective) → "attorneys general".` },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   { singular: "erratum", plural: "errata", distractors: ["erratums", "erratas", "errati"], tier: 5, rule: `Latin -um → -a: an erratum (printing error) becomes "errata".` },
   { singular: "genus", plural: "genera", distractors: ["genuses", "geni", "genae"], tier: 5, rule: `Latin third-declension plural: genus → "genera".` },
   { singular: "opus", plural: "opera", distractors: ["opusi", "opae", "opuses'"], tier: 5, rule: `The classical Latin plural of "opus" (a work) is "opera".` },
   { singular: "codex", plural: "codices", distractors: ["codexes", "codexi", "codicae"], tier: 5, rule: `Latin -ex → -ices: codex → "codices".` },
   { singular: "graffito", plural: "graffiti", distractors: ["graffitos", "graffita", "graffites"], tier: 5, rule: `Italian masculine -o → -i: one graffito, many "graffiti".` },
   { singular: "paparazzo", plural: "paparazzi", distractors: ["paparazzos", "paparazza", "paparazzes"], tier: 5, rule: `Italian -o → -i: a single photographer is a "paparazzo"; plural is "paparazzi".` },
   { singular: "court-martial", plural: "courts-martial", distractors: ["court-martials", "courts-martials", "courtes-martial"], tier: 5, rule: `"Court" is the head noun and "martial" is the modifier → "courts-martial".` },
];

interface CollectiveEntry {
   id: string;
   animal: string;
   collective: string;
   tier: DifficultyTier;
   note: string;
}

const COLLECTIVE_NOUNS: readonly CollectiveEntry[] = [
   { id: "lions", animal: "lions", collective: "pride", tier: 1, note: `A group of lions is famously called a "pride".` },
   { id: "wolves", animal: "wolves", collective: "pack", tier: 1, note: `Wolves hunt together in a "pack".` },
   { id: "bees", animal: "bees", collective: "swarm", tier: 1, note: `A moving group of bees is a "swarm".` },
   { id: "fish", animal: "fish", collective: "school", tier: 1, note: `Fish swimming together form a "school" (or shoal).` },
   { id: "whales", animal: "whales", collective: "pod", tier: 2, note: `Whales and dolphins travel in a "pod".` },
   { id: "geese", animal: "geese on the ground", collective: "gaggle", tier: 2, note: `Geese on the ground form a "gaggle" (in flight, a "skein").` },
   { id: "ants", animal: "ants", collective: "colony", tier: 2, note: `Ants live and work together in a "colony".` },
   { id: "crows", animal: "crows", collective: "murder", tier: 3, note: `A flock of crows is famously known as a "murder".` },
   { id: "owls", animal: "owls", collective: "parliament", tier: 3, note: `Owls — symbols of wisdom — gather in a "parliament".` },
   { id: "giraffes", animal: "giraffes", collective: "tower", tier: 3, note: `Standing tall together, giraffes form a "tower".` },
   { id: "monkeys", animal: "monkeys", collective: "troop", tier: 3, note: `A social group of monkeys is called a "troop".` },
   { id: "rhinos", animal: "rhinoceroses", collective: "crash", tier: 4, note: `A group of charging rhinos is called a "crash".` },
   { id: "flamingos", animal: "flamingos", collective: "flamboyance", tier: 4, note: `Flamingos gather in a "flamboyance" — fitting their bright plumage!` },
   { id: "tigers", animal: "tigers", collective: "ambush", tier: 4, note: `A group of tigers is called an "ambush" (or a "streak").` },
   { id: "hyenas", animal: "hyenas", collective: "cackle", tier: 4, note: `Named for their eerie laugh, hyenas form a "cackle".` },
   { id: "parrots", animal: "parrots", collective: "pandemonium", tier: 5, note: `A noisy flock of parrots is aptly called a "pandemonium".` },
   { id: "bears", animal: "bears", collective: "sleuth", tier: 5, note: `A group of bears is traditionally called a "sleuth" (or "sloth").` },
   { id: "lemurs", animal: "lemurs", collective: "conspiracy", tier: 5, note: `A group of lemurs is delightfully termed a "conspiracy".` },
   { id: "larks", animal: "larks", collective: "exaltation", tier: 5, note: `A singing flock of larks is an "exaltation".` },
   { id: "hippos", animal: "hippopotamuses", collective: "bloat", tier: 5, note: `A group of hippos lounging in water is called a "bloat".` },
];

const ALL_COLLECTIVES = COLLECTIVE_NOUNS.map((c) => c.collective);

export function generatePluralsAndCollectives(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   const useCollective = rng() < 0.38;

   if (useCollective) {
      const item = selectTieredItem(
         COLLECTIVE_NOUNS,
         tier,
         rng,
         excludedConcepts,
         (c) => `coll:${c.id}`,
      );
      const distractors = pickCleanDistractors(item.collective, ALL_COLLECTIVES, 3, rng);
      return {
         type: "english_plural",
         prompt: `What is the collective noun for a group of ${item.animal}?`,
         answer: item.collective,
         distractors,
         explanation: item.note,
         difficulty: item.tier,
         conceptKey: `coll:${item.id}`,
      };
   }

   const entry = selectTieredItem(
      IRREGULAR_PLURALS,
      tier,
      rng,
      excludedConcepts,
      (p) => `plural:${p.singular}`,
   );
   return {
      type: "english_plural",
      prompt: `What is the correct plural of "${entry.singular}"?`,
      answer: entry.plural,
      distractors: [...entry.distractors],
      explanation: entry.rule,
      difficulty: entry.tier,
      conceptKey: `plural:${entry.singular}`,
      // Zero-plurals (sheep/deer/species/aircraft) intentionally match the prompt word!
      allowAnswerInPrompt: entry.singular === entry.plural,
   };
}
