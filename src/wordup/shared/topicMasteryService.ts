import { supabase } from "../../lib/supabaseClient";
import { safeLocalStorage } from "../../utils/storage";
import { formatQuestionTypeBadge } from "./questionDisplay";
import { isQuestionUuid, normalizeConceptKey, normalizePromptKey } from "./recentQuestions";

export type ManagedMasteryTopic =
   | "chemistry"
   | "physics"
   | "logos"
   | "computers"
   | "mythology"
   | "anatomy"
   | "country_shapes"
   | "signs_symbols"
   | "emoji_blitz"
   | "color_eye"
   | "football_kits"
   | "landmarks"
   | "animals";

export interface TopicArchetypeStat {
   attempts: number;
   correct: number;
   totalTimeMs: number;
}

export type TopicSkillStatsMap = Record<string, TopicArchetypeStat>;

export interface SavedTopicNote {
   ruleKey: string;
   category: ManagedMasteryTopic;
   archetype: string;
   prompt: string;
   answer: string;
   explanation: string;
   savedAt: string;
}

export interface TopicPillarDefinition {
   id: string;
   label: string;
   shortLabel: string;
   archetypes: readonly string[];
   barClass: string;
   textClass: string;
}

export interface TopicMasteryConfig {
   id: ManagedMasteryTopic;
   title: string;
   disciplineLabel: string;
   disciplineCount: number;
   notebookTitle: string;
   notebookButtonLabel: string;
   saveActionLabel: string;
   emptyNotebookHint: string;
   accentIconClass: string;
   badgeClass: string;
   defaultArchetype: string;
   archetypePrefixes: readonly string[];
   pillars: readonly TopicPillarDefinition[];
   rankLadder: readonly { minRating: number; title: string }[];
}

export interface TopicPillarSummary {
   id: string;
   label: string;
   shortLabel: string;
   attempts: number;
   correct: number;
   accuracyPct: number | null;
   avgTimeSec: number | null;
   barClass: string;
   textClass: string;
}

export interface TopicMasterySummary {
   pillars: TopicPillarSummary[];
   totalAttempts: number;
   totalCorrect: number;
   overallAccuracyPct: number | null;
   weakestArchetype: {
      archetype: string;
      label: string;
      accuracyPct: number;
      attempts: number;
   } | null;
}

