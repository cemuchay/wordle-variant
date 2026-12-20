// Kid-Friendly & Global Culture Topic #5: World Foods & Treats (`world_foods`)
// Dish origins, key ingredients, 2x2 visual treat grids, fruits & spices, and foodie trivia.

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

export type WorldFoodsArchetype =
   | "food_origin"
   | "food_ingredient"
   | "food_emoji_grid"
   | "food_spice_fruit"
   | "food_kitchen_facts";

interface WorldDishEntry {
   id: string;
   dish: string;
   origin: string;
   emoji: string;
   bgTop: string;
   bgBot: string;
   tier: ProceduralTier;
   note: string;
}

const WORLD_DISHES: readonly WorldDishEntry[] = [
   { id: "jollof", dish: "Jollof Rice", origin: "West Africa (Nigeria / Ghana / Senegal)", emoji: "🍛🍅🌶️", bgTop: "#991B1B", bgBot: "#450A0A", tier: 1, note: "Smoky tomato-pepper Jollof Rice traces its roots to the Wolof people and sparks friendly West African debates!" },
   { id: "suya", dish: "Suya (Spiced Skewered Beef)", origin: "Nigeria", emoji: "🍢🌶️🥜", bgTop: "#7C2D12", bgBot: "#271414", tier: 1, note: "Suya is coated in roasted peanut spice blend (yaji) and grilled over open charcoal!" },
   { id: "sushi", dish: "Sushi", origin: "Japan", emoji: "🍣🥢🐟", bgTop: "#0F766E", bgBot: "#0F172A", tier: 1, note: "Sushi pairs vinegared rice ('shari') with fresh fish, nori seaweed, or crisp vegetables." },
   { id: "pizza", dish: "Pizza Margherita", origin: "Italy", emoji: "🍕🍅🧀", bgTop: "#B91C1C", bgBot: "#14532D", tier: 1, note: "Born in Naples, Pizza Margherita sports Italy's flag colors: red tomato, white mozzarella, green basil!" },
   { id: "tacos", dish: "Tacos", origin: "Mexico", emoji: "🌮🥑🌶️", bgTop: "#15803D", bgBot: "#713F12", tier: 1, note: "Corn or flour tortillas folded around savory fillings date back centuries in Mexico." },
   { id: "croissant", dish: "Croissant", origin: "France", emoji: "🥐☕🧈", bgTop: "#B45309", bgBot: "#451A03", tier: 1, note: "Laminated butter dough folded dozens of times gives French croissants their flaky crescent layers." },
   { id: "ramen", dish: "Ramen", origin: "Japan", emoji: "🍜🥚🥢", bgTop: "#C2410C", bgBot: "#1E293B", tier: 1, note: "Rich simmered broth, springy wheat noodles, and savory toppings make Ramen a Japanese icon." },
   { id: "pad_thai", dish: "Pad Thai", origin: "Thailand", emoji: "🍜🥜🍋", bgTop: "#A16207", bgBot: "#1E1B4B", tier: 1, note: "Sweet, sour, salty, and spicy stir-fried rice noodles topped with crushed peanuts and lime." },
   { id: "kimchi", dish: "Kimchi", origin: "South Korea", emoji: "🥬🌶️🫙", bgTop: "#B91C1C", bgBot: "#1F2937", tier: 1, note: "Fermented napa cabbage seasoned with chili, garlic, and ginger is Korea's signature side dish." },
   { id: "poutine", dish: "Poutine", origin: "Canada", emoji: "🍟🧀🥣", bgTop: "#92400E", bgBot: "#1C1917", tier: 2, note: "Quebec's beloved comfort dish layers crispy fries with squeaky cheese curds and hot gravy." },
   { id: "paella", dish: "Paella", origin: "Spain", emoji: "🥘🦐🍋", bgTop: "#CA8A04", bgBot: "#7C2D12", tier: 2, note: "Saffron-golden rice cooked in a wide shallow pan originated in Valencia, Spain." },
   { id: "baklava", dish: "Baklava", origin: "Turkey / Greece", emoji: "🍯🥧🌰", bgTop: "#A16207", bgBot: "#451A03", tier: 2, note: "Crisp layers of paper-thin phyllo pastry filled with chopped pistachios or walnuts and sweet syrup." },
   { id: "biryani", dish: "Biryani", origin: "India / South Asia", emoji: "🍚🌿🍗", bgTop: "#9A3412", bgBot: "#1E1B4B", tier: 2, note: "Fragrant basmati rice layered with spiced meat, saffron, and caramelized onions." },
   { id: "pho", dish: "Phở", origin: "Vietnam", emoji: "🍲🌿🥢", bgTop: "#047857", bgBot: "#0F172A", tier: 2, note: "Aromatic star-anise beef or chicken noodle soup served with fresh basil, lime, and bean sprouts." },
   { id: "egusi", dish: "Egusi Soup", origin: "Nigeria / West Africa", emoji: "🍲🥬🌶️", bgTop: "#166534", bgBot: "#451A03", tier: 2, note: "Rich protein-packed soup thickened with ground melon seeds, leafy greens, and palm oil — often paired with pounded yam!" },
   { id: "injera", dish: "Injera Flatbread", origin: "Ethiopia", emoji: "🫓🌶️🍲", bgTop: "#92400E", bgBot: "#14532D", tier: 3, note: "Tangy spongy sourdough flatbread made from ancient teff grain serves as both plate and utensil!" },
   { id: "ceviche", dish: "Ceviche", origin: "Peru", emoji: "🐟🍋🧅", bgTop: "#0284C7", bgBot: "#064E3B", tier: 3, note: "Fresh raw fish is 'cooked' bright and tender solely by acidic lime juice, chili, and red onion." },
   { id: "pierogi", dish: "Pierogi", origin: "Poland", emoji: "🥟🥔🧅", bgTop: "#7E22CE", bgBot: "#1E293B", tier: 3, note: "Half-moon Polish dumplings stuffed with mashed potato, cheese, or sweet berries." },
];

