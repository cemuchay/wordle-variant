import type { DifficultyTier, RawEnglishCandidate } from "../types.ts";
import {
   pick,
   selectTieredItem,
   shuffle,
   synthesizeRuleMisspellings,
   type SpellingTrap,
} from "../distractorUtils.ts";

interface SpellingEntry {
   word: string;
   tier: DifficultyTier;
   trap: SpellingTrap;
   misspellings: readonly [string, string, string];
   mnemonic: string;
}

// 100% dialect-neutral spelling bank (zero US/UK regional divergences!)
const SPELLING_BANK: readonly SpellingEntry[] = [
   // ── TIER 1 ───────────────────────────────────────────────────────────
   { word: "because", tier: 1, trap: "vowel_trap", misspellings: ["becuase", "becouse", "becase"], mnemonic: `Remember: Big Elephants Can Always Understand Small Elephants → "because".` },
   { word: "friend", tier: 1, trap: "ie_ei", misspellings: ["freind", "frend", "friened"], mnemonic: `A true "friend" stays to the "end" (i before e).` },
   { word: "believe", tier: 1, trap: "ie_ei", misspellings: ["beleive", "belive", "beleave"], mnemonic: `Never "bel-ie-ve" a "lie" — "ie" sits right inside "believe".` },
   { word: "receive", tier: 1, trap: "ie_ei", misspellings: ["recieve", "receve", "recive"], mnemonic: `"I before E, except after C" → re-CEI-ve.` },
   { word: "tomorrow", tier: 1, trap: "double_consonant", misspellings: ["tommorow", "tomorow", "tommorrow"], mnemonic: `One M, two Rs: to-M-o-RR-ow.` },
   { word: "calendar", tier: 1, trap: "vowel_trap", misspellings: ["calender", "calandar", "colendar"], mnemonic: `Ends in -AR (think: "a year on a calend-AR").` },
   { word: "separate", tier: 1, trap: "vowel_trap", misspellings: ["seperate", "seperat", "saparate"], mnemonic: `There is "A RAT" inside sep-ARAT-e.` },
   { word: "library", tier: 1, trap: "vowel_trap", misspellings: ["libary", "librery", "liberry"], mnemonic: `Keep both Rs: li-BR-a-R-y.` },
   { word: "Wednesday", tier: 1, trap: "silent_letter", misspellings: ["Wensday", "Wednsday", "Wednesdey"], mnemonic: `Named for Woden's Day — sound out "Wed-nes-day".` },
   { word: "surprise", tier: 1, trap: "silent_letter", misspellings: ["suprise", "surprize", "suprize"], mnemonic: `Don't drop the first R: su-R-prise.` },
   { word: "business", tier: 1, trap: "vowel_trap", misspellings: ["buisness", "busness", "bussiness"], mnemonic: `Built from "busy" + "-ness" (y → i) → bus-i-ness.` },
   { word: "February", tier: 1, trap: "silent_letter", misspellings: ["Febuary", "Feburary", "Febrary"], mnemonic: `Keep the hidden first R: Feb-RU-ary.` },

   // ── TIER 2 ───────────────────────────────────────────────────────────
   { word: "definitely", tier: 2, trap: "vowel_trap", misspellings: ["definately", "definitly", "definatley"], mnemonic: `Built from the root "finite" → de-FINITE-ly (never an 'a').` },
   { word: "necessary", tier: 2, trap: "double_consonant", misspellings: ["neccessary", "necesary", "neccesary"], mnemonic: `One Collar, two Sleeves → one C, two Ss: ne-C-e-SS-ary.` },
   { word: "beginning", tier: 2, trap: "double_consonant", misspellings: ["begining", "beggining", "begginning"], mnemonic: `One G, double N: be-G-i-NN-ing.` },
   { word: "grammar", tier: 2, trap: "vowel_trap", misspellings: ["grammer", "gramar", "grammarr"], mnemonic: `"Grammar" is symmetric with two As: gr-A-mm-A-r.` },
   { word: "argument", tier: 2, trap: "silent_letter", misspellings: ["arguement", "argumant", "arguemant"], mnemonic: `"Argue" drops its silent 'e' before "-ment" → argument.` },
   { word: "column", tier: 2, trap: "silent_letter", misspellings: ["colum", "colunm", "collumn"], mnemonic: `Ends with a silent N (revealed in "columnist").` },
   { word: "receipt", tier: 2, trap: "silent_letter", misspellings: ["reciept", "receit", "reciet"], mnemonic: `After C comes EI, plus a silent P: re-CEI-Pt.` },
   { word: "achieve", tier: 2, trap: "ie_ei", misspellings: ["acheive", "achive", "acheeve"], mnemonic: `Standard "I before E" (not after C) → ach-IE-ve.` },
   { word: "disappear", tier: 2, trap: "double_consonant", misspellings: ["dissapear", "disapear", "dissappear"], mnemonic: `Prefix "dis-" + "appear" → one S, two Ps: di-S-a-PP-ear.` },
   { word: "disappoint", tier: 2, trap: "double_consonant", misspellings: ["dissapoint", "disapoint", "dissappoint"], mnemonic: `Prefix "dis-" + "appoint" → one S, two Ps.` },
   { word: "environment", tier: 2, trap: "silent_letter", misspellings: ["enviroment", "enviornment", "enviromentt"], mnemonic: `Keep the word "iron" inside: env-IRON-ment.` },
   { word: "government", tier: 2, trap: "silent_letter", misspellings: ["goverment", "govenment", "governmant"], mnemonic: `"Govern" + "-ment" — never drop the N.` },
   { word: "immediately", tier: 2, trap: "double_consonant", misspellings: ["imediately", "immediatly", "immediatley"], mnemonic: `Double M and keep the silent E before -ly: i-MM-ediat-E-ly.` },
   { word: "independent", tier: 2, trap: "ance_ence", misspellings: ["independant", "indepedent", "indipendent"], mnemonic: `All Es in the tail: in-dEp-End-Ent.` },
   { word: "restaurant", tier: 2, trap: "vowel_trap", misspellings: ["restaraunt", "resturant", "resteraunt"], mnemonic: `Remember "aura" inside: rest-AURA-nt.` },
   { word: "weird", tier: 2, trap: "ie_ei", misspellings: ["wierd", "weired", "weerd"], mnemonic: `"Weird" is a weird exception to "I before E" → W-EI-rd.` },

   // ── TIER 3 ───────────────────────────────────────────────────────────
   { word: "embarrass", tier: 3, trap: "double_consonant", misspellings: ["embarass", "embarras", "embaras"], mnemonic: `Double R and double S: "Really Red, So Shy" → emba-RR-a-SS.` },
   { word: "occurrence", tier: 3, trap: "double_consonant", misspellings: ["occurence", "ocurrence", "occurrance"], mnemonic: `Double C, double R, and -ence: o-CC-u-RR-ence.` },
   { word: "privilege", tier: 3, trap: "vowel_trap", misspellings: ["priviledge", "privelege", "privilage"], mnemonic: `No 'd', and two Is then two Es: pr-I-v-I-l-E-g-E.` },
   { word: "recommend", tier: 3, trap: "double_consonant", misspellings: ["reccomend", "recomend", "reccommend"], mnemonic: `"Re-" + "commend" → one C, double M.` },
   { word: "rhythm", tier: 3, trap: "classical", misspellings: ["rythm", "rhythym", "rythym"], mnemonic: `"Rhythm Helps Your Two Hips Move" — two Hs, zero standard vowels!` },
   { word: "maintenance", tier: 3, trap: "ance_ence", misspellings: ["maintainance", "maintenence", "maintanence"], mnemonic: `The "tain" shifts to "ten": main-TEN-ance.` },
   { word: "perseverance", tier: 3, trap: "ance_ence", misspellings: ["perseverence", "perserverance", "persaverance"], mnemonic: `From "persevere" + "-ance" → no second R before V: per-sev-er-ance.` },
   { word: "existence", tier: 3, trap: "ance_ence", misspellings: ["existance", "existense", "exestence"], mnemonic: `Ends in -ENCE: exist-ence.` },
   { word: "committed", tier: 3, trap: "double_consonant", misspellings: ["commited", "comitted", "comited"], mnemonic: `Double M and double T: co-MM-i-TT-ed.` },
   { word: "questionnaire", tier: 3, trap: "double_consonant", misspellings: ["questionaire", "questionnare", "questionair"], mnemonic: `French ending "-naire" after "question" gives a double N.` },
   { word: "vacuum", tier: 3, trap: "vowel_trap", misspellings: ["vaccum", "vacum", "vacuume"], mnemonic: `One C, two Us: va-C-UU-m.` },
   { word: "noticeable", tier: 3, trap: "able_ible", misspellings: ["noticable", "noticeible", "noticible"], mnemonic: `Keep the silent 'e' after soft C before "-able": notic-E-able.` },
   { word: "changeable", tier: 3, trap: "able_ible", misspellings: ["changable", "changeible", "changible"], mnemonic: `Keep the silent 'e' after soft G before "-able": chang-E-able.` },
   { word: "irresistible", tier: 3, trap: "able_ible", misspellings: ["irresistable", "iresistible", "irresisteble"], mnemonic: `Double R and "-ible" ending: i-RR-esist-IBLE.` },
   { word: "accessible", tier: 3, trap: "able_ible", misspellings: ["accessable", "acessible", "accesible"], mnemonic: `Double C, double S, and "-ible": a-CC-e-SS-ible.` },
   { word: "proceed", tier: 3, trap: "cede_ceed", misspellings: ["procede", "prosede", "proseed"], mnemonic: `Only three words end in "-ceed": exceed, proceed, succeed.` },

   // ── TIER 4 ───────────────────────────────────────────────────────────
   { word: "accommodate", tier: 4, trap: "double_consonant", misspellings: ["accomodate", "acommodate", "acomodate"], mnemonic: `Room enough for two Cs and two Ms: a-CC-o-MM-odate.` },
   { word: "millennium", tier: 4, trap: "double_consonant", misspellings: ["millenium", "milennium", "milenium"], mnemonic: `Two Ls and two Ns (mille + annum): mi-LL-e-NN-ium.` },
   { word: "supersede", tier: 4, trap: "cede_ceed", misspellings: ["supercede", "superceed", "supersed"], mnemonic: `"Supersede" is the ONLY English word ending in "-sede".` },
   { word: "liaison", tier: 4, trap: "vowel_trap", misspellings: ["liason", "liaision", "laison"], mnemonic: `Keep both Is around the A: l-I-A-I-son.` },
   { word: "conscientious", tier: 4, trap: "classical", misspellings: ["consciencious", "consientious", "conscientous"], mnemonic: `Contains "science" + "-tious" (c → t): con-scien-tious.` },
   { word: "bureaucracy", tier: 4, trap: "vowel_trap", misspellings: ["burocracy", "beaurocracy", "bureacracy"], mnemonic: `Starts with French "bureau" + "-cracy".` },
   { word: "harass", tier: 4, trap: "double_consonant", misspellings: ["harrass", "haras", "harras"], mnemonic: `Unlike "embarrass", "harass" has only ONE R and two Ss.` },
   { word: "fluorescent", tier: 4, trap: "vowel_trap", misspellings: ["flourescent", "florescent", "fluoresent"], mnemonic: `From "fluor" (U before O) + "-escent": fl-UO-re-SC-ent.` },
   { word: "silhouette", tier: 4, trap: "silent_letter", misspellings: ["silouette", "silhouete", "sillhouette"], mnemonic: `Keep the silent H and double T: sil-H-oue-TT-e.` },
   { word: "mischievous", tier: 4, trap: "vowel_trap", misspellings: ["mischievious", "mischevious", "mischeivous"], mnemonic: `Only three syllables (MIS-chuh-vus) — NO extra 'i' before "-ous"!` },
   { word: "pronunciation", tier: 4, trap: "vowel_trap", misspellings: ["pronounciation", "pronunciaton", "pronunsation"], mnemonic: `"Pronounce" loses the 'o' in "pro-NUN-ciation".` },
   { word: "consensus", tier: 4, trap: "vowel_trap", misspellings: ["concensus", "consencus", "consenssus"], mnemonic: `Comes from "consent" (not "census") → con-S-en-S-us.` },
   { word: "minuscule", tier: 4, trap: "vowel_trap", misspellings: ["miniscule", "minascule", "minuscle"], mnemonic: `Derived from "minus" (not "mini") → MINUS-cule.` },
   { word: "inoculate", tier: 4, trap: "double_consonant", misspellings: ["innoculate", "inocculate", "innocculate"], mnemonic: `Just ONE N and ONE C (think: "in-OC-ulate", from Latin oculus/bud).` },

   // ── TIER 5 ───────────────────────────────────────────────────────────
   { word: "pharaoh", tier: 5, trap: "classical", misspellings: ["pharoah", "faraoh", "pharao"], mnemonic: `A before O, ending in silent H: phar-AO-h.` },
   { word: "chrysanthemum", tier: 5, trap: "classical", misspellings: ["crysanthamum", "chrysanthamum", "chrysanthemun"], mnemonic: `Greek "chrys-" (gold) + "anthem" + "-um" → chrys-anthem-um.` },
   { word: "idiosyncrasy", tier: 5, trap: "classical", misspellings: ["idiosyncracy", "ideosyncrasy", "idiosincrasy"], mnemonic: `Ends in "-sy" (not "-cy" like democracy): idiosyncra-SY.` },
   { word: "onomatopoeia", tier: 5, trap: "classical", misspellings: ["onomatopeia", "onomatapoeia", "onomatopoia"], mnemonic: `Remember the final vowel cluster "-poeia" (Greek for "making").` },
   { word: "sacrilegious", tier: 5, trap: "vowel_trap", misspellings: ["sacreligious", "sacriligeous", "sacrilegous"], mnemonic: `From "sacrilege" (not "religious") → sac-RI-LE-gious.` },
   { word: "acquiesce", tier: 5, trap: "classical", misspellings: ["aquiesce", "acquiese", "acqueisce"], mnemonic: `Keep both "ac-" and "-sc-": a-CQ-uie-SC-e.` },
   { word: "liquefy", tier: 5, trap: "vowel_trap", misspellings: ["liquify", "liqefy", "liqueffy"], mnemonic: `Spelled with an E (not I) in both US and UK English: liqu-E-fy.` },
   { word: "camaraderie", tier: 5, trap: "vowel_trap", misspellings: ["comaraderie", "camaradarie", "camraderie"], mnemonic: `Starts with three As (not "comrade"): c-A-m-A-r-A-derie.` },
   { word: "ecstasy", tier: 5, trap: "classical", misspellings: ["ecstacy", "exstasy", "ecstacey"], mnemonic: `Ends in "-sy" (Greek ekstasis), never "-cy".` },
   { word: "daiquiri", tier: 5, trap: "vowel_trap", misspellings: ["daquiri", "daiquri", "diaquiri"], mnemonic: `Named for a Cuban town — keep "ai" and "ui": d-AI-q-UI-ri.` },
   { word: "fuschia_trap", tier: 5, trap: "classical", misspellings: ["fuschia", "fushia", "fucshia"], mnemonic: `Named after botanist Leonhart Fuchs → "fuchsia" (CH before S).` },
   { word: "surveillance", tier: 5, trap: "ance_ence", misspellings: ["surveilance", "survellance", "surveillence"], mnemonic: `French "sur-" + "veiller" → EI and double L: surv-EI-LL-ance.` },
];

