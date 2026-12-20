const QUESTION_TYPE_LABELS: Record<string, string> = {
   // English Language (16 archetypes)
   english_grammar: "GRAMMAR",
   english_tense: "VERB TENSE",
   english_usage_trap: "USAGE TRAP",
   english_spelling: "SPELLING",
   english_roots: "WORD ROOTS",
   english_vocab: "VOCABULARY",
   english_plural: "PLURALS & COLLECTIVES",
   english_idiom: "IDIOMS & PHRASALS",
   english_spot_error: "SPOT THE ERROR",
   english_punctuation: "PUNCTUATION",
   english_analogy: "ANALOGY",
   english_literary: "LITERARY DEVICE",
   english_preposition: "PREPOSITIONS",
   english_word_class: "WORD CLASS",
   english_sentence_craft: "SENTENCE CRAFT",
   english_etymology: "WORD ORIGINS",

   // Basic Maths (12 archetypes + legacy aliases)
   math_arithmetic: "MENTAL ARITHMETIC",
   math_calculation: "MENTAL ARITHMETIC",
   math_order_ops: "ORDER OF OPS",
   math_number_theory: "FACTORS & PRIMES",
   math_fractions: "FRACTIONS",
   math_fraction: "FRACTIONS",
   math_percentages: "PERCENTAGES",
   math_percentage: "PERCENTAGES",
   math_ratios: "RATIOS & RATES",
   math_ratio: "RATIOS & RATES",
   math_algebra: "BASIC ALGEBRA",
   math_sequences: "NUMBER PATTERNS",
   math_sequence: "NUMBER PATTERNS",
   math_exponents: "POWERS & ROOTS",
   math_geometry: "GEOMETRY",
   math_probability: "STATS & CHANCE",
   math_word_units: "APPLIED MATH",

   // Advanced Mathematics (12 archetypes)
   adv_math_derivatives: "DERIVATIVES",
   adv_math_integrals: "INTEGRALS",
   adv_math_limits_series: "LIMITS & SERIES",
   adv_math_quadratics: "POLYNOMIALS",
   adv_math_logs_exp: "LOGS & EXPONENTIALS",
   adv_math_complex: "COMPLEX NUMBERS",
   adv_math_trig: "TRIGONOMETRY",
   adv_math_matrices: "LINEAR ALGEBRA",
   adv_math_vectors_conics: "VECTORS & CONICS",
   adv_math_combinatorics: "COMBINATORICS",
   adv_math_adv_probability: "ADV. PROBABILITY",
   adv_math_number_theory: "NUMBER THEORY",

   // Chemistry (12 archetypes)
   chem_symbol_element: "ELEMENTS & SYMBOLS",
   chem_atomic_structure: "ATOMIC STRUCTURE",
   chem_periodic_trends: "PERIODIC TRENDS",
   chem_molar_mass: "MOLAR MASS",
   chem_balancing: "BALANCING EQUATIONS",
   chem_gas_mole_laws: "GAS & MOLE LAWS",
   chem_ph_acids: "ACIDS, BASES & pH",
   chem_oxidation_redox: "REDOX & OXIDATION",
   chem_bonding_geometry: "BONDING & VSEPR",
   chem_polyatomic_formulas: "CHEMICAL FORMULAS",
   chem_organic_groups: "ORGANIC CHEMISTRY",
   chem_reactions_lab: "REACTIONS & LAB",

   // Physics (12 archetypes + legacy aliases)
   phys_kinematics: "KINEMATICS",
   physics_speed: "KINEMATICS",
   phys_forces_newton: "FORCES & NEWTON",
   physics_force: "FORCES & NEWTON",
   phys_energy_momentum: "ENERGY & MOMENTUM",
   physics_work: "ENERGY & MOMENTUM",
   phys_gravity_orbits: "GRAVITY & ORBITS",
   phys_fluids_density: "FLUIDS & DENSITY",
   physics_density: "FLUIDS & DENSITY",
   phys_thermodynamics: "THERMODYNAMICS",
   phys_waves_sound: "WAVES & SOUND",
   phys_optics_light: "OPTICS & LIGHT",
   physics_optics: "OPTICS & LIGHT",
   phys_circuits_ohm: "CIRCUITS & OHM'S LAW",
   physics_electricity: "CIRCUITS & OHM'S LAW",
   phys_em_fields: "E&M FIELDS",
   phys_units_dimensions: "SI UNITS & VECTORS",
   phys_modern_quantum: "MODERN & QUANTUM",

   // Logos (8 visual archetypes)
   logo_identify: "NAME THE LOGO",
   logo_reverse_grid: "SPOT THE EMBLEM",
   logo_silhouette_hard: "SILHOUETTE MODE",
   logo_color_trap: "TRUE BRAND COLOR",
   logo_country_origin: "BRAND ORIGIN",
   logo_industry_sector: "INDUSTRY SECTOR",
   logo_parent_owner: "PARENT GROUP",
   logo_meaning_story: "DESIGN STORY",

   // Computer Science (14 archetypes)
   cs_tech_everyday: "EVERYDAY TECH",
   cs_languages_ai: "LANGUAGES & AI",
   cs_code_trace: "TRACE THE CODE",
   cs_big_o: "BIG-O COMPLEXITY",
   cs_data_structures: "DATA STRUCTURES",
   cs_number_systems: "BINARY & HEX",
   cs_bitwise_logic: "BITWISE & LOGIC",
   cs_hardware_os: "SYSTEMS & OS",
   cs_http_networking: "HTTP & NETWORKS",
   cs_sql_databases: "SQL & DATABASES",
   cs_security_crypto: "SECURITY & CRYPTO",
   cs_git_devops: "GIT & DEVOPS",
   cs_regex_strings: "REGEX & ASCII",
   cs_theory_history: "CS THEORY & PIONEERS",

   // World Mythology (12 archetypes)
   myth_olympian_domain: "OLYMPIAN DOMAINS",
   myth_roman_counterpart: "GREEK ↔ ROMAN",
   myth_heroes_quests: "HEROES & QUESTS",
   myth_norse_cosmos: "NORSE COSMOS",
   myth_egyptian_pantheon: "EGYPTIAN PANTHEON",
   myth_african_folklore: "AFRICAN FOLKLORE",
   myth_world_pantheons: "WORLD PANTHEONS",
   myth_monsters_beasts: "MYTHIC BEASTS",
   myth_symbols_weapons: "RELICS & SYMBOLS",
   myth_parentage_lineage: "DIVINE LINEAGE",
   myth_underworld_afterlife: "UNDERWORLD & FATE",
   myth_etymology_echoes: "MYTH IN LANGUAGE",

   // Human Body & Anatomy (12 archetypes)
   anat_skeletal_bones: "SKELETAL SYSTEM",
   anat_muscles_movement: "MUSCLES & MOTION",
   anat_regions_planes: "ANATOMICAL TERMS",
   anat_cardiovascular: "HEART & VESSELS",
   anat_respiratory_digestive: "LUNGS & DIGESTION",
   anat_nervous_brain: "BRAIN & NERVES",
   anat_endocrine_hormones: "HORMONES & GLANDS",
   anat_blood_immunity: "BLOOD & IMMUNITY",
   anat_sensory_organs: "SENSORY ORGANS",
   anat_body_numbers: "BODY PHYSIOLOGY",
   anat_medical_roots: "MEDICAL ROOTS",
   anat_conditions_reflexes: "CLINICAL & REFLEXES",

   // Map Silhouettes (6 archetypes)
   map_identify: "NAME THE COUNTRY",
   map_reverse_grid: "SPOT THE BORDERS",
   map_region_highlight: "CONTINENT MAP",
   map_flag_to_shape: "FLAG → MAP",
   map_shape_to_flag: "MAP → FLAG",
   map_continent_spot: "CONTINENT SNAP",

   // Signs & Symbols (6 archetypes)
   sign_identify: "NAME THE SIGN",
   sign_reverse_grid: "SPOT THE SYMBOL",
   sign_silhouette: "SILHOUETTE MODE",
   sign_road_category: "SIGN CATEGORY",
   sign_currency: "WORLD CURRENCY",
   sign_context: "ICON CONTEXT",

   // Emoji Blitz (5 archetypes)
   emoji_movie: "EMOJI CINEMA",
   emoji_place: "EMOJI TRAVEL",
   emoji_compound: "WORD REBUS",
   emoji_phrase_job: "EMOJI DECODER",
   emoji_reverse_grid: "SPOT THE COMBO",

   // Color & Optical Eye (6 archetypes)
   color_name_shade: "NAME THE SHADE",
   color_reverse_grid: "TAP THE SWATCH",
   color_odd_tile: "ODD SHADE OUT",
   color_mix: "COLOR MIX",
   color_stroop_trap: "STROOP TRAP",
   color_complement: "COLOR WHEEL",

   // Iconic Football Kits (5 archetypes)
   kit_identify: "NAME THE KIT",
   kit_reverse_grid: "SPOT THE JERSEY",
   kit_pattern_zoom: "PATTERN ZOOM",
   kit_nickname: "TEAM NICKNAME",
   kit_league_region: "LEAGUE & REGION",

   // World Landmarks (5 archetypes)
   landmark_identify: "WORLD LANDMARK",
   landmark_reverse_grid: "SPOT THE MONUMENT",
   landmark_night_silhouette: "NIGHT SKYLINE",
   landmark_country: "LANDMARK COUNTRY",
   landmark_city: "LANDMARK CITY",

   // Animals & Wildlife (6 archetypes)
   animal_coat_pattern: "COAT PATTERN ZOOM",
   animal_pattern_grid: "SPOT THE COAT",
   animal_silhouette: "ANIMAL SILHOUETTE",
   animal_reverse_grid: "SPOT THE ANIMAL",
   animal_baby_collective: "WILDLIFE NAMES",
   animal_group_habitat: "ANIMAL GROUP",

   // Kid-Friendly & Adult-Friendly High-Retention Suite (65 archetypes)
   space_planet_visual: "NAME THE PLANET",
   space_moon_phase: "MOON PHASES",
   space_constellation: "STAR MAP",
   space_solar_order: "SOLAR ORDER",
   space_missions_facts: "COSMIC TRIVIA",
   dino_identify: "NAME THE DINO",
   dino_reverse_grid: "SPOT THE DINO",
   dino_diet_trait: "DINO TRAITS",
   dino_era_fossil: "ERA & MEANING",
   dino_prehistoric_facts: "FOSSIL TRIVIA",
   play_read_clock: "TELL THE TIME",
   play_name_shape: "SHAPE SPOTTER",
   play_shape_grid: "SPOT THE SHAPE",
   play_compass_dir: "COMPASS QUEST",
   play_brain_pattern: "PATTERN PLAY",
   toon_emoji_clue: "EMOJI CARTOON",
   toon_character: "CHARACTERS",
   toon_world_show: "ANIMATED WORLDS",
   toon_sidekick_villain: "DUOS & VILLAINS",
   toon_studio_classic: "ANIMATION LORE",
   food_origin: "DISH ORIGIN",
   food_ingredient: "KEY INGREDIENT",
   food_emoji_grid: "SPOT THE TREAT",
   food_spice_fruit: "FRUITS & SPICES",
   food_kitchen_facts: "FOODIE TRIVIA",
   hero_emblem: "HERO EMBLEM",
   hero_identity: "SECRET IDENTITY",
   hero_city_team: "CITIES & TEAMS",
   hero_villain: "ARCH-VILLAINS",
   hero_powers_gear: "POWERS & GEAR",
   movie_emoji_plot: "EMOJI MOVIE",
   movie_iconic_quote: "ICONIC QUOTES",
   movie_director_star: "DIRECTORS & STARS",
   movie_oscars_boxoffice: "OSCARS & RECORDS",
   movie_world_cinema: "WORLD CINEMA",
   music_hit_artist: "WHO SANG IT?",
   music_finish_lyric: "FINISH THE LYRIC",
   music_era_album: "ALBUMS & ERAS",
   music_instruments: "INSTRUMENTS",
   music_awards_history: "MUSIC HISTORY",
   naija_afrobeats_hits: "AFROBEATS HITS",
   naija_states_capitals: "STATES & SLOGANS",
   naija_nollywood: "NOLLYWOOD",
   naija_slang_food: "SLANG & VIBES",
   naija_heritage_icons: "NAIJA ICONS",
   car_badge_identify: "NAME THE BADGE",
   car_badge_grid: "SPOT THE BADGE",
   car_dashboard_light: "DASHBOARD LIGHT",
   car_country_origin: "MODELS & ORIGIN",
   car_auto_trivia: "AUTO & F1 TRIVIA",
   biz_money_math: "MONEY MATH",
   biz_stock_tickers: "STOCK TICKERS",
   biz_founders_stories: "FOUNDERS & BRANDS",
   biz_personal_finance: "SMART MONEY",
   biz_economics: "ECONOMICS",
   psych_cognitive_bias: "COGNITIVE BIAS",
   psych_experiments: "FAMOUS STUDIES",
   psych_logical_fallacy: "FALLACIES",
   psych_brain_sleep: "BRAIN & SLEEP",
   psych_social_mind: "SOCIAL MIND",
   health_vitamins: "VITAMINS",
   health_macros_food: "NUTRITION",
   health_workout_body: "FITNESS & BODY",
   health_sleep_habits: "SLEEP & RECOVERY",
   health_myth_buster: "MYTH BUSTER",
};

