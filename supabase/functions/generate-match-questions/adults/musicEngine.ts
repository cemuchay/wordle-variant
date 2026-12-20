// Adult-Friendly High-Retention Topic #2: Music & Hit Lyrics (`music`) — Revived & Upgraded!
// Hit song attribution, finish-the-lyric, albums & eras, visual instruments & music history.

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

export type MusicArchetype =
   | "music_hit_artist"
   | "music_finish_lyric"
   | "music_era_album"
   | "music_instruments"
   | "music_awards_history";

const HIT_SONGS: readonly { song: string; artist: string; year: string; tier: ProceduralTier; note: string }[] = [
   { song: "Billie Jean", artist: "Michael Jackson", year: "1983", tier: 1, note: "Michael Jackson debuted the legendary Moonwalk while performing 'Billie Jean' on TV!" },
   { song: "Bohemian Rhapsody", artist: "Queen", year: "1975", tier: 1, note: "Freddie Mercury's 6-minute rock-opera masterpiece had zero traditional chorus yet became timeless." },
   { song: "Blinding Lights", artist: "The Weeknd", year: "2019", tier: 1, note: "'Blinding Lights' became the #1 most-streamed song in Spotify history (4+ billion plays!)." },
   { song: "Shape of You", artist: "Ed Sheeran", year: "2017", tier: 1, note: "Ed Sheeran originally wrote 'Shape of You' with Rihanna in mind before recording it himself!" },
   { song: "Rolling in the Deep", artist: "Adele", year: "2010", tier: 1, note: "Adele's powerhouse hit from '21' swept Record, Song, and Album of the Year at the Grammys." },
   { song: "Single Ladies (Put a Ring on It)", artist: "Beyoncé", year: "2008", tier: 1, note: "Beyoncé holds the all-time record for the most Grammy Awards ever won (32+)!" },
   { song: "Umbrella", artist: "Rihanna (ft. Jay-Z)", year: "2007", tier: 1, note: "'Umbrella' launched Rihanna into global superstardom and stayed #1 in the UK for 10 weeks." },
   { song: "No Woman, No Cry", artist: "Bob Marley & The Wailers", year: "1974", tier: 1, note: "In Jamaican Patois, 'No, woman, nuh cry' means 'Don't cry, woman' — a comforting anthem." },
   { song: "God's Plan", artist: "Drake", year: "2018", tier: 1, note: "Drake gave away his nearly $1 million music video budget to everyday Miami residents!" },
   { song: "Shake It Off", artist: "Taylor Swift", year: "2014", tier: 1, note: "The lead single from '1989' marked Taylor Swift's blockbuster transition from country to pop." },
   { song: "Uptown Funk", artist: "Mark Ronson ft. Bruno Mars", year: "2014", tier: 1, note: "'Uptown Funk' spent 14 weeks at #1 on the Billboard Hot 100 and won Record of the Year." },
   { song: "Lose Yourself", artist: "Eminem", year: "2002", tier: 1, note: "'Lose Yourself' from '8 Mile' became the very first hip-hop song to win Best Original Song at the Oscars!" },
   { song: "Last Last", artist: "Burna Boy", year: "2022", tier: 1, note: "Sampling Toni Braxton's 'He Wasn't Man Enough', 'Last Last' became a global 'breakfast' Afrobeats anthem!" },
   { song: "Calm Down", artist: "Rema (with Selena Gomez)", year: "2022", tier: 1, note: "Rema's 'Calm Down' became the first African-led song to surpass 1 billion streams on Spotify!" },
   { song: "Smells Like Teen Spirit", artist: "Nirvana", year: "1991", tier: 2, note: "Kurt Cobain's grunge anthem defined 1990s rock from the album 'Nevermind'." },
   { song: "Waka Waka (This Time for Africa)", artist: "Shakira ft. Freshlyground", year: "2010", tier: 1, note: "The official anthem of the 2010 FIFA World Cup in South Africa!" },
   { song: "Bad Guy", artist: "Billie Eilish", year: "2019", tier: 2, note: "At just 18, Billie Eilish swept all four major Grammy categories in a single night!" },
   { song: "Viva La Vida", artist: "Coldplay", year: "2008", tier: 2, note: "Coldplay's orchestral pop anthem won Song of the Year at the 51st Grammys." },
];