const foodOriginSpec: ArchetypeSpec<"food_origin"> = {
   id: "food_origin",
   weight: 1.25,
   generate(tier, rng) {
      const pool = WORLD_DISHES.filter((d) => d.tier <= Math.max(2, tier));
      const target = pick(pool.length ? pool : WORLD_DISHES, rng);
      const distractors = seededShuffle(
         Array.from(new Set(WORLD_DISHES.filter((d) => d.origin !== target.origin).map((d) => d.origin))),
         rng,
      ).slice(0, 3);
      const choices = finalizeChoices(target.origin, distractors, rng);
      if (!choices) return null;
      return {
         prompt: `Where did "${target.dish}" famously originate?`,
         choices,
         answer: target.origin,
         imageUrl: `card:${target.bgTop.slice(1)}:${target.bgBot.slice(1)}:${target.emoji}`,
         explanation: target.note,
         conceptKey: `food_orig_${target.id}`,
      };
   },
};

const FOOD_INGREDIENTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "What is the main green fruit mashed to make Mexican Guacamole?", answer: "Avocado", traps: ["Kiwi", "Cucumber", "Green Apple"], note: "Ripe avocados blended with lime, salt, cilantro, and onion make classic guacamole.", key: "food_i_guac" },
   { tier: 1, prompt: "Which bean / legume is blended to make creamy Middle Eastern Hummus?", answer: "Chickpeas", traps: ["Kidney beans", "Peanuts", "Black beans"], note: "Hummus blends cooked chickpeas with tahini (sesame paste), lemon, and olive oil.", key: "food_i_hummus" },
   { tier: 1, prompt: "What tropical bean is roasted and ground to make real Chocolate?", answer: "Cacao (Cocoa) bean", traps: ["Coffee bean", "Vanilla bean", "Soybean"], note: "Theobroma cacao trees produce cocoa pods whose fermented beans become chocolate!", key: "food_i_cacao" },
   { tier: 1, prompt: "Which root vegetable is processed to make West African Garri and Fufu?", answer: "Cassava", traps: ["Sweet potato", "Carrot", "Turnip"], note: "Grated, fermented, and toasted cassava produces crispy golden or white Garri!", key: "food_i_garri" },
   { tier: 1, prompt: "What is the main green herb blended with pine nuts & olive oil to make Italian Pesto?", answer: "Basil", traps: ["Mint", "Spinach", "Parsley"], note: "Classic Pesto alla Genovese combines fresh sweet basil, garlic, pine nuts, Parmesan, and olive oil.", key: "food_i_pesto" },
   { tier: 1, prompt: "Which bean is curdled into plant-based protein blocks called Tofu?", answer: "Soybeans", traps: ["Lentils", "Almonds", "Oats"], note: "Tofu is made by coagulating fresh soy milk and pressing the curds into blocks.", key: "food_i_tofu" },
   { tier: 2, prompt: "What are Nigerian Moi Moi and Akara primarily made from?", answer: "Peeled black-eyed peas (beans)", traps: ["Cornmeal", "Plantain flour", "Rice flour"], note: "Blended black-eyed peas with peppers are steamed for Moi Moi or deep-fried for Akara!", key: "food_i_moimoi" },
   { tier: 2, prompt: "What dried flower petals give Nigerian Zobo (and Caribbean Sorrel) its ruby-red color?", answer: "Hibiscus (Roselle)", traps: ["Rose petals", "Lavender", "Sunflower"], note: "Steeped hibiscus calyces spiced with ginger, cloves, and pineapple make refreshing Zobo!", key: "food_i_zobo" },
   { tier: 2, prompt: "What ground seed paste is called `Tahini`?", answer: "Sesame seeds", traps: ["Sunflower seeds", "Pumpkin seeds", "Chia seeds"], note: "Toasted ground sesame seeds create nutty Tahini, essential for hummus and halva.", key: "food_i_tahini" },
   { tier: 2, prompt: "Which starchy banana cousin is fried sweet into golden Nigerian 'Dodo'?", answer: "Plantain", traps: ["Yam", "Mango", "Breadfruit"], note: "Ripe plantains caramelize beautifully when sliced and fried into sweet Dodo!", key: "food_i_dodo" },
   { tier: 3, prompt: "What Japanese green powder is made from shade-grown stone-ground green tea leaves?", answer: "Matcha", traps: ["Wasabi", "Miso", "Nori"], note: "Unlike steeped tea bags, with Matcha you whisk and drink the whole powdered tea leaf.", key: "food_i_matcha" },
   { tier: 3, prompt: "Which short-grain starchy Italian rice gives creamy Risotto its signature texture?", answer: "Arborio rice", traps: ["Basmati rice", "Jasmine rice", "Wild rice"], note: "Arborio releases amylopectin starch as you stir warm broth in slowly.", key: "food_i_arborio" },
];