const EMERALD_TYPES = new Set([
   // English
   "english_grammar",
   "english_tense",
   "english_preposition",
   "english_word_class",
   // Basic Math
   "math_arithmetic",
   "math_calculation",
   "math_order_ops",
   "math_number_theory",
   // Adv Math
   "adv_math_trig",
   "adv_math_matrices",
   "adv_math_vectors_conics",
   // Chemistry
   "chem_symbol_element",
   "chem_atomic_structure",
   "chem_periodic_trends",
   // Physics
   "phys_kinematics",
   "physics_speed",
   "phys_forces_newton",
   "physics_force",
   "phys_energy_momentum",
   "physics_work",
   // Logos
   "logo_identify",
   "logo_reverse_grid",
   // CS
   "cs_tech_everyday",
   "cs_languages_ai",
   "cs_code_trace",
   "cs_big_o",
   "cs_data_structures",
   // Mythology
   "myth_african_folklore",
   "myth_world_pantheons",
   // Anatomy
   "anat_skeletal_bones",
   "anat_muscles_movement",
   "anat_regions_planes",
   // Visual Topics
   "map_identify",
   "map_reverse_grid",
   "sign_identify",
   "sign_reverse_grid",
   "emoji_movie",
   "emoji_reverse_grid",
   "color_name_shade",
   "color_reverse_grid",
   "kit_identify",
   "kit_reverse_grid",
   "landmark_identify",
   "landmark_reverse_grid",
   "animal_coat_pattern",
   "animal_pattern_grid",
]);

