// Adult-Friendly High-Retention Topic #1: Movies & Cinema (`movies`) — Revived & Upgraded!
// Emoji-plot clues, iconic quotes, directors & stars, Oscars/box-office & world cinema.

import {
   finalizeChoices,
   runMatchDirectorMatch,
   runMatchDirectorRound,
   type ArchetypeSpec,
   type ProceduralMatchContext,
   type ProceduralQuestion,
   type ProceduralTier,
} from "../shared/matchDirector.ts";

function pick<T>(arr: readonly T[], rng: () => number): T {
   return arr[Math.floor(rng() * arr.length)];
}

export type MoviesArchetype =
   | "movie_emoji_plot"
   | "movie_iconic_quote"
   | "movie_director_star"
   | "movie_oscars_boxoffice"
   | "movie_world_cinema";

const MOVIE_EMOJIS: readonly {
   id: string;
   emojis: string;
   bgTop: string;
   bgBot: string;
   answer: string;
   traps: string[];
   tier: ProceduralTier;
   note: string;
}[] = [
   { id: "titanic", emojis: "🚢🧊💔", bgTop: "#0369A1", bgBot: "#0F172A", answer: "Titanic", traps: ["The Poseidon Adventure", "Life of Pi", "Cast Away"], tier: 1, note: "James Cameron's 1997 epic won 11 Academy Awards including Best Picture!" },
   { id: "jurassic", emojis: "🦖🧬🏝️", bgTop: "#14532D", bgBot: "#1C1917", answer: "Jurassic Park", traps: ["King Kong", "Godzilla", "Avatar"], tier: 1, note: "Steven Spielberg brought cloned dinosaurs to life in 1993's groundbreaking blockbuster." },
   { id: "matrix", emojis: "🕶️💊💻", bgTop: "#064E3B", bgBot: "#020617", answer: "The Matrix", traps: ["Inception", "Blade Runner", "Tron"], tier: 1, note: "Red pill or blue pill? Neo discovers humanity lives inside a simulated reality." },
   { id: "inception", emojis: "🌀💤🏙️", bgTop: "#1E3A8A", bgBot: "#0F172A", answer: "Inception", traps: ["Interstellar", "Tenet", "Shutter Island"], tier: 1, note: "Dom Cobb's spinning totem keeps viewers guessing whether he's still dreaming!" },
   { id: "black_panther", emojis: "🐾👑💜", bgTop: "#4C1D95", bgBot: "#09090B", answer: "Black Panther", traps: ["The Lion King", "Creed", "Blade"], tier: 1, note: "Ryan Coogler's Wakandan landmark became the first superhero film nominated for Best Picture." },
   { id: "jaws", emojis: "🦈🏊‍♂️🚤", bgTop: "#0C4A6E", bgBot: "#020617", answer: "Jaws", traps: ["The Meg", "Deep Blue Sea", "Titanic"], tier: 1, note: "John Williams' two-note shark theme invented the modern summer blockbuster in 1975!" },
   { id: "harry_potter", emojis: "⚡👓🦉", bgTop: "#7F1D1D", bgBot: "#1E1B4B", answer: "Harry Potter", traps: ["Lord of the Rings", "Narnia", "Percy Jackson"], tier: 1, note: "The Boy Who Lived receives his Hogwarts acceptance letter by owl." },
   { id: "lotr", emojis: "💍🌋🧙‍♂️", bgTop: "#78350F", bgBot: "#0F172A", answer: "The Lord of the Rings", traps: ["Harry Potter", "Game of Thrones", "Dune"], tier: 1, note: "Frodo carries the One Ring to Mount Doom to destroy Sauron's power." },
   { id: "interstellar", emojis: "🚀🕳️⏱️", bgTop: "#0F172A", bgBot: "#312E81", answer: "Interstellar", traps: ["Gravity", "The Martian", "Arrival"], tier: 2, note: "One hour on Miller's water planet near Gargantua equals 7 years on Earth!" },
   { id: "godfather", emojis: "🌹🤵🐴", bgTop: "#450A0A", bgBot: "#09090B", answer: "The Godfather", traps: ["Goodfellas", "Scarface", "Casino"], tier: 2, note: "Francis Ford Coppola's Corleone crime saga is widely ranked cinema's greatest film." },
   { id: "barbie", emojis: "🎀👠🏠", bgTop: "#BE185D", bgBot: "#831843", answer: "Barbie", traps: ["Legally Blonde", "Mean Girls", "Clueless"], tier: 1, note: "Greta Gerwig's 2023 phenomenon grossed over $1.4 billion worldwide!" },
   { id: "oppenheimer", emojis: "🎩⚛️💥", bgTop: "#9A3412", bgBot: "#1C1917", answer: "Oppenheimer", traps: ["Tenet", "Imitation Game", "Dunkirk"], tier: 2, note: "Christopher Nolan's biography of J. Robert Oppenheimer swept 7 Oscars including Best Picture." },
   { id: "parasite", emojis: "🍑🏠🪜", bgTop: "#1E293B", bgBot: "#064E3B", answer: "Parasite", traps: ["Oldboy", "Train to Busan", "Squid Game"], tier: 2, note: "Bong Joon-ho's South Korean thriller became the first non-English Best Picture Oscar winner!" },
   { id: "gladiator", emojis: "⚔️🏟️🏛️", bgTop: "#92400E", bgBot: "#1C1917", answer: "Gladiator", traps: ["300", "Troy", "Braveheart"], tier: 2, note: "'Are you not entertained?' — Maximus fights for vengeance in Rome's Colosseum." },
];