const foodIngredientSpec: ArchetypeSpec<"food_ingredient"> = {
   id: "food_ingredient",
   weight: 1.1,
   generate(tier, rng) {
      const eligible = FOOD_INGREDIENTS.filter((f) => f.tier <= tier);
      const item = pick(eligible.length ? eligible : FOOD_INGREDIENTS, rng);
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

const FOOD_TILES: readonly { id: string; name: string; emoji: string; bgTop: string; bgBot: string }[] = [
   { id: "avocado", name: "Avocado", emoji: "🥑", bgTop: "#14532D", bgBot: "#052E16" },
   { id: "croissant", name: "Croissant", emoji: "🥐", bgTop: "#92400E", bgBot: "#451A03" },
   { id: "pretzel", name: "Pretzel", emoji: "🥨", bgTop: "#78350F", bgBot: "#271414" },
   { id: "dumpling", name: "Dumpling", emoji: "🥟", bgTop: "#475569", bgBot: "#1E293B" },
   { id: "mango", name: "Mango", emoji: "🥭", bgTop: "#EA580C", bgBot: "#7C2D12" },
   { id: "pineapple", name: "Pineapple", emoji: "🍍", bgTop: "#CA8A04", bgBot: "#14532D" },
   { id: "sushi", name: "Sushi", emoji: "🍣", bgTop: "#0F766E", bgBot: "#0F172A" },
   { id: "taco", name: "Taco", emoji: "🌮", bgTop: "#15803D", bgBot: "#713F12" },
   { id: "waffle", name: "Waffle", emoji: "🧇", bgTop: "#B45309", bgBot: "#451A03" },
   { id: "cupcake", name: "Cupcake", emoji: "🧁", bgTop: "#BE185D", bgBot: "#4C0519" },
   { id: "kiwi", name: "Kiwi", emoji: "🥝", bgTop: "#3F6212", bgBot: "#1A2E05" },
   { id: "coconut", name: "Coconut", emoji: "🥥", bgTop: "#78350F", bgBot: "#1C1917" },
   { id: "eggplant", name: "Eggplant", emoji: "🍆", bgTop: "#581C87", bgBot: "#1E1B4B" },
   { id: "broccoli", name: "Broccoli", emoji: "🥦", bgTop: "#166534", bgBot: "#052E16" },
   { id: "watermelon", name: "Watermelon", emoji: "🍉", bgTop: "#991B1B", bgBot: "#14532D" },
   { id: "bento", name: "Bento Box", emoji: "🍱", bgTop: "#9A3412", bgBot: "#1E293B" },
];

const foodEmojiGridSpec: ArchetypeSpec<"food_emoji_grid"> = {
   id: "food_emoji_grid",
   weight: 1.0,
   generate(_tier, rng) {
      const picked = seededShuffle([...FOOD_TILES], rng).slice(0, 4);
      const target = picked[0];
      const shuffled = seededShuffle(picked, rng);
      return {
         prompt: `Tap the ${target.name}:`,
         choices: shuffled.map((t) => t.name),
         answer: target.name,
         imageUrls: shuffled.map((t) => `card:${t.bgTop.slice(1)}:${t.bgBot.slice(1)}:${t.emoji}`),
         explanation: `${target.emoji} is ${target.name}!`,
         conceptKey: `food_grid_${target.id}`,
      };
   },
};

const SPICES_FRUITS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which fruit is famous for being spiky outside, super smelly, and called the 'King of Fruits' in Southeast Asia?", answer: "Durian", traps: ["Dragonfruit", "Papaya", "Lychee"], note: "Durian's strong aroma gets it banned on Singapore subways, yet fans adore its custardy flavor!", key: "food_sf_durian" },
   { tier: 1, prompt: "Which bright yellow spice gives Indian curry powder its golden color?", answer: "Turmeric", traps: ["Cinnamon", "Oregano", "Nutmeg"], note: "Turmeric root contains curcumin, prized for both vibrant golden color and earthy warmth.", key: "food_sf_turmeric" },
   { tier: 1, prompt: "Which fruit has bright pink scaly skin and white flesh speckled with tiny black seeds?", answer: "Dragonfruit (Pitaya)", traps: ["Pomegranate", "Guava", "Starfruit"], note: "Dragonfruit actually grows on tropical climbing cactus vines!", key: "food_sf_dragonfruit" },
   { tier: 2, prompt: "What is the WORLD'S MOST EXPENSIVE spice by weight (hand-picked red flower stigmas)?", answer: "Saffron", traps: ["Vanilla", "Cardamom", "Black Pepper"], note: "It takes roughly 150,000 purple crocus flowers to harvest just 1 kilogram of saffron!", key: "food_sf_saffron" },
   { tier: 2, prompt: "Which spice comes from the dried inner BARK of tropical Cinnamomum trees?", answer: "Cinnamon", traps: ["Ginger", "Cloves", "Cumin"], note: "Cinnamon sticks (quills) curl up naturally as strips of inner tree bark dry.", key: "food_sf_cinnamon" },
   { tier: 2, prompt: "Which fiery green Japanese paste served with sushi clears your sinuses instantly?", answer: "Wasabi", traps: ["Pesto", "Chimichurri", "Guacamole"], note: "Real Wasabi comes from a rare grated Japanese rhizome (most restaurants use dyed horseradish!).", key: "food_sf_wasabi" },
   { tier: 3, prompt: "Which spice's name comes from its unmistakable 8-pointed star pod shape?", answer: "Star Anise", traps: ["Cardamom", "Fennel", "Allspice"], note: "Star anise lends its sweet licorice aroma to Chinese five-spice and Vietnamese Phở.", key: "food_sf_staranise" },
   { tier: 3, prompt: "Botanically speaking, which of these 'nuts' is actually a LEGUME that grows underground?", answer: "Peanut", traps: ["Almond", "Walnut", "Hazelnut"], note: "Peanuts (groundnuts) belong to the pea and bean family, not tree nuts!", key: "food_sf_peanut" },
];

const foodSpiceFruitSpec: ArchetypeSpec<"food_spice_fruit"> = {
   id: "food_spice_fruit",
   weight: 0.95,
   generate(tier, rng) {
      const eligible = SPICES_FRUITS.filter((s) => s.tier <= tier);
      const item = pick(eligible.length ? eligible : SPICES_FRUITS, rng);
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

const KITCHEN_FACTS: readonly {
   tier: ProceduralTier;
   prompt: string;
   answer: string;
   traps: string[];
   note: string;
   key: string;
}[] = [
   { tier: 1, prompt: "Which natural food made by bees practically NEVER spoils — even after 3,000 years?", answer: "Honey", traps: ["Butter", "Milk", "Apple juice"], note: "Archaeologists found 3,000-year-old Egyptian tomb honey that was still edible thanks to low moisture and natural acidity!", key: "food_k_honey" },
   { tier: 1, prompt: "Which tiny living fungus makes bread dough puff up and rise?", answer: "Yeast", traps: ["Salt", "Sugar", "Olive oil"], note: "Yeast eats sugars and releases tiny bubbles of carbon dioxide gas that lift bread.", key: "food_k_yeast" },
   { tier: 1, prompt: "What are the 5 basic tastes detected by human taste buds: Sweet, Sour, Salty, Bitter, and ___?", answer: "Umami (Savory)", traps: ["Spicy", "Minty", "Crunchy"], note: "Japanese chemist Kikunae Ikeda identified Umami ('pleasant savory taste') in 1908.", key: "food_k_umami" },
   { tier: 2, prompt: "What scale measures the fiery spiciness of chili peppers (like Jalapeño vs. Habanero)?", answer: "Scoville Scale", traps: ["Richter Scale", "Kelvin Scale", "Mohs Scale"], note: "Wilbur Scoville created the Scoville Heat Unit (SHU) scale in 1912 to measure capsaicin.", key: "food_k_scoville" },
   { tier: 2, prompt: "What Italian cooking term means pasta cooked tender yet still 'firm to the bite'?", answer: "Al dente", traps: ["Flambé", "Julienne", "Sauté"], note: "Literally 'to the tooth' in Italian — never mushy!", key: "food_k_aldente" },
   { tier: 3, prompt: "What chemical browning reaction makes seared steak, toast, and roasted coffee taste amazing?", answer: "Maillard reaction", traps: ["Photosynthesis", "Fermentation", "Osmosis"], note: "Heat reacts amino acids with reducing sugars above ~140°C, creating hundreds of savory flavor compounds!", key: "food_k_maillard" },
   { tier: 3, prompt: "What does 'Julienne' mean in chef knife skills?", answer: "Cutting vegetables into thin matchstick strips", traps: ["Grating cheese finely", "Boiling eggs softly", "Melting chocolate over steam"], note: "Julienne strips cook fast and evenly in stir-fries and crisp salads.", key: "food_k_julienne" },
];

const foodKitchenFactsSpec: ArchetypeSpec<"food_kitchen_facts"> = {
   id: "food_kitchen_facts",
   weight: 0.9,
   generate(tier, rng) {
      const eligible = KITCHEN_FACTS.filter((k) => k.tier <= tier);
      const item = pick(eligible.length ? eligible : KITCHEN_FACTS, rng);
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

export const WORLD_FOODS_ARCHETYPE_SPECS: ReadonlyArray<ArchetypeSpec<WorldFoodsArchetype>> = [
   foodOriginSpec,
   foodIngredientSpec,
   foodEmojiGridSpec,
   foodSpiceFruitSpec,
   foodKitchenFactsSpec,
];

export type WorldFoodsQuestion = ProceduralQuestion<WorldFoodsArchetype>;

export function generateWorldFoodsRound(
   rng: () => number,
   ctx?: ProceduralMatchContext,
): WorldFoodsQuestion {
   return runMatchDirectorRound(WORLD_FOODS_ARCHETYPE_SPECS, rng, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}

export function generateWorldFoodsMatch(
   seed: string,
   count: number = 7,
   ctx?: Omit<ProceduralMatchContext, "roundIndex" | "totalRounds">,
): WorldFoodsQuestion[] {
   return runMatchDirectorMatch(seed, count, WORLD_FOODS_ARCHETYPE_SPECS, ctx, {
      defaultPreserveCase: true,
      pacingProfile: "accessible",
   });
}
