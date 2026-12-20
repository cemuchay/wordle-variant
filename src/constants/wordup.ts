/**
 * Internal hidden matchmaking MMR configuration (used strictly for matchmaking & bot difficulty).
 * Visible player rankings use QuizUp-style Topic XP, Topic Levels, and Monthly Leaderboards.
 */
export const HIDDEN_MMR = {
   /** Starting/default hidden MMR for new players. */
   DEFAULT: 1000,
   /** Minimum possible hidden MMR (floor). */
   FLOOR: 600,
   /** Maximum possible hidden MMR (ceiling — prevents runaway inflation). */
   CEILING: 2000,
   /** Default opponent MMR when unknown. */
   DEFAULT_OPPONENT: 1000,
   /** K-factor controlling how much a single match affects hidden MMR. */
   K_FACTOR: 32,
   /** Divisor in the Elo expected-score formula (standard value). */
   DIVISOR: 400,
   /** Minimum MMR gained on a win. */
   MIN_GAIN_ON_WIN: 2,
   /** Minimum MMR lost on a loss (note: negative — e.g. a -16 loss stays -16, a -1 loss becomes -2). */
   MIN_LOSS_ON_LOSS: -2,
   /** Maximum MMR a freshly spawned synthetic bot can initialize with. */
   BOT_SPAWN_CEILING: 1950,
} as const;

/**
 * Legacy RATING export retained for backwards compatibility with internal matchmaking helpers.
 * @deprecated Prefer HIDDEN_MMR for matchmaking and QUIZUP_XP for visible progression/rankings.
 */
export const RATING = {
   DEFAULT: HIDDEN_MMR.FLOOR,
   FLOOR: HIDDEN_MMR.FLOOR,
   CEILING: HIDDEN_MMR.CEILING,
   DEFAULT_OPPONENT: HIDDEN_MMR.DEFAULT_OPPONENT,
   K_FACTOR: HIDDEN_MMR.K_FACTOR,
   DIVISOR: HIDDEN_MMR.DIVISOR,
   MIN_GAIN_ON_WIN: HIDDEN_MMR.MIN_GAIN_ON_WIN,
   MIN_LOSS_ON_LOSS: HIDDEN_MMR.MIN_LOSS_ON_LOSS,
   MAX_LOSS_ON_LOSS: -32,
} as const;

/**
 * QuizUp-style XP rewards per 7-round match (or per 7-round Marathon sub-game).
 * Match score points (0–160) convert 1:1 into XP, plus finish, outcome, perfect, and streak bonuses.
 */
export const QUIZUP_XP = {
   /** Base XP for finishing a 7-round match (even on a loss). */
   FINISH_BONUS: 40,
   /** Bonus XP for winning a 7-round match. */
   WIN_BONUS: 100,
   /** Bonus XP for drawing a 7-round match. */
   DRAW_BONUS: 50,
   /** Bonus XP for answering all 7/7 rounds correctly. */
   PERFECT_BONUS: 40,
   /** Extra XP per consecutive topic win starting from a 2-win streak. */
   STREAK_STEP_BONUS: 10,
   /** Maximum number of streak bonus steps counted (cap = 5 × 10 = +50 XP). */
   STREAK_MAX_STEPS: 5,
   /** Safety cap on raw match score XP per 7-round game. */
   MAX_MATCH_SCORE_XP: 200,
   /** XP growth per level up to the linear cap (L -> L+1 requires min(1500, 100 * L) XP). */
   LEVEL_STEP_UNIT: 100,
   /** Maximum XP required for any single level-up after Level 15. */
   LEVEL_STEP_CAP: 1500,
   /** Maximum all-time XP a freshly spawned synthetic bot can initialize with (0 monthly XP). */
   BOT_SEED_MAX_ALL_TIME_XP: 4500,
} as const;

/** Monthly ranking calendar configuration (West Africa Time, UTC+1, no DST). */
export const MONTHLY_RANKING = {
   TIMEZONE: "Africa/Lagos",
   TIMEZONE_LABEL: "WAT",
   UTC_OFFSET_MINUTES: 60,
} as const;

/** Legacy inactivity decay constants (no longer applied to QuizUp XP). */
export const INACTIVITY = {
   THRESHOLD_DAYS: 7,
   DECAY_PER_WEEK: 15,
} as const;