const movieEmojiPlotSpec: ArchetypeSpec<"movie_emoji_plot"> = {
   id: "movie_emoji_plot",
   weight: 1.2,
   generate(tier, rng) {
      const pool = MOVIE_EMOJIS.filter((m) => m.tier <= Math.max(2, tier));
      const item = pick(pool, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: "Guess the iconic movie from its 3-emoji plot:",
         choices,
         answer: item.answer,
         imageUrl: `card:${item.bgTop.slice(1)}:${item.bgBot.slice(1)}:${item.emojis}`,
         explanation: item.note,
         conceptKey: `movie_emoji_${item.id}`,
      };
   },
};

const MOVIE_QUOTES: readonly {
   tier: ProceduralTier;
   quote: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, quote: "May the Force be with you.", answer: "Star Wars", traps: ["Star Trek", "Dune", "Avatar"], note: "Spoken across the Star Wars saga since 1977 (and celebrated every May 4th!).", key: "mq_force" },
   { tier: 1, quote: "I'll be back.", answer: "The Terminator", traps: ["Die Hard", "RoboCop", "Predator"], note: "Arnold Schwarzenegger's three-word line became one of cinema's most quoted catchphrases.", key: "mq_back" },
   { tier: 1, quote: "Wakanda Forever!", answer: "Black Panther", traps: ["Avengers: Age of Ultron", "Coming to America", "Creed"], note: "The iconic Wakandan salute immortalized by Chadwick Boseman as King T'Challa.", key: "mq_wakanda" },
   { tier: 1, quote: "Why so serious?", answer: "The Dark Knight", traps: ["Joker", "Suicide Squad", "Batman Begins"], note: "Heath Ledger won a posthumous Oscar for his unforgettable portrayal of The Joker.", key: "mq_serious" },
   { tier: 1, quote: "Life is like a box of chocolates. You never know what you're gonna get.", answer: "Forrest Gump", traps: ["Cast Away", "The Green Mile", "Saving Private Ryan"], note: "Tom Hanks won his second consecutive Best Actor Oscar for Forrest Gump (1994).", key: "mq_chocolates" },
   { tier: 1, quote: "You shall not pass!", answer: "The Lord of the Rings", traps: ["Harry Potter", "Gladiator", "300"], note: "Gandalf stands firm on the Bridge of Khazad-dûm against the fiery Balrog.", key: "mq_pass" },
   { tier: 2, quote: "I'm gonna make him an offer he can't refuse.", answer: "The Godfather", traps: ["Goodfellas", "Scarface", "The Irishman"], note: "Vito Corleone's chilling motto appears in all three Godfather films.", key: "mq_offer" },
   { tier: 2, quote: "I see dead people.", answer: "The Sixth Sense", traps: ["Get Out", "The Shining", "Poltergeist"], note: "M. Night Shyamalan's 1999 thriller delivered one of movie history's greatest plot twists.", key: "mq_dead" },
   { tier: 2, quote: "Here's looking at you, kid.", answer: "Casablanca", traps: ["Citizen Kane", "Gone with the Wind", "Singin' in the Rain"], note: "Humphrey Bogart's farewell to Ingrid Bergman in 1942's timeless classic.", key: "mq_casablanca" },
   { tier: 2, quote: "I am Iron Man.", answer: "Iron Man / Avengers: Endgame", traps: ["Captain America", "Spider-Man", "Thor"], note: "Tony Stark opened the MCU with this line in 2008 and closed his arc with it in 2019!", key: "mq_ironman" },
   { tier: 3, quote: "You can't handle the truth!", answer: "A Few Good Men", traps: ["12 Angry Men", "Top Gun", "The Firm"], note: "Jack Nicholson's explosive courtroom outburst opposite Tom Cruise in 1992.", key: "mq_truth" },
   { tier: 3, quote: "I'm the king of the world!", answer: "Titanic", traps: ["The Wolf of Wall Street", "Gladiator", "Braveheart"], note: "Leonardo DiCaprio improvised this joyous shout from the bow of the Titanic!", key: "mq_kingworld" },
];