const AMBER_TYPES = new Set([
   // English
   "english_usage_trap",
   "english_spot_error",
   "english_punctuation",
   "english_sentence_craft",
   // Basic Math
   "math_fractions",
   "math_fraction",
   "math_percentages",
   "math_percentage",
   "math_ratios",
   "math_ratio",
   // Adv Math
   "adv_math_quadratics",
   "adv_math_logs_exp",
   "adv_math_complex",
   // Chemistry
   "chem_molar_mass",
   "chem_balancing",
   "chem_gas_mole_laws",
   // Physics
   "phys_gravity_orbits",
   "phys_fluids_density",
   "physics_density",
   "phys_thermodynamics",
   // Logos
   "logo_silhouette_hard",
   "logo_color_trap",
   // CS
   "cs_number_systems",
   "cs_bitwise_logic",
   "cs_hardware_os",
   // Mythology
   "myth_olympian_domain",
   "myth_roman_counterpart",
   "myth_heroes_quests",
   // Anatomy
   "anat_endocrine_hormones",
   "anat_blood_immunity",
   "anat_sensory_organs",
   // Visual Topics (hard / trap modes)
   "map_region_highlight",
   "sign_silhouette",
   "sign_road_category",
   "emoji_compound",
   "color_odd_tile",
   "color_stroop_trap",
   "kit_pattern_zoom",
   "landmark_night_silhouette",
   "animal_silhouette",
   // Retention Suite (amber highlights)
   "space_moon_phase",
   "dino_era_fossil",
   "play_compass_dir",
   "toon_sidekick_villain",
   "food_spice_fruit",
   "hero_villain",
   "movie_oscars_boxoffice",
   "music_finish_lyric",
   "naija_slang_food",
   "car_dashboard_light",
   "biz_money_math",
   "psych_logical_fallacy",
   "health_myth_buster",
]);

