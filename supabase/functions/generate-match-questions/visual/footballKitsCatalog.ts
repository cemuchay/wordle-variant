// Pure-TS procedural catalog for Iconic Football Kits (`football_kits`).
// Uses tailored SVG jersey templates + clipPaths (0ms load, offline, zero trademarked crests).

export type KitKind = "national" | "club";

export type KitPattern =
   | "solid"
   | "vstripes"
   | "hhoops"
   | "sash"
   | "center_band"
   | "chest_band"
   | "raglan"
   | "checks"
   | "halves"
   | "zigzag"
   | "chevron"
   | "pinstripes"
   | "yoke";

export interface FootballKitEntry {
   id: string;
   team: string;
   kind: KitKind;
   group: string; // League (clubs) or Confederation (national teams)
   nickname: string;
   tier: 1 | 2 | 3 | 4 | 5;
   pattern: KitPattern;
   baseHex: string;
   secondaryHex: string;
   tertiaryHex?: string;
   sleeveHex?: string;
   collarHex: string;
   cuffHex?: string;
   clue: string;
}

export const FOOTBALL_KITS: readonly FootballKitEntry[] = [
   // ── NATIONAL TEAMS (28) ──────────────────────────────────────
   { id: "k001", team: "Brazil", kind: "national", group: "CONMEBOL", nickname: "Seleção", tier: 1, pattern: "solid", baseHex: "#FACC15", secondaryHex: "#16A34A", collarHex: "#16A34A", cuffHex: "#16A34A", clue: "Iconic canary-yellow jersey with emerald green collar & cuffs (Canarinho)." },
   { id: "k002", team: "Argentina", kind: "national", group: "CONMEBOL", nickname: "La Albiceleste", tier: 1, pattern: "vstripes", baseHex: "#FFFFFF", secondaryHex: "#60A5FA", collarHex: "#0F172A", sleeveHex: "#FFFFFF", clue: "Unmistakable sky-blue and white vertical stripes worn by Maradona & Messi." },
   { id: "k003", team: "Nigeria", kind: "national", group: "CAF", nickname: "Super Eagles", tier: 1, pattern: "zigzag", baseHex: "#16A34A", secondaryHex: "#86EFAC", tertiaryHex: "#FFFFFF", collarHex: "#FFFFFF", sleeveHex: "#FFFFFF", clue: "Famous vibrant green-and-white chevron/feathered zig-zag Super Eagles kit!" },
   { id: "k004", team: "Croatia", kind: "national", group: "UEFA", nickname: "Vatreni", tier: 1, pattern: "checks", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#DC2626", sleeveHex: "#DC2626", clue: "World football's most recognizable red-and-white checkerboard jersey." },
   { id: "k005", team: "Netherlands", kind: "national", group: "UEFA", nickname: "Oranje", tier: 1, pattern: "solid", baseHex: "#F97316", secondaryHex: "#0F172A", collarHex: "#0F172A", cuffHex: "#0F172A", clue: "Pure vibrant Dutch orange honoring the Royal House of Orange-Nassau." },
   { id: "k006", team: "Italy", kind: "national", group: "UEFA", nickname: "Gli Azzurri", tier: 1, pattern: "solid", baseHex: "#2563EB", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#FFFFFF", clue: "Savoy azure blue ('Azzurri'), worn despite Italy's green-white-red flag." },
   { id: "k007", team: "Peru", kind: "national", group: "CONMEBOL", nickname: "La Blanquirroja", tier: 1, pattern: "sash", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#DC2626", clue: "Crisp white shirt sliced diagonally by a bold crimson sash." },
   { id: "k008", team: "France", kind: "national", group: "UEFA", nickname: "Les Bleus", tier: 1, pattern: "solid", baseHex: "#1E3A8A", secondaryHex: "#EF4444", collarHex: "#FFFFFF", cuffHex: "#EF4444", clue: "Deep midnight royal blue with crisp tricolor trim." },
   { id: "k009", team: "Germany", kind: "national", group: "UEFA", nickname: "Die Mannschaft", tier: 1, pattern: "chevron", baseHex: "#FFFFFF", secondaryHex: "#111827", tertiaryHex: "#DC2626", collarHex: "#111827", cuffHex: "#FACC15", clue: "Classic crisp white shirt accented with black, red, and gold chest graphics." },
   { id: "k010", team: "England", kind: "national", group: "UEFA", nickname: "Three Lions", tier: 1, pattern: "solid", baseHex: "#F8FAFC", secondaryHex: "#1E3A8A", collarHex: "#1E3A8A", cuffHex: "#DC2626", clue: "Classic all-white home shirt paired with navy collar trim." },
   { id: "k011", team: "Spain", kind: "national", group: "UEFA", nickname: "La Roja", tier: 1, pattern: "solid", baseHex: "#DC2626", secondaryHex: "#FACC15", collarHex: "#FACC15", cuffHex: "#1E3A8A", clue: "Fiery crimson red accented with golden yellow collar and trim." },
   { id: "k012", team: "Portugal", kind: "national", group: "UEFA", nickname: "A Seleção", tier: 1, pattern: "halves", baseHex: "#B91C1C", secondaryHex: "#15803D", collarHex: "#FACC15", sleeveHex: "#B91C1C", clue: "Deep Portuguese burgundy-red paired with emerald green panels and gold trim." },
   { id: "k013", team: "Japan", kind: "national", group: "AFC", nickname: "Samurai Blue", tier: 1, pattern: "yoke", baseHex: "#1D4ED8", secondaryHex: "#1E3A8A", collarHex: "#FFFFFF", cuffHex: "#EF4444", clue: "Rich Samurai Blue with white collar details and crisp red accents." },
   { id: "k014", team: "Uruguay", kind: "national", group: "CONMEBOL", nickname: "La Celeste", tier: 2, pattern: "solid", baseHex: "#38BDF8", secondaryHex: "#0F172A", collarHex: "#0F172A", cuffHex: "#FFFFFF", clue: "Signature sky-blue ('Celeste') worn by the first-ever World Cup champions." },
   { id: "k015", team: "Mexico", kind: "national", group: "CONCACAF", nickname: "El Tri", tier: 1, pattern: "solid", baseHex: "#15803D", secondaryHex: "#DC2626", collarHex: "#FFFFFF", cuffHex: "#DC2626", clue: "Deep Aztec emerald green trimmed with crisp white and red." },
   { id: "k016", team: "Colombia", kind: "national", group: "CONMEBOL", nickname: "Los Cafeteros", tier: 2, pattern: "chest_band", baseHex: "#FACC15", secondaryHex: "#1E3A8A", tertiaryHex: "#DC2626", collarHex: "#1E3A8A", clue: "Bright yellow shirt crossed by navy and red national trim." },
   { id: "k017", team: "Paraguay", kind: "national", group: "CONMEBOL", nickname: "La Albirroja", tier: 2, pattern: "vstripes", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#1E3A8A", sleeveHex: "#DC2626", clue: "Bold red-and-white vertical stripes with navy accents." },
   { id: "k018", team: "Cameroon", kind: "national", group: "CAF", nickname: "Indomitable Lions", tier: 2, pattern: "solid", baseHex: "#15803D", secondaryHex: "#DC2626", collarHex: "#FACC15", cuffHex: "#DC2626", clue: "Forest green home shirt accented by red and yellow pan-African trim." },
   { id: "k019", team: "Ivory Coast", kind: "national", group: "CAF", nickname: "Les Éléphants", tier: 2, pattern: "solid", baseHex: "#EA580C", secondaryHex: "#16A34A", collarHex: "#16A34A", cuffHex: "#FFFFFF", clue: "Bold tangerine-orange shirt trimmed with emerald green." },
   { id: "k020", team: "Morocco", kind: "national", group: "CAF", nickname: "Atlas Lions", tier: 2, pattern: "chest_band", baseHex: "#DC2626", secondaryHex: "#15803D", collarHex: "#15803D", cuffHex: "#FFFFFF", clue: "Crimson red shirt with dark green chest band and collar." },
   { id: "k021", team: "Senegal", kind: "national", group: "CAF", nickname: "Lions of Teranga", tier: 2, pattern: "chevron", baseHex: "#F8FAFC", secondaryHex: "#16A34A", tertiaryHex: "#FACC15", collarHex: "#16A34A", cuffHex: "#DC2626", clue: "Crisp white shirt highlighted with a green, yellow, and red chest chevron." },
   { id: "k022", team: "South Africa", kind: "national", group: "CAF", nickname: "Bafana Bafana", tier: 2, pattern: "yoke", baseHex: "#FACC15", secondaryHex: "#15803D", collarHex: "#15803D", cuffHex: "#15803D", clue: "Golden-yellow shirt with emerald green shoulders and collar." },
   { id: "k023", team: "Ghana", kind: "national", group: "CAF", nickname: "Black Stars", tier: 2, pattern: "pinstripes", baseHex: "#FFFFFF", secondaryHex: "#111827", collarHex: "#111827", cuffHex: "#DC2626", clue: "Clean white shirt with black trim honoring the Black Star of Africa." },
   { id: "k024", team: "Belgium", kind: "national", group: "UEFA", nickname: "Red Devils", tier: 2, pattern: "solid", baseHex: "#B91C1C", secondaryHex: "#111827", collarHex: "#111827", cuffHex: "#FACC15", clue: "Deep Belgian red with black shoulders and golden accents." },
   { id: "k025", team: "Sweden", kind: "national", group: "UEFA", nickname: "Blågult", tier: 2, pattern: "solid", baseHex: "#FACC15", secondaryHex: "#1D4ED8", collarHex: "#1D4ED8", cuffHex: "#1D4ED8", clue: "Bright Nordic yellow paired with bold Swedish royal blue trim." },
   { id: "k026", team: "Scotland", kind: "national", group: "UEFA", nickname: "Tartan Army", tier: 3, pattern: "solid", baseHex: "#172554", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#FFFFFF", clue: "Deep midnight navy home shirt with crisp white trim." },
   { id: "k027", team: "South Korea", kind: "national", group: "AFC", nickname: "Taegeuk Warriors", tier: 2, pattern: "solid", baseHex: "#E11D48", secondaryHex: "#0F172A", collarHex: "#0F172A", cuffHex: "#1D4ED8", clue: "Vibrant crimson-pink red worn passionately by the Red Devils fanbase." },
   { id: "k028", team: "Jamaica", kind: "national", group: "CONCACAF", nickname: "Reggae Boyz", tier: 2, pattern: "yoke", baseHex: "#FACC15", secondaryHex: "#111827", tertiaryHex: "#16A34A", collarHex: "#16A34A", cuffHex: "#111827", clue: "Vibrant yellow shirt accented with bold black-and-green shoulders." },

   // ── WORLD CLUBS (34) ─────────────────────────────────────────
   { id: "k029", team: "FC Barcelona", kind: "club", group: "La Liga", nickname: "Blaugrana", tier: 1, pattern: "vstripes", baseHex: "#1D4ED8", secondaryHex: "#991B1B", collarHex: "#FACC15", sleeveHex: "#1D4ED8", clue: "World-famous blue and garnet ('Blaugrana') vertical stripes." },
   { id: "k030", team: "Real Madrid", kind: "club", group: "La Liga", nickname: "Los Blancos", tier: 1, pattern: "solid", baseHex: "#FFFFFF", secondaryHex: "#D97706", collarHex: "#D97706", cuffHex: "#1E293B", clue: "Pristine all-white royal shirt accented with golden championship trim." },
   { id: "k031", team: "AC Milan", kind: "club", group: "Serie A", nickname: "Rossoneri", tier: 1, pattern: "vstripes", baseHex: "#111827", secondaryHex: "#DC2626", collarHex: "#111827", sleeveHex: "#111827", clue: "Iconic red-and-black ('Rossoneri') stripes of San Siro." },
   { id: "k032", team: "Inter Milan", kind: "club", group: "Serie A", nickname: "Nerazzurri", tier: 1, pattern: "vstripes", baseHex: "#111827", secondaryHex: "#1D4ED8", collarHex: "#111827", sleeveHex: "#111827", clue: "Classic black-and-blue ('Nerazzurri') vertical stripes." },
   { id: "k033", team: "Juventus", kind: "club", group: "Serie A", nickname: "Bianconeri", tier: 1, pattern: "vstripes", baseHex: "#FFFFFF", secondaryHex: "#111827", collarHex: "#111827", sleeveHex: "#FFFFFF", clue: "Timeless black-and-white zebra stripes inspired by Notts County in 1903." },
   { id: "k034", team: "Arsenal", kind: "club", group: "Premier League", nickname: "The Gunners", tier: 1, pattern: "raglan", baseHex: "#DC2626", secondaryHex: "#FFFFFF", sleeveHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#DC2626", clue: "Unmistakable red torso paired with pure white sleeves since 1933." },
   { id: "k035", team: "Liverpool", kind: "club", group: "Premier League", nickname: "The Reds", tier: 1, pattern: "solid", baseHex: "#B91C1C", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#FFFFFF", clue: "All-red Anfield shirt pioneered by Bill Shankly to look bolder and taller." },
   { id: "k036", team: "Manchester City", kind: "club", group: "Premier League", nickname: "The Cityzens", tier: 1, pattern: "solid", baseHex: "#7DD3FC", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#FFFFFF", clue: "Signature pale sky-blue shirt with crisp white trim." },
   { id: "k037", team: "Chelsea", kind: "club", group: "Premier League", nickname: "The Blues", tier: 1, pattern: "solid", baseHex: "#1D4ED8", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#FFFFFF", clue: "Pure Stamford Bridge royal blue with clean white collar." },
   { id: "k038", team: "Manchester United", kind: "club", group: "Premier League", nickname: "Red Devils", tier: 1, pattern: "solid", baseHex: "#DC2626", secondaryHex: "#111827", collarHex: "#111827", cuffHex: "#111827", clue: "Classic Old Trafford red accented with black collar and cuffs." },
   { id: "k039", team: "Borussia Dortmund", kind: "club", group: "Bundesliga", nickname: "BVB", tier: 1, pattern: "solid", baseHex: "#FDE047", secondaryHex: "#111827", collarHex: "#111827", cuffHex: "#111827", clue: "Electric Yellow Wall canary-yellow shirt with stark black trim." },
   { id: "k040", team: "Ajax", kind: "club", group: "Eredivisie", nickname: "De Godenzonen", tier: 1, pattern: "center_band", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#DC2626", sleeveHex: "#FFFFFF", clue: "One of football's purest designs: crisp white shirt with one bold red center panel." },
   { id: "k041", team: "Paris Saint-Germain", kind: "club", group: "Ligue 1", nickname: "Les Parisiens", tier: 1, pattern: "center_band", baseHex: "#172554", secondaryHex: "#DC2626", tertiaryHex: "#FFFFFF", collarHex: "#FFFFFF", sleeveHex: "#172554", clue: "Daniel Hechter's famous navy shirt with a red-and-white vertical center stripe." },
   { id: "k042", team: "Boca Juniors", kind: "club", group: "Primera División", nickname: "Xeneizes", tier: 1, pattern: "chest_band", baseHex: "#1E3A8A", secondaryHex: "#FACC15", collarHex: "#FACC15", sleeveHex: "#1E3A8A", clue: "Royal blue with a bold golden chest band inspired by a Swedish ship in Buenos Aires harbor." },
   { id: "k043", team: "River Plate", kind: "club", group: "Primera División", nickname: "Los Millonarios", tier: 1, pattern: "sash", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#111827", clue: "Iconic white jersey crossed diagonally by 'La Banda' crimson sash." },
   { id: "k044", team: "Celtic", kind: "club", group: "Scottish Premiership", nickname: "The Bhoys", tier: 1, pattern: "hhoops", baseHex: "#FFFFFF", secondaryHex: "#15803D", collarHex: "#15803D", sleeveHex: "#15803D", clue: "World-famous emerald green and white horizontal hoops worn in Glasgow since 1903." },
   { id: "k045", team: "Atlético Madrid", kind: "club", group: "La Liga", nickname: "Los Colchoneros", tier: 1, pattern: "vstripes", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#1E3A8A", sleeveHex: "#DC2626", clue: "Red-and-white stripes nicknamed 'The Mattress Makers' after classic Spanish striped mattresses." },
   { id: "k046", team: "Bayern Munich", kind: "club", group: "Bundesliga", nickname: "Die Roten", tier: 1, pattern: "yoke", baseHex: "#DC2626", secondaryHex: "#991B1B", collarHex: "#FFFFFF", cuffHex: "#FFFFFF", clue: "Dominant Bavarian crimson-red home jersey with crisp white collar." },
   { id: "k047", team: "Newcastle United", kind: "club", group: "Premier League", nickname: "The Magpies", tier: 2, pattern: "vstripes", baseHex: "#FFFFFF", secondaryHex: "#111827", collarHex: "#111827", sleeveHex: "#111827", clue: "Classic St James' Park black-and-white stripes." },
   { id: "k048", team: "West Ham United", kind: "club", group: "Premier League", nickname: "The Hammers", tier: 2, pattern: "raglan", baseHex: "#7F1D3A", secondaryHex: "#7DD3FC", sleeveHex: "#7DD3FC", collarHex: "#7DD3FC", cuffHex: "#7F1D3A", clue: "Classic East London claret body paired with sky-blue sleeves." },
   { id: "k049", team: "Tottenham Hotspur", kind: "club", group: "Premier League", nickname: "Spurs", tier: 2, pattern: "solid", baseHex: "#FFFFFF", secondaryHex: "#172554", collarHex: "#172554", cuffHex: "#172554", clue: "Lilywhite North London home kit with deep navy trim." },
   { id: "k050", team: "Flamengo", kind: "club", group: "Brasileirão", nickname: "Rubro-Negro", tier: 2, pattern: "hhoops", baseHex: "#111827", secondaryHex: "#DC2626", collarHex: "#111827", sleeveHex: "#DC2626", clue: "Bold red-and-black horizontal hoops of Brazil's most-supported club." },
   { id: "k051", team: "Galatasaray", kind: "club", group: "Süper Lig", nickname: "Cimbom", tier: 2, pattern: "halves", baseHex: "#F59E0B", secondaryHex: "#991B1B", collarHex: "#991B1B", sleeveHex: "#991B1B", clue: "Distinctive yellow-and-deep-red split halves of Istanbul." },
   { id: "k052", team: "AS Monaco", kind: "club", group: "Ligue 1", nickname: "Les Monégasques", tier: 2, pattern: "sash", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#DC2626", sleeveHex: "#FFFFFF", clue: "Famous diagonal red-and-white split designed by Princess Grace in 1960." },
   { id: "k053", team: "Feyenoord", kind: "club", group: "Eredivisie", nickname: "De Stadionclub", tier: 3, pattern: "halves", baseHex: "#DC2626", secondaryHex: "#FFFFFF", collarHex: "#111827", sleeveHex: "#111827", clue: "Rotterdam's crisp red-and-white vertical halves with black collar." },
   { id: "k054", team: "FC Porto", kind: "club", group: "Primeira Liga", nickname: "Dragões", tier: 2, pattern: "vstripes", baseHex: "#FFFFFF", secondaryHex: "#1D4ED8", collarHex: "#1D4ED8", sleeveHex: "#1D4ED8", clue: "Classic Portuguese royal-blue and white stripes." },
   { id: "k055", team: "Sporting CP", kind: "club", group: "Primeira Liga", nickname: "Leões", tier: 2, pattern: "hhoops", baseHex: "#FFFFFF", secondaryHex: "#16A34A", collarHex: "#111827", sleeveHex: "#16A34A", clue: "Lisbon's signature emerald-green and white horizontal stripes." },
   { id: "k056", team: "AS Roma", kind: "club", group: "Serie A", nickname: "Giallorossi", tier: 2, pattern: "solid", baseHex: "#881337", secondaryHex: "#F59E0B", collarHex: "#F59E0B", cuffHex: "#F59E0B", clue: "Imperial Roman burgundy-red accented with golden yellow." },
   { id: "k057", team: "Napoli", kind: "club", group: "Serie A", nickname: "Partenopei", tier: 2, pattern: "solid", baseHex: "#0EA5E9", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#1E3A8A", clue: "Mediterranean bright azure sky-blue of Naples." },
   { id: "k058", team: "Inter Miami", kind: "club", group: "MLS", nickname: "The Herons", tier: 1, pattern: "solid", baseHex: "#F472B6", secondaryHex: "#111827", collarHex: "#111827", cuffHex: "#111827", clue: "Unmistakable flamingo-pink shirt trimmed in stark black." },
   { id: "k059", team: "Al Ahly", kind: "club", group: "CAF Champions", nickname: "Red Devils of Cairo", tier: 2, pattern: "solid", baseHex: "#DC2626", secondaryHex: "#FACC15", collarHex: "#FFFFFF", cuffHex: "#FACC15", clue: "Africa's most-decorated club, iconic in Cairo crimson red and gold." },
   { id: "k060", team: "Mamelodi Sundowns", kind: "club", group: "CAF Champions", nickname: "The Brazilians", tier: 2, pattern: "solid", baseHex: "#FACC15", secondaryHex: "#16A34A", collarHex: "#1D4ED8", cuffHex: "#16A34A", clue: "Famous yellow, green, and blue South African kit nicknamed 'The Brazilians'." },
   { id: "k061", team: "Enyimba FC", kind: "club", group: "CAF Champions", nickname: "People's Elephant", tier: 2, pattern: "solid", baseHex: "#1D4ED8", secondaryHex: "#FFFFFF", collarHex: "#FFFFFF", cuffHex: "#38BDF8", clue: "Two-time African champions from Aba, famous in vibrant royal blue." },
   { id: "k062", team: "VfB Stuttgart", kind: "club", group: "Bundesliga", nickname: "Die Schwaben", tier: 3, pattern: "chest_band", baseHex: "#FFFFFF", secondaryHex: "#DC2626", collarHex: "#DC2626", sleeveHex: "#FFFFFF", clue: "Iconic all-white shirt circled by a bold crimson chest ring." },
];

const KIT_BY_ID = new Map<string, FootballKitEntry>(
   FOOTBALL_KITS.map((k) => [k.id, k]),
);

export function getFootballKitById(id: string): FootballKitEntry | undefined {
   return KIT_BY_ID.get(id);
}

export type KitTokenMode = "normal" | "zoom";

export interface ParsedKitToken {
   id: string;
   mode: KitTokenMode;
}

export function buildKitToken(id: string, mode: KitTokenMode = "normal"): string {
   return mode === "normal" ? `kit:${id}` : `kit:${id}:${mode}`;
}

export function parseKitToken(token: string | undefined | null): ParsedKitToken | null {
   if (!token || !token.startsWith("kit:")) return null;
   const parts = token.slice(4).split(":");
   const id = parts[0]?.trim();
   if (!id) return null;
   const mode: KitTokenMode = parts[1] === "zoom" ? "zoom" : "normal";
   return { id, mode };
}
