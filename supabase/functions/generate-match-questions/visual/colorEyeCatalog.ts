// Pure-TS procedural catalog for Color & Optical Eye (`color_eye`).
// Zero external images — renders crisp glossy swatches, overlapping color mixes,
// Stroop ink traps, odd-shade visual puzzles, and color-wheel complements at 0ms.

export type ColorFamily = "red" | "orange" | "yellow" | "green" | "cyan" | "blue" | "purple" | "pink" | "brown" | "neutral";

export interface ColorShadeEntry {
   id: string;
   name: string;
   hex: string;
   family: ColorFamily;
   tier: 1 | 2 | 3 | 4 | 5;
   hint: string;
}

export const COLOR_SHADES: readonly ColorShadeEntry[] = [
   // Tier 1 — Instant universal colors
   { id: "c01", name: "Crimson", hex: "#DC143C", family: "red", tier: 1, hint: "Deep rich vivid red with a hint of magenta." },
   { id: "c02", name: "Navy Blue", hex: "#0F2557", family: "blue", tier: 1, hint: "Dark maritime blue named after naval uniforms." },
   { id: "c03", name: "Emerald", hex: "#10B981", family: "green", tier: 1, hint: "Jewel-toned luminous medium green." },
   { id: "c04", name: "Gold", hex: "#EAB308", family: "yellow", tier: 1, hint: "Warm metallic-leaning deep yellow." },
   { id: "c05", name: "Turquoise", hex: "#2DD4BF", family: "cyan", tier: 1, hint: "Bright tropical blue-green named after the gemstone." },
   { id: "c06", name: "Lavender", hex: "#C4B5FD", family: "purple", tier: 1, hint: "Soft pastel floral violet-purple." },
   { id: "c07", name: "Coral", hex: "#FB7185", family: "pink", tier: 1, hint: "Warm salmon-tinted pinkish-orange reef hue." },
   { id: "c08", name: "Magenta", hex: "#EC4899", family: "pink", tier: 1, hint: "Electric vivid purplish-pink." },
   { id: "c09", name: "Teal", hex: "#0D9488", family: "cyan", tier: 1, hint: "Deep blue-green darker and richer than turquoise." },
   { id: "c10", name: "Maroon", hex: "#7F1D1D", family: "red", tier: 1, hint: "Dark brownish-red named after the French word for chestnut." },
   { id: "c11", name: "Olive", hex: "#65A30D", family: "green", tier: 1, hint: "Earthy yellow-green resembling green olives." },
   { id: "c12", name: "Sky Blue", hex: "#38BDF8", family: "blue", tier: 1, hint: "Crisp daytime azure blue." },
   { id: "c13", name: "Tangerine", hex: "#F97316", family: "orange", tier: 1, hint: "Bright citrus-peel orange." },
   { id: "c14", name: "Lemon Yellow", hex: "#FDE047", family: "yellow", tier: 1, hint: "Bright fresh pale yellow." },
   { id: "c15", name: "Indigo", hex: "#4338CA", family: "blue", tier: 1, hint: "Deep blue-violet sitting between blue and violet on the spectrum." },
   { id: "c16", name: "Charcoal", hex: "#334155", family: "neutral", tier: 1, hint: "Dark smoky slate-gray." },

   // Tier 2 — Designer & fashion favorites
   { id: "c17", name: "Scarlet", hex: "#EF4444", family: "red", tier: 2, hint: "Bright fiery red leaning slightly toward orange." },
   { id: "c18", name: "Mint", hex: "#6EE7B7", family: "green", tier: 2, hint: "Cool fresh pastel blue-green." },
   { id: "c19", name: "Cobalt Blue", hex: "#1D4ED8", family: "blue", tier: 2, hint: "Intense saturated primary royal blue." },
   { id: "c20", name: "Burgundy", hex: "#6B122E", family: "red", tier: 2, hint: "Deep purplish wine-red named after French Burgundy wine." },
   { id: "c21", name: "Peach", hex: "#FDBA74", family: "orange", tier: 2, hint: "Warm soft pastel orange-pink." },
   { id: "c22", name: "Plum", hex: "#7E22CE", family: "purple", tier: 2, hint: "Rich dark reddish-purple fruit shade." },
   { id: "c23", name: "Amber", hex: "#D97706", family: "orange", tier: 2, hint: "Warm honeyed golden-orange resin shade." },
   { id: "c24", name: "Forest Green", hex: "#166534", family: "green", tier: 2, hint: "Deep evergreen woodland shade." },
   { id: "c25", name: "Cyan", hex: "#06B6D4", family: "cyan", tier: 2, hint: "Pure bright greenish-blue used in CMYK printing." },
   { id: "c26", name: "Salmon", hex: "#FA8072", family: "pink", tier: 2, hint: "Soft pinkish-orange like fresh salmon flesh." },
   { id: "c27", name: "Chocolate", hex: "#78350F", family: "brown", tier: 2, hint: "Rich dark cocoa brown." },
   { id: "c28", name: "Ivory", hex: "#FEFCE8", family: "neutral", tier: 2, hint: "Warm creamy off-white." },
   { id: "c29", name: "Mustard", hex: "#CA8A04", family: "yellow", tier: 2, hint: "Muted earthy brownish-yellow." },
   { id: "c30", name: "Lime", hex: "#84CC16", family: "green", tier: 2, hint: "Zesty neon-leaning citrus yellow-green." },

   // Tier 3–4 — Pro designer shades
   { id: "c31", name: "Chartreuse", hex: "#A3E635", family: "green", tier: 3, hint: "Vivid halfway point between yellow and green, named after the French liqueur." },
   { id: "c32", name: "Cerulean", hex: "#0284C7", family: "blue", tier: 3, hint: "Deep clear sky-to-ocean blue prized by painters." },
   { id: "c33", name: "Vermilion", hex: "#E13A1E", family: "red", tier: 3, hint: "Brilliant reddish-orange cinnabar pigment." },
   { id: "c34", name: "Periwinkle", hex: "#818CF8", family: "blue", tier: 3, hint: "Dreamy pastel blue kissed with lavender-violet." },
   { id: "c35", name: "Terracotta", hex: "#C2593F", family: "brown", tier: 3, hint: "Baked clay earthy reddish-orange brown." },
   { id: "c36", name: "Ochre", hex: "#B47B1D", family: "brown", tier: 3, hint: "Ancient natural earth pigment of warm golden-brown." },
   { id: "c37", name: "Fuchsia", hex: "#D946EF", family: "pink", tier: 3, hint: "Electric vivid purplish-red named after the fuchsia flower." },
   { id: "c38", name: "Mauve", hex: "#C084FC", family: "purple", tier: 3, hint: "Soft dusty pale violet-purple." },
   { id: "c39", name: "Sage", hex: "#86A789", family: "green", tier: 3, hint: "Muted silvery grayish-green herb shade." },
   { id: "c40", name: "Sienna", hex: "#9A3412", family: "brown", tier: 4, hint: "Deep reddish burnt-earth brown pigment from Tuscany." },
   { id: "c41", name: "Aquamarine", hex: "#5EEAD4", family: "cyan", tier: 3, hint: "Translucent pale sea-green blue gem tone." },
   { id: "c42", name: "Ultramarine", hex: "#1E3A8A", family: "blue", tier: 4, hint: "Historically precious deep lapis-lazuli blue." },
   { id: "c43", name: "Khaki", hex: "#BDB07B", family: "brown", tier: 3, hint: "Dusty tan-yellow shade named after the Urdu word for dust." },
   { id: "c44", name: "Cinnabar", hex: "#DC2626", family: "red", tier: 4, hint: "Bright vivid red mercury-sulfide mineral tone." },
];