const SKY_CYAN_TYPES = new Set([
   // English
   "english_vocab",
   "english_roots",
   "english_spelling",
   "english_plural",
   "english_analogy",
   // Basic Math
   "math_algebra",
   "math_sequences",
   "math_sequence",
   "math_exponents",
   // Adv Math
   "adv_math_derivatives",
   "adv_math_integrals",
   "adv_math_limits_series",
   // Chemistry
   "chem_ph_acids",
   "chem_oxidation_redox",
   "chem_bonding_geometry",
   // Physics
   "phys_waves_sound",
   "phys_optics_light",
   "physics_optics",
   "phys_circuits_ohm",
   "physics_electricity",
   // Logos
   "logo_country_origin",
   "logo_industry_sector",
   // CS
   "cs_http_networking",
   "cs_sql_databases",
   "cs_security_crypto",
   // Mythology
   "myth_norse_cosmos",
   "myth_egyptian_pantheon",
   // Anatomy
   "anat_cardiovascular",
   "anat_respiratory_digestive",
   "anat_nervous_brain",
   // Visual Topics (crossovers & geography)
   "map_flag_to_shape",
   "map_shape_to_flag",
   "sign_currency",
   "emoji_place",
   "color_mix",
   "kit_league_region",
   "landmark_country",
   "animal_reverse_grid",
   // Retention Suite (sky/cyan highlights)
   "space_constellation",
   "space_solar_order",
   "dino_diet_trait",
   "play_read_clock",
   "toon_world_show",
   "food_origin",
   "hero_city_team",
   "movie_director_star",
   "music_instruments",
   "naija_states_capitals",
   "car_country_origin",
   "biz_stock_tickers",
   "psych_experiments",
   "health_workout_body",
]);

