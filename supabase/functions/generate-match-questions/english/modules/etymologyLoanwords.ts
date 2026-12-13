import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import { pick, pickCleanDistractors, selectTieredItem } from "../distractorUtils.ts";

interface LoanwordEntry {
   id: string;
   word: string;
   origin: string;
   tier: DifficultyTier;
   gloss: string;
}

interface BlendEntry {
   id: string;
   blend: string;
   parts: string;
   tier: DifficultyTier;
   distractors: readonly [string, string, string];
   explanation: string;
}

interface ContranymEntry {
   id: string;
   word: string;
   tier: DifficultyTier;
   opposites: string;
   distractors: readonly [string, string, string];
   explanation: string;
}

const ALL_ORIGINS = [
   "Japanese",
   "Arabic",
   "German",
   "French",
   "Italian",
   "Spanish",
   "Sanskrit",
   "Hindi",
   "Swahili",
   "Czech",
   "Turkish",
   "Persian",
   "Dutch",
   "Old Norse",
   "Greek",
   "Russian",
   "Portuguese",
   "Malay",
] as const;

const LOANWORD_BANK: readonly LoanwordEntry[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   { id: "tsunami", word: "tsunami", origin: "Japanese", tier: 1, gloss: "giant ocean wave (tsu + nami)" },
   { id: "piano", word: "piano", origin: "Italian", tier: 1, gloss: "short for pianoforte (soft-loud)" },
   { id: "kindergarten", word: "kindergarten", origin: "German", tier: 1, gloss: "literally 'children's garden'" },
   { id: "safari", word: "safari", origin: "Swahili", tier: 1, gloss: "an overland expedition or journey" },
   { id: "ballet", word: "ballet", origin: "French", tier: 1, gloss: "classical theatrical dance form" },
   { id: "patio", word: "patio", origin: "Spanish", tier: 1, gloss: "an open courtyard or terrace" },
   { id: "karaoke", word: "karaoke", origin: "Japanese", tier: 1, gloss: "literally 'empty orchestra'" },
   { id: "pasta", word: "pasta", origin: "Italian", tier: 1, gloss: "dough made from wheat flour" },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   { id: "algebra", word: "algebra", origin: "Arabic", tier: 2, gloss: "from al-jabr (reunion of broken parts)" },
   { id: "jungle", word: "jungle", origin: "Hindi", tier: 2, gloss: "from jangal (wild uncultivated land)" },
   { id: "origami", word: "origami", origin: "Japanese", tier: 2, gloss: "paper folding (ori + kami)" },
   { id: "sofa", word: "sofa", origin: "Arabic", tier: 2, gloss: "from suffah (a raised carpeted bench)" },
   { id: "solo", word: "solo", origin: "Italian", tier: 2, gloss: "performed alone (from Latin solus)" },
   { id: "chef", word: "chef", origin: "French", tier: 2, gloss: "literally 'head' or chief cook" },
   { id: "plaza", word: "plaza", origin: "Spanish", tier: 2, gloss: "a public city square" },
   { id: "guru", word: "guru", origin: "Sanskrit", tier: 2, gloss: "a revered teacher or spiritual guide" },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   { id: "robot", word: "robot", origin: "Czech", tier: 3, gloss: "from robota (forced work), coined in 1920" },
   { id: "avatar", word: "avatar", origin: "Sanskrit", tier: 3, gloss: "from avatara (descent of a deity)" },
   { id: "kiosk", word: "kiosk", origin: "Turkish", tier: 3, gloss: "from kosk (a garden pavilion)" },
   { id: "shampoo", word: "shampoo", origin: "Hindi", tier: 3, gloss: "from champo (to press or massage)" },
   { id: "yacht", word: "yacht", origin: "Dutch", tier: 3, gloss: "from jaght (a swift light vessel)" },
   { id: "sky", word: "sky", origin: "Old Norse", tier: 3, gloss: "originally meant 'cloud' in Old Norse" },
   { id: "bazaar", word: "bazaar", origin: "Persian", tier: 3, gloss: "a bustling marketplace of stalls" },
   { id: "tundra", word: "tundra", origin: "Russian", tier: 3, gloss: "treeless Arctic plain (via Kildin Sami)" },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   { id: "bungalow", word: "bungalow", origin: "Hindi", tier: 4, gloss: "from bangla (a Bengal-style single-story house)" },
   { id: "entrepreneur", word: "entrepreneur", origin: "French", tier: 4, gloss: "from entreprendre (to undertake)" },
   { id: "fiasco", word: "fiasco", origin: "Italian", tier: 4, gloss: "literally 'a glass flask', used for a total flop" },
   { id: "zenith", word: "zenith", origin: "Arabic", tier: 4, gloss: "from samt al-ras (path above the head)" },
   { id: "amok", word: "amok", origin: "Malay", tier: 4, gloss: "rushing about in wild frenzy" },
   { id: "mammoth", word: "mammoth", origin: "Russian", tier: 4, gloss: "entered English via 18th-century Russian mamont" },
   { id: "cookie", word: "cookie", origin: "Dutch", tier: 4, gloss: "from koekje (literally 'little cake')" },
   { id: "pajama_check", word: "checkmate", origin: "Persian", tier: 4, gloss: "from shah mat ('the king is helpless')" },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   { id: "schadenfreude", word: "schadenfreude", origin: "German", tier: 5, gloss: "pleasure at another's misfortune (Schaden + Freude)" },
   { id: "nadir", word: "nadir", origin: "Arabic", tier: 5, gloss: "from nazir (opposite point below the observer)" },
   { id: "juggernaut", word: "juggernaut", origin: "Sanskrit", tier: 5, gloss: "from Jagannatha ('lord of the world')" },
   { id: "kudos", word: "kudos", origin: "Greek", tier: 5, gloss: "singular Greek noun meaning glory or acclaim" },
   { id: "berserk", word: "berserk", origin: "Old Norse", tier: 5, gloss: "from berserkr (bear-shirt warrior)" },
   { id: "tycoon", word: "tycoon", origin: "Japanese", tier: 5, gloss: "from taikun ('great lord')" },
   { id: "marmalade", word: "marmalade", origin: "Portuguese", tier: 5, gloss: "from marmelo (quince preserve)" },
   { id: "tulip", word: "tulip", origin: "Turkish", tier: 5, gloss: "from tulbend (turban-shaped blossom)" },
];

