-- ============================================================================
-- 155_upgrade_maths_and_add_advanced_maths.sql
-- Comprehensive QuizUp-level Mathematics database upgrade:
--   1. Register `advanced_maths` ("Advanced Mathematics") in public.topics and
--      upgrade `maths` ("Basic Maths") with tuned weave probability & sharp SVGs.
--   2. Retire legacy kindergarten Tier-1 rows & OpenTDB noise in `maths`, and
--      migrate the legacy Calculus derivative row cleanly to `advanced_maths`.
--   3. Seed 50 tiered Basic Maths showcase questions (10/tier, T1-T5) and
--      60 tiered Advanced Mathematics showcase questions (12/tier, T1-T5),
--      all with unique prompts and explicit `question_type` tags.
--   4. Remove 'maths' from `upsert_curated_otdb_questions` so OpenTDB never
--      re-pollutes Basic Maths.
--   5. Seed `wordup_topic_telemetry` baseline for `advanced_maths`.
--   6. Create cross-device sync table `public.wordup_math_skill_stats` +
--      RLS + atomic `upsert_wordup_math_skill_stats(JSONB)` RPC.
--      (Saved Formulas reuse `public.wordup_saved_rules` scoped by `category`.)
-- ============================================================================

-- 1. Ensure question_type column exists on handcrafted questions
ALTER TABLE public.wordup_handcrafted_questions
    ADD COLUMN IF NOT EXISTS question_type TEXT;

-- 2. Upgrade `maths` ("Basic Maths") and register `advanced_maths` ("Advanced Mathematics")
UPDATE public.topics
SET
    name = 'Basic Maths',
    procedural_weight = 1.0,
    handcrafted_weave_probability = 0.15,
    description = 'Sharpen your mental-maths reflexes across 12 rapid-fire disciplines — arithmetic shortcuts, order of operations, fractions, percentages, ratios, algebra, patterns, geometry, and stats.',
    svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="8" y1="8" x2="12" y2="8"/><line x1="10" y1="6" x2="10" y2="10"/><line x1="14" y1="8" x2="18" y2="8"/><line x1="8.5" y1="14.5" x2="11.5" y2="17.5"/><line x1="11.5" y1="14.5" x2="8.5" y2="17.5"/><line x1="14" y1="15" x2="18" y2="15"/><line x1="14" y1="17.5" x2="18" y2="17.5"/></svg>'
WHERE slug = 'maths';

