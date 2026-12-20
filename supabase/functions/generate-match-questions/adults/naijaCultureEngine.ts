// Adult-Friendly Viral Culture Topic #3: Afrobeats & Naija Culture (`naija_culture`)
// Afrobeats hits, Nollywood classics, Nigerian states & slogans, slang/food, and icons/heritage!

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

export type NaijaCultureArchetype =
   | "naija_afrobeats_hits"
   | "naija_nollywood"
   | "naija_states_capitals"
   | "naija_slang_food"
   | "naija_heritage_icons";

const AFROBEATS_HITS: readonly {
   song: string;
   artist: string;
   tier: ProceduralTier;
   note: string;
}[] = [
   { song: "Essence", artist: "Wizkid ft. Tems", tier: 1, note: "'Essence' became the first Nigerian song to crack the US Billboard Hot 100 Top 10!" },
   { song: "Unavailable", artist: "Davido ft. Musa Keys", tier: 1, note: "From the record-breaking album 'Timeless', 'Unavailable' sparked a worldwide dance craze!" },
   { song: "Calm Down", artist: "Rema", tier: 1, note: "Rema's 'Calm Down' crossed 1 billion Spotify streams and topped charts across Europe & Asia!" },
   { song: "Last Last", artist: "Burna Boy", tier: 1, note: "Burna Boy's 'Love, Damini' anthem made 'e don cast, last last na everybody go chop breakfast' iconic!" },
   { song: "Rush", artist: "Ayra Starr", tier: 1, note: "Mavin Records star Ayra Starr earned a Grammy nomination for 'Rush'!" },
   { song: "Lonely At The Top", artist: "Asake", tier: 1, note: "Asake's Fuji-Amapiano blend from 'Work of Art' broke Nigerian streaming records!" },
   { song: "Love Nwantiti", artist: "CKay", tier: 1, note: "CKay's 'Love Nwantiti' became one of Shazam's and TikTok's most viral African songs ever!" },
   { song: "Fall", artist: "Davido", tier: 1, note: "'Fall' was the first Nigerian Afrobeats song certified Gold in the US and Canada!" },
   { song: "African Queen", artist: "2Baba (2Face Idibia)", tier: 1, note: "Released in 2004, 'African Queen' is widely hailed as a cornerstone of modern African pop!" },
   { song: "Buga", artist: "Kizz Daniel ft. Tekno", tier: 1, note: "Kizz Daniel's joyful 2022 hit had stadiums and weddings worldwide doing the 'Buga' shoulder dance!" },
   { song: "Peru", artist: "Fireboy DML (ft. Ed Sheeran)", tier: 2, note: "YBNL star Fireboy DML turned 'Peru' into a massive UK Top 2 global crossover hit!" },
   { song: "Free Mind", artist: "Tems", tier: 2, note: "Tems became the first Nigerian female artist to win a Grammy Award (and earned an Oscar nod!)." },
   { song: "Oliver Twist", artist: "D'banj", tier: 2, note: "Produced by Don Jazzy in 2011, 'Oliver Twist' opened major UK Top 10 doors for Afrobeats!" },
   { song: "Soso", artist: "Omah Lay", tier: 2, note: "Port Harcourt star Omah Lay's soulful 'Soso' from 'Boy Alone' became an instant fan favorite." },
   { song: "Johnny", artist: "Yemi Alade", tier: 2, note: "'Mama Africa' Yemi Alade's 'Johnny' was one of the first Afrobeats videos to pass 100M YouTube views!" },
   { song: "Zombie", artist: "Fela Kuti", tier: 2, note: "Fela Kuti's fearless 1976 Afrobeat classic satirized blind obedience with blistering horns." },
];