const BLEND_BANK: readonly BlendEntry[] = [
   {
      id: "brunch",
      blend: "brunch",
      parts: "breakfast + lunch",
      tier: 1,
      distractors: ["bread + crunch", "brisk + lunch", "brew + munch"],
      explanation: `"Brunch" is a classic portmanteau combining "breakfast" and "lunch".`,
   },
   {
      id: "smog",
      blend: "smog",
      parts: "smoke + fog",
      tier: 1,
      distractors: ["smell + fog", "small + smog", "soot + bog"],
      explanation: `"Smog" blends "smoke" + "fog", coined in London in 1905.`,
   },
   {
      id: "motel",
      blend: "motel",
      parts: "motor + hotel",
      tier: 2,
      distractors: ["mobile + hostel", "modern + hotel", "motor + chalet"],
      explanation: `"Motel" merges "motor" and "hotel" for roadside inns.`,
   },
   {
      id: "podcast",
      blend: "podcast",
      parts: "iPod + broadcast",
      tier: 2,
      distractors: ["audio + cast", "pocket + cast", "portal + broadcast"],
      explanation: `Coined in 2004, "podcast" blends "iPod" and "broadcast".`,
   },
   {
      id: "pixel",
      blend: "pixel",
      parts: "picture + element",
      tier: 3,
      distractors: ["print + cell", "point + voxel", "photo + panel"],
      explanation: `"Pixel" blends "pix" (pictures) + "el" (element).`,
   },
   {
      id: "fortnight",
      blend: "fortnight",
      parts: "fourteen + nights",
      tier: 3,
      distractors: ["forty + nights", "fort + midnight", "fourth + night"],
      explanation: `Old English "feowertyne niht" contracted into "fortnight" (two weeks).`,
   },
   {
      id: "gerrymander",
      blend: "gerrymander",
      parts: "Gerry + salamander",
      tier: 4,
      distractors: ["general + meander", "gentry + commander", "gerund + wander"],
      explanation: `Named after Elbridge Gerry's 1812 district shaped like a salamander.`,
   },
   {
      id: "chortle",
      blend: "chortle",
      parts: "chuckle + snort",
      tier: 4,
      distractors: ["cheer + rattle", "chirp + giggle", "chant + burble"],
      explanation: `Lewis Carroll coined "chortle" in "Jabberwocky" from "chuckle" + "snort".`,
   },
   {
      id: "bit_binary",
      blend: "bit (computing)",
      parts: "binary + digit",
      tier: 5,
      distractors: ["byte + unit", "base + integer", "block + circuit"],
      explanation: `Mathematician John Tukey blended "binary" + "digit" into "bit" in 1947.`,
   },
   {
      id: "modem",
      blend: "modem",
      parts: "modulator + demodulator",
      tier: 5,
      distractors: ["mobile + daemon", "module + memory", "mode + emblem"],
      explanation: `"Modem" blends "MOdulator" and "DEModulator".`,
   },
];