const movieIconicQuoteSpec: ArchetypeSpec<"movie_iconic_quote"> = {
   id: "movie_iconic_quote",
   weight: 1.15,
   generate(tier, rng) {
      const eligible = MOVIE_QUOTES.filter((q) => q.tier <= tier);
      const item = pick(eligible.length ? eligible : MOVIE_QUOTES, rng);
      const choices = finalizeChoices(item.answer, item.traps, rng);
      if (!choices) return null;
      return {
         prompt: `Which movie made this quote famous?\n"${item.quote}"`,
         choices,
         answer: item.answer,
         explanation: item.note,
         conceptKey: item.key,
      };
   },
};

const MOVIE_DIRECTORS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Who directed 'Inception', 'Interstellar', 'The Dark Knight', and 'Oppenheimer'?", answer: "Christopher Nolan", traps: ["Denis Villeneuve", "Ridley Scott", "Zack Snyder"], note: "Nolan is famed for mind-bending time narratives and practical IMAX filmmaking.", key: "md_nolan" },
   { tier: 1, prompt: "Who directed 'Jurassic Park', 'Jaws', 'E.T.', and 'Schindler's List'?", answer: "Steven Spielberg", traps: ["George Lucas", "James Cameron", "Martin Scorsese"], note: "Spielberg is the highest-grossing film director in cinema history.", key: "md_spielberg" },
   { tier: 1, prompt: "Who directed BOTH 'Titanic' and the 'Avatar' films?", answer: "James Cameron", traps: ["Peter Jackson", "Christopher Nolan", "Ridley Scott"], note: "James Cameron has directed three of the top four highest-grossing films ever!", key: "md_cameron" },
   { tier: 1, prompt: "Which actor played Jack Sparrow in 'Pirates of the Caribbean'?", answer: "Johnny Depp", traps: ["Orlando Bloom", "Robert Downey Jr.", "Brad Pitt"], note: "Depp modeled Jack Sparrow partly after Rolling Stones guitarist Keith Richards.", key: "md_depp" },
   { tier: 2, prompt: "Who directed 'Pulp Fiction', 'Kill Bill', and 'Django Unchained'?", answer: "Quentin Tarantino", traps: ["Martin Scorsese", "Guy Ritchie", "David Fincher"], note: "Tarantino is celebrated for sharp dialogue, non-linear chapters, and iconic soundtracks.", key: "md_tarantino" },
   { tier: 2, prompt: "Who directed the psychological horror hits 'Get Out', 'Us', and 'Nope'?", answer: "Jordan Peele", traps: ["Ari Aster", "Spike Lee", "Ryan Coogler"], note: "Jordan Peele won Best Original Screenplay for 'Get Out' (2017).", key: "md_peele" },
   { tier: 2, prompt: "Who directed 'Dune' (2021), 'Dune: Part Two', and 'Arrival'?", answer: "Denis Villeneuve", traps: ["Ridley Scott", "Christopher Nolan", "Alex Garland"], note: "French-Canadian auteur Denis Villeneuve turned Frank Herbert's 'unfilmable' sci-fi novel into an epic.", key: "md_villeneuve" },
   { tier: 3, prompt: "Who directed 'Goodfellas', 'Taxi Driver', and 'The Wolf of Wall Street'?", answer: "Martin Scorsese", traps: ["Francis Ford Coppola", "Brian De Palma", "Clint Eastwood"], note: "Scorsese's collaborations with Robert De Niro and Leonardo DiCaprio defined modern crime cinema.", key: "md_scorsese" },
   { tier: 3, prompt: "Which Nigerian filmmaker directed the Nollywood classics 'The Figurine', 'October 1', and 'Aníkúlápó'?", answer: "Kunle Afolayan", traps: ["Tunde Kelani", "Kemi Adetiba", "Jade Osiberu"], note: "Kunle Afolayan helped usher in New Nollywood with global Netflix hits.", key: "md_afolayan" },
];