INSERT INTO public.topics (
    slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
    emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES (
    'advanced_maths',
    'Advanced Mathematics',
    1.0,
    0.20,
    '{3,1,0,2,0,0,0,1,0}',
    '∫',
    'from-indigo-950/40 via-cyan-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(6,182,212,0.18)]',
    'border-cyan-500/50 text-cyan-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4H7l6 8-6 8h11"/></svg>',
    'Enter the higher-maths arena — derivatives, integrals, limits, matrices, trigonometry, complex numbers, logarithms, combinatorics, probability, and number theory under a 10-second clock.',
    true,
    false,
    false
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    procedural_weight = EXCLUDED.procedural_weight,
    handcrafted_weave_probability = EXCLUDED.handcrafted_weave_probability,
    emoji = EXCLUDED.emoji,
    gradient = EXCLUDED.gradient,
    glow = EXCLUDED.glow,
    border = EXCLUDED.border,
    svg = EXCLUDED.svg,
    description = EXCLUDED.description,
    is_active = true,
    is_suspended = false;

-- 3. Retire legacy kindergarten Tier-1 rows, OTDB noise, and misplaced Calculus row from `maths`
DELETE FROM public.wordup_handcrafted_questions
WHERE category = 'maths'
  AND (
      source = 'opentdb'
      OR prompt IN (
          'What is 2 + 2?',
          'What is 5 + 3?',
          'What is 10 - 4?',
          'What is 3 × 3?',
          'What is 12 ÷ 3?',
          'What is 7 + 6?',
          'What is 15 - 7?',
          'What is 4 × 2?',
          'What is 20 ÷ 4?',
          'What is 9 + 9?',
          'How many sides does a triangle have?',
          'How many sides does a square have?',
          'What is 50 - 25?',
          'What is 6 × 2?',
          'What is 30 ÷ 5?',
          'What is 100 - 50?',
          'How many minutes are in an hour?',
          'What is 8 + 7?',
          'What is 25 × 1?',
          'What is 0 + 14?',
          'What is the derivative of $e^5x$ with respect to $x$?'
      )
  );

-- Tag the existing quality dodecahedron geometry row cleanly
UPDATE public.wordup_handcrafted_questions
SET question_type = 'math_geometry', difficulty = 3
WHERE category = 'maths'
  AND prompt = 'In geometry, how many faces does a regular dodecahedron have?';

-- 4. Seed 50 tiered Basic Maths showcase questions (10 per tier, T1-T5)
INSERT INTO public.wordup_handcrafted_questions
    (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- ── BASIC MATHS TIER 1 (Bronze — 10 items) ─────────────────────────────────
('maths', 'What is the only even prime number?', ARRAY['2', '0', '4', '1'], '2', '$2$ is divisible only by $1$ and $2$; every larger even number is divisible by $2$.', 1, 'math_number_theory'),
('maths', 'What is the sum of the interior angles of every triangle?', ARRAY['180°', '90°', '270°', '360°'], '180°', 'In Euclidean geometry, a triangle''s three interior angles always total $180°$.', 1, 'math_geometry'),
('maths', 'What is $12 \times 12$?', ARRAY['144', '124', '132', '156'], '144', 'One gross: $12^2 = 144$.', 1, 'math_arithmetic'),
('maths', 'Which fraction is equal to $0.75$?', ARRAY['$\frac{3}{4}$', '$\frac{2}{3}$', '$\frac{4}{5}$', '$\frac{3}{5}$'], '$\frac{3}{4}$', '$3 \div 4 = 0.75$ (three quarters).', 1, 'math_fractions'),
('maths', 'What is $25\%$ of $120$?', ARRAY['30', '25', '40', '24'], '30', '$25\%$ is one quarter: $120 \div 4 = 30$.', 1, 'math_percentages'),
('maths', 'Evaluate $5 + 3 \times 4$:', ARRAY['17', '32', '23', '19'], '17', 'Multiply first: $3 \times 4 = 12$, then $5 + 12 = 17$.', 1, 'math_order_ops'),
('maths', 'What is the square root of $169$?', ARRAY['13', '12', '14', '16'], '13', '$13 \times 13 = 169$, so $\sqrt{169} = 13$.', 1, 'math_exponents'),
('maths', 'How many centimetres are in $2.5\text{ m}$?', ARRAY['250 cm', '25 cm', '2500 cm', '125 cm'], '250 cm', '$1\text{ m} = 100\text{ cm}$, so $2.5 \times 100 = 250\text{ cm}$.', 1, 'math_word_units'),
('maths', 'If $4x = 36$, what is $x$?', ARRAY['9', '8', '12', '32'], '9', 'Divide both sides by $4$: $x = 36 \div 4 = 9$.', 1, 'math_algebra'),
('maths', 'What is the perimeter of a square whose area is $49\text{ cm}^2$?', ARRAY['28 cm', '14 cm', '24 cm', '49 cm'], '28 cm', 'Side length is $\sqrt{49} = 7\text{ cm}$, so perimeter $= 4 \times 7 = 28\text{ cm}$.', 1, 'math_geometry'),

-- ── BASIC MATHS TIER 2 (Silver — 10 items) ─────────────────────────────────
('maths', 'What is the value of $7^0 + 5^0$?', ARRAY['2', '0', '1', '12'], '2', 'Any non-zero number raised to power $0$ equals $1$: $1 + 1 = 2$.', 2, 'math_exponents'),
('maths', 'Evaluate $24 \div 6 \times 2$:', ARRAY['8', '2', '6', '12'], '8', 'Division and multiplication run left-to-right: $(24 \div 6) \times 2 = 4 \times 2 = 8$.', 2, 'math_order_ops'),
('maths', 'What is the least common multiple (LCM) of $12$ and $18$?', ARRAY['36', '6', '54', '72'], '36', 'Multiples of $18$: $18, 36$ — and $12$ divides $36$ cleanly.', 2, 'math_number_theory'),
('maths', 'Convert $\frac{5}{8}$ to a decimal:', ARRAY['0.625', '0.58', '0.675', '0.525'], '0.625', 'Since $\frac{1}{8} = 0.125$, $\frac{5}{8} = 5 \times 0.125 = 0.625$.', 2, 'math_fractions'),
('maths', 'An item priced at $80$ is discounted by $15\%$. What is its sale price?', ARRAY['68', '65', '72', '12'], '68', '$15\%$ of $80$ is $12$; sale price $= 80 - 12 = 68$.', 2, 'math_percentages'),
('maths', 'Find the next term in the Fibonacci sequence: $1, 1, 2, 3, 5, 8, 13, \text{?}$', ARRAY['21', '19', '20', '22'], '21', 'Each Fibonacci term adds the previous two: $8 + 13 = 21$.', 2, 'math_sequences'),
('maths', 'What is the cube root of $125$?', ARRAY['5', '25', '15', '4'], '5', '$5 \times 5 \times 5 = 125$, so $\sqrt[3]{125} = 5$.', 2, 'math_exponents'),
('maths', 'A regular hexagon has interior angles that sum to:', ARRAY['720°', '540°', '900°', '360°'], '720°', '$(6 - 2) \times 180° = 4 \times 180° = 720°$.', 2, 'math_geometry'),
('maths', 'What is the median of the set $\{14, 3, 9, 21, 7\}$?', ARRAY['9', '14', '10.8', '7'], '9', 'Sorted: $3, 7, 9, 14, 21$ — the middle value is $9$.', 2, 'math_probability'),
('maths', 'If $3x - 5 = 16$, what is $x$?', ARRAY['7', '3', '11', '6'], '7', '$3x = 21 \Rightarrow x = 7$.', 2, 'math_algebra'),

-- ── BASIC MATHS TIER 3 (Gold — 10 items) ───────────────────────────────────
('maths', 'Which of these numbers is prime: $51, 57, 59,$ or $91$?', ARRAY['59', '51', '57', '91'], '59', '$51 = 3 \times 17$, $57 = 3 \times 19$, and $91 = 7 \times 13$; only $59$ is prime.', 3, 'math_number_theory'),
('maths', 'What is $15 \times 16$ using mental arithmetic?', ARRAY['240', '225', '256', '210'], '240', 'Double and halve: $15 \times 16 = 30 \times 8 = 240$.', 3, 'math_arithmetic'),
('maths', 'Evaluate $2 + 3 \times 4^2$:', ARRAY['50', '80', '146', '26'], '50', 'Exponent first ($4^2=16$), multiply ($3 \times 16 = 48$), then add $2 = 50$.', 3, 'math_order_ops'),
('maths', 'A coat is $20\%$ off and now costs $64$. What was its original price?', ARRAY['80', '76.8', '84', '78'], '80', '$64$ is $80\%$ of original: $64 \div 0.8 = 80$.', 3, 'math_percentages'),
('maths', 'A right triangle has legs $5\text{ cm}$ and $12\text{ cm}$. What is its hypotenuse?', ARRAY['13 cm', '17 cm', '14 cm', '15 cm'], '13 cm', 'Classic $5\text{-}12\text{-}13$ Pythagorean triple: $\sqrt{25 + 144} = 13\text{ cm}$.', 3, 'math_geometry'),
('maths', 'Divide $140$ in the ratio $3:4$. What is the larger share?', ARRAY['80', '60', '75', '90'], '80', '$3+4=7$ parts; $1$ part $= 20$, so larger share $= 4 \times 20 = 80$.', 3, 'math_ratios'),
('maths', 'What is $\frac{3}{4} \div \frac{3}{8}$?', ARRAY['$2$', '$\frac{9}{32}$', '$\frac{1}{2}$', '$4$'], '$2$', 'Invert and multiply: $\frac{3}{4} \times \frac{8}{3} = 2$.', 3, 'math_fractions'),
('maths', 'Find the next number in the triangular sequence: $1, 3, 6, 10, 15, \text{?}$', ARRAY['21', '20', '22', '25'], '21', 'Differences are $+2, +3, +4, +5$, so add $+6$: $15 + 6 = 21$.', 3, 'math_sequences'),
('maths', 'What is the probability of rolling a sum of $7$ with two fair dice?', ARRAY['$\frac{1}{6}$', '$\frac{1}{12}$', '$\frac{5}{36}$', '$\frac{7}{36}$'], '$\frac{1}{6}$', 'Six pairs sum to $7$ out of $36$ total outcomes: $\frac{6}{36} = \frac{1}{6}$.', 3, 'math_probability'),
('maths', 'Solve for $x$: $5x - 4 = 2x + 11$', ARRAY['5', '3', '7', '2'], '5', '$3x = 15 \Rightarrow x = 5$.', 3, 'math_algebra'),

-- ── BASIC MATHS TIER 4 (Diamond — 10 items) ────────────────────────────────
('maths', 'A price rises by $20\%$ and then falls by $20\%$. What is the net change?', ARRAY['-4%', '0%', '+4%', '-2%'], '-4%', '$1.20 \times 0.80 = 0.96$, a net decrease of $4\%$.', 4, 'math_percentages'),
('maths', 'Evaluate $-4^2 + (-4)^2$:', ARRAY['0', '32', '-32', '16'], '0', '$-4^2 = -16$ while $(-4)^2 = +16$, and $-16 + 16 = 0$.', 4, 'math_order_ops'),
('maths', 'Mental maths: what is $49 \times 51$?', ARRAY['2499', '2501', '2491', '2450'], '2499', 'Difference of squares: $(50 - 1)(50 + 1) = 2500 - 1 = 2499$.', 4, 'math_arithmetic'),
('maths', 'How many positive divisors does $36$ have?', ARRAY['9', '8', '6', '10'], '9', '$36 = 2^2 \times 3^2$, giving $(2+1)(2+1) = 9$ divisors.', 4, 'math_number_theory'),
('maths', 'If $6$ workers paint a house in $8$ days, how many days for $4$ workers at the same rate?', ARRAY['12', '5', '10', '6'], '12', 'Total work $= 6 \times 8 = 48$ worker-days; $48 \div 4 = 12$ days.', 4, 'math_ratios'),
('maths', 'What is the value of $16^{\frac{3}{4}}$?', ARRAY['8', '12', '4', '64'], '8', 'Fourth root of $16$ is $2$, then $2^3 = 8$.', 4, 'math_exponents'),
('maths', 'The mean of $12, 18, 22,$ and $x$ is $17$. What is $x$?', ARRAY['16', '17', '14', '20'], '16', 'Four numbers with mean $17$ sum to $68$; $68 - 52 = 16$.', 4, 'math_probability'),
('maths', 'If you double the radius of a circle, its area multiplies by:', ARRAY['4', '2', '8', '6'], '4', 'Area scales as $r^2$, so $(2r)^2 = 4r^2$.', 4, 'math_geometry'),
('maths', 'What is the sum of the first $20$ positive integers ($1 + 2 + \dots + 20$)?', ARRAY['210', '200', '190', '220'], '210', 'Gauss formula: $\frac{20 \times 21}{2} = 210$.', 4, 'math_sequences'),
('maths', 'Solve the inequality: $-3x + 2 > 14$', ARRAY['$x < -4$', '$x > -4$', '$x < 4$', '$x > 4$'], '$x < -4$', '$-3x > 12$; dividing by $-3$ reverses the inequality to $x < -4$.', 4, 'math_algebra'),

-- ── BASIC MATHS TIER 5 (Master — 10 items) ─────────────────────────────────
('maths', 'You drive out at $60\text{ km/h}$ and return the same route at $30\text{ km/h}$. What is your average speed?', ARRAY['40 km/h', '45 km/h', '42 km/h', '36 km/h'], '40 km/h', 'Harmonic mean: $\frac{2(60)(30)}{60 + 30} = \frac{3600}{90} = 40\text{ km/h}$.', 5, 'math_word_units'),
('maths', 'What is the angle between clock hands at exactly $3:30$?', ARRAY['75°', '90°', '60°', '80°'], '75°', 'Minute hand is at $180°$; hour hand is halfway between $3$ and $4$ at $105°$: $180° - 105° = 75°$.', 5, 'math_word_units'),
('maths', 'What is the sum of all integers from $1$ to $100$?', ARRAY['5050', '5000', '5100', '4950'], '5050', '$\frac{100 \times 101}{2} = 5050$.', 5, 'math_sequences'),
('maths', 'A bat and ball together cost $110$. The bat costs $100$ more than the ball. What does the ball cost?', ARRAY['5', '10', '15', '20'], '5', 'Ball $= 5$ and bat $= 105$ (difference $= 100$, total $= 110$).', 5, 'math_word_units'),
('maths', 'Simplify $\sqrt{72}$ into simplest radical form:', ARRAY['$6\sqrt{2}$', '$8\sqrt{2}$', '$3\sqrt{8}$', '$4\sqrt{3}$'], '$6\sqrt{2}$', '$\sqrt{72} = \sqrt{36 \times 2} = 6\sqrt{2}$.', 5, 'math_exponents'),
('maths', 'Mental maths: what is $98^2 - 97^2$?', ARRAY['195', '194', '196', '1'], '195', '$a^2 - b^2 = (98 - 97)(98 + 97) = 195$.', 5, 'math_arithmetic'),
('maths', 'Two numbers have $\text{GCD} = 6$ and $\text{LCM} = 180$. If one number is $36$, what is the other?', ARRAY['30', '24', '45', '60'], '30', '$a \times b = \text{GCD} \times \text{LCM} = 1080$, so $1080 \div 36 = 30$.', 5, 'math_number_theory'),
('maths', 'What is the diagonal length of a rectangle with sides $8\text{ cm}$ and $15\text{ cm}$?', ARRAY['17 cm', '19 cm', '23 cm', '16 cm'], '17 cm', 'Pythagorean triple $8\text{-}15\text{-}17$: $\sqrt{64 + 225} = \sqrt{289} = 17\text{ cm}$.', 5, 'math_geometry'),
('maths', 'A cube''s total surface area is $150\text{ cm}^2$. What is its volume?', ARRAY['125 cm³', '25 cm³', '100 cm³', '216 cm³'], '125 cm³', 'Each of the $6$ faces has area $25\text{ cm}^2 \Rightarrow$ edge $= 5\text{ cm} \Rightarrow V = 5^3 = 125\text{ cm}^3$.', 5, 'math_geometry'),
('maths', 'If $x + \frac{1}{x} = 3$, what is $x^2 + \frac{1}{x^2}$?', ARRAY['7', '9', '11', '6'], '7', 'Square both sides: $x^2 + 2 + \frac{1}{x^2} = 9 \Rightarrow x^2 + \frac{1}{x^2} = 7$.', 5, 'math_algebra'),

-- ── ADVANCED MATHEMATICS TIER 1 (Bronze — 12 items) ────────────────────────
('advanced_maths', 'What is the value of $i^2$ in the complex numbers?', ARRAY['$-1$', '$1$', '$i$', '$-i$'], '$-1$', 'By definition, the imaginary unit satisfies $i^2 = -1$.', 1, 'adv_math_complex'),
('advanced_maths', 'What is $\frac{d}{dx}(x^3)$?', ARRAY['$3x^2$', '$3x^3$', '$x^2$', '$2x^3$'], '$3x^2$', 'Power rule: $\frac{d}{dx}[x^n] = nx^{n-1} = 3x^2$.', 1, 'adv_math_derivatives'),
('advanced_maths', 'What is the value of $\log_2(16)$?', ARRAY['4', '8', '2', '5'], '4', 'Since $2^4 = 16$, $\log_2(16) = 4$.', 1, 'adv_math_logs_exp'),
('advanced_maths', 'What is $\sin(30°)$?', ARRAY['$\frac{1}{2}$', '$\frac{\sqrt{3}}{2}$', '$\frac{\sqrt{2}}{2}$', '$1$'], '$\frac{1}{2}$', 'Classic unit-circle value: $\sin(30°) = \sin(\frac{\pi}{6}) = \frac{1}{2}$.', 1, 'adv_math_trig'),
('advanced_maths', 'Evaluate $5!$ (5 factorial):', ARRAY['120', '60', '24', '25'], '120', '$5! = 5 \times 4 \times 3 \times 2 \times 1 = 120$.', 1, 'adv_math_combinatorics'),
('advanced_maths', 'What is $\det\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}$?', ARRAY['1', '0', '2', '-1'], '1', 'The determinant of every identity matrix $I_n$ is $1$.', 1, 'adv_math_matrices'),
('advanced_maths', 'For any real $\theta$, $\sin^2\theta + \cos^2\theta$ always equals:', ARRAY['$1$', '$0$', '$2$', '$\tan^2\theta$'], '$1$', 'The fundamental Pythagorean trigonometric identity: $\sin^2\theta + \cos^2\theta = 1$.', 1, 'adv_math_trig'),
('advanced_maths', 'What is the slope of any line perpendicular to $y = 2x + 5$?', ARRAY['$-\frac{1}{2}$', '$\frac{1}{2}$', '$-2$', '$2$'], '$-\frac{1}{2}$', 'Perpendicular slopes satisfy $m_1 m_2 = -1$, so $m_2 = -\frac{1}{2}$.', 1, 'adv_math_vectors_conics'),
('advanced_maths', 'What is $\int 2x\,dx$?', ARRAY['$x^2 + C$', '$2x^2 + C$', '$2 + C$', '$\frac{x^2}{2} + C$'], '$x^2 + C$', 'Since $\frac{d}{dx}(x^2) = 2x$, $\int 2x\,dx = x^2 + C$.', 1, 'adv_math_integrals'),
('advanced_maths', 'What is $\ln(1)$?', ARRAY['0', '1', 'e', '-1'], '0', 'Because $e^0 = 1$, the natural logarithm $\ln(1) = 0$.', 1, 'adv_math_logs_exp'),
('advanced_maths', 'For $ax^2 + bx + c = 0$, the discriminant $\Delta$ is:', ARRAY['$b^2 - 4ac$', '$b^2 + 4ac$', '$4ac - b^2$', '$b^2 - 2ac$'], '$b^2 - 4ac$', 'The quantity under the square root in the quadratic formula is $\Delta = b^2 - 4ac$.', 1, 'adv_math_quadratics'),
('advanced_maths', 'What is $17 \bmod 5$?', ARRAY['2', '3', '1', '4'], '2', '$17 = 3 \times 5 + 2$, leaving remainder $2$.', 1, 'adv_math_number_theory'),

-- ── ADVANCED MATHEMATICS TIER 2 (Silver — 12 items) ────────────────────────
('advanced_maths', 'What is $\frac{d}{dx}(\cos x)$?', ARRAY['$-\sin x$', '$\sin x$', '$-\cos x$', '$\sec^2 x$'], '$-\sin x$', 'Derivative of cosine carries a minus sign: $\frac{d}{dx}(\cos x) = -\sin x$.', 2, 'adv_math_derivatives'),
('advanced_maths', 'What is $\det\begin{pmatrix} 4 & 2 \\ 3 & 5 \end{pmatrix}$?', ARRAY['14', '26', '-14', '7'], '14', '$ad - bc = (4)(5) - (2)(3) = 20 - 6 = 14$.', 2, 'adv_math_matrices'),
('advanced_maths', 'Find the modulus $|3 - 4i|$:', ARRAY['5', '7', '25', '1'], '5', '$|3 - 4i| = \sqrt{3^2 + (-4)^2} = \sqrt{25} = 5$.', 2, 'adv_math_complex'),
('advanced_maths', 'Evaluate $\binom{6}{2}$:', ARRAY['15', '30', '12', '20'], '15', '$\frac{6 \times 5}{2} = 15$ (whereas $P(6,2) = 30$).', 2, 'adv_math_combinatorics'),
('advanced_maths', 'What is $\cos\left(\frac{2\pi}{3}\right)$?', ARRAY['$-\frac{1}{2}$', '$\frac{1}{2}$', '$-\frac{\sqrt{3}}{2}$', '$\frac{\sqrt{3}}{2}$'], '$-\frac{1}{2}$', '$\frac{2\pi}{3} = 120°$ sits in Quadrant II where cosine is negative: $-\frac{1}{2}$.', 2, 'adv_math_trig'),
('advanced_maths', 'Evaluate $\log_3\left(\frac{1}{27}\right)$:', ARRAY['-3', '3', '-9', '9'], '-3', '$\frac{1}{27} = 3^{-3}$, so $\log_3(\frac{1}{27}) = -3$.', 2, 'adv_math_logs_exp'),
('advanced_maths', 'What is the dot product $(2, -3) \cdot (4, 5)$?', ARRAY['-7', '23', '22', '-23'], '-7', '$(2)(4) + (-3)(5) = 8 - 15 = -7$.', 2, 'adv_math_vectors_conics'),
('advanced_maths', 'Evaluate $\lim_{x \to 3} \frac{x^2 - 9}{x - 3}$:', ARRAY['6', '0', '3', '9'], '6', 'Factor $\frac{(x-3)(x+3)}{x-3} = x + 3 \to 6$.', 2, 'adv_math_limits_series'),
('advanced_maths', 'What is the sum of the roots of $2x^2 - 10x + 7 = 0$?', ARRAY['5', '-5', '10', '3.5'], '5', 'By Vieta''s formulas, $r_1 + r_2 = -\frac{b}{a} = \frac{10}{2} = 5$.', 2, 'adv_math_quadratics'),
('advanced_maths', 'Evaluate $\int_0^3 2x\,dx$:', ARRAY['9', '6', '18', '3'], '9', '$[x^2]_0^3 = 3^2 - 0 = 9$.', 2, 'adv_math_integrals'),
('advanced_maths', 'Which statement is the contrapositive of $P \Rightarrow Q$?', ARRAY['$\neg Q \Rightarrow \neg P$', '$Q \Rightarrow P$', '$\neg P \Rightarrow \neg Q$', '$P \land \neg Q$'], '$\neg Q \Rightarrow \neg P$', 'An implication is always logically equivalent to its contrapositive $\neg Q \Rightarrow \neg P$.', 2, 'adv_math_number_theory'),
('advanced_maths', 'If $P(A) = 0.5$, $P(B) = 0.4$, and $A, B$ are independent, what is $P(A \cap B)$?', ARRAY['0.2', '0.9', '0.1', '0.45'], '0.2', 'For independent events, $P(A \cap B) = P(A)P(B) = 0.5 \times 0.4 = 0.2$.', 2, 'adv_math_adv_probability'),

-- ── ADVANCED MATHEMATICS TIER 3 (Gold — 12 items) ──────────────────────────
('advanced_maths', 'What is the derivative of $e^{5x}$ with respect to $x$?', ARRAY['$5e^{5x}$', '$e^{5x}$', '$\frac{e^{5x}}{5}$', '$5xe^{5x-1}$'], '$5e^{5x}$', 'Using the chain rule, $\frac{d}{dx}(e^{5x}) = 5e^{5x}$.', 3, 'adv_math_derivatives'),
('advanced_maths', 'What is the sum of the infinite geometric series $1 + \frac{1}{2} + \frac{1}{4} + \frac{1}{8} + \dots$?', ARRAY['2', '1', '4', '1.5'], '2', '$S_\infty = \frac{a}{1 - r} = \frac{1}{1 - \frac{1}{2}} = 2$.', 3, 'adv_math_limits_series'),
('advanced_maths', 'Simplify $i^{2027}$:', ARRAY['$-i$', '$i$', '$1$', '$-1$'], '$-i$', '$2027 \equiv 3 \pmod{4}$, and $i^3 = -i$.', 3, 'adv_math_complex'),
('advanced_maths', 'Evaluate $\int_0^{\pi} \sin x\,dx$:', ARRAY['2', '0', '1', '-2'], '2', '$[-\cos x]_0^{\pi} = -(-1) - (-1) = 2$.', 3, 'adv_math_integrals'),
('advanced_maths', 'Evaluate $\log_9(27)$:', ARRAY['$\frac{3}{2}$', '$\frac{2}{3}$', '$3$', '$2$'], '$\frac{3}{2}$', 'Since $9 = 3^2$ and $27 = 3^3$, $9^{3/2} = 27$.', 3, 'adv_math_logs_exp'),
('advanced_maths', 'If $A$ is a $3 \times 3$ matrix with $\det(A) = 4$, what is $\det(2A)$?', ARRAY['32', '8', '16', '24'], '32', '$\det(kA) = k^n\det(A) = 2^3 \times 4 = 32$.', 3, 'adv_math_matrices'),
('advanced_maths', 'What is the fundamental period of $f(x) = \sin(3x)$?', ARRAY['$\frac{2\pi}{3}$', '$6\pi$', '$\frac{\pi}{3}$', '$3\pi$'], '$\frac{2\pi}{3}$', 'The period of $\sin(kx)$ is $\frac{2\pi}{|k|} = \frac{2\pi}{3}$.', 3, 'adv_math_trig'),
('advanced_maths', 'How many distinct anagrams can be made from the letters of "BANANA"?', ARRAY['60', '720', '120', '30'], '60', '$\frac{6!}{3!\,2!} = \frac{720}{12} = 60$.', 3, 'adv_math_combinatorics'),
('advanced_maths', 'What is the last digit of $7^{100}$?', ARRAY['1', '7', '9', '3'], '1', 'Units digits of $7^k$ cycle $(7, 9, 3, 1)$ every $4$; $100$ is divisible by $4 \Rightarrow 1$.', 3, 'adv_math_number_theory'),
('advanced_maths', 'For $x > 0$, what is $\frac{d}{dx}\left(\ln(7x)\right)$?', ARRAY['$\frac{1}{x}$', '$\frac{7}{x}$', '$\frac{1}{7x}$', '$7\ln x$'], '$\frac{1}{x}$', '$\ln(7x) = \ln 7 + \ln x$, whose derivative is simply $\frac{1}{x}$.', 3, 'adv_math_derivatives'),
('advanced_maths', 'What is the exact value of the golden ratio $\varphi = \frac{1 + \sqrt{5}}{2}$ rounded to 3 decimal places?', ARRAY['1.618', '1.414', '1.732', '2.718'], '1.618', '$\varphi = \frac{1+\sqrt{5}}{2} \approx 1.61803\dots$ satisfies $\varphi^2 = \varphi + 1$.', 3, 'adv_math_quadratics'),
('advanced_maths', 'Two fair coins are flipped. Given at least one is Heads, what is the probability both are Heads?', ARRAY['$\frac{1}{3}$', '$\frac{1}{2}$', '$\frac{1}{4}$', '$\frac{2}{3}$'], '$\frac{1}{3}$', 'Valid outcomes are $\{HH, HT, TH\}$, so $P(HH \mid \ge 1 H) = \frac{1}{3}$.', 3, 'adv_math_adv_probability'),

-- ── ADVANCED MATHEMATICS TIER 4 (Diamond — 12 items) ───────────────────────
('advanced_maths', 'What is $\lim_{x \to 0} \frac{\sin(5x)}{2x}$?', ARRAY['$\frac{5}{2}$', '$0$', '$1$', '$\frac{2}{5}$'], '$\frac{5}{2}$', 'Using $\lim_{u\to 0}\frac{\sin u}{u} = 1$ gives $\frac{5}{2}$.', 4, 'adv_math_limits_series'),
('advanced_maths', 'Evaluate Euler''s identity: $e^{i\pi} + 1$ equals:', ARRAY['$0$', '$2$', '$-2$', '$i$'], '$0$', 'Euler''s identity links five fundamental constants: $e^{i\pi} + 1 = 0$.', 4, 'adv_math_complex'),
('advanced_maths', 'Evaluate $\int_{-5}^{5} x^3 \cos(x)\,dx$:', ARRAY['0', '25', '50', '10'], '0', 'Because $x^3\cos x$ is an odd function on symmetric interval $[-5, 5]$, the integral is $0$.', 4, 'adv_math_integrals'),
('advanced_maths', 'If $\text{Var}(X) = 5$, what is $\text{Var}(3X + 7)$?', ARRAY['45', '15', '52', '22'], '45', '$\text{Var}(aX+b) = a^2\text{Var}(X) = 3^2 \times 5 = 45$.', 4, 'adv_math_adv_probability'),
('advanced_maths', 'Evaluate $\frac{d}{dx}(\arctan x)$:', ARRAY['$\frac{1}{1+x^2}$', '$\frac{1}{\sqrt{1-x^2}}$', '$\sec^2 x$', '$\frac{1}{1-x^2}$'], '$\frac{1}{1+x^2}$', 'Standard inverse-trig derivative: $\frac{d}{dx}[\arctan x] = \frac{1}{1+x^2}$.', 4, 'adv_math_derivatives'),
('advanced_maths', 'Evaluate Euler''s totient $\varphi(12)$:', ARRAY['4', '6', '11', '8'], '4', 'The four numbers in $1\dots 12$ coprime to $12$ are $\{1, 5, 7, 11\}$.', 4, 'adv_math_number_theory'),
('advanced_maths', 'What is the eccentricity of the ellipse $\frac{x^2}{25} + \frac{y^2}{16} = 1$?', ARRAY['$\frac{3}{5}$', '$\frac{4}{5}$', '$\frac{9}{25}$', '$\frac{5}{3}$'], '$\frac{3}{5}$', '$c = \sqrt{25 - 16} = 3$, so $e = \frac{c}{a} = \frac{3}{5}$.', 4, 'adv_math_vectors_conics'),
('advanced_maths', 'If $r_1, r_2$ are roots of $x^2 - 5x + 3 = 0$, what is $r_1^2 + r_2^2$?', ARRAY['19', '25', '22', '31'], '19', '$(r_1 + r_2)^2 - 2r_1r_2 = 5^2 - 2(3) = 19$.', 4, 'adv_math_quadratics'),
('advanced_maths', 'Evaluate $\log_2(3) \cdot \log_3(16)$:', ARRAY['4', '8', '3', '16'], '4', 'By change of base, $\log_2(3)\cdot\log_3(16) = \log_2(16) = 4$.', 4, 'adv_math_logs_exp'),
('advanced_maths', 'What is $\arcsin\left(-\frac{\sqrt{3}}{2}\right)$ in radians?', ARRAY['$-\frac{\pi}{3}$', '$\frac{4\pi}{3}$', '$-\frac{\pi}{6}$', '$\frac{2\pi}{3}$'], '$-\frac{\pi}{3}$', 'Principal range of $\arcsin$ is $[-\frac{\pi}{2}, \frac{\pi}{2}]$, giving $-\frac{\pi}{3}$.', 4, 'adv_math_trig'),
('advanced_maths', 'What is the sum of the eigenvalues of $\begin{pmatrix} 5 & 9 \\ -2 & 3 \end{pmatrix}$?', ARRAY['8', '33', '15', '-3'], '8', 'The sum of eigenvalues of any square matrix equals its trace: $5 + 3 = 8$.', 4, 'adv_math_matrices'),
('advanced_maths', 'What is the sum of row $8$ of Pascal''s triangle ($\sum_{k=0}^8 \binom{8}{k}$)?', ARRAY['256', '128', '64', '512'], '256', 'Every row $n$ of Pascal''s triangle sums to $2^n$: $2^8 = 256$.', 4, 'adv_math_combinatorics'),

-- ── ADVANCED MATHEMATICS TIER 5 (Master — 12 items) ────────────────────────
('advanced_maths', 'Evaluate $\lim_{x \to 0} \frac{1 - \cos x}{x^2}$:', ARRAY['$\frac{1}{2}$', '$0$', '$1$', '$2$'], '$\frac{1}{2}$', 'Using $\cos x = 1 - \frac{x^2}{2} + \dots$ (or L''Hôpital twice) gives $\frac{1}{2}$.', 5, 'adv_math_limits_series'),
('advanced_maths', 'What is the value of the Gaussian integral $\int_{-\infty}^{\infty} e^{-x^2}\,dx$?', ARRAY['$\sqrt{\pi}$', '$\pi$', '$2\pi$', '$\frac{\sqrt{\pi}}{2}$'], '$\sqrt{\pi}$', 'Squaring and switching to polar coordinates yields the classic result $\sqrt{\pi}$.', 5, 'adv_math_integrals'),
('advanced_maths', 'What is the value of the Riemann zeta function $\zeta(2) = \sum_{n=1}^{\infty} \frac{1}{n^2}$?', ARRAY['$\frac{\pi^2}{6}$', '$\frac{\pi^2}{4}$', '$\frac{\pi}{2}$', '$2$'], '$\frac{\pi^2}{6}$', 'Solved by Euler (the Basel problem): $\zeta(2) = \frac{\pi^2}{6}$.', 5, 'adv_math_limits_series'),
('advanced_maths', 'By Fermat''s Little Theorem, what is $2^{16} \bmod 17$?', ARRAY['1', '2', '16', '0'], '1', 'Since $17$ is prime and $\gcd(2, 17) = 1$, $2^{17-1} \equiv 1 \pmod{17}$.', 5, 'adv_math_number_theory'),
('advanced_maths', 'For an orthogonal matrix $Q$, $Q^T Q$ always equals:', ARRAY['$I$', '$0$', '$-I$', '$Q^2$'], '$I$', 'An orthogonal matrix has orthonormal columns, meaning $Q^T = Q^{-1}$ and $Q^T Q = I$.', 5, 'adv_math_matrices'),
('advanced_maths', 'What is the real value of $i^i$ (principal branch)?', ARRAY['$e^{-\pi/2}$', '$e^{\pi/2}$', '$-1$', '$i$'], '$e^{-\pi/2}$', 'Since $i = e^{i\pi/2}$, $i^i = (e^{i\pi/2})^i = e^{i^2 \pi/2} = e^{-\pi/2}$.', 5, 'adv_math_complex'),
('advanced_maths', 'Evaluate $\frac{d}{dx}\int_0^{x^2} \sin(t^2)\,dt$:', ARRAY['$2x\sin(x^4)$', '$\sin(x^4)$', '$2x\cos(x^4)$', '$2x\sin(x^2)$'], '$2x\sin(x^4)$', 'By the Fundamental Theorem of Calculus + chain rule: $\sin((x^2)^2)\cdot 2x = 2x\sin(x^4)$.', 5, 'adv_math_integrals'),
('advanced_maths', 'What is the coefficient of $x^5$ in the Maclaurin series of $\sin x$?', ARRAY['$\frac{1}{120}$', '$-\frac{1}{120}$', '$\frac{1}{24}$', '$\frac{1}{5}$'], '$\frac{1}{120}$', '$\sin x = x - \frac{x^3}{3!} + \frac{x^5}{5!} - \dots$, so the $x^5$ coefficient is $+\frac{1}{5!} = \frac{1}{120}$.', 5, 'adv_math_limits_series'),
('advanced_maths', 'How many derangements (permutations with zero fixed points) exist for $4$ elements ($!4$)?', ARRAY['9', '12', '8', '6'], '9', 'Subfactorial $!4 = 4!(1 - 1 + \frac{1}{2} - \frac{1}{6} + \frac{1}{24}) = 9$.', 5, 'adv_math_combinatorics'),
('advanced_maths', 'For a Poisson random variable $X \sim \text{Poisson}(\lambda)$, the ratio $\frac{\text{Var}(X)}{E[X]}$ equals:', ARRAY['$1$', '$\lambda$', '$\frac{1}{\lambda}$', '$\sqrt{\lambda}$'], '$1$', 'A defining property of the Poisson distribution is $E[X] = \text{Var}(X) = \lambda$.', 5, 'adv_math_adv_probability'),
('advanced_maths', 'What is the value of the Gamma function $\Gamma(5)$?', ARRAY['24', '120', '6', '5'], '24', 'For positive integers, $\Gamma(n) = (n - 1)!$, so $\Gamma(5) = 4! = 24$.', 5, 'adv_math_integrals'),
('advanced_maths', 'What is $\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n$?', ARRAY['$e$', '$1$', '$\infty$', '$\pi$'], '$e$', 'This classic compound-growth limit defines Euler''s number $e \approx 2.71828$.', 5, 'adv_math_limits_series')
ON CONFLICT (prompt) DO UPDATE SET
    category = EXCLUDED.category,
    choices = EXCLUDED.choices,
    answer = EXCLUDED.answer,
    explanation = EXCLUDED.explanation,
    difficulty = EXCLUDED.difficulty,
    question_type = EXCLUDED.question_type;

-- 5. Remove 'maths' from OpenTDB curation allow-list so random trivia cannot re-pollute Basic Maths
CREATE OR REPLACE FUNCTION public.upsert_curated_otdb_questions(
  p_category TEXT,
  p_questions JSONB,
  p_ttl_days INT DEFAULT 30
)
RETURNS JSONB AS $$
DECLARE
  v_allowed TEXT[] := ARRAY[
    'computers', 'sports', 'geography', 'history', 'general_knowledge',
    'television', 'video_games', 'movies', 'music', 'animals',
    'physics', 'chemistry', 'biology'
  ];
  v_ttl INT := LEAST(GREATEST(COALESCE(p_ttl_days, 30), 1), 90);
  v_item JSONB;
  v_prompt TEXT;
  v_answer TEXT;
  v_choices TEXT[];
  v_diff INT;
  v_inserted INT := 0;
  v_count INT := 0;
BEGIN
  IF p_category IS NULL OR NOT (p_category = ANY (v_allowed)) THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'category_not_allowed');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.topics t
    WHERE t.slug = p_category AND (t.is_active = false OR t.is_suspended = true)
  ) THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'topic_inactive');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.wordup_handcrafted_questions
    WHERE source = 'opentdb'
      AND category = p_category
      AND created_at > NOW() - INTERVAL '6 hours'
  ) THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'cooldown');
  END IF;

  IF p_questions IS NULL OR jsonb_typeof(p_questions) <> 'array' THEN
    RETURN jsonb_build_object('inserted', 0, 'skipped', true, 'reason', 'invalid_payload');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_questions) LOOP
    v_count := v_count + 1;
    EXIT WHEN v_count > 30;

    v_prompt := btrim(COALESCE(v_item->>'prompt', ''));
    v_answer := btrim(COALESCE(v_item->>'answer', ''));
    IF length(v_prompt) < 8 OR length(v_prompt) > 400 OR v_answer = '' OR length(v_answer) > 200 THEN
      CONTINUE;
    END IF;
    IF jsonb_typeof(v_item->'choices') <> 'array' THEN
      CONTINUE;
    END IF;

    SELECT array_agg(DISTINCT btrim(c))
      INTO v_choices
      FROM jsonb_array_elements_text(v_item->'choices') AS c
      WHERE btrim(c) <> '' AND length(btrim(c)) <= 200;

    IF v_choices IS NULL
       OR array_length(v_choices, 1) < 2
       OR array_length(v_choices, 1) > 4
       OR NOT (v_answer = ANY (v_choices)) THEN
      CONTINUE;
    END IF;

    v_diff := CASE lower(COALESCE(v_item->>'difficulty', 'medium'))
      WHEN 'easy' THEN 1
      WHEN 'hard' THEN 5
      ELSE 3
    END;

    INSERT INTO public.wordup_handcrafted_questions
      (category, prompt, choices, answer, explanation, difficulty, source, expires_at)
    VALUES
      (p_category, v_prompt, v_choices, v_answer,
       format('The correct answer is "%s".', v_answer),
       v_diff, 'opentdb', NOW() + make_interval(days => v_ttl))
    ON CONFLICT (prompt) DO UPDATE
      SET expires_at = EXCLUDED.expires_at
      WHERE public.wordup_handcrafted_questions.source = 'opentdb';

    v_inserted := v_inserted + 1;
  END LOOP;

  RETURN jsonb_build_object('inserted', v_inserted, 'skipped', false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.upsert_curated_otdb_questions(TEXT, JSONB, INT) TO anon, authenticated, service_role;

-- 6. Seed human response-time baseline for `advanced_maths`
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'wordup_topic_telemetry') THEN
        INSERT INTO public.wordup_topic_telemetry (
            category, sample_count, avg_time_taken, p25_time_taken, median_time_taken, p75_time_taken, avg_accuracy
        )
        VALUES ('advanced_maths', 25, 3.15, 1.95, 2.95, 4.35, 0.690)
        ON CONFLICT (category) DO NOTHING;
    END IF;
