-- ============================================================================
-- 166_add_visual_topics_suite.sql
-- Registers the 7 low-cognitive-strain visual-first WordUp topics in public.topics
-- (procedural_weight = 1.0, handcrafted_weave_probability = 0.0, 0ms local SVGs)
-- and seeds human-speed telemetry priors for realistic bot pacing:
--   1. country_shapes ("Map Silhouettes")
--   2. signs_symbols  ("Signs & Symbols")
--   3. emoji_blitz    ("Emoji Blitz")
--   4. color_eye      ("Color & Optical Eye")
--   5. football_kits  ("Iconic Kits")
--   6. landmarks      ("World Landmarks")
--   7. animals        ("Animals & Wildlife")
-- ============================================================================

INSERT INTO public.topics (
    slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
    emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES
(
    'country_shapes',
    'Map Silhouettes',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '🗺️',
    'from-emerald-950/40 via-teal-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(16,185,129,0.20)]',
    'border-emerald-500/50 text-emerald-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
    'Instant visual geography — identify 170+ real country outlines, spot highlighted nations on continent maps, and match flags directly to country borders.',
    true,
    false,
    false
),
(
    'signs_symbols',
    'Signs & Symbols',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '🛑',
    'from-amber-950/40 via-red-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(245,158,11,0.20)]',
    'border-amber-500/50 text-amber-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    'Glance-to-tap recognition of international road signs, hazard pictograms, everyday tech icons, music & chess symbols, and world currency badges.',
    true,
    false,
    false
),
(
    'emoji_blitz',
    'Emoji Blitz',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '😎',
    'from-yellow-950/40 via-amber-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(250,204,21,0.20)]',
    'border-yellow-500/50 text-yellow-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>',
    'Zero-strain visual pictionary — decode iconic movies, countries, compound words, phrases, and professions from crisp emoji combos and 2×2 emoji grids.',
    true,
    false,
    false
),
(
    'color_eye',
    'Color & Optical Eye',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '🌈',
    'from-fuchsia-950/40 via-cyan-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(217,70,239,0.22)]',
    'border-fuchsia-500/50 text-fuchsia-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
    'Pure visual reflex arena — name designer color shades, spot the odd shade out in 2×2 grids, mix paints & RGB light, and beat rapid-fire Stroop ink traps.',
    true,
    false,
    false
),
(
    'football_kits',
    'Iconic Kits',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '👕',
    'from-green-950/40 via-emerald-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(34,197,94,0.20)]',
    'border-green-500/50 text-green-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>',
    'Recognize 60+ legendary national team & world club football jerseys in a split second — full SVG kits, 2×2 shirt grids, fabric pattern zooms, and nicknames.',
    true,
    false,
    false
),
(
    'landmarks',
    'World Landmarks',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '🗼',
    'from-orange-950/40 via-sky-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(249,115,22,0.20)]',
    'border-orange-500/50 text-orange-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/></svg>',
    'Tour iconic monuments in crisp architectural postcards — Eiffel Tower, Pyramids, Taj Mahal, Zuma Rock, Machu Picchu, Petra, and midnight skyline silhouettes.',
    true,
    false,
    false
),
(
    'animals',
    'Animals & Wildlife',
    1.0,
    0.0,
    '{3,2,2,2,1,0,0,0,0}',
    '🐾',
    'from-yellow-950/40 via-lime-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(132,204,22,0.18)]',
    'border-lime-500/50 text-lime-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/></svg>',
    'Visual wildlife blitz — spot animals from crisp silhouettes, match 16 procedural coat patterns (zebra, giraffe, cheetah, leopard), and master baby & group names.',
    true,
    false,
    false
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    procedural_weight = EXCLUDED.procedural_weight,
    handcrafted_weave_probability = EXCLUDED.handcrafted_weave_probability,
    variant_weights = EXCLUDED.variant_weights,
    emoji = EXCLUDED.emoji,
    gradient = EXCLUDED.gradient,
    glow = EXCLUDED.glow,
    border = EXCLUDED.border,
    svg = EXCLUDED.svg,
    description = EXCLUDED.description,
    is_active = true,
    is_suspended = false;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'wordup_topic_telemetry') THEN
        INSERT INTO public.wordup_topic_telemetry (
            category, sample_count, avg_time_taken, p25_time_taken, median_time_taken, p75_time_taken, avg_accuracy
        )
        VALUES
            ('country_shapes', 25, 1.95, 1.15, 1.75, 2.55, 0.780),
            ('signs_symbols',  25, 1.65, 0.95, 1.50, 2.20, 0.840),
            ('emoji_blitz',    25, 1.80, 1.05, 1.65, 2.35, 0.830),
            ('color_eye',      25, 1.70, 0.95, 1.55, 2.25, 0.810),
            ('football_kits',  25, 1.85, 1.05, 1.70, 2.45, 0.800),
            ('landmarks',      25, 1.85, 1.10, 1.70, 2.40, 0.820),
            ('animals',        25, 1.75, 1.00, 1.60, 2.30, 0.830)
        ON CONFLICT (category) DO NOTHING;
    END IF;
END $$;

NOTIFY pgrst, 'reload schema';