export interface ColorMixEntry {
   id: string;
   hexA: string;
   hexB: string;
   labelA: string;
   labelB: string;
   result: string;
   distractors: [string, string, string];
   mode: "paint" | "light";
   tier: 1 | 2 | 3;
   explanation: string;
}

export const COLOR_MIXES: readonly ColorMixEntry[] = [
   { id: "mx01", hexA: "#EF4444", hexB: "#FACC15", labelA: "Red", labelB: "Yellow", result: "Orange", distractors: ["Green", "Purple", "Brown"], mode: "paint", tier: 1, explanation: "Red + Yellow paint mixes into warm Orange!" },
   { id: "mx02", hexA: "#2563EB", hexB: "#FACC15", labelA: "Blue", labelB: "Yellow", result: "Green", distractors: ["Orange", "Purple", "Teal"], mode: "paint", tier: 1, explanation: "Blue + Yellow paint produces Green!" },
   { id: "mx03", hexA: "#EF4444", hexB: "#2563EB", labelA: "Red", labelB: "Blue", result: "Purple", distractors: ["Green", "Orange", "Brown"], mode: "paint", tier: 1, explanation: "Red + Blue paint combines into Purple (Violet)!" },
   { id: "mx04", hexA: "#EF4444", hexB: "#FFFFFF", labelA: "Red", labelB: "White", result: "Pink", distractors: ["Peach", "Lavender", "Beige"], mode: "paint", tier: 1, explanation: "Adding White to Red tints it into Pink." },
   { id: "mx05", hexA: "#000000", hexB: "#FFFFFF", labelA: "Black", labelB: "White", result: "Gray", distractors: ["Brown", "Navy", "Beige"], mode: "paint", tier: 1, explanation: "Black + White produces neutral Gray." },
   { id: "mx06", hexA: "#2563EB", hexB: "#22C55E", labelA: "Blue", labelB: "Green", result: "Teal", distractors: ["Purple", "Olive", "Brown"], mode: "paint", tier: 1, explanation: "Blue + Green creates cool Teal / Turquoise." },
   { id: "mx07", hexA: "#F97316", hexB: "#1E293B", labelA: "Orange", labelB: "Black", result: "Brown", distractors: ["Purple", "Maroon", "Olive"], mode: "paint", tier: 2, explanation: "Darkening Orange with Black produces earthy Brown!" },
   { id: "mx08", hexA: "#FACC15", hexB: "#22C55E", labelA: "Yellow", labelB: "Green", result: "Lime", distractors: ["Teal", "Orange", "Cyan"], mode: "paint", tier: 1, explanation: "Yellow + Green makes bright citrus Lime (Chartreuse)." },
   { id: "mx09", hexA: "#EF4444", hexB: "#22C55E", labelA: "Red", labelB: "Green", result: "Yellow", distractors: ["Cyan", "Magenta", "Blue"], mode: "light", tier: 2, explanation: "In RGB additive light (screens!), Red + Green light beams combine to make Yellow!" },
   { id: "mx10", hexA: "#22C55E", hexB: "#3B82F6", labelA: "Green", labelB: "Blue", result: "Cyan", distractors: ["Yellow", "Magenta", "Orange"], mode: "light", tier: 2, explanation: "In RGB additive light, Green + Blue light produces bright Cyan!" },
   { id: "mx11", hexA: "#EF4444", hexB: "#3B82F6", labelA: "Red", labelB: "Blue", result: "Magenta", distractors: ["Cyan", "Yellow", "Green"], mode: "light", tier: 2, explanation: "In RGB additive light, Red + Blue light produces vivid Magenta!" },
   { id: "mx12", hexA: "#8B5CF6", hexB: "#FFFFFF", labelA: "Purple", labelB: "White", result: "Lavender", distractors: ["Pink", "Mint", "Sky Blue"], mode: "paint", tier: 1, explanation: "Lightening Purple with White creates soft Lavender." },
];