/** Legacy rank tiers retained for backwards compatibility. */
export const RANKS = {
   MASTER: { THRESHOLD: 1700, NAME: "Master", COLOR: "text-purple-400" },
   DIAMOND: { THRESHOLD: 1400, NAME: "Diamond", COLOR: "text-cyan-400" },
   GOLD: { THRESHOLD: 1100, NAME: "Gold", COLOR: "text-yellow-400" },
   SILVER: { THRESHOLD: 800, NAME: "Silver", COLOR: "text-slate-300" },
   BRONZE: { THRESHOLD: 0, NAME: "Bronze", COLOR: "text-amber-600" },
} as const;

/** Experience point reward constants (aligned with QUIZUP_XP). */
export const XP = {
   BASE_REWARD: QUIZUP_XP.FINISH_BONUS,
   WIN_BONUS: QUIZUP_XP.WIN_BONUS,
   DRAW_BONUS: QUIZUP_XP.DRAW_BONUS,
   PERFECT_BONUS: QUIZUP_XP.PERFECT_BONUS,
   PER_CORRECT: 10,
} as const;

/** Core game configuration for WordUp Battles. */
export const WORDUP_GAME = {
   /** Number of questions/rounds per match. */
   TOTAL_ROUNDS: 7,
   /** Maximum entries fetched for the leaderboard. */
   LEADERBOARD_LIMIT: 30,
   /** Maximum history matches fetched per player. */
   HISTORY_FETCH_LIMIT: 15,
   /** Hours after which an unmatched match auto-expires. */
   MATCH_EXPIRY_HOURS: 24,
   /** Hours after which completed-match notifications are hidden. */
   NOTIFICATION_CUTOFF_HOURS: 48,
} as const;

/** ELO ratings assigned to bot difficulty profiles. */
export const BOT_PROFILES_RATINGS: Record<string, number> = {
   impossible: 2200,
   master: 1800,
   naija_flash: 1650,
   eko_flash: 1450,
   fast: 1400,
   ogbonge_mind: 1350,
   agbada_mode: 1200,
   okada_rider: 1150,
   jollof_brain: 1100,
   pepper_soup: 1050,
   lagos_boy: 1000,
   average: 1000,
   suya_thinker: 950,
   slow_thinker: 800,
   street_king: 700,
   teddy: 650,
} as const;

/** Timeout and interval durations for WordUp match flow. */
export const WORDUP_TIMEOUT = {
   /** Safety timer (ms) — aborts to lobby if game doesn't start. */
   SAFETY: 15000,
   /** Matchmaking search timeout (ms) before falling back to bot. */
   MATCHMAKING: 1500,
   /** Matchmaking search timeout (ms) when no other users are online. */
   MATCHMAKING_NO_USERS: 1000,
   /** Delay (ms) before auto-matching with a bot after queue expires. */
   BOT_FALLBACK: 30000,
   /** How long (ms) an invite ring notification is shown. */
   INVITE_RING: 15000,
   /** Interval (ms) between countdown ticks. */
   COUNTDOWN_INTERVAL: 1000,
   /** Starting countdown value before a match begins. */
   COUNTDOWN_START: 1,
   /** Default duration (ms) for WordUp toast notifications. */
   TOAST_DURATION: 4000,
} as const;

/** Input and display limits for WordUp screens. */
export const WORDUP_LIMITS = {
   /** Maximum characters for a nickname. */
   MAX_NICKNAME_LENGTH: 15,
   /** Minimum characters required for a nickname. */
   MIN_NICKNAME_LENGTH: 3,
   /** Maximum characters in a chat/input message. */
   MAX_MESSAGE_LENGTH: 300,
   /** Maximum recently-used categories stored. */
   MAX_RECENT_CATEGORIES: 5,
   /** Maximum players shown in a list before truncation. */
   MAX_PLAYER_DISPLAY: 10,
} as const;