const musicHitArtistSpec: ArchetypeSpec<"music_hit_artist"> = {
   id: "music_hit_artist",
   weight: 1.25,
   generate(tier, rng) {
      const pool = HIT_SONGS.filter((s) => s.tier <= Math.max(2, tier));
      const target = pick(pool, rng);
      const traps = seededShuffle(HIT_SONGS.filter((s) => s.artist !== target.artist), rng)
         .slice(0, 3)
         .map((s) => s.artist);
      const choices = finalizeChoices(target.artist, traps, rng);
      if (!choices) return null;
      return {
         prompt: `Who released the global smash hit "${target.song}" (${target.year})?`,
         choices,
         answer: target.artist,
         explanation: target.note,
         conceptKey: `music_hit_${target.song}`,
      };
   },
};

const LYRIC_PROMPTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: `Finish the Queen lyric:\n"Is this the real life? Is this just ___?"`, answer: "fantasy", traps: ["a dream", "history", "melody"], note: "Opening lines of Queen's 'Bohemian Rhapsody' (1975).", key: "ml_bohemian" },
   { tier: 1, prompt: `Finish the Rick Astley lyric:\n"Never gonna give you up, never gonna ___"`, answer: "let you down", traps: ["walk away", "make you cry", "say goodbye"], note: "The world's most famous 'Rickroll' anthem from 1987!", key: "ml_rickroll" },
   { tier: 1, prompt: `Finish the Whitney Houston chorus:\n"And I will always ___"`, answer: "love you", traps: ["miss you", "need you", "hold you"], note: "Originally written by Dolly Parton, Whitney's 1992 rendition is one of the best-selling singles ever!", key: "ml_whitney" },
   { tier: 1, prompt: `Finish the Michael Jackson hook:\n"Billie Jean is not my ___"`, answer: "lover", traps: ["sister", "mother", "dancer"], note: "'...she's just a girl who claims that I am the one!'", key: "ml_billie" },
   { tier: 1, prompt: `Finish the Adele opening line:\n"Hello, it's ___"`, answer: "me", traps: ["Adele", "over", "rain"], note: "Adele's 2015 comeback single broke Vevo's fastest-to-1-billion-views record.", key: "ml_hello" },
   { tier: 1, prompt: `Finish the Bob Marley chorus:\n"Don't worry about a thing, 'cause every little thing gonna be ___"`, answer: "alright", traps: ["okay", "fine", "sunshine"], note: "'Three Little Birds' (1977) is pure musical joy worldwide.", key: "ml_3birds" },
   { tier: 2, prompt: `Finish the Journey rock anthem:\n"Just a small-town girl, livin' in a ___"`, answer: "lonely world", traps: ["quiet town", "midnight train", "broken world"], note: "'Don't Stop Believin'' (1981) is the best-selling 20th-century digital track on iTunes!", key: "ml_journey" },
   { tier: 2, prompt: `Finish the Eminem opening verse:\n"His palms are sweaty, knees weak, arms are ___"`, answer: "heavy", traps: ["shaking", "ready", "tired"], note: "'There's vomit on his sweater already, mom's spaghetti!' — 'Lose Yourself'.", key: "ml_eminem" },
   { tier: 2, prompt: `Finish the Oasis chorus:\n"Because maybe, you're gonna be the one that ___"`, answer: "saves me", traps: ["loves me", "finds me", "leaves me"], note: "'...and after all, you're my Wonderwall!' (1995).", key: "ml_wonderwall" },
   { tier: 2, prompt: `Finish the Pharrell Williams chorus:\n"Clap along if you feel like a room without a ___"`, answer: "roof", traps: ["floor", "door", "ceiling"], note: "'Happy' (2013) from 'Despicable Me 2' topped charts in over 20 countries!", key: "ml_happy" },
];