const naijaAfrobeatsHitsSpec: ArchetypeSpec<"naija_afrobeats_hits"> = {
   id: "naija_afrobeats_hits",
   weight: 1.3,
   generate(tier, rng) {
      const pool = AFROBEATS_HITS.filter((h) => h.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const traps = seededShuffle(AFROBEATS_HITS.filter((h) => h.artist !== target.artist), rng)
         .slice(0, 3)
         .map((h) => h.artist);
      const choices = finalizeChoices(target.artist, traps, rng);
      if (!choices) return null;
      return {
         prompt: `Who released the Afrobeats hit "${target.song}"?`,
         choices,
         answer: target.artist,
         explanation: target.note,
         conceptKey: `naija_hit_${target.song}`,
      };
   },
};

const NIGERIAN_STATES: readonly { state: string; capital: string; slogan: string; tier: ProceduralTier }[] = [
   { state: "Lagos", capital: "Ikeja", slogan: "Centre of Excellence", tier: 1 },
   { state: "Rivers", capital: "Port Harcourt", slogan: "Treasure Base of the Nation", tier: 1 },
   { state: "Enugu", capital: "Enugu", slogan: "Coal City State", tier: 1 },
   { state: "Oyo", capital: "Ibadan", slogan: "Pace Setter State", tier: 1 },
   { state: "Kano", capital: "Kano", slogan: "Centre of Commerce", tier: 1 },
   { state: "Anambra", capital: "Awka", slogan: "Light of the Nation", tier: 1 },
   { state: "Edo", capital: "Benin City", slogan: "Heartbeat of the Nation", tier: 1 },
   { state: "Cross River", capital: "Calabar", slogan: "The People's Paradise", tier: 1 },
   { state: "Plateau", capital: "Jos", slogan: "Home of Peace and Tourism", tier: 2 },
   { state: "Delta", capital: "Asaba", slogan: "The Big Heart", tier: 2 },
   { state: "Ogun", capital: "Abeokuta", slogan: "Gateway State", tier: 2 },
   { state: "Imo", capital: "Owerri", slogan: "Eastern Heartland", tier: 2 },
   { state: "Akwa Ibom", capital: "Uyo", slogan: "Land of Promise", tier: 2 },
   { state: "Abia", capital: "Umuahia", slogan: "God's Own State", tier: 2 },
   { state: "Kaduna", capital: "Kaduna", slogan: "Centre of Learning", tier: 2 },
   { state: "Kwara", capital: "Ilorin", slogan: "State of Harmony", tier: 3 },
];

const naijaStatesCapitalsSpec: ArchetypeSpec<"naija_states_capitals"> = {
   id: "naija_states_capitals",
   weight: 1.05,
   generate(tier, rng) {
      const pool = NIGERIAN_STATES.filter((s) => s.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const askSlogan = rng() < 0.55;
      if (askSlogan) {
         const traps = seededShuffle(NIGERIAN_STATES.filter((s) => s.state !== target.state), rng)
            .slice(0, 3)
            .map((s) => `${s.state} State`);
         const choices = finalizeChoices(`${target.state} State`, traps, rng);
         if (!choices) return null;
         return {
            prompt: `Which Nigerian state carries the official slogan "${target.slogan}"?`,
            choices,
            answer: `${target.state} State`,
            explanation: `${target.state} State (capital: ${target.capital}) is proudly known as "${target.slogan}"!`,
            conceptKey: `naija_slogan_${target.state}`,
         };
      }
      const traps = seededShuffle(NIGERIAN_STATES.filter((s) => s.capital !== target.capital), rng)
         .slice(0, 3)
         .map((s) => s.capital);
      const choices = finalizeChoices(target.capital, traps, rng);
      if (!choices) return null;
      return {
         prompt: `What is the capital city of ${target.state} State, Nigeria?`,
         choices,
         answer: target.capital,
         explanation: `${target.capital} is the capital of ${target.state} State ("${target.slogan}").`,
         conceptKey: `naija_cap_${target.state}`,
      };
   },
};

const NOLLYWOOD_ITEMS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which beloved Nollywood actress created and stars as the hilarious character 'Jenifa'?", answer: "Funke Akindele", traps: ["Genevieve Nnaji", "Toyin Abraham", "Mercy Johnson"], note: "Funke Akindele turned 'Jenifa' into a massive comedy franchise and box-office empire!", key: "nn_jenifa" },
   { tier: 1, prompt: "Which iconic comic duo are famously known as 'Aki and Pawpaw'?", answer: "Chinedu Ikedieze & Osita Iheme", traps: ["P-Square", "Mr. Ibu & Nkem Owoh", "Sabinus & Broda Shaggi"], note: "Their 2002 classic 'Aki na Ukwa' made them beloved across all of Africa and global meme culture!", key: "nn_akipawpaw" },
   { tier: 1, prompt: "Which Nollywood superstar directed and starred in 'Lionheart' (2018), Netflix's first Nigerian Original film?", answer: "Genevieve Nnaji", traps: ["Omotola Jalade-Ekeinde", "Rita Dominic", "Ini Edo"], note: "Genevieve Nnaji made history with 'Lionheart', celebrating Enugu family business and warmth.", key: "nn_lionheart" },
   { tier: 1, prompt: "Which iconic Nollywood veteran is famous for proverbs and playing Okonkwo in 'Things Fall Apart'?", answer: "Pete Edochie", traps: ["Kanayo O. Kanayo", "Olu Jacobs", "Richard Mofe-Damijo"], note: "Chief Pete Edochie's deep voice and Igbo proverbs made him a living Nollywood legend!", key: "nn_edochie" },
   { tier: 2, prompt: "Which crime thriller directed by Kemi Adetiba starred Sola Sobowale as Eniola Salami?", answer: "King of Boys", traps: ["The Wedding Party", "Chief Daddy", "Blood Sisters"], note: "Sola Sobowale's electrifying performance as 'Oba' Eniola Salami became an instant classic!", key: "nn_kob" },
   { tier: 2, prompt: "Which 1992 Igbo-language direct-to-video hit is widely credited with launching modern Nollywood?", answer: "Living in Bondage", traps: ["Osuofia in London", "Igodo", "Issakaba"], note: "Kenneth Nnebue's 'Living in Bondage' proved Nigerian audiences hungered for local stories.", key: "nn_lib" },
   { tier: 2, prompt: "Who starred as the hilarious village traveler in the 2003 classic 'Osuofia in London'?", answer: "Nkem Owoh", traps: ["John Okafor (Mr. Ibu)", "Victor Osuagwu", "Sam Loco Efe"], note: "Nkem Owoh's 'Osuofia' remains one of Nollywood's most quotable comedy roles ever!", key: "nn_osuofia" },
];

const naijaNollywoodSpec: ArchetypeSpec<"naija_nollywood"> = {
   id: "naija_nollywood",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = NOLLYWOOD_ITEMS.filter((n) => n.tier <= tier);
      const item = pick(eligible.length ? eligible : NOLLYWOOD_ITEMS, rng);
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

const SLANG_FOOD_ITEMS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "In Nigerian slang, what does `'Sapa'` humorously describe?", answer: "Being temporarily broke / low on cash", traps: ["A spicy pepper soup", "A dance step", "Heavy Lagos traffic"], note: "'Sapa nice one!' — Nigerian Twitter's favorite humorous term for an empty wallet!", key: "ns_sapa" },
   { tier: 1, prompt: "In Nigerian Pidgin, what does `'Wahala'` mean?", answer: "Trouble / drama / problem", traps: ["Delicious food", "Good morning", "Celebration"], note: "'No wahala!' means 'No problem at all!'", key: "ns_wahala" },
   { tier: 1, prompt: "What Yoruba-origin slang word means 'to relocate / emigrate abroad'?", answer: "Japa", traps: ["Gbedu", "Odogwu", "Amebo"], note: "From Yoruba 'já' (break free) + 'pá' (run swiftly) — entered the Oxford English Dictionary!", key: "ns_japa" },
   { tier: 1, prompt: "In Igbo & Naija pop culture, what does calling someone `'Odogwu'` mean?", answer: "A champion / boss / great achiever", traps: ["A comedian", "A small child", "A slow driver"], note: "Popularized globally by Burna Boy — 'Odogwu' celebrates courage and greatness!", key: "ns_odogwu" },
   { tier: 1, prompt: "What beloved Port Harcourt street food pairs charcoal-roasted plantain with spicy grilled fish?", answer: "Bole & Fish", traps: ["Amala & Ewedu", "Tuwo Shinkafa", "Abacha"], note: "Served with rich red palm-oil pepper sauce, Bole & Fish is Port Harcourt's pride!", key: "ns_bole" },
   { tier: 1, prompt: "What popular Nigerian slang word means 'a loud, irresistible party jam / music beat'?", answer: "Gbedu", traps: ["Amebo", "Danfo", "Keke"], note: "'Drop that gbedu!' — Yoruba word for a big traditional drum, now meaning a certified banger!", key: "ns_gbedu" },
   { tier: 2, prompt: "What are Lagos's iconic yellow-and-black commercial minibuses called?", answer: "Danfo", traps: ["Okada", "Molue", "Bole"], note: "Yellow Danfo buses are an unmistakable visual symbol of Lagos streets!", key: "ns_danfo" },
   { tier: 2, prompt: "In Nigerian slang, what is an `'Amebo'`?", answer: "A neighborhood gossip / busybody", traps: ["A generous host", "A music producer", "A skilled chef"], note: "Named after a classic 1970s Nigerian TV character in 'The Village Headmaster'!", key: "ns_amebo" },
   { tier: 2, prompt: "Which crispy, sweet, fluffy deep-fried dough balls are a staple at every Nigerian 'Owambe' party?", answer: "Puff-Puff", traps: ["Chin Chin", "Kilishi", "Akara"], note: "Warm golden Puff-Puff is part of the classic 'Small Chops' party platter!", key: "ns_puffpuff" },
];