const VIOLET_TYPES = new Set([
   // English
   "english_idiom",
   "english_literary",
   "english_etymology",
   // Basic Math
   "math_geometry",
   "math_probability",
   "math_word_units",
   // Adv Math
   "adv_math_combinatorics",
   "adv_math_adv_probability",
   "adv_math_number_theory",
   // Chemistry
   "chem_polyatomic_formulas",
   "chem_organic_groups",
   "chem_reactions_lab",
   // Physics
   "phys_em_fields",
   "phys_units_dimensions",
   "phys_modern_quantum",
   // Logos
   "logo_parent_owner",
   "logo_meaning_story",
   // CS
   "cs_git_devops",
   "cs_regex_strings",
   "cs_theory_history",
   // Mythology
   "myth_monsters_beasts",
   "myth_symbols_weapons",
   "myth_parentage_lineage",
   "myth_underworld_afterlife",
   "myth_etymology_echoes",
   // Anatomy
   "anat_body_numbers",
   "anat_medical_roots",
   "anat_conditions_reflexes",
   // Visual Topics (lore / bonus)
   "map_continent_spot",
   "sign_context",
   "emoji_phrase_job",
   "color_complement",
   "kit_nickname",
   "landmark_city",
   "animal_baby_collective",
   "animal_group_habitat",
]);

export function formatQuestionTypeBadge(type?: string | null): string {
   const key = (type || "definition").trim().toLowerCase();
   return QUESTION_TYPE_LABELS[key] ?? key.replace(/_/g, " ");
}

export function getQuestionBadgeToneClass(type?: string | null): string {
   const key = (type || "").trim().toLowerCase();
   if (EMERALD_TYPES.has(key)) return "text-emerald-400";
   if (AMBER_TYPES.has(key)) return "text-amber-400";
   if (SKY_CYAN_TYPES.has(key)) return "text-sky-400";
   if (VIOLET_TYPES.has(key)) return "text-violet-400";
   return "text-correct";
}

export function isEnglishQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("english_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "english_language" || cat === "english_fundamentals";
}

export function isAdvancedMathQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("adv_math_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "advanced_maths";
}

export function isBasicMathQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("math_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "maths" || cat === "math_fundamentals" || cat === "mental_math_blitz";
}

export function isMathQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   return isBasicMathQuestion(question, category) || isAdvancedMathQuestion(question, category);
}

export function isChemistryQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("chem_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "chemistry" || cat === "element_arena" || cat === "periodic_table";
}