/** Time limit (seconds) per question type. */
export const QUESTION_DURATION: Record<string, number> = {
   real_fake: 10,
   length: 10,
   missing_letter: 10,
   definition: 10,
   anagram: 10,
   anagram_scrambled: 10,
   pattern: 10,
   math: 10,
   odd_one_out: 10,
   synonym_match: 10,
   word_chain: 10,
   letter_shift: 10,
   compound_break: 10,
   cryptogram: 10,
   category_sort: 10,
   letter_add_remove: 10,
   reverse_wordle: 10,
   word_within: 10,
   // Procedural English Language archetypes (strict 10s QuizUp pace)
   english_grammar: 10,
   english_tense: 10,
   english_usage_trap: 10,
   english_spelling: 10,
   english_roots: 10,
   english_vocab: 10,
   english_plural: 10,
   english_idiom: 10,
   english_spot_error: 10,
   english_punctuation: 10,
   english_analogy: 10,
   english_literary: 10,
   english_preposition: 10,
   english_word_class: 10,
   english_sentence_craft: 10,
   english_etymology: 10,
   // Basic Maths archetypes (strict 10s uniform speed)
   math_arithmetic: 10,
   math_calculation: 10,
   math_order_ops: 10,
   math_number_theory: 10,
   math_fractions: 10,
   math_fraction: 10,
   math_percentages: 10,
   math_percentage: 10,
   math_ratios: 10,
   math_ratio: 10,
   math_algebra: 10,
   math_sequences: 10,
   math_sequence: 10,
   math_exponents: 10,
   math_geometry: 10,
   math_probability: 10,
   math_word_units: 10,
   // Advanced Mathematics archetypes (strict 10s uniform speed)
   adv_math_derivatives: 10,
   adv_math_integrals: 10,
   adv_math_limits_series: 10,
   adv_math_quadratics: 10,
   adv_math_logs_exp: 10,
   adv_math_complex: 10,
   adv_math_trig: 10,
   adv_math_matrices: 10,
   adv_math_vectors_conics: 10,
   adv_math_combinatorics: 10,
   adv_math_adv_probability: 10,
   adv_math_number_theory: 10,
   // Chemistry archetypes (strict 10s uniform speed)
   chem_symbol_element: 10,
   chem_atomic_structure: 10,
   chem_periodic_trends: 10,
   chem_molar_mass: 10,
   chem_balancing: 10,
   chem_gas_mole_laws: 10,
   chem_ph_acids: 10,
   chem_oxidation_redox: 10,
   chem_bonding_geometry: 10,
   chem_polyatomic_formulas: 10,
   chem_organic_groups: 10,
   chem_reactions_lab: 10,
   // Physics archetypes (strict 10s uniform speed)
   phys_kinematics: 10,
   phys_forces_newton: 10,
   phys_energy_momentum: 10,
   phys_gravity_orbits: 10,
   phys_fluids_density: 10,
   phys_thermodynamics: 10,
   phys_waves_sound: 10,
   phys_optics_light: 10,
   phys_circuits_ohm: 10,
   phys_em_fields: 10,
   phys_units_dimensions: 10,
   phys_modern_quantum: 10,
   // Logos archetypes (strict 10s uniform speed)
   logo_identify: 10,
   logo_reverse_grid: 10,
   logo_silhouette_hard: 10,
   logo_color_trap: 10,
   logo_country_origin: 10,
   logo_industry_sector: 10,
   logo_parent_owner: 10,
   logo_meaning_story: 10,
   // Computer Science archetypes (strict 10s uniform speed)
   cs_tech_everyday: 10,
   cs_languages_ai: 10,
   cs_code_trace: 10,
   cs_big_o: 10,
   cs_data_structures: 10,
   cs_number_systems: 10,
   cs_bitwise_logic: 10,
   cs_hardware_os: 10,
   cs_http_networking: 10,
   cs_sql_databases: 10,
   cs_security_crypto: 10,
   cs_git_devops: 10,
   cs_regex_strings: 10,
   cs_theory_history: 10,
   // World Mythology archetypes (strict 10s uniform speed)
   myth_olympian_domain: 10,
   myth_roman_counterpart: 10,
   myth_heroes_quests: 10,
   myth_norse_cosmos: 10,
   myth_egyptian_pantheon: 10,
   myth_african_folklore: 10,
   myth_world_pantheons: 10,
   myth_monsters_beasts: 10,
   myth_symbols_weapons: 10,
   myth_parentage_lineage: 10,
   myth_underworld_afterlife: 10,
   myth_etymology_echoes: 10,
   // Human Body & Anatomy archetypes (strict 10s uniform speed)
   anat_skeletal_bones: 10,
   anat_muscles_movement: 10,
   anat_regions_planes: 10,
   anat_cardiovascular: 10,
   anat_respiratory_digestive: 10,
   anat_nervous_brain: 10,
   anat_endocrine_hormones: 10,
   anat_blood_immunity: 10,
   anat_sensory_organs: 10,
   anat_body_numbers: 10,
   anat_medical_roots: 10,
   anat_conditions_reflexes: 10,
   // Kid-Friendly & Adult-Friendly High-Retention Suite (strict 10s uniform speed)
   space_planet_visual: 10,
   space_moon_phase: 10,
   space_constellation: 10,
   space_solar_order: 10,
   space_missions_facts: 10,
   dino_identify: 10,
   dino_reverse_grid: 10,
   dino_diet_trait: 10,
   dino_era_fossil: 10,
   dino_prehistoric_facts: 10,
   play_read_clock: 10,
   play_name_shape: 10,
   play_shape_grid: 10,
   play_compass_dir: 10,
   play_brain_pattern: 10,
   toon_emoji_clue: 10,
   toon_character: 10,
   toon_world_show: 10,
   toon_sidekick_villain: 10,
   toon_studio_classic: 10,
   food_origin: 10,
   food_ingredient: 10,
   food_emoji_grid: 10,
   food_spice_fruit: 10,
   food_kitchen_facts: 10,
   hero_emblem: 10,
   hero_identity: 10,
   hero_city_team: 10,
   hero_villain: 10,
   hero_powers_gear: 10,
   movie_emoji_plot: 10,
   movie_iconic_quote: 10,
   movie_director_star: 10,
   movie_oscars_boxoffice: 10,
   movie_world_cinema: 10,
   music_hit_artist: 10,
   music_finish_lyric: 10,
   music_era_album: 10,
   music_instruments: 10,
   music_awards_history: 10,
   naija_afrobeats_hits: 10,
   naija_states_capitals: 10,
   naija_nollywood: 10,
   naija_slang_food: 10,
   naija_heritage_icons: 10,
   car_badge_identify: 10,
   car_badge_grid: 10,
   car_dashboard_light: 10,
   car_country_origin: 10,
   car_auto_trivia: 10,
   biz_money_math: 10,
   biz_stock_tickers: 10,
   biz_founders_stories: 10,
   biz_personal_finance: 10,
   biz_economics: 10,
   psych_cognitive_bias: 10,
   psych_experiments: 10,
   psych_logical_fallacy: 10,
   psych_brain_sleep: 10,
   psych_social_mind: 10,
   health_vitamins: 10,
   health_macros_food: 10,
   health_workout_body: 10,
   health_sleep_habits: 10,
   health_myth_buster: 10,
   /** Fallback duration for unknown question types. */
   default: 10,
} as const;