const naijaSlangFoodSpec: ArchetypeSpec<"naija_slang_food"> = {
   id: "naija_slang_food",
   weight: 1.05,
   generate(tier, rng) {
      const eligible = SLANG_FOOD_ITEMS.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : SLANG_FOOD_ITEMS, rng);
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

const HERITAGE_ICONS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "On what date did Nigeria gain independence from Britain?", answer: "October 1, 1960", traps: ["May 29, 1999", "July 4, 1960", "January 1, 1963"], note: "October 1 is celebrated annually as Nigeria's Independence Day!", key: "nh_1960" },
   { tier: 1, prompt: "Who wrote the world-famous African novel 'Things Fall Apart' (1958)?", answer: "Chinua Achebe", traps: ["Wole Soyinka", "Ben Okri", "Cyprian Ekwensi"], note: "Translated into 50+ languages, 'Things Fall Apart' tells the story of Okonkwo of Umuofia.", key: "nh_achebe" },
   { tier: 1, prompt: "Who became the FIRST African to win the Nobel Prize in Literature (1986)?", answer: "Wole Soyinka", traps: ["Chinua Achebe", "Chimamanda Adichie", "Ngũgĩ wa Thiong'o"], note: "Playwright and poet Prof. Wole Soyinka won the 1986 Nobel Prize in Literature!", key: "nh_soyinka" },
   { tier: 1, prompt: "What is the nickname of Nigeria's senior men's national football team?", answer: "Super Eagles", traps: ["Black Stars", "Indomitable Lions", "Super Falcons"], note: "The Super Eagles have won 3 AFCON titles (1980, 1994, 2013); the women's team are the Super Falcons!", key: "nh_eagles" },
   { tier: 2, prompt: "Which Nigerian economist became the first woman and first African Director-General of the WTO?", answer: "Dr. Ngozi Okonjo-Iweala", traps: ["Amina J. Mohammed", "Dora Akunyili", "Mo Abudu"], note: "She took office at the World Trade Organization in 2021 after serving twice as Nigeria's Finance Minister.", key: "nh_noi" },
   { tier: 2, prompt: "Which giant natural monolith just outside Abuja is famously pictured on Nigeria's ₦100 note?", answer: "Zuma Rock", traps: ["Olumo Rock", "Idanre Hills", "Aso Rock"], note: "Known as the 'Gateway to Abuja', Zuma Rock towers ~300 m above Niger State!", key: "nh_zuma" },
   { tier: 2, prompt: "Who authored the globally acclaimed novels 'Purple Hibiscus', 'Half of a Yellow Sun', and 'Americanah'?", answer: "Chimamanda Ngozi Adichie", traps: ["Lola Shoneyin", "Buchi Emecheta", "Sefi Atta"], note: "Her TED talk 'We Should All Be Feminists' was even sampled by Beyoncé!", key: "nh_chimamanda" },
   { tier: 3, prompt: "How many states make up the Federal Republic of Nigeria (excluding the FCT)?", answer: "36 states", traps: ["30 states", "37 states", "28 states"], note: "Nigeria has 36 states plus the Federal Capital Territory (Abuja) across 6 geopolitical zones.", key: "nh_36states" },
];

const naijaHeritageIconsSpec: ArchetypeSpec<"naija_heritage_icons"> = {
   id: "naija_heritage_icons",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = HERITAGE_ICONS.filter((h) => h.tier <= tier);
      const item = pick(eligible.length ? eligible : HERITAGE_ICONS, rng);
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

export const NAIJA_CULTURE_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<NaijaCultureArchetype>> = [
   naijaAfrobeatsHitsSpec,
   naijaStatesCapitalsSpec,
   naijaNollywoodSpec,
   naijaSlangFoodSpec,
   naijaHeritageIconsSpec,
];

export type NaijaCultureQuestion = ProceduralQuestion<NaijaCultureArchetype>;

export function generateNaijaCultureRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): NaijaCultureQuestion {
   return runMatchDirectorRound(NAIJA_CULTURE_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateNaijaCultureMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): NaijaCultureQuestion[] {
   return runMatchDirectorMatch(seed, count, NAIJA_CULTURE_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