END $$;

-- 7. Cross-device sync table: per-user Math archetype mastery stats (Basic + Advanced)
CREATE TABLE IF NOT EXISTS public.wordup_math_skill_stats (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    archetype TEXT NOT NULL,
    attempts INT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    correct INT NOT NULL DEFAULT 0 CHECK (correct >= 0),
    total_time_ms BIGINT NOT NULL DEFAULT 0 CHECK (total_time_ms >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, archetype)
);

CREATE INDEX IF NOT EXISTS idx_wordup_math_skill_stats_user
    ON public.wordup_math_skill_stats(user_id);

ALTER TABLE public.wordup_math_skill_stats ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'wordup_math_skill_stats'
          AND policyname = 'Users can manage own math skill stats'
    ) THEN
        CREATE POLICY "Users can manage own math skill stats"
            ON public.wordup_math_skill_stats
            FOR ALL
            TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

CREATE OR REPLACE FUNCTION public.upsert_wordup_math_skill_stats(
    p_deltas JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_item JSONB;
    v_archetype TEXT;
    v_attempts INT;
    v_correct INT;
    v_time_ms BIGINT;
BEGIN
    IF v_uid IS NULL OR p_deltas IS NULL OR jsonb_typeof(p_deltas) <> 'array' THEN
        RETURN;
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_deltas)
    LOOP
        v_archetype := trim(COALESCE(v_item->>'archetype', ''));
        v_attempts := GREATEST(0, COALESCE((v_item->>'attempts')::INT, 0));
        v_correct := LEAST(v_attempts, GREATEST(0, COALESCE((v_item->>'correct')::INT, 0)));
        v_time_ms := GREATEST(0, COALESCE((v_item->>'total_time_ms')::BIGINT, 0));

        IF v_archetype <> '' AND v_attempts > 0 THEN
            INSERT INTO public.wordup_math_skill_stats (user_id, archetype, attempts, correct, total_time_ms, updated_at)
            VALUES (v_uid, v_archetype, v_attempts, v_correct, v_time_ms, now())
            ON CONFLICT (user_id, archetype) DO UPDATE SET
                attempts = public.wordup_math_skill_stats.attempts + EXCLUDED.attempts,
                correct = public.wordup_math_skill_stats.correct + EXCLUDED.correct,
                total_time_ms = public.wordup_math_skill_stats.total_time_ms + EXCLUDED.total_time_ms,
                updated_at = now();
        END IF;
    END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_wordup_math_skill_stats(JSONB) TO authenticated;

-- Ensure wordup_saved_rules exists (if 154 hasn't run yet) so Saved Formulas sync works immediately
CREATE TABLE IF NOT EXISTS public.wordup_saved_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'english_language',
    rule_key TEXT NOT NULL,
    archetype TEXT NOT NULL DEFAULT 'english_grammar',
    prompt TEXT NOT NULL,
    answer TEXT NOT NULL,
    explanation TEXT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, rule_key)
);

CREATE INDEX IF NOT EXISTS idx_wordup_saved_rules_user_cat
    ON public.wordup_saved_rules(user_id, category, saved_at DESC);

ALTER TABLE public.wordup_saved_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'wordup_saved_rules'
          AND policyname = 'Users can manage own saved rules'
    ) THEN
        CREATE POLICY "Users can manage own saved rules"
            ON public.wordup_saved_rules
            FOR ALL
            TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