/** Confetti particle burst configuration. */
export const CONFETTI = {
   /** Number of particles spawned on correct answer. */
   PARTICLE_COUNT: 30,
   /** Minimum radial travel distance (px). */
   MIN_DISTANCE: 90,
   /** Maximum radial travel distance variance (px). */
   MAX_DISTANCE: 140,
   /** Minimum particle diameter (px). */
   MIN_SIZE: 6,
   /** Maximum particle diameter variance (px). */
   MAX_SIZE: 12,
   /** Minimum animation duration (s). */
   MIN_DURATION: 0.8,
   /** Maximum animation duration variance (s). */
   MAX_DURATION: 0.4,
   /** Available particle colors. */
   COLORS: ["#4ade80", "#2ec871", "#facc15", "#38bdf8", "#ec4899", "#a855f7"],
   /** Available particle shapes. */
   SHAPES: ["circle", "square", "triangle"],
} as const;

/** Floating chat bubble layout and timing. */
export const CHAT_BUBBLE = {
   /** How long (ms) a bubble stays visible. */
   DURATION: 2500,
   /** Fade-out animation duration (s). */
   FADE_DURATION: 2.2,
   /** Horizontal position base for player-1 bubbles (%). */
   POSITION_X_BASE: 15,
   /** Horizontal position variance for player-1 bubbles (%). */
   POSITION_X_VARIANCE: 30,
   /** Horizontal position base for opponent bubbles (%). */
   POSITION_X_OPP_BASE: 55,
   /** Horizontal position variance for opponent bubbles (%). */
   POSITION_X_OPP_VARIANCE: 30,
   /** Vertical position base for all bubbles (%). */
   POSITION_Y_BASE: 70,
   /** Vertical position variance for all bubbles (%). */
   POSITION_Y_VARIANCE: 15,
} as const;

/** Character-length thresholds that control question-prompt font size. */
export const PROMPT_FONT_SIZE = {
   /** Prompts above this length get the smallest font class. */
   LONG_THRESHOLD: 100,
   /** Prompts above this length (but below LONG) get a medium font class. */
   MEDIUM_THRESHOLD: 65,
} as const;

/** Character-length thresholds that control answer-choice font size. */
export const CHOICE_FONT_SIZE = {
   /** Choices above this length get the smallest font class. */
   LONG_THRESHOLD: 30,
   /** Choices above this length (but below LONG) get a medium font class. */
   MEDIUM_THRESHOLD: 20,
} as const;

/** Delay (ms) before recovering an active game after a page refresh. */
export const RECOVERY_DELAY = 100;