const CONTRANYM_BANK: readonly ContranymEntry[] = [
   {
      id: "dust",
      word: "dust",
      tier: 2,
      opposites: "Remove fine particles OR sprinkle them on",
      distractors: [
         "Wash gently OR scrub hard",
         "Sweep fast OR mop slowly",
         "Polish glass OR paint wood",
      ],
      explanation: `You "dust" a shelf (remove dust) yet "dust" a cake with sugar (add fine powder).`,
   },
   {
      id: "oversight",
      word: "oversight",
      tier: 3,
      opposites: "Watchful care OR an accidental slip",
      distractors: [
         "Clear vision OR bright light",
         "High peak OR deep valley",
         "Quick review OR strict audit",
      ],
      explanation: `"Oversight" is a contranym: careful monitoring ("board oversight") OR a missed detail.`,
   },
   {
      id: "sanction",
      word: "sanction",
      tier: 4,
      opposites: "Officially approve OR impose a penalty",
      distractors: [
         "Quietly pause OR loudly cancel",
         "Draft a law OR repeal a tax",
         "Sign a treaty OR break a truce",
      ],
      explanation: `A contranym: "sanction" can mean grant official permission OR punish with penalties.`,
   },
   {
      id: "cleave",
      word: "cleave",
      tier: 5,
      opposites: "Split apart OR cling tightly together",
      distractors: [
         "Carve wood OR polish stone",
         "Lift upward OR press flat",
         "Weave thread OR knot rope",
      ],
      explanation: `Two distinct Old English verbs merged into "cleave": split apart AND adhere closely.`,
   },
   {
      id: "fast_contranym",
      word: "fast",
      tier: 3,
      opposites: "Moving swiftly OR fixed firmly in place",
      distractors: [
         "Running uphill OR coasting downhill",
         "Speaking softly OR shouting aloud",
         "Growing tall OR shrinking thin",
      ],
      explanation: `"Hold fast" means stay immovable, while "run fast" means move rapidly — a classic contranym!`,
   },
   {
      id: "bolt",
      word: "bolt",
      tier: 4,
      opposites: "Lock securely in place OR flee suddenly",
      distractors: [
         "Climb a wall OR dig a trench",
         "Forge steel OR bend copper",
         "Drop anchor OR hoist sail",
      ],
      explanation: `You "bolt" a door to hold it shut, yet a startled horse "bolts" away.`,
   },
];

export function generateEtymologyLoanwords(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate | null {
   const roll = rng();

   // 20% portmanteaus/blends
   if (roll < 0.2) {
      const blend = selectTieredItem(
         BLEND_BANK,
         tier,
         rng,
         excludedConcepts,
         (x) => `etym:blend_${x.id}`,
      );
      if (blend) {
         return {
            type: "english_etymology",
            prompt: `Which two words merged to form "${blend.blend}"?`,
            answer: blend.parts,
            distractors: [...blend.distractors],
            explanation: blend.explanation,
            difficulty: blend.tier,
            conceptKey: `etym:blend_${blend.id}`,
         };
      }
   }

   // 18% contranyms (tiers 2-5)
   if (roll < 0.38 && tier >= 2) {
      const c = selectTieredItem(
         CONTRANYM_BANK,
         tier,
         rng,
         excludedConcepts,
         (x) => `etym:contra_${x.id}`,
      );
      if (c) {
         return {
            type: "english_etymology",
            prompt: `Why is "${c.word}" called a contranym (auto-antonym)?`,
            answer: c.opposites,
            distractors: [...c.distractors],
            explanation: c.explanation,
            difficulty: c.tier,
            conceptKey: `etym:contra_${c.id}`,
            preserveCase: true,
         };
      }
   }

   // Default: Global loanword origins
   const loan = selectTieredItem(
      LOANWORD_BANK,
      tier,
      rng,
      excludedConcepts,
      (x) => `etym:loan_${x.id}`,
   );
   if (!loan) return null;

   const distractors = pickCleanDistractors(loan.origin, ALL_ORIGINS, 3, rng);
   const templates = [
      `Which language gave English the word "${loan.word}"?`,
      `What is the linguistic origin of "${loan.word}"?`,
      `"${loan.word}" entered English from which language?`,
   ];

   return {
      type: "english_etymology",
      prompt: pick(templates, rng),
      answer: loan.origin,
      distractors,
      explanation: `"${loan.word}" comes from ${loan.origin} — ${loan.gloss}.`,
      difficulty: loan.tier,
      conceptKey: `etym:loan_${loan.id}`,
      preserveCase: true,
   };
}