export const TOPIC_MASTERY_REGISTRY: Record<ManagedMasteryTopic, TopicMasteryConfig> = {
   chemistry: {
      id: "chemistry",
      title: "Chemistry Mastery",
      disciplineLabel: "Chemistry",
      disciplineCount: 12,
      notebookTitle: "Saved Reactions & Rules",
      notebookButtonLabel: "Saved Chemistry Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Chemistry round breakdown to build your formula & reaction notebook.",
      accentIconClass: "text-emerald-400",
      badgeClass: "bg-emerald-500/15 border-emerald-400/30 text-emerald-300",
      defaultArchetype: "chem_symbol_element",
      archetypePrefixes: ["chem_"],
      pillars: [
         {
            id: "chem_elements",
            label: "Elements & Periodic Table",
            shortLabel: "Elements",
            archetypes: ["chem_symbol_element", "chem_atomic_structure", "chem_periodic_trends"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "chem_stoich",
            label: "Stoichiometry & Gases",
            shortLabel: "Stoich",
            archetypes: ["chem_molar_mass", "chem_balancing", "chem_gas_mole_laws"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "chem_acids_redox",
            label: "Acids, Bonding & Redox",
            shortLabel: "Acids & Redox",
            archetypes: ["chem_ph_acids", "chem_oxidation_redox", "chem_bonding_geometry"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
         {
            id: "chem_organic_lab",
            label: "Formulas, Organic & Lab",
            shortLabel: "Organic & Lab",
            archetypes: ["chem_polyatomic_formulas", "chem_organic_groups", "chem_reactions_lab"],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1700, title: "Nobel Chemist" },
         { minRating: 1500, title: "Elemental Sage" },
         { minRating: 1350, title: "Catalyst" },
         { minRating: 1200, title: "Mole Master" },
         { minRating: 1050, title: "Titration Ace" },
         { minRating: 900, title: "Alchemist" },
         { minRating: 750, title: "Apprentice" },
         { minRating: 0, title: "Lab Novice" },
      ],
   },

   physics: {
      id: "physics",
      title: "Physics Mastery",
      disciplineLabel: "Physics",
      disciplineCount: 12,
      notebookTitle: "Saved Physics Laws",
      notebookButtonLabel: "Saved Physics Laws",
      saveActionLabel: "Save Law",
      emptyNotebookHint: "Tap 'Save Law' after any Physics match to collect key equations and worked shortcuts.",
      accentIconClass: "text-cyan-400",
      badgeClass: "bg-cyan-500/15 border-cyan-400/30 text-cyan-300",
      defaultArchetype: "phys_kinematics",
      archetypePrefixes: ["phys_", "physics_"],
      pillars: [
         {
            id: "phys_mechanics",
            label: "Mechanics & Motion",
            shortLabel: "Mechanics",
            archetypes: [
               "phys_kinematics",
               "physics_speed",
               "phys_forces_newton",
               "physics_force",
               "phys_energy_momentum",
               "physics_work",
            ],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "phys_fluids_thermo",
            label: "Gravity, Fluids & Heat",
            shortLabel: "Fluids & Heat",
            archetypes: [
               "phys_gravity_orbits",
               "phys_fluids_density",
               "physics_density",
               "phys_thermodynamics",
            ],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "phys_waves_circuits",
            label: "Waves, Optics & Circuits",
            shortLabel: "Waves & Ohm",
            archetypes: [
               "phys_waves_sound",
               "phys_optics_light",
               "physics_optics",
               "phys_circuits_ohm",
               "physics_electricity",
            ],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
         {
            id: "phys_fields_modern",
            label: "Fields, Units & Quantum",
            shortLabel: "Modern",
            archetypes: ["phys_em_fields", "phys_units_dimensions", "phys_modern_quantum"],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1700, title: "Nobel Physicist" },
         { minRating: 1500, title: "Relativist" },
         { minRating: 1350, title: "Quantum Mind" },
         { minRating: 1200, title: "Field Theorist" },
         { minRating: 1050, title: "Vector Ace" },
         { minRating: 900, title: "Newtonian" },
         { minRating: 750, title: "Tinkerer" },
         { minRating: 0, title: "Observer" },
      ],
   },

   logos: {
      id: "logos",
      title: "Logos Mastery",
      disciplineLabel: "Logos",
      disciplineCount: 8,
      notebookTitle: "Saved Brand Facts",
      notebookButtonLabel: "Saved Brand Facts",
      saveActionLabel: "Save Fact",
      emptyNotebookHint: "Tap 'Save Fact' on any Logos round breakdown to bookmark tricky emblems and brand stories.",
      accentIconClass: "text-rose-400",
      badgeClass: "bg-rose-500/15 border-rose-400/30 text-rose-300",
      defaultArchetype: "logo_identify",
      archetypePrefixes: ["logo_"],
      pillars: [
         {
            id: "logo_recognition",
            label: "Iconic Recognition",
            shortLabel: "Emblems",
            archetypes: ["logo_identify", "logo_reverse_grid"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "logo_precision",
            label: "Visual Precision",
            shortLabel: "Silhouette",
            archetypes: ["logo_silhouette_hard", "logo_color_trap"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "logo_origins",
            label: "Origins & Industry",
            shortLabel: "Origins",
            archetypes: ["logo_country_origin", "logo_industry_sector"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
         {
            id: "logo_craft",
            label: "Ownership & Stories",
            shortLabel: "Stories",
            archetypes: ["logo_parent_owner", "logo_meaning_story"],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1700, title: "Madison Ave Legend" },
         { minRating: 1500, title: "Brand Icon" },
         { minRating: 1350, title: "Creative Director" },
         { minRating: 1200, title: "Identity Pro" },
         { minRating: 1050, title: "Vector Eye" },
         { minRating: 900, title: "Logo Scout" },
         { minRating: 750, title: "Brand Spotter" },
         { minRating: 0, title: "Window Shopper" },
      ],
   },

   computers: {
      id: "computers",
      title: "Computer Science Mastery",
      disciplineLabel: "CS & Tech",
      disciplineCount: 14,
      notebookTitle: "Saved CS Notes",
      notebookButtonLabel: "Saved CS Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' after a match to collect tricky Big-O complexities, code gotchas, and protocols.",
      accentIconClass: "text-sky-400",
      badgeClass: "bg-sky-500/15 border-sky-400/30 text-sky-300",
      defaultArchetype: "cs_tech_everyday",
      archetypePrefixes: ["cs_"],
      pillars: [
         {
            id: "cs_code_algo",
            label: "Tech, AI, Code & Algo",
            shortLabel: "Tech & Code",
            archetypes: ["cs_tech_everyday", "cs_languages_ai", "cs_code_trace", "cs_big_o", "cs_data_structures"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "cs_bits_systems",
            label: "Bits, Binary & OS",
            shortLabel: "Bits & OS",
            archetypes: ["cs_number_systems", "cs_bitwise_logic", "cs_hardware_os"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "cs_web_data",
            label: "Web, SQL & Security",
            shortLabel: "Web & SQL",
            archetypes: ["cs_http_networking", "cs_sql_databases", "cs_security_crypto"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
         {
            id: "cs_craft_theory",
            label: "Git, Regex & Theory",
            shortLabel: "Dev & Theory",
            archetypes: ["cs_git_devops", "cs_regex_strings", "cs_theory_history"],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1700, title: "Turing Laureate" },
         { minRating: 1500, title: "10x Wizard" },
         { minRating: 1350, title: "Principal Engineer" },
         { minRating: 1200, title: "Systems Architect" },
         { minRating: 1050, title: "Full Stack" },
         { minRating: 900, title: "Junior Dev" },
         { minRating: 750, title: "Script Kiddie" },
         { minRating: 0, title: "Hello World" },
      ],
   },

   mythology: {
      id: "mythology",
      title: "Mythology Mastery",
      disciplineLabel: "Mythology",
      disciplineCount: 12,
      notebookTitle: "Saved Myth Lore",
      notebookButtonLabel: "Saved Myth Lore",
      saveActionLabel: "Save Lore",
      emptyNotebookHint: "Tap 'Save Lore' on any Mythology round breakdown to archive deities, relics, and legends.",
      accentIconClass: "text-amber-400",
      badgeClass: "bg-amber-500/15 border-amber-400/30 text-amber-300",
      defaultArchetype: "myth_olympian_domain",
      archetypePrefixes: ["myth_"],
      pillars: [
         {
            id: "myth_classical",
            label: "Greek & Roman",
            shortLabel: "Classical",
            archetypes: ["myth_olympian_domain", "myth_roman_counterpart", "myth_heroes_quests"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "myth_norse_egypt",
            label: "Norse & Egyptian",
            shortLabel: "Norse & Egypt",
            archetypes: ["myth_norse_cosmos", "myth_egyptian_pantheon"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
         {
            id: "myth_global",
            label: "African & World Myths",
            shortLabel: "World Myths",
            archetypes: ["myth_african_folklore", "myth_world_pantheons"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "myth_beasts_relics",
            label: "Beasts, Relics & Echoes",
            shortLabel: "Relics & Lore",
            archetypes: [
               "myth_monsters_beasts",
               "myth_symbols_weapons",
               "myth_parentage_lineage",
               "myth_underworld_afterlife",
               "myth_etymology_echoes",
            ],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1700, title: "Mythkeeper" },
         { minRating: 1500, title: "Olympian" },
         { minRating: 1350, title: "Valkyrie" },
         { minRating: 1200, title: "Demigod" },
         { minRating: 1050, title: "Argonaut" },
         { minRating: 900, title: "Oracle" },
         { minRating: 750, title: "Acolyte" },
         { minRating: 0, title: "Mortal" },
      ],
   },

   anatomy: {
      id: "anatomy",
      title: "Human Body Mastery",
      disciplineLabel: "Anatomy",
      disciplineCount: 12,
      notebookTitle: "Saved Anatomy Cards",
      notebookButtonLabel: "Saved Anatomy Cards",
      saveActionLabel: "Save Card",
      emptyNotebookHint: "Tap 'Save Card' on any Anatomy round breakdown to save clinical roots, organs, and blood rules.",
      accentIconClass: "text-rose-400",
      badgeClass: "bg-rose-500/15 border-rose-400/30 text-rose-300",
      defaultArchetype: "anat_skeletal_bones",
      archetypePrefixes: ["anat_"],
      pillars: [
         {
            id: "anat_structure",
            label: "Bones, Muscles & Terms",
            shortLabel: "Structure",
            archetypes: ["anat_skeletal_bones", "anat_muscles_movement", "anat_regions_planes"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "anat_vital",
            label: "Vital Organ Systems",
            shortLabel: "Organs",
            archetypes: [
               "anat_cardiovascular",
               "anat_respiratory_digestive",
               "anat_nervous_brain",
            ],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
         {
            id: "anat_blood_hormones",
            label: "Hormones, Blood & Senses",
            shortLabel: "Blood & Gland",
            archetypes: [
               "anat_endocrine_hormones",
               "anat_blood_immunity",
               "anat_sensory_organs",
            ],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "anat_clinical",
            label: "Physiology & Roots",
            shortLabel: "Clinical",
            archetypes: [
               "anat_body_numbers",
               "anat_medical_roots",
               "anat_conditions_reflexes",
            ],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1700, title: "Hippocrates" },
         { minRating: 1500, title: "Neurologist" },
         { minRating: 1350, title: "Chief Surgeon" },
         { minRating: 1200, title: "Diagnostician" },
         { minRating: 1050, title: "Resident" },
         { minRating: 900, title: "Intern" },
         { minRating: 750, title: "Pre-Med" },
         { minRating: 0, title: "First Aider" },
      ],
   },
   country_shapes: {
      id: "country_shapes",
      title: "Map Silhouettes Mastery",
      disciplineLabel: "Map Silhouettes",
      disciplineCount: 6,
      notebookTitle: "Saved Country Shapes",
      notebookButtonLabel: "Saved Map Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Map Silhouettes round breakdown to bookmark tricky country borders.",
      accentIconClass: "text-emerald-400",
      badgeClass: "bg-emerald-500/15 border-emerald-400/30 text-emerald-300",
      defaultArchetype: "map_identify",
      archetypePrefixes: ["map_"],
      pillars: [
         {
            id: "map_outlines",
            label: "Border Silhouettes & Grids",
            shortLabel: "Outlines",
            archetypes: ["map_identify", "map_reverse_grid"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "map_regions",
            label: "Continent Highlights",
            shortLabel: "Continents",
            archetypes: ["map_region_highlight", "map_continent_spot"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "map_flag_cross",
            label: "Flag ↔ Map Crossovers",
            shortLabel: "Flag Match",
            archetypes: ["map_flag_to_shape", "map_shape_to_flag"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "Grand Cartographer" },
         { minRating: 1350, title: "Atlas Master" },
         { minRating: 1050, title: "Border Tracker" },
         { minRating: 800, title: "Navigator" },
         { minRating: 0, title: "Wayfarer" },
      ],
   },
   signs_symbols: {
      id: "signs_symbols",
      title: "Signs & Symbols Mastery",
      disciplineLabel: "Signs & Symbols",
      disciplineCount: 6,
      notebookTitle: "Saved Signs & Symbols",
      notebookButtonLabel: "Saved Sign Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Signs & Symbols round to save road signs, safety icons, or currency symbols.",
      accentIconClass: "text-amber-400",
      badgeClass: "bg-amber-500/15 border-amber-400/30 text-amber-300",
      defaultArchetype: "sign_identify",
      archetypePrefixes: ["sign_"],
      pillars: [
         {
            id: "sign_road",
            label: "Road & Traffic Signs",
            shortLabel: "Road Signs",
            archetypes: ["sign_identify", "sign_road_category"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "sign_grids",
            label: "2×2 Grids & Silhouettes",
            shortLabel: "Visual Grids",
            archetypes: ["sign_reverse_grid", "sign_silhouette"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "sign_world",
            label: "Currencies & Context",
            shortLabel: "Currencies",
            archetypes: ["sign_currency", "sign_context"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "Grand Semiotician" },
         { minRating: 1350, title: "Icon Oracle" },
         { minRating: 1050, title: "Signal Master" },
         { minRating: 800, title: "Road Scholar" },
         { minRating: 0, title: "Pedestrian" },
      ],
   },
   emoji_blitz: {
      id: "emoji_blitz",
      title: "Emoji Blitz Mastery",
      disciplineLabel: "Emoji Blitz",
      disciplineCount: 5,
      notebookTitle: "Saved Emoji Puzzles",
      notebookButtonLabel: "Saved Emoji Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Emoji Blitz round to collect your favorite visual riddles.",
      accentIconClass: "text-yellow-400",
      badgeClass: "bg-yellow-500/15 border-yellow-400/30 text-yellow-300",
      defaultArchetype: "emoji_movie",
      archetypePrefixes: ["emoji_"],
      pillars: [
         {
            id: "emoji_pop",
            label: "Movies & Travel",
            shortLabel: "Cinema & Places",
            archetypes: ["emoji_movie", "emoji_place"],
            barClass: "bg-yellow-400",
            textClass: "text-yellow-400",
         },
         {
            id: "emoji_rebus",
            label: "Word Rebus & Phrases",
            shortLabel: "Rebus",
            archetypes: ["emoji_compound", "emoji_phrase_job"],
            barClass: "bg-emerald-400",
            textClass: "text-emerald-400",
         },
         {
            id: "emoji_grid",
            label: "2×2 Combo Grids",
            shortLabel: "Combo Grids",
            archetypes: ["emoji_reverse_grid"],
            barClass: "bg-violet-400",
            textClass: "text-violet-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "Glyph Sovereign" },
         { minRating: 1350, title: "Emoji Whisperer" },
         { minRating: 1050, title: "Rebus Ace" },
         { minRating: 800, title: "Vibe Decoder" },
         { minRating: 0, title: "Smiley Rookie" },
      ],
   },
   color_eye: {
      id: "color_eye",
      title: "Color & Optical Eye Mastery",
      disciplineLabel: "Color & Optical Eye",
      disciplineCount: 6,
      notebookTitle: "Saved Shades & Theory",
      notebookButtonLabel: "Saved Color Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Color Eye round to build your personal shade & palette glossary.",
      accentIconClass: "text-fuchsia-400",
      badgeClass: "bg-fuchsia-500/15 border-fuchsia-400/30 text-fuchsia-300",
      defaultArchetype: "color_name_shade",
      archetypePrefixes: ["color_"],
      pillars: [
         {
            id: "col_shades",
            label: "Shades & Swatch Grids",
            shortLabel: "Shades",
            archetypes: ["color_name_shade", "color_reverse_grid"],
            barClass: "bg-fuchsia-400",
            textClass: "text-fuchsia-400",
         },
         {
            id: "col_optical",
            label: "Odd Shade & Stroop",
            shortLabel: "Optical Reflex",
            archetypes: ["color_odd_tile", "color_stroop_trap"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "col_theory",
            label: "Mixing & Color Wheel",
            shortLabel: "Color Theory",
            archetypes: ["color_mix", "color_complement"],
            barClass: "bg-cyan-400",
            textClass: "text-cyan-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "Tetrachromat" },
         { minRating: 1350, title: "Prism Virtuoso" },
         { minRating: 1050, title: "Pantone Pro" },
         { minRating: 800, title: "Hue Hunter" },
         { minRating: 0, title: "First Glance" },
      ],
   },
   football_kits: {
      id: "football_kits",
      title: "Iconic Kits Mastery",
      disciplineLabel: "Iconic Kits",
      disciplineCount: 5,
      notebookTitle: "Saved Kit Notes",
      notebookButtonLabel: "Saved Kit Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Iconic Kits round to bookmark classic jerseys and club nicknames.",
      accentIconClass: "text-green-400",
      badgeClass: "bg-green-500/15 border-green-400/30 text-green-300",
      defaultArchetype: "kit_identify",
      archetypePrefixes: ["kit_"],
      pillars: [
         {
            id: "kit_visual",
            label: "Jersey ID & 2×2 Grids",
            shortLabel: "Jerseys",
            archetypes: ["kit_identify", "kit_reverse_grid"],
            barClass: "bg-green-400",
            textClass: "text-green-400",
         },
         {
            id: "kit_zoom",
            label: "Fabric Pattern Zoom",
            shortLabel: "Pattern Zoom",
            archetypes: ["kit_pattern_zoom"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "kit_culture",
            label: "Nicknames & Leagues",
            shortLabel: "Football Lore",
            archetypes: ["kit_nickname", "kit_league_region"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "Kit Historian" },
         { minRating: 1350, title: "Ultras Legend" },
         { minRating: 1050, title: "Shirt Collector" },
         { minRating: 800, title: "Matchday Pro" },
         { minRating: 0, title: "Sunday League" },
      ],
   },
   landmarks: {
      id: "landmarks",
      title: "World Landmarks Mastery",
      disciplineLabel: "World Landmarks",
      disciplineCount: 5,
      notebookTitle: "Saved Landmarks",
      notebookButtonLabel: "Saved Landmark Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any World Landmarks round to build your bucket-list monument passport.",
      accentIconClass: "text-orange-400",
      badgeClass: "bg-orange-500/15 border-orange-400/30 text-orange-300",
      defaultArchetype: "landmark_identify",
      archetypePrefixes: ["landmark_"],
      pillars: [
         {
            id: "lm_visual",
            label: "Postcards & 2×2 Grids",
            shortLabel: "Monuments",
            archetypes: ["landmark_identify", "landmark_reverse_grid"],
            barClass: "bg-orange-400",
            textClass: "text-orange-400",
         },
         {
            id: "lm_night",
            label: "Night Skylines",
            shortLabel: "Silhouettes",
            archetypes: ["landmark_night_silhouette"],
            barClass: "bg-indigo-400",
            textClass: "text-indigo-400",
         },
         {
            id: "lm_geo",
            label: "Cities & Countries",
            shortLabel: "Locations",
            archetypes: ["landmark_country", "landmark_city"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "World Wonderer" },
         { minRating: 1350, title: "Jetsetter" },
         { minRating: 1050, title: "Skyline Savant" },
         { minRating: 800, title: "Monument Guide" },
         { minRating: 0, title: "Day Tripper" },
      ],
   },
   animals: {
      id: "animals",
      title: "Animals & Wildlife Mastery",
      disciplineLabel: "Animals & Wildlife",
      disciplineCount: 6,
      notebookTitle: "Saved Wildlife Notes",
      notebookButtonLabel: "Saved Wildlife Notes",
      saveActionLabel: "Save Note",
      emptyNotebookHint: "Tap 'Save Note' on any Animals & Wildlife round to save coat patterns and rare group names.",
      accentIconClass: "text-lime-400",
      badgeClass: "bg-lime-500/15 border-lime-400/30 text-lime-300",
      defaultArchetype: "animal_coat_pattern",
      archetypePrefixes: ["animal_"],
      pillars: [
         {
            id: "ani_coats",
            label: "Coat Patterns & Zooms",
            shortLabel: "Coat Patterns",
            archetypes: ["animal_coat_pattern", "animal_pattern_grid"],
            barClass: "bg-lime-400",
            textClass: "text-lime-400",
         },
         {
            id: "ani_sil",
            label: "Silhouettes & Grids",
            shortLabel: "Silhouettes",
            archetypes: ["animal_silhouette", "animal_reverse_grid"],
            barClass: "bg-amber-400",
            textClass: "text-amber-400",
         },
         {
            id: "ani_bio",
            label: "Groups & Baby Names",
            shortLabel: "Wildlife Lore",
            archetypes: ["animal_baby_collective", "animal_group_habitat"],
            barClass: "bg-sky-400",
            textClass: "text-sky-400",
         },
      ],
      rankLadder: [
         { minRating: 1650, title: "Apex Naturalist" },
         { minRating: 1350, title: "Safari Ranger" },
         { minRating: 1050, title: "Wildlife Tracker" },
         { minRating: 800, title: "Zoologist" },
         { minRating: 0, title: "Nature Scout" },
      ],
   },
};

export const TOPIC_SKILL_STATS_KEY = "wordup_topic_skill_stats_v1";
export const TOPIC_SAVED_NOTES_KEY = "wordup_topic_saved_notes_v1";
const TOPIC_RECORDED_MATCHES_KEY = "wordup_topic_recorded_matches_v1";
const MAX_SAVED_NOTES = 180;
const MAX_RECORDED_MATCHES = 120;

export function resolveManagedMasteryTopic(
   category?: string | null,
   questionType?: string | null,
): ManagedMasteryTopic | null {
   const cat = (category || "").toLowerCase().trim();
   if (cat in TOPIC_MASTERY_REGISTRY) {
      return cat as ManagedMasteryTopic;
   }
   if (cat === "element_arena" || cat === "periodic_table") return "chemistry";
   const qType = (questionType || "").toLowerCase().trim();
   for (const cfg of Object.values(TOPIC_MASTERY_REGISTRY)) {
      if (cfg.archetypePrefixes.some((p) => qType.startsWith(p))) {
         return cfg.id;
      }
   }
   return null;
}

export function isRegisteredMasteryTopic(category?: string | null): boolean {
   return resolveManagedMasteryTopic(category) !== null;
}

export function getTopicMasteryConfig(
   category?: string | null,
): TopicMasteryConfig | null {
   const id = resolveManagedMasteryTopic(category);
   return id ? TOPIC_MASTERY_REGISTRY[id] : null;
}

export function getTopicRankTitle(rating: number, category: string): string {
   const cfg = getTopicMasteryConfig(category);
   if (!cfg) return "Challenger";
   for (const step of cfg.rankLadder) {
      if (rating >= step.minRating) return step.title;
   }
   return cfg.rankLadder[cfg.rankLadder.length - 1]?.title || "Challenger";
}

function loadAllLocalSkillStats(): Record<string, TopicSkillStatsMap> {
   try {
      const raw = safeLocalStorage.getItem(TOPIC_SKILL_STATS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
   } catch {
      return {};
   }
}

function saveAllLocalSkillStats(all: Record<string, TopicSkillStatsMap>): void {
   try {
      safeLocalStorage.setItem(TOPIC_SKILL_STATS_KEY, JSON.stringify(all));
   } catch {
      // ignore storage errors
   }
}

export function loadLocalTopicSkillStats(category: string): TopicSkillStatsMap {
   const id = resolveManagedMasteryTopic(category);
   if (!id) return {};
   const all = loadAllLocalSkillStats();
   const bucket = all[id];
   return bucket && typeof bucket === "object" ? bucket : {};
}

function loadRecordedMatches(): string[] {
   try {
      const raw = safeLocalStorage.getItem(TOPIC_RECORDED_MATCHES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
   } catch {
      return [];
   }
}

function markMatchRecorded(matchKey: string): boolean {
   if (!matchKey) return true;
   const existing = loadRecordedMatches();
   if (existing.includes(matchKey)) return false;
   const next = [...existing, matchKey].slice(-MAX_RECORDED_MATCHES);
   try {
      safeLocalStorage.setItem(TOPIC_RECORDED_MATCHES_KEY, JSON.stringify(next));
   } catch {
      // ignore storage errors
   }
   return true;
}

export function recordTopicMatchPerformance(
   matchId: string | undefined,
   category: string | undefined,
   questions: Array<{ type?: string; prompt?: string }>,
   answers: Array<{ question_idx?: number; correct?: boolean; time_taken?: number }>,
): TopicSkillStatsMap {
   const topicId = resolveManagedMasteryTopic(category, questions?.[0]?.type);
   if (!topicId || !Array.isArray(questions) || questions.length === 0) {
      return {};
   }
   const cfg = TOPIC_MASTERY_REGISTRY[topicId];
   const dedupKey = matchId ? `${topicId}:${matchId}` : "";
   const all = loadAllLocalSkillStats();
   const current: TopicSkillStatsMap = { ...(all[topicId] || {}) };

   if (dedupKey && !markMatchRecorded(dedupKey)) {
      return current;
   }

   const deltas: Record<string, TopicArchetypeStat> = {};

   questions.forEach((q, idx) => {
      const rawType = (q?.type || "").trim().toLowerCase();
      const matchesTopic = cfg.archetypePrefixes.some((p) => rawType.startsWith(p));
      const arch = matchesTopic ? rawType : cfg.defaultArchetype;
      const ans =
         answers?.find((a) => a && a.question_idx === idx) ??
         (Array.isArray(answers) ? answers[idx] : undefined);
      const isCorrect = Boolean(ans?.correct);
      const timeSec =
         typeof ans?.time_taken === "number" && Number.isFinite(ans.time_taken)
            ? Math.max(0.1, Math.min(20, ans.time_taken))
            : 5;
      const timeMs = Math.round(timeSec * 1000);

      const prev = current[arch] || { attempts: 0, correct: 0, totalTimeMs: 0 };
      current[arch] = {
         attempts: prev.attempts + 1,
         correct: prev.correct + (isCorrect ? 1 : 0),
         totalTimeMs: prev.totalTimeMs + timeMs,
      };

      const dPrev = deltas[arch] || { attempts: 0, correct: 0, totalTimeMs: 0 };
      deltas[arch] = {
         attempts: dPrev.attempts + 1,
         correct: dPrev.correct + (isCorrect ? 1 : 0),
         totalTimeMs: dPrev.totalTimeMs + timeMs,
      };
   });

   all[topicId] = current;
   saveAllLocalSkillStats(all);

   const payload = Object.entries(deltas).map(([archetype, stat]) => ({
      category: topicId,
      archetype,
      attempts: stat.attempts,
      correct: stat.correct,
      total_time_ms: stat.totalTimeMs,
   }));

   if (payload.length > 0) {
      void pushTopicSkillDeltasToServer(payload);
   }

   return current;
}

async function pushTopicSkillDeltasToServer(
   deltas: Array<{
      category: string;
      archetype: string;
      attempts: number;
      correct: number;
      total_time_ms: number;
   }>,
): Promise<void> {
   try {
      const {
         data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.rpc("upsert_wordup_topic_skill_stats", {
         p_deltas: deltas,
      });
   } catch {
      // Best-effort cloud sync; local stats remain authoritative offline
   }
}

export async function syncTopicSkillStatsFromServer(
   category: string,
): Promise<TopicSkillStatsMap> {
   const topicId = resolveManagedMasteryTopic(category);
   if (!topicId) return {};
   const local = loadLocalTopicSkillStats(topicId);
   try {
      const {
         data: { user },
      } = await supabase.auth.getUser();
      if (!user) return local;

      const { data, error } = await supabase
         .from("wordup_topic_skill_stats")
         .select("archetype, attempts, correct, total_time_ms")
         .eq("user_id", user.id)
         .eq("category", topicId);

      if (error || !Array.isArray(data)) return local;

      const merged: TopicSkillStatsMap = { ...local };
      for (const row of data) {
         const arch = String(row.archetype || "");
         if (!arch) continue;
         const remoteAttempts = Number(row.attempts) || 0;
         const remoteCorrect = Number(row.correct) || 0;
         const remoteMs = Number(row.total_time_ms) || 0;
         const cur = merged[arch];
         if (!cur || remoteAttempts > cur.attempts) {
            merged[arch] = {
               attempts: remoteAttempts,
               correct: Math.min(remoteAttempts, remoteCorrect),
               totalTimeMs: remoteMs,
            };
         }
      }

      const all = loadAllLocalSkillStats();
      all[topicId] = merged;
      saveAllLocalSkillStats(all);
      return merged;
   } catch {
      return local;
   }
}

export function computeTopicMasterySummary(
   category: string,
   stats?: TopicSkillStatsMap,
): TopicMasterySummary | null {
   const cfg = getTopicMasteryConfig(category);
   if (!cfg) return null;
   const map = stats ?? loadLocalTopicSkillStats(cfg.id);

   let totalAttempts = 0;
   let totalCorrect = 0;

   const pillars: TopicPillarSummary[] = cfg.pillars.map((pillar) => {
      let attempts = 0;
      let correct = 0;
      let totalTimeMs = 0;
      for (const arch of pillar.archetypes) {
         const s = map[arch];
         if (s) {
            attempts += s.attempts;
            correct += s.correct;
            totalTimeMs += s.totalTimeMs;
         }
      }
      totalAttempts += attempts;
      totalCorrect += correct;
      return {
         id: pillar.id,
         label: pillar.label,
         shortLabel: pillar.shortLabel,
         attempts,
         correct,
         accuracyPct: attempts > 0 ? Math.round((correct / attempts) * 100) : null,
         avgTimeSec:
            attempts > 0 ? Number((totalTimeMs / attempts / 1000).toFixed(1)) : null,
         barClass: pillar.barClass,
         textClass: pillar.textClass,
      };
   });

   let weakest: TopicMasterySummary["weakestArchetype"] = null;
   for (const pillar of cfg.pillars) {
      for (const arch of pillar.archetypes) {
         const s = map[arch];
         if (!s || s.attempts < 2) continue;
         const pct = Math.round((s.correct / s.attempts) * 100);
         if (
            !weakest ||
            pct < weakest.accuracyPct ||
            (pct === weakest.accuracyPct && s.attempts > weakest.attempts)
         ) {
            weakest = {
               archetype: arch,
               label: formatQuestionTypeBadge(arch),
               accuracyPct: pct,
               attempts: s.attempts,
            };
         }
      }
   }

   return {
      pillars,
      totalAttempts,
      totalCorrect,
      overallAccuracyPct:
         totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
      weakestArchetype: weakest,
   };
}

export function computeTopicMatchDomainBreakdown(
   category: string,
   questions: Array<{ type?: string }>,
   answers: Array<{ question_idx?: number; correct?: boolean }>,
): Array<{
   id: string;
   label: string;
   shortLabel: string;
   correct: number;
   total: number;
   textClass: string;
}> {
   const cfg = getTopicMasteryConfig(category);
   if (!cfg || !Array.isArray(questions) || questions.length === 0) return [];

   const counts = new Map<string, { correct: number; total: number }>();
   questions.forEach((q, idx) => {
      const rawType = (q?.type || "").toLowerCase();
      const pillar =
         cfg.pillars.find((p) => p.archetypes.includes(rawType)) || cfg.pillars[0];
      const cur = counts.get(pillar.id) || { correct: 0, total: 0 };
      const ans =
         answers?.find((a) => a && a.question_idx === idx) ??
         (Array.isArray(answers) ? answers[idx] : undefined);
      cur.total += 1;
      if (ans?.correct) cur.correct += 1;
      counts.set(pillar.id, cur);
   });

   return cfg.pillars
      .filter((p) => (counts.get(p.id)?.total || 0) > 0)
      .map((p) => {
         const c = counts.get(p.id)!;
         return {
            id: p.id,
            label: p.label,
            shortLabel: p.shortLabel,
            correct: c.correct,
            total: c.total,
            textClass: p.textClass,
         };
      });
}

export function getWeakTopicArchetypes(
   category: string,
   limit: number = 3,
   minAttempts: number = 3,
): string[] {
   const cfg = getTopicMasteryConfig(category);
   if (!cfg) return [];
   const map = loadLocalTopicSkillStats(cfg.id);
   const allowed = new Set(cfg.pillars.flatMap((p) => p.archetypes));

   return Object.entries(map)
      .filter(([arch, stat]) => allowed.has(arch) && stat.attempts >= minAttempts)
      .map(([arch, stat]) => ({
         arch,
         acc: stat.correct / stat.attempts,
         attempts: stat.attempts,
      }))
      .filter((item) => item.acc < 0.78)
      .sort((a, b) => a.acc - b.acc || b.attempts - a.attempts)
      .slice(0, limit)
      .map((item) => item.arch);
}

// ── Saved Topic Notebook (local-first + synced to `wordup_saved_rules` by `category`) ──

export function buildTopicRuleKey(q: {
   id?: string;
   conceptKey?: string;
   prompt?: string;
   type?: string;
   imageUrl?: string;
}): string {
   if (q.conceptKey) {
      const ck = normalizeConceptKey(q.conceptKey);
      if (ck) return `topic:${ck}`;
   }
   if (q.id && isQuestionUuid(q.id)) {
      return `topic:id:${q.id}`;
   }
   const basePrompt = (normalizePromptKey(q.prompt || "") ?? "").slice(0, 110);
   const imgSuffix = q.imageUrl ? `:${q.imageUrl.slice(0, 32)}` : "";
   return `topic:${q.type || "note"}:${basePrompt}${imgSuffix}`;
}

export function loadLocalSavedTopicNotes(category?: string): SavedTopicNote[] {
   try {
      const raw = safeLocalStorage.getItem(TOPIC_SAVED_NOTES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const topicId = category ? resolveManagedMasteryTopic(category) : null;
      return topicId
         ? parsed.filter((n: SavedTopicNote) => n.category === topicId)
         : parsed;
   } catch {
      return [];
   }
}

function saveLocalTopicNotes(allNotes: SavedTopicNote[]): void {
   try {
      safeLocalStorage.setItem(
         TOPIC_SAVED_NOTES_KEY,
         JSON.stringify(allNotes.slice(0, MAX_SAVED_NOTES)),
      );
   } catch {
      // ignore storage errors
   }
}

export function toggleSavedTopicNote(
   q: {
      id?: string;
      type?: string;
      prompt: string;
      answer: string;
      explanation?: string;
      conceptKey?: string;
      imageUrl?: string;
   },
   category: string,
): { saved: boolean; notes: SavedTopicNote[] } {
   const topicId = resolveManagedMasteryTopic(category, q.type);
   if (!topicId) return { saved: false, notes: [] };
   const cfg = TOPIC_MASTERY_REGISTRY[topicId];
   const ruleKey = buildTopicRuleKey(q);
   const all = loadLocalSavedTopicNotes();
   const existsIdx = all.findIndex(
      (n) => n.ruleKey === ruleKey && n.category === topicId,
   );

   if (existsIdx >= 0) {
      const nextAll = all.filter((_, i) => i !== existsIdx);
      saveLocalTopicNotes(nextAll);
      void deleteSavedNoteOnServer(ruleKey, topicId);
      return {
         saved: false,
         notes: nextAll.filter((n) => n.category === topicId),
      };
   }

   const entry: SavedTopicNote = {
      ruleKey,
      category: topicId,
      archetype: q.type || cfg.defaultArchetype,
      prompt: q.prompt,
      answer: q.answer,
      explanation: q.explanation || `Answer: ${q.answer}`,
      savedAt: new Date().toISOString(),
   };
   const nextAll = [entry, ...all].slice(0, MAX_SAVED_NOTES);
   saveLocalTopicNotes(nextAll);
   void upsertSavedNoteOnServer(entry);
   return {
      saved: true,
      notes: nextAll.filter((n) => n.category === topicId),
   };
}

export function removeSavedTopicNote(
   ruleKey: string,
   category: string,
): SavedTopicNote[] {
   const topicId = resolveManagedMasteryTopic(category);
   if (!topicId) return [];
   const all = loadLocalSavedTopicNotes();
   const nextAll = all.filter(
      (n) => !(n.ruleKey === ruleKey && n.category === topicId),
   );
   saveLocalTopicNotes(nextAll);
   void deleteSavedNoteOnServer(ruleKey, topicId);
   return nextAll.filter((n) => n.category === topicId);
}

async function upsertSavedNoteOnServer(entry: SavedTopicNote): Promise<void> {
   try {
      const {
         data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("wordup_saved_rules").upsert(
         {
            user_id: user.id,
            category: entry.category,
            rule_key: entry.ruleKey,
            archetype: entry.archetype,
            prompt: entry.prompt,
            answer: entry.answer,
            explanation: entry.explanation,
            saved_at: entry.savedAt,
         },
         { onConflict: "user_id,rule_key" },
      );
   } catch {
      // Best-effort sync
   }
}

async function deleteSavedNoteOnServer(
   ruleKey: string,
   category: ManagedMasteryTopic,
): Promise<void> {
   try {
      const {
         data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      await supabase
         .from("wordup_saved_rules")
         .delete()
         .eq("user_id", user.id)
         .eq("category", category)
         .eq("rule_key", ruleKey);
   } catch {
      // Best-effort sync
   }
}

export async function syncSavedTopicNotesFromServer(
   category: string,
): Promise<SavedTopicNote[]> {
   const topicId = resolveManagedMasteryTopic(category);
   if (!topicId) return [];
   const local = loadLocalSavedTopicNotes(topicId);
   try {
      const {
         data: { user },
      } = await supabase.auth.getUser();
      if (!user) return local;

      const { data, error } = await supabase
         .from("wordup_saved_rules")
         .select("rule_key, category, archetype, prompt, answer, explanation, saved_at")
         .eq("user_id", user.id)
         .eq("category", topicId)
         .order("saved_at", { ascending: false })
         .limit(60);

      if (error || !Array.isArray(data)) return local;

      const cfg = TOPIC_MASTERY_REGISTRY[topicId];
      const byKey = new Map<string, SavedTopicNote>();
      for (const n of local) byKey.set(n.ruleKey, n);
      for (const row of data) {
         const key = String(row.rule_key || "");
         if (!key) continue;
         byKey.set(key, {
            ruleKey: key,
            category: topicId,
            archetype: String(row.archetype || cfg.defaultArchetype),
            prompt: String(row.prompt || ""),
            answer: String(row.answer || ""),
            explanation: String(row.explanation || ""),
            savedAt: String(row.saved_at || new Date().toISOString()),
         });
      }

      const mergedForTopic = Array.from(byKey.values()).sort((a, b) =>
         b.savedAt.localeCompare(a.savedAt),
      );
      const otherTopics = loadLocalSavedTopicNotes().filter(
         (n) => n.category !== topicId,
      );
      saveLocalTopicNotes([...mergedForTopic, ...otherTopics]);
      return mergedForTopic;
   } catch {
      return local;
   }
}