const musicFinishLyricSpec: ArchetypeSpec<"music_finish_lyric"> = {
   id: "music_finish_lyric",
   weight: 1.2,
   generate(tier, rng) {
      const eligible = LYRIC_PROMPTS.filter((l) => l.tier <= tier);
      const item = pick(eligible.length ? eligible : LYRIC_PROMPTS, rng);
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

const ALBUMS_ERAS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which 1982 Michael Jackson album is the BEST-SELLING album of all time?", answer: "Thriller", traps: ["Bad", "Dangerous", "Off the Wall"], note: "'Thriller' sold over 70 million copies and won a record 8 Grammys in one night!", key: "ma_thriller" },
   { tier: 1, prompt: "Which legendary British band photographed themselves crossing the zebra crosswalk on 'Abbey Road'?", answer: "The Beatles", traps: ["The Rolling Stones", "Queen", "Pink Floyd"], note: "John, Paul, George, and Ringo made London's Abbey Road zebra crossing a tourist shrine!", key: "ma_abbey" },
   { tier: 2, prompt: "Which rock band's 'The Dark Side of the Moon' features a prism splitting light into a rainbow?", answer: "Pink Floyd", traps: ["Led Zeppelin", "Nirvana", "AC/DC"], note: "It spent over 950 weeks on the Billboard 200 album chart!", key: "ma_dsotm" },
   { tier: 2, prompt: "Which Beyoncé visual album (2016) takes its title from turning hardship into something sweet?", answer: "Lemonade", traps: ["Renaissance", "B'Day", "Dangerously in Love"], note: "'Lemonade' blended R&B, rock, country, and poetry into a cultural milestone.", key: "ma_lemonade" },
   { tier: 2, prompt: "Which Burna Boy album won the 2021 Grammy Award for Best Global Music Album?", answer: "Twice as Tall", traps: ["African Giant", "Love, Damini", "Outside"], note: "'Twice as Tall' cemented Burna Boy's global Afro-fusion reign!", key: "ma_twiceastall" },
   { tier: 3, prompt: "Which Kendrick Lamar album (2017) became the FIRST non-classical/jazz work to win the Pulitzer Prize for Music?", answer: "DAMN.", traps: ["To Pimp a Butterfly", "GNX", "Mr. Morale"], note: "The Pulitzer Board praised 'DAMN.' as a virtuosic song collection capturing modern African American life.", key: "ma_damn" },
   { tier: 3, prompt: "Which Fleetwood Mac album (1977) produced classics 'Dreams', 'The Chain', and 'Go Your Own Way'?", answer: "Rumours", traps: ["Hotel California", "Back in Black", "Purple Rain"], note: "Recorded amid band breakups, 'Rumours' is one of the best-selling albums in history.", key: "ma_rumours" },
];

const musicEraAlbumSpec: ArchetypeSpec<"music_era_album"> = {
   id: "music_era_album",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = ALBUMS_ERAS.filter((a) => a.tier <= tier);
      const item = pick(eligible.length ? eligible : ALBUMS_ERAS, rng);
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

const INSTRUMENT_CARDS: readonly { id: string; name: string; emoji: string; family: string; bgTop: string; bgBot: string }[] = [
   { id: "saxophone", name: "Saxophone", emoji: "🎷", family: "Woodwind (brass body, reed mouthpiece!)", bgTop: "#92400E", bgBot: "#1C1917" },
   { id: "trumpet", name: "Trumpet", emoji: "🎺", family: "Brass family", bgTop: "#A16207", bgBot: "#451A03" },
   { id: "violin", name: "Violin", emoji: "🎻", family: "Strings family (4 strings)", bgTop: "#7C2D12", bgBot: "#1F2937" },
   { id: "guitar", name: "Electric Guitar", emoji: "🎸", family: "Strings family (6 strings)", bgTop: "#991B1B", bgBot: "#0F172A" },
   { id: "piano", name: "Piano / Keyboard", emoji: "🎹", family: "Percussion / Keyboard (88 keys)", bgTop: "#1E293B", bgBot: "#020617" },
   { id: "drums", name: "Drum Kit", emoji: "🥁", family: "Percussion family", bgTop: "#312E81", bgBot: "#0F172A" },
   { id: "accordion", name: "Accordion", emoji: "🪗", family: "Free-reed bellows instrument", bgTop: "#065F46", bgBot: "#0F172A" },
   { id: "banjo", name: "Banjo", emoji: "🪕", family: "Plucked strings (African gourd roots!)", bgTop: "#713F12", bgBot: "#1C1917" },
];

const musicInstrumentsSpec: ArchetypeSpec<"music_instruments"> = {
   id: "music_instruments",
   weight: 0.9,
   generate(_tier, rng) {
      if (rng() < 0.55) {
         const target = pick(INSTRUMENT_CARDS, rng);
         const traps = seededShuffle(INSTRUMENT_CARDS.filter((i) => i.id !== target.id), rng)
            .slice(0, 3)
            .map((i) => i.name);
         const choices = finalizeChoices(target.name, traps, rng);
         if (!choices) return null;
         return {
            prompt: "Name this musical instrument:",
            choices,
            answer: target.name,
            imageUrl: `card:${target.bgTop.slice(1)}:${target.bgBot.slice(1)}:${target.emoji}`,
            explanation: `${target.name} belongs to the ${target.family}.`,
            conceptKey: `music_inst_${target.id}`,
         };
      }
      const theory: readonly { prompt: string; answer: string; traps: string[]; note: string; key: string }[] = [
         { prompt: "How many keys are on a standard full-size piano?", answer: "88 keys", traps: ["64 keys", "72 keys", "100 keys"], note: "52 white keys + 36 black keys = 88 keys total!", key: "mt_88keys" },
         { prompt: "What does `BPM` stand for when measuring a song's speed?", answer: "Beats Per Minute", traps: ["Bars Per Measure", "Bass Power Mode", "Band Pitch Metric"], note: "Afrobeats grooves often sit around 100–115 BPM; upbeat pop sits near 120 BPM.", key: "mt_bpm" },
         { prompt: "Even though a Saxophone is made of shiny brass, which instrument family does it belong to?", answer: "Woodwinds", traps: ["Brass", "Strings", "Percussion"], note: "Because sound is produced by a vibrating wooden reed, the saxophone is a woodwind!", key: "mt_sax_wood" },
         { prompt: "What does singing 'A Cappella' mean?", answer: "Singing with voices ONLY (no instruments)", traps: ["Singing in Italian", "Singing very quietly", "Singing with a full orchestra"], note: "'A cappella' literally means 'in the style of the chapel' in Italian.", key: "mt_acappella" },
      ];
      const item = pick(theory, rng);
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

const MUSIC_HISTORY: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "In which New York City borough was Hip-Hop born at DJ Kool Herc's 1973 block party?", answer: "The Bronx", traps: ["Brooklyn", "Queens", "Manhattan"], note: "August 11, 1973 at 1520 Sedgwick Avenue in the Bronx is celebrated as Hip-Hop's birthday!", key: "mh_bronx" },
   { tier: 1, prompt: "Which Caribbean island gave the world Reggae and Dancehall music?", answer: "Jamaica", traps: ["Barbados", "Cuba", "Trinidad"], note: "Kingston, Jamaica pioneered ska, rocksteady, dub, reggae, and dancehall!", key: "mh_jamaica" },
   { tier: 1, prompt: "Which Nigerian pioneer invented the Afrobeat genre in the late 1960s–70s?", answer: "Fela Kuti", traps: ["King Sunny Adé", "Burna Boy", "Hugh Masekela"], note: "Fela Anikulapo Kuti fused Yoruba percussion, jazz horns, funk, and fearless activism!", key: "mh_fela" },
   { tier: 2, prompt: "Which South African house subgenre featuring deep 'log drum' basslines exploded worldwide in the 2020s?", answer: "Amapiano", traps: ["Kwaito", "Highlife", "Soukous"], note: "Amapiano ('the pianos' in Zulu) blends jazz keys, shaker grooves, and hypnotic log drums!", key: "mh_amapiano" },
   { tier: 2, prompt: "Which Swedish pop supergroup recorded 'Dancing Queen' and 'Mamma Mia'?", answer: "ABBA", traps: ["Bee Gees", "Fleetwood Mac", "Ace of Base"], note: "ABBA's name is an acronym of its four members: Agnetha, Björn, Benny, and Anni-Frid!", key: "mh_abba" },
   { tier: 3, prompt: "Which Detroit record label founded by Berry Gordy launched Stevie Wonder, Diana Ross, and The Jackson 5?", answer: "Motown Records", traps: ["Def Jam", "Atlantic Records", "Sun Records"], note: "Short for 'Motor Town', Motown crafted 'The Sound of Young America'!", key: "mh_motown" },
];

const musicAwardsHistorySpec: ArchetypeSpec<"music_awards_history"> = {
   id: "music_awards_history",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = MUSIC_HISTORY.filter((h) => h.tier <= tier);
      const item = pick(eligible.length ? eligible : MUSIC_HISTORY, rng);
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

export const MUSIC_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<MusicArchetype>> = [
   musicHitArtistSpec,
   musicFinishLyricSpec,
   musicEraAlbumSpec,
   musicInstrumentsSpec,
   musicAwardsHistorySpec,
];

export type MusicQuestion = ProceduralQuestion<MusicArchetype>;

export function generateMusicRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): MusicQuestion {
   return runMatchDirectorRound(MUSIC_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateMusicMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): MusicQuestion[] {
   return runMatchDirectorMatch(seed, count, MUSIC_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