const movieDirectorStarSpec: ArchetypeSpec<"movie_director_star"> = {
   id: "movie_director_star",
   weight: 1.0,
   generate(tier, rng) {
      const eligible = MOVIE_DIRECTORS.filter((d) => d.tier <= tier);
      const item = pick(eligible.length ? eligible : MOVIE_DIRECTORS, rng);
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

const MOVIE_OSCARS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which sci-fi blockbuster (2009) holds the #1 all-time worldwide box office record?", answer: "Avatar", traps: ["Avengers: Endgame", "Titanic", "Star Wars"], note: "James Cameron's 'Avatar' has earned over $2.92 billion globally!", key: "mo_avatar" },
   { tier: 1, prompt: "What are the prestigious golden film statuettes awarded annually by the Academy called?", answer: "The Oscars", traps: ["The Grammys", "The Emmys", "The Tonys"], note: "EGOT = Emmy (TV), Grammy (Music), Oscar (Film), Tony (Theater).", key: "mo_oscars" },
   { tier: 2, prompt: "Which 2019 South Korean thriller became the FIRST non-English film to win Best Picture?", answer: "Parasite", traps: ["Squid Game", "Crouching Tiger", "Roma"], note: "Bong Joon-ho's 'Parasite' won 4 Oscars including Best Picture and Best Director.", key: "mo_parasite" },
   { tier: 2, prompt: "Which actress holds the record for the MOST Academy Award acting nominations (21)?", answer: "Meryl Streep", traps: ["Katharine Hepburn", "Cate Blanchett", "Viola Davis"], note: "Meryl Streep has 21 nominations and 3 Oscar wins!", key: "mo_streep" },
   { tier: 2, prompt: "Which 2023 Nollywood blockbuster by Funke Akindele became the first to cross ₦1 billion at the Nigerian box office?", answer: "A Tribe Called Judah", traps: ["The Wedding Party", "King of Boys", "Battle on Buka Street"], note: "'A Tribe Called Judah' shattered Nigerian box-office history in December 2023!", key: "mo_judah" },
   { tier: 3, prompt: "Which 3 movies are tied for the ALL-TIME record of 11 Oscar wins each?", answer: "Ben-Hur, Titanic & Return of the King", traps: ["Avatar, Jaws & Godfather", "Gladiator, Dune & Barbie", "Star Wars, Matrix & Inception"], note: "'The Lord of the Rings: The Return of the King' went a perfect 11-for-11!", key: "mo_11oscars" },
   { tier: 3, prompt: "Which wildly inventive multiverse comedy swept 7 Oscars including Best Picture in 2023?", answer: "Everything Everywhere All at Once", traps: ["Spider-Verse", "Doctor Strange", "The Banshees of Inisherin"], note: "Michelle Yeoh became the first Asian woman to win Best Actress for her starring role!", key: "mo_eeaao" },
];

const movieOscarsBoxofficeSpec: ArchetypeSpec<"movie_oscars_boxoffice"> = {
   id: "movie_oscars_boxoffice",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = MOVIE_OSCARS.filter((o) => o.tier <= tier);
      const item = pick(eligible.length ? eligible : MOVIE_OSCARS, rng);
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

const MOVIE_WORLD_FACTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What nickname refers to India's massive Hindi-language film industry centered in Mumbai?", answer: "Bollywood", traps: ["Nollywood", "Hollywood", "K-Cinema"], note: "Bollywood blends 'Bombay' + 'Hollywood', producing hundreds of colorful musical dramas yearly!", key: "mw_bollywood" },
   { tier: 1, prompt: "What nickname refers to Nigeria's booming film industry — one of the largest producers in the world?", answer: "Nollywood", traps: ["Bollywood", "Ghallywood", "Lagoswood"], note: "Nollywood produces over 2,000 films annually, making it Africa's powerhouse cinema hub!", key: "mw_nollywood" },
   { tier: 1, prompt: "In cinema, what is a movie that tells events happening BEFORE an earlier hit movie called?", answer: "Prequel", traps: ["Sequel", "Remake", "Spin-off"], note: "Pre- + sequel = Prequel (like 'Star Wars: Episode I' or 'Monsters University').", key: "mw_prequel" },
   { tier: 2, prompt: "What is the standard frame rate of traditional theatrical cinema movies?", answer: "24 frames per second", traps: ["12 frames per second", "60 frames per second", "120 frames per second"], note: "24 fps became the global cinema standard when synchronized sound arrived in the late 1920s.", key: "mw_24fps" },
   { tier: 2, prompt: "Which famous French film festival awards the prestigious 'Palme d'Or' every May?", answer: "Cannes Film Festival", traps: ["Sundance", "Venice", "Toronto (TIFF)"], note: "The Palme d'Or ('Golden Palm') is international cinema's highest festival prize.", key: "mw_cannes" },
   { tier: 3, prompt: "What does a 'Cameo' mean in a movie?", answer: "A brief surprise appearance by a famous face", traps: ["A dramatic slow-motion chase", "A movie filmed in one continuous take", "A scene after the end credits"], note: "Stan Lee's Marvel appearances and Alfred Hitchcock's walk-ons are cinema's most famous cameos!", key: "mw_cameo" },
   { tier: 3, prompt: "Which legendary German composer scored 'The Lion King', 'Inception', 'Interstellar', and 'Dune'?", answer: "Hans Zimmer", traps: ["John Williams", "Ennio Morricone", "Ludwig Göransson"], note: "Hans Zimmer has won two Oscars and shaped the sound of 21st-century blockbusters!", key: "mw_zimmer" },
];

const movieWorldCinemaSpec: ArchetypeSpec<"movie_world_cinema"> = {
   id: "movie_world_cinema",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = MOVIE_WORLD_FACTS.filter((w) => w.tier <= tier);
      const item = pick(eligible.length ? eligible : MOVIE_WORLD_FACTS, rng);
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

export const MOVIES_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<MoviesArchetype>> = [
   movieEmojiPlotSpec,
   movieIconicQuoteSpec,
   movieDirectorStarSpec,
   movieOscarsBoxofficeSpec,
   movieWorldCinemaSpec,
];

export type MoviesQuestion = ProceduralQuestion<MoviesArchetype>;

export function generateMoviesRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): MoviesQuestion {
   return runMatchDirectorRound(MOVIES_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateMoviesMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): MoviesQuestion[] {
   return runMatchDirectorMatch(seed, count, MOVIES_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