export function isPhysicsQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (
      question?.type &&
      (question.type.startsWith("phys_") || question.type.startsWith("physics_"))
   ) {
      return true;
   }
   const cat = (category || "").toLowerCase();
   return cat === "physics";
}

export function isLogoQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("logo_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "logos";
}

export function isComputerScienceQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("cs_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "computers";
}

export function isMythologyQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("myth_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "mythology";
}

export function isAnatomyQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   if (question?.type && question.type.startsWith("anat_")) return true;
   const cat = (category || "").toLowerCase();
   return cat === "anatomy";
}

export function isFormulaQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   return (
      isMathQuestion(question, category) ||
      isChemistryQuestion(question, category) ||
      isPhysicsQuestion(question, category) ||
      isAnatomyQuestion(question, category)
   );
}

export function isVisualEasyQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   const t = (question?.type || "").toLowerCase();
   if (
      t.startsWith("map_") ||
      t.startsWith("sign_") ||
      t.startsWith("emoji_") ||
      t.startsWith("color_") ||
      t.startsWith("kit_") ||
      t.startsWith("landmark_") ||
      t.startsWith("animal_")
   ) {
      return true;
   }
   const cat = (category || "").toLowerCase();
   return (
      cat === "country_shapes" ||
      cat === "signs_symbols" ||
      cat === "emoji_blitz" ||
      cat === "color_eye" ||
      cat === "football_kits" ||
      cat === "landmarks" ||
      cat === "animals"
   );
}

export function isRetentionSuiteQuestion(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   const t = (question?.type || "").toLowerCase();
   if (
      t.startsWith("space_") ||
      t.startsWith("dino_") ||
      t.startsWith("play_") ||
      t.startsWith("toon_") ||
      t.startsWith("food_") ||
      t.startsWith("hero_") ||
      t.startsWith("movie_") ||
      t.startsWith("music_") ||
      t.startsWith("naija_") ||
      t.startsWith("car_") ||
      t.startsWith("biz_") ||
      t.startsWith("psych_") ||
      t.startsWith("health_")
   ) {
      return true;
   }
   const cat = (category || "").toLowerCase();
   return (
      cat === "space_cosmos" ||
      cat === "dinosaurs" ||
      cat === "shapes_time" ||
      cat === "cartoons_animation" ||
      cat === "world_foods" ||
      cat === "superheroes" ||
      cat === "movies" ||
      cat === "music" ||
      cat === "naija_culture" ||
      cat === "car_brands" ||
      cat === "business_finance" ||
      cat === "psychology_mind" ||
      cat === "health_fitness"
   );
}

/**
 * Returns true when the question belongs to a QuizUp-upgraded topic that displays
 * the crisp post-round micro-rule / worked-step / insight pill in BattleView.
 */
export function supportsPostRoundInsight(
   question?: { type?: string } | null,
   category?: string | null,
): boolean {
   return (
      isEnglishQuestion(question, category) ||
      isMathQuestion(question, category) ||
      isChemistryQuestion(question, category) ||
      isPhysicsQuestion(question, category) ||
      isLogoQuestion(question, category) ||
      isComputerScienceQuestion(question, category) ||
      isMythologyQuestion(question, category) ||
      isAnatomyQuestion(question, category) ||
      isVisualEasyQuestion(question, category) ||
      isRetentionSuiteQuestion(question, category)
   );
}

/**
 * Determines whether answer choices should preserve natural letter casing
 * rather than being forced to CSS `uppercase`.
 * Essential for English, Maths, Chemistry (Co vs CO, pH, mL), Physics (mV vs MV, Hz),
 * Computer Science (O(n log n), NaN, 0xFF, git rebase), and Anatomy (IgG, pH, mL/min, O−, AB+).
 */
export function shouldPreserveChoiceCase(
   question?: { type?: string; preserveCase?: boolean } | null,
   category?: string | null,
): boolean {
   if (question?.preserveCase) return true;
   return (
      isEnglishQuestion(question, category) ||
      isMathQuestion(question, category) ||
      isChemistryQuestion(question, category) ||
      isPhysicsQuestion(question, category) ||
      isComputerScienceQuestion(question, category) ||
      isAnatomyQuestion(question, category) ||
      isRetentionSuiteQuestion(question, category)
   );
}