export const STROOP_PALETTE = [
   { name: "Red", hex: "#EF4444" },
   { name: "Blue", hex: "#3B82F6" },
   { name: "Green", hex: "#22C55E" },
   { name: "Yellow", hex: "#FACC15" },
   { name: "Purple", hex: "#A855F7" },
   { name: "Orange", hex: "#F97316" },
   { name: "Pink", hex: "#EC4899" },
   { name: "Cyan", hex: "#06B6D4" },
] as const;

export const COMPLEMENTARY_PAIRS = [
   { name: "Red", hex: "#EF4444", opp: "Green", oppHex: "#22C55E", tier: 1 },
   { name: "Blue", hex: "#2563EB", opp: "Orange", oppHex: "#F97316", tier: 1 },
   { name: "Yellow", hex: "#FACC15", opp: "Purple", oppHex: "#9333EA", tier: 1 },
   { name: "Green", hex: "#22C55E", opp: "Red", oppHex: "#EF4444", tier: 1 },
   { name: "Orange", hex: "#F97316", opp: "Blue", oppHex: "#2563EB", tier: 1 },
   { name: "Purple", hex: "#9333EA", opp: "Yellow", oppHex: "#FACC15", tier: 1 },
   { name: "Cyan", hex: "#06B6D4", opp: "Red-Orange", oppHex: "#EA580C", tier: 3 },
   { name: "Magenta", hex: "#EC4899", opp: "Lime Green", oppHex: "#65A30D", tier: 3 },
] as const;

export type ParsedSwatchToken =
   | { kind: "solid"; hex: string }
   | { kind: "mix"; hexA: string; hexB: string; mode: "paint" | "light" }
   | { kind: "stroop"; word: string; inkHex: string }
   | { kind: "comp"; hex: string };

export function parseSwatchToken(token: string | undefined | null): ParsedSwatchToken | null {
   if (!token || !token.startsWith("swatch:")) return null;
   const parts = token.slice(7).split(":");
   const kind = parts[0];
   if (kind === "solid" && parts[1]) {
      return { kind: "solid", hex: parts[1].startsWith("#") ? parts[1] : `#${parts[1]}` };
   }
   if (kind === "mix" && parts[1] && parts[2]) {
      return {
         kind: "mix",
         hexA: parts[1].startsWith("#") ? parts[1] : `#${parts[1]}`,
         hexB: parts[2].startsWith("#") ? parts[2] : `#${parts[2]}`,
         mode: parts[3] === "light" ? "light" : "paint",
      };
   }
   if (kind === "stroop" && parts[1] && parts[2]) {
      return {
         kind: "stroop",
         word: parts[1],
         inkHex: parts[2].startsWith("#") ? parts[2] : `#${parts[2]}`,
      };
   }
   if (kind === "comp" && parts[1]) {
      return { kind: "comp", hex: parts[1].startsWith("#") ? parts[1] : `#${parts[1]}` };
   }
   return null;
}