// Normalize the special entry label cleanly
function displayWord(entry: SpellingEntry): string {
   return entry.word === "fuschia_trap" ? "fuchsia" : entry.word;
}

export function generateSpellingOrthography(
   tier: DifficultyTier,
   rng: () => number,
   excludedConcepts: ReadonlySet<string>,
): RawEnglishCandidate {
   const entry = selectTieredItem(SPELLING_BANK, tier, rng, excludedConcepts, (e) => `spell:${e.word}`);
   const target = displayWord(entry);

   // 35% chance of QuizUp's signature "Spot the misspelled word" reverse format
   const reverseMode = rng() < 0.35;

   if (reverseMode) {
      const sameTierPeers = SPELLING_BANK.filter(
         (e) => e.word !== entry.word && Math.abs(e.tier - entry.tier) <= 1,
      );
      const validPeers = shuffle(sameTierPeers, rng)
         .slice(0, 3)
         .map((e) => displayWord(e));

      const wrongForm = pick(entry.misspellings, rng);
      return {
         type: "english_spelling",
         prompt: "Which word is MISSPELLED?",
         answer: wrongForm,
         distractors: validPeers,
         explanation: `"${wrongForm}" is misspelled — the correct spelling is "${target}". ${entry.mnemonic}`,
         difficulty: entry.tier,
         conceptKey: `spell:${entry.word}`,
      };
   }

   // Forward mode: blend curated traps with rule-synthesized traps if needed
   const distractors = [...entry.misspellings];
   if (distractors.length < 3) {
      const extras = synthesizeRuleMisspellings(target, entry.trap, rng);
      for (const ex of extras) {
         if (!distractors.includes(ex) && ex !== target) distractors.push(ex);
         if (distractors.length >= 3) break;
      }
   }

   return {
      type: "english_spelling",
      prompt: "Which spelling is correct?",
      answer: target,
      distractors: distractors.slice(0, 3),
      explanation: `Correct spelling: "${target}". ${entry.mnemonic}`,
      difficulty: entry.tier,
      conceptKey: `spell:${entry.word}`,
   };
}
