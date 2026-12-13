-- ============================================================================
-- 156_upgrade_chemistry_and_physics.sql
-- Wave 0 + Wave 1 QuizUp Upgrade:
--   1. Create unified cross-device sync table `public.wordup_topic_skill_stats`
--      + RLS + atomic `upsert_wordup_topic_skill_stats(JSONB)` RPC (powers
--      Chemistry, Physics, Logos, Computer Science, Mythology & Anatomy).
--   2. Upgrade `chemistry` and `physics` in `public.topics` (procedural_weight=1.0,
--      weave=0.15, sharp SVG icons, refreshed QuizUp descriptions).
--   3. Purge `source='opentdb'` noise from `chemistry` & `physics` and remove
--      both from `upsert_curated_otdb_questions`.
--   4. Seed 100 unique tiered showcase questions (50 Chemistry T1-T5 +
--      50 Physics T1-T5) with explicit `question_type` tags.
-- ============================================================================

ALTER TABLE public.wordup_handcrafted_questions
    ADD COLUMN IF NOT EXISTS question_type TEXT;

-- 1. Unified per-user topic archetype mastery table (all new QuizUp topics)
CREATE TABLE IF NOT EXISTS public.wordup_topic_skill_stats (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    archetype TEXT NOT NULL,
    attempts INT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    correct INT NOT NULL DEFAULT 0 CHECK (correct >= 0),
    total_time_ms BIGINT NOT NULL DEFAULT 0 CHECK (total_time_ms >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, category, archetype)
);

CREATE INDEX IF NOT EXISTS idx_wordup_topic_skill_stats_user_cat
    ON public.wordup_topic_skill_stats(user_id, category);

ALTER TABLE public.wordup_topic_skill_stats ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'wordup_topic_skill_stats'
          AND policyname = 'Users can manage own topic skill stats'
    ) THEN
        CREATE POLICY "Users can manage own topic skill stats"
            ON public.wordup_topic_skill_stats
            FOR ALL
            TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

CREATE OR REPLACE FUNCTION public.upsert_wordup_topic_skill_stats(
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
    v_category TEXT;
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
        v_category := trim(COALESCE(v_item->>'category', ''));
        v_archetype := trim(COALESCE(v_item->>'archetype', ''));
        v_attempts := GREATEST(0, COALESCE((v_item->>'attempts')::INT, 0));
        v_correct := LEAST(v_attempts, GREATEST(0, COALESCE((v_item->>'correct')::INT, 0)));
        v_time_ms := GREATEST(0, COALESCE((v_item->>'total_time_ms')::BIGINT, 0));

        IF v_category <> '' AND v_archetype <> '' AND v_attempts > 0 THEN
            INSERT INTO public.wordup_topic_skill_stats
                (user_id, category, archetype, attempts, correct, total_time_ms, updated_at)
            VALUES
                (v_uid, v_category, v_archetype, v_attempts, v_correct, v_time_ms, now())
            ON CONFLICT (user_id, category, archetype) DO UPDATE SET
                attempts = public.wordup_topic_skill_stats.attempts + EXCLUDED.attempts,
                correct = public.wordup_topic_skill_stats.correct + EXCLUDED.correct,
                total_time_ms = public.wordup_topic_skill_stats.total_time_ms + EXCLUDED.total_time_ms,
                updated_at = now();
        END IF;
    END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_wordup_topic_skill_stats(JSONB) TO authenticated;

-- Ensure wordup_saved_rules exists for Study Notebooks across all topics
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

-- 2. Upgrade Chemistry & Physics in public.topics
INSERT INTO public.topics (
    slug, name, procedural_weight, handcrafted_weave_probability, variant_weights,
    emoji, gradient, glow, border, svg, description, is_active, is_suspended, is_default_fallback
)
VALUES
(
    'chemistry',
    'Chemistry',
    1.0,
    0.15,
    '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
    '🧪',
    'from-emerald-950/40 via-emerald-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
    'border-emerald-500/50 text-emerald-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6.5L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M7 15h10"/></svg>',
    'Master elements, stoichiometry, balancing equations, pH, redox, VSEPR molecular geometry, organic functional groups, and lab tests across 12 rapid-fire disciplines.',
    true,
    false,
    false
),
(
    'physics',
    'Physics',
    1.0,
    0.15,
    '{2.5,1.5,1.5,1.5,2,1,1.5,2.5,0.5}',
    '⚛️',
    'from-cyan-950/40 via-sky-900/20 to-slate-950/40',
    'shadow-[0_0_20px_rgba(6,182,212,0.18)]',
    'border-cyan-500/50 text-cyan-400',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="1.5" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(90 12 12)"/></svg>',
    'Conquer kinematics, Newton''s laws, energy, gravity, fluids, thermodynamics, waves, optics, circuits, E&M fields, SI units, and quantum physics under a 10-second clock.',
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

-- 3. Purge OpenTDB noise from chemistry & physics
DELETE FROM public.wordup_handcrafted_questions
WHERE category IN ('chemistry', 'physics')
  AND source = 'opentdb';

-- 4. Seed 50 unique tiered Chemistry showcase questions (10 per tier, T1-T5)
INSERT INTO public.wordup_handcrafted_questions
    (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- ── CHEMISTRY TIER 1 (10 items) ─────────────────────────────────────────────
('chemistry', 'Which element makes up roughly 78% of Earth''s dry atmosphere?', ARRAY['Nitrogen (N2)', 'Oxygen (O2)', 'Carbon dioxide (CO2)', 'Argon (Ar)'], 'Nitrogen (N2)', 'Earth''s atmosphere is ~78% N₂, ~21% O₂, and ~1% Ar + trace gases.', 1, 'chem_periodic_trends'),
('chemistry', 'What is the chemical formula of common table salt?', ARRAY['NaCl', 'Na2CO3', 'KCl', 'NaHCO3'], 'NaCl', 'Table salt is sodium chloride (NaCl), formed from Na⁺ and Cl⁻ ions.', 1, 'chem_polyatomic_formulas'),
('chemistry', 'Pure liquid water at 25°C has a neutral pH of:', ARRAY['7', '0', '14', '5'], '7', 'At 25°C, pure water has $[H^+] = [OH^-] = 10^{-7}\text{ M}$, giving pH = 7.', 1, 'chem_ph_acids'),
('chemistry', 'Which subatomic particle defines an element''s atomic number (Z)?', ARRAY['Proton', 'Neutron', 'Electron', 'Photon'], 'Proton', 'Changing the proton count changes the element itself; neutrons only change the isotope.', 1, 'chem_atomic_structure'),
('chemistry', 'Diamond and graphite are two structural forms (allotropes) of which element?', ARRAY['Carbon', 'Silicon', 'Sulfur', 'Phosphorus'], 'Carbon', 'Both diamond (tetrahedral 3D lattice) and graphite (layered sheets) are pure carbon.', 1, 'chem_bonding_geometry'),
('chemistry', 'Which element has the chemical symbol Au (from Latin aurum)?', ARRAY['Gold', 'Silver', 'Aluminium', 'Argon'], 'Gold', 'Au comes from Latin aurum ("shining dawn"); Silver is Ag (argentum).', 1, 'chem_symbol_element'),
('chemistry', 'Which gas is produced when reactive metals like zinc dissolve in dilute HCl?', ARRAY['Hydrogen (H2)', 'Oxygen (O2)', 'Carbon dioxide (CO2)', 'Nitrogen (N2)'], 'Hydrogen (H2)', 'Zn + 2HCl → ZnCl₂ + H₂(g), confirmed by the squeaky-pop splint test.', 1, 'chem_reactions_lab'),
('chemistry', 'What is the simplest hydrocarbon molecule, the main component of natural gas?', ARRAY['Methane (CH4)', 'Ethane (C2H6)', 'Propane (C3H8)', 'Ethene (C2H4)'], 'Methane (CH4)', 'Methane (CH₄) has just one carbon atom bonded to four hydrogens.', 1, 'chem_organic_groups'),
('chemistry', 'Dry ice is the solid form of which chemical compound?', ARRAY['Carbon dioxide (CO2)', 'Water (H2O)', 'Nitrogen (N2)', 'Ammonia (NH3)'], 'Carbon dioxide (CO2)', 'Solid CO₂ sublimates directly into gas at −78.5°C without melting.', 1, 'chem_reactions_lab'),
('chemistry', 'Which noble gas is lighter than air and used to fill party balloons safely?', ARRAY['Helium (He)', 'Neon (Ne)', 'Argon (Ar)', 'Hydrogen (H2)'], 'Helium (He)', 'Helium is inert (non-flammable) and less dense than air, unlike explosive H₂.', 1, 'chem_periodic_trends'),

-- ── CHEMISTRY TIER 2 (10 items) ─────────────────────────────────────────────
('chemistry', 'Which scientist organized the periodic table by atomic weight and predicted undiscovered elements?', ARRAY['Dmitri Mendeleev', 'John Dalton', 'Antoine Lavoisier', 'Niels Bohr'], 'Dmitri Mendeleev', 'In 1869, Mendeleev left strategic gaps that accurately predicted gallium, scandium, and germanium.', 2, 'chem_periodic_trends'),
('chemistry', 'What chemical name corresponds to household baking soda (NaHCO3)?', ARRAY['Sodium bicarbonate', 'Sodium carbonate', 'Sodium hydroxide', 'Sodium sulfate'], 'Sodium bicarbonate', 'NaHCO₃ is sodium hydrogen carbonate (baking soda); washing soda is Na₂CO₃.', 2, 'chem_polyatomic_formulas'),
('chemistry', 'Which metal symbol W comes from its historical mineral name Wolfram?', ARRAY['Tungsten', 'Tin', 'Titanium', 'Thallium'], 'Tungsten', 'Tungsten (W, Z = 74) has the highest melting point of all pure metals (3,422°C).', 2, 'chem_symbol_element'),
('chemistry', 'What is the molar mass of calcium carbonate (CaCO3)?', ARRAY['100 g/mol', '84 g/mol', '68 g/mol', '112 g/mol'], '100 g/mol', 'Ca (40) + C (12) + 3 × O (48) = 100 g/mol.', 2, 'chem_molar_mass'),
('chemistry', 'Which acid is naturally found in vinegar?', ARRAY['Acetic acid (CH3COOH)', 'Citric acid', 'Formic acid', 'Sulfuric acid'], 'Acetic acid (CH3COOH)', 'Vinegar is typically a 4–8% aqueous solution of ethanoic (acetic) acid.', 2, 'chem_organic_groups'),
('chemistry', 'What is the common name of calcium oxide (CaO)?', ARRAY['Quicklime', 'Slaked lime', 'Limestone', 'Gypsum'], 'Quicklime', 'CaO is quicklime; adding water makes slaked lime Ca(OH)₂; chalk/marble is CaCO₃.', 2, 'chem_polyatomic_formulas'),
('chemistry', 'What type of reaction is 2KClO3 → 2KCl + 3O2?', ARRAY['Decomposition', 'Synthesis', 'Single displacement', 'Neutralization'], 'Decomposition', 'A single compound breaks apart into two or more simpler substances.', 2, 'chem_balancing'),
('chemistry', 'Which isotope of carbon is used for radiocarbon dating of ancient organic artifacts?', ARRAY['Carbon-14', 'Carbon-12', 'Carbon-13', 'Carbon-11'], 'Carbon-14', 'Radioactive Carbon-14 decays with a half-life of ~5,730 years.', 2, 'chem_atomic_structure'),
('chemistry', 'Which acid is secreted by the human stomach to aid digestion?', ARRAY['Hydrochloric acid (HCl)', 'Nitric acid (HNO3)', 'Phosphoric acid (H3PO4)', 'Carbonic acid (H2CO3)'], 'Hydrochloric acid (HCl)', 'Gastric parietal cells secrete dilute HCl (pH ~1.5–2) to activate pepsin and kill pathogens.', 2, 'chem_ph_acids'),
('chemistry', 'In steelmaking and rusting, red-brown iron rust is primarily hydrated:', ARRAY['Iron(III) oxide (Fe2O3)', 'Iron(II) sulfide (FeS)', 'Iron carbide (Fe3C)', 'Iron(II) carbonate (FeCO3)'], 'Iron(III) oxide (Fe2O3)', 'Iron oxidizes in water and oxygen to form hydrated Fe₂O₃·nH₂O.', 2, 'chem_oxidation_redox'),

-- ── CHEMISTRY TIER 3 (10 items) ─────────────────────────────────────────────
('chemistry', 'Which industrial process synthesizes ammonia (NH3) directly from N2 and H2?', ARRAY['Haber–Bosch process', 'Contact process', 'Ostwald process', 'Hall–Héroult process'], 'Haber–Bosch process', 'Haber–Bosch uses an iron catalyst at high pressure (~200 atm) and ~450°C.', 3, 'chem_reactions_lab'),
('chemistry', 'Why is graphite able to conduct electricity while diamond cannot?', ARRAY['Graphite has delocalized pi electrons free to move between layers', 'Graphite contains metallic iron impurities', 'Diamond has fewer protons per atom', 'Graphite has ionic bonds'], 'Graphite has delocalized pi electrons free to move between layers', 'Each sp² carbon in graphite leaves one unhybridized p electron free to conduct along sheets.', 3, 'chem_bonding_geometry'),
('chemistry', 'Which mixture of concentrated acids, called "aqua regia", can dissolve gold and platinum?', ARRAY['1 part HNO3 + 3 parts HCl', '1 part H2SO4 + 3 parts HCl', 'Equal parts HF and H2O2', 'Concentrated CH3COOH and H2SO4'], '1 part HNO3 + 3 parts HCl', 'HNO₃ oxidizes gold atoms while Cl⁻ from HCl complexes them into soluble [AuCl₄]⁻.', 3, 'chem_ph_acids'),
('chemistry', 'What is the oxidation state of sulfur in the thiosulfate ion S2O3^2-?', ARRAY['+2', '+4', '+6', '-2'], '+2', '2(S) + 3(−2) = −2 ⇒ 2S = +4 ⇒ average oxidation state of S is +2.', 3, 'chem_oxidation_redox'),
('chemistry', 'Which element has the highest electrical conductivity of all pure metals at room temperature?', ARRAY['Silver (Ag)', 'Copper (Cu)', 'Gold (Au)', 'Aluminium (Al)'], 'Silver (Ag)', 'Silver tops all metals in electrical and thermal conductivity; copper is a close second.', 3, 'chem_periodic_trends'),
('chemistry', 'Which chemical test distinguishes aldehydes from ketones by forming a shiny silver mirror?', ARRAY['Tollens'' reagent', 'Bromine water', 'Limewater test', 'Flame test'], 'Tollens'' reagent', 'Ammoniacal AgNO₃ oxidizes aldehydes to carboxylates while reducing Ag⁺ to metallic Ag mirror.', 3, 'chem_organic_groups'),
('chemistry', 'What is the VSEPR bond angle in a trigonal planar molecule such as BF3?', ARRAY['120°', '109.5°', '104.5°', '180°'], '120°', 'Three identical bonding pairs in one plane minimize repulsion at 360°/3 = 120°.', 3, 'chem_bonding_geometry'),
('chemistry', 'What happens to the boiling point of water when a nonvolatile solute like NaCl is dissolved in it?', ARRAY['It increases (boiling-point elevation)', 'It decreases', 'It remains exactly 100°C', 'Water immediately freezes'], 'It increases (boiling-point elevation)', 'Solute lowers solvent vapor pressure, requiring higher temperature for vapor pressure to match 1 atm.', 3, 'chem_gas_mole_laws'),
('chemistry', 'Which industrial method manufactures sulfuric acid (H2SO4) using a V2O5 catalyst?', ARRAY['Contact process', 'Haber process', 'Solvay process', 'Bayer process'], 'Contact process', 'The Contact process oxidizes SO₂ to SO₃ over vanadium(V) oxide, then absorbs it into H₂SO₄.', 3, 'chem_reactions_lab'),
('chemistry', 'What is the sum of coefficients when Fe + O2 → Fe2O3 is balanced with smallest whole numbers?', ARRAY['9', '7', '6', '11'], '9', '4Fe + 3O₂ → 2Fe₂O₃; sum = 4 + 3 + 2 = 9.', 3, 'chem_balancing'),

-- ── CHEMISTRY TIER 4 (10 items) ─────────────────────────────────────────────
('chemistry', 'Which quantum number determines the shape (s, p, d, f) of an atomic orbital?', ARRAY['Azimuthal quantum number (l)', 'Principal quantum number (n)', 'Magnetic quantum number (m_l)', 'Spin quantum number (m_s)'], 'Azimuthal quantum number (l)', 'l = 0 (s), 1 (p), 2 (d), 3 (f) specifies orbital angular momentum and shape.', 4, 'chem_atomic_structure'),
('chemistry', 'What is the IUPAC name of the simplest ketone, CH3COCH3 (commonly acetone)?', ARRAY['Propanone', 'Propanal', 'Butanone', 'Methanone'], 'Propanone', 'A 3-carbon chain with a middle carbonyl (C=O) is propan-2-one (propanone).', 4, 'chem_organic_groups'),
('chemistry', 'In the Henderson–Hasselbalch equation, when $[A^-] = [HA]$ in a buffer, the solution pH equals:', ARRAY['pKa', '7', '14 - pKa', '2 × pKa'], 'pKa', '$\text{pH} = \text{p}K_a + \log([A^-]/[HA]) = \text{p}K_a + \log(1) = \text{p}K_a$.', 4, 'chem_ph_acids'),
('chemistry', 'Why is carbon monoxide (CO) a dangerously toxic ligand in human blood?', ARRAY['It binds hemoglobin ~200× more strongly than O2', 'It freezes red blood cells', 'It destroys blood platelets instantly', 'It neutralizes stomach acid'], 'It binds hemoglobin ~200× more strongly than O2', 'CO is a strong-field pi-acceptor ligand that forms carboxyhemoglobin, blocking O₂ transport.', 4, 'chem_bonding_geometry'),
('chemistry', 'Which rule predicts that an asymmetric alkene adds H–X with H attaching to the carbon already holding more hydrogens?', ARRAY['Markovnikov''s rule', 'Hund''s rule', 'Raoult''s law', 'Hess''s law'], 'Markovnikov''s rule', 'Adding H⁺ to the less-substituted carbon generates the more stable substituted carbocation intermediate.', 4, 'chem_organic_groups'),
('chemistry', 'What is the molecular geometry of XeF4 (4 bonding pairs + 2 lone pairs on Xe)?', ARRAY['Square planar', 'Tetrahedral', 'Seesaw', 'Octahedral'], 'Square planar', 'The two lone pairs sit trans (180° apart) on an octahedral skeleton, leaving 4 fluorines in a square plane.', 4, 'chem_bonding_geometry'),
('chemistry', 'According to Hess''s Law, the total enthalpy change of a reaction depends ONLY on:', ARRAY['Initial reactants and final products (path-independent)', 'The catalyst used', 'The speed of the reaction', 'The number of intermediate steps'], 'Initial reactants and final products (path-independent)', 'Enthalpy H is a state function, so ΔH_rxn is independent of the mechanistic pathway.', 4, 'chem_reactions_lab'),
('chemistry', 'Which element has the ground-state electron configuration [Ar] 3d^10 4s^1?', ARRAY['Copper (Cu)', 'Zinc (Zn)', 'Nickel (Ni)', 'Chromium (Cr)'], 'Copper (Cu)', 'Copper (Z = 29) promotes a 4s electron to achieve a completely filled, low-energy 3d¹⁰ subshell.', 4, 'chem_atomic_structure'),
('chemistry', 'What is the pH of a 0.005 M solution of the strong diprotic base Ba(OH)2 at 25°C?', ARRAY['12', '11.7', '2', '11'], '12', 'Each Ba(OH)₂ releases 2 OH⁻, so $[OH^-] = 0.01 = 10^{-2}\text{ M} \Rightarrow \text{pOH}=2 \Rightarrow \text{pH}=12$.', 4, 'chem_ph_acids'),
('chemistry', 'In real gases, the van der Waals constants "a" and "b" correct for:', ARRAY['Intermolecular attractions (a) and finite molecular volume (b)', 'Temperature (a) and gravity (b)', 'Molar mass (a) and speed (b)', 'Nuclear charge (a) and spin (b)'], 'Intermolecular attractions (a) and finite molecular volume (b)', 'Real gases deviate from PV=nRT due to attractive forces (a) and non-zero excluded volume (b).', 4, 'chem_gas_mole_laws'),

-- ── CHEMISTRY TIER 5 (10 items) ─────────────────────────────────────────────
('chemistry', 'According to Hückel''s rule, a planar cyclic conjugated ring is aromatic if it contains how many pi electrons?', ARRAY['4n + 2', '4n', '2n + 1', '6n'], '4n + 2', 'Hückel''s 4n+2 rule (2, 6, 10, 14... π electrons) explains benzene''s stability (6 π electrons, n=1).', 5, 'chem_organic_groups'),
('chemistry', 'In molecular orbital theory, why is liquid O2 visibly paramagnetic (attracted to a magnet)?', ARRAY['It has two unpaired electrons in degenerate pi* antibonding orbitals', 'Oxygen atoms have an odd atomic number', 'It contains iron trace nuclei', 'Its sigma bond has 3 electrons'], 'It has two unpaired electrons in degenerate pi* antibonding orbitals', 'MO theory fills the two degenerate π*₂p orbitals singly with parallel spins (Hund''s rule).', 5, 'chem_bonding_geometry'),
('chemistry', 'Which reaction mechanism proceeds in a single concerted step with backside attack and Walden inversion of stereochemistry?', ARRAY['SN2', 'SN1', 'E1', 'Free-radical halogenation'], 'SN2', 'Bimolecular nucleophilic substitution (SN2) is concerted with rate = k[RX][Nu] and stereochemical inversion.', 5, 'chem_organic_groups'),
('chemistry', 'What is the oxidation state of oxygen in oxygen difluoride (OF2)?', ARRAY['+2', '-2', '-1', '+1'], '+2', 'Fluorine is the sole element more electronegative than O and takes −1, forcing O to +2.', 5, 'chem_oxidation_redox'),
('chemistry', 'In the Nernst equation at 25°C, what happens to cell potential $E$ when a galvanic cell reaches equilibrium?', ARRAY['$E = 0\text{ V}$ (and $Q = K$)', '$E = E°$', '$E \to \infty$', '$Q = 0$'], '$E = 0\text{ V}$ (and $Q = K$)', 'At equilibrium $\Delta G = -nFE = 0$, so cell voltage drops to 0 V and reaction quotient Q equals K.', 5, 'chem_oxidation_redox'),
('chemistry', 'Which thermodynamic sign pair ($\Delta H, \Delta S$) guarantees a reaction is spontaneous at ALL temperatures?', ARRAY['$\Delta H < 0$ and $\Delta S > 0$', '$\Delta H > 0$ and $\Delta S < 0$', '$\Delta H < 0$ and $\Delta S < 0$', '$\Delta H > 0$ and $\Delta S > 0$'], '$\Delta H < 0$ and $\Delta S > 0$', 'In $\Delta G = \Delta H - T\Delta S$, negative ΔH and positive ΔS keep ΔG negative for every T > 0.', 5, 'chem_reactions_lab'),
('chemistry', 'For a first-order chemical reaction, how does the half-life $t_{1/2}$ depend on initial concentration $[A]_0$?', ARRAY['It is completely independent of $[A]_0$ ($t_{1/2} = \ln 2 / k$)', 'It is directly proportional to $[A]_0$', 'It is inversely proportional to $[A]_0$', 'It scales with $[A]_0^2$'], 'It is completely independent of $[A]_0$ ($t_{1/2} = \ln 2 / k$)', 'First-order decay has constant half-life $t_{1/2} = 0.693/k$, just like radioactive decay.', 5, 'chem_reactions_lab'),
('chemistry', 'Which element is the densest naturally occurring element on Earth (~22.59 g/cm³)?', ARRAY['Osmium (Os)', 'Lead (Pb)', 'Uranium (U)', 'Gold (Au)'], 'Osmium (Os)', 'Osmium (Z = 76) edges out iridium (22.56 g/cm³) as the densest natural element.', 5, 'chem_periodic_trends'),
('chemistry', 'What is the maximum number of electrons that can occupy the $n = 4$ principal energy shell?', ARRAY['32', '18', '16', '50'], '32', 'Shell capacity is $2n^2$: for $n = 4$, $2(4^2) = 32$ electrons (s + p + d + f).', 5, 'chem_atomic_structure'),
('chemistry', 'In transition-metal coordination chemistry, what does the spectrochemical series rank?', ARRAY['Ligands by their d-orbital crystal-field splitting strength ($\Delta_o$)', 'Metals by their melting points', 'Acids by their pKa values', 'Elements by atomic radius'], 'Ligands by their d-orbital crystal-field splitting strength ($\Delta_o$)', 'Weak-field ligands (I⁻, Br⁻) produce small Δ_o (high spin); strong-field (CN⁻, CO) give large Δ_o (low spin).', 5, 'chem_bonding_geometry'),

-- ── PHYSICS TIER 1 (10 items) ───────────────────────────────────────────────
('physics', 'What is the SI unit of electrical resistance?', ARRAY['Ohm (Ω)', 'Volt (V)', 'Ampere (A)', 'Watt (W)'], 'Ohm (Ω)', 'Resistance $R = V/I$ is measured in Ohms (Ω), named after Georg Simon Ohm.', 1, 'phys_units_dimensions'),
('physics', 'Which of Newton''s laws is known as the Law of Inertia?', ARRAY['First Law', 'Second Law', 'Third Law', 'Law of Gravitation'], 'First Law', 'Newton''s First Law states an object keeps constant velocity unless acted upon by a net external force.', 1, 'phys_forces_newton'),
('physics', 'What is the approximate speed of light in a vacuum ($c$)?', ARRAY['$3.0 \times 10^8\text{ m/s}$', '$3.0 \times 10^6\text{ m/s}$', '$343\text{ m/s}$', '$9.8 \times 10^8\text{ m/s}$'], '$3.0 \times 10^8\text{ m/s}$', 'Light travels at exactly 299,792,458 m/s ≈ $3.0 \times 10^8\text{ m/s}$ in vacuum.', 1, 'phys_optics_light'),
('physics', 'Why can sound NOT travel through the vacuum of outer space?', ARRAY['Sound is a mechanical wave that requires a medium of particles', 'Space is too dark for sound waves', 'Gravity cancels sound in space', 'Sound waves are faster than light'], 'Sound is a mechanical wave that requires a medium of particles', 'Sound propagates via particle compressions; with no medium, mechanical vibrations cannot travel.', 1, 'phys_waves_sound'),
('physics', 'Which SI unit measures mechanical work and energy?', ARRAY['Joule (J)', 'Newton (N)', 'Watt (W)', 'Pascal (Pa)'], 'Joule (J)', '1 Joule = 1 Newton × 1 meter ($1\text{ N·m}$).', 1, 'phys_units_dimensions'),
('physics', 'In a vacuum with no air resistance, if you drop a bowling ball and a feather together on the Moon, which hits the ground first?', ARRAY['They hit at the exact same instant', 'The bowling ball hits first', 'The feather floats upward', 'The bowling ball falls twice as fast'], 'They hit at the exact same instant', 'Gravitational acceleration $g$ is independent of mass — famously demonstrated on Apollo 15.', 1, 'phys_kinematics'),
('physics', 'Which force opposes the sliding motion between two solid surfaces in contact?', ARRAY['Friction', 'Buoyancy', 'Centripetal force', 'Tension'], 'Friction', 'Friction acts parallel to the contact surface in the direction opposing relative motion.', 1, 'phys_forces_newton'),
('physics', 'What happens to the total resistance when you add another resistor in SERIES to a circuit?', ARRAY['Total resistance increases', 'Total resistance decreases', 'Total resistance stays the same', 'Total resistance drops to zero'], 'Total resistance increases', 'In series, resistances simply add: $R_{\text{tot}} = R_1 + R_2 + \dots$', 1, 'phys_circuits_ohm'),
('physics', 'Absolute zero ($0\text{ K}$) corresponds to approximately what Celsius temperature?', ARRAY['−273.15°C', '0°C', '−100°C', '−459.67°C'], '−273.15°C', '0 K = −273.15°C (−459.67°F), the lower limit of the thermodynamic temperature scale.', 1, 'phys_thermodynamics'),
('physics', 'A plane (flat) mirror always produces an image that is:', ARRAY['Virtual, upright, and the same size as the object', 'Real and inverted', 'Magnified 2×', 'Focused in front of the mirror'], 'Virtual, upright, and the same size as the object', 'Flat mirrors form left–right reversed, upright virtual images as far behind the mirror as the object is in front.', 1, 'phys_optics_light'),

-- ── PHYSICS TIER 2 (10 items) ───────────────────────────────────────────────
('physics', 'What is the equivalent resistance of two $10\,\Omega$ resistors connected in PARALLEL?', ARRAY['5 Ω', '20 Ω', '10 Ω', '2.5 Ω'], '5 Ω', 'Two equal resistors in parallel halve the resistance: $10 / 2 = 5\,\Omega$.', 2, 'phys_circuits_ohm'),
('physics', 'Which law explains why a rocket accelerates forward in the vacuum of space when expelling exhaust gas backward?', ARRAY['Newton''s Third Law (conservation of momentum)', 'Boyle''s Law', 'Hooke''s Law', 'Snell''s Law'], 'Newton''s Third Law (conservation of momentum)', 'The rocket pushes exhaust backward; the exhaust exerts an equal forward thrust — no air needed.', 2, 'phys_forces_newton'),
('physics', 'Why does the sky appear blue during a clear sunny day?', ARRAY['Rayleigh scattering scatters shorter blue wavelengths more strongly than red', 'Oceans reflect blue color onto the atmosphere', 'Oxygen gas absorbs all red light', 'Nitrogen molecules emit blue lasers'], 'Rayleigh scattering scatters shorter blue wavelengths more strongly than red', 'Rayleigh scattering intensity scales as $1/\lambda^4$, scattering short blue light far more than red.', 2, 'phys_optics_light'),
('physics', 'What does the slope (gradient) of a displacement–time graph represent?', ARRAY['Velocity', 'Acceleration', 'Displacement', 'Force'], 'Velocity', 'Instantaneous velocity is the rate of change of displacement: $v = \frac{dx}{dt}$.', 2, 'phys_kinematics'),
('physics', 'A 2 kg ball moving at 6 m/s has how much kinetic energy?', ARRAY['36 J', '12 J', '72 J', '18 J'], '36 J', '$KE = \frac{1}{2}mv^2 = \frac{1}{2}(2)(6^2) = 36\text{ J}$.', 2, 'phys_energy_momentum'),
('physics', 'Why does an ice cube float in liquid water?', ARRAY['Ice''s open hydrogen-bonded crystal is less dense than liquid water', 'Ice has zero gravitational pull', 'Surface tension holds ice up', 'Cold water pushes upward magnetically'], 'Ice''s open hydrogen-bonded crystal is less dense than liquid water', 'Solid ice (~0.917 g/cm³) is less dense than liquid water (1.00 g/cm³), so ~9% floats above the surface.', 2, 'phys_fluids_density'),
('physics', 'Which quantity is conserved when a spinning ice skater pulls their arms in to spin faster?', ARRAY['Angular momentum', 'Rotational kinetic energy', 'Linear velocity', 'Moment of inertia'], 'Angular momentum', 'With zero external torque, $L = I\omega$ stays constant while $I$ shrinks and $\omega$ rises.', 2, 'phys_gravity_orbits'),
('physics', 'What device converts mechanical rotation into electrical energy using electromagnetic induction?', ARRAY['Electric generator (dynamo)', 'Capacitor', 'Resistor', 'Diode'], 'Electric generator (dynamo)', 'Rotating coils inside a magnetic field continuously change flux, inducing EMF by Faraday''s Law.', 2, 'phys_em_fields'),
('physics', 'If the frequency of a wave doubles while traveling in the same medium (constant speed), its wavelength:', ARRAY['Halves', 'Doubles', 'Quadruples', 'Stays unchanged'], 'Halves', 'From $v = f\lambda$ at fixed $v$, $\lambda = v/f$ is inversely proportional to $f$.', 2, 'phys_waves_sound'),
('physics', 'Which nuclear process powers the Sun and main-sequence stars?', ARRAY['Nuclear fusion of hydrogen into helium', 'Nuclear fission of uranium', 'Chemical combustion of hydrogen', 'Beta decay of carbon'], 'Nuclear fusion of hydrogen into helium', 'Stellar cores fuse hydrogen nuclei into helium, converting mass defect into radiant energy via $E=mc^2$.', 2, 'phys_modern_quantum'),

-- ── PHYSICS TIER 3 (10 items) ───────────────────────────────────────────────
('physics', 'If a simple pendulum''s length is quadrupled (4×), how does its oscillation period $T$ change?', ARRAY['It doubles (2×)', 'It quadruples (4×)', 'It halves', 'It stays identical'], 'It doubles (2×)', '$T = 2\pi\sqrt{L/g}$: period scales with $\sqrt{L}$, so $\sqrt{4} = 2\times$.', 3, 'phys_waves_sound'),
('physics', 'A transformer steps UP AC voltage by a factor of 5 (ideal, 100% efficient). What happens to the output current?', ARRAY['It decreases by a factor of 5', 'It increases by a factor of 5', 'It stays unchanged', 'It drops to zero'], 'It decreases by a factor of 5', 'Power conservation ($V_p I_p = V_s I_s$) means stepping voltage up 5× cuts current to 1/5.', 3, 'phys_circuits_ohm'),
('physics', 'Which phenomenon proves light behaves as a wave by creating bright and dark fringes through two slits?', ARRAY['Young''s double-slit interference', 'Photoelectric effect', 'Compton scattering', 'Blackbody radiation'], 'Young''s double-slit interference', 'Constructive and destructive superposition of coherent light waves produces alternating interference fringes.', 3, 'phys_optics_light'),
('physics', 'Why does high-voltage AC power transmission use very high voltages across long-distance cables?', ARRAY['Lower current dramatically reduces $I^2 R$ resistive heat loss', 'High voltage travels faster than light', 'AC cannot flow below 10,000 V', 'Wires become superconductors at high voltage'], 'Lower current dramatically reduces $I^2 R$ resistive heat loss', 'For fixed power $P = VI$, raising $V$ lowers $I$, cutting line heat losses ($P_{\text{loss}} = I^2R$) quadratically.', 3, 'phys_circuits_ohm'),
('physics', 'What is the escape velocity from Earth''s surface (approximately)?', ARRAY['11.2 km/s', '7.9 km/s', '3.0 km/s', '29.8 km/s'], '11.2 km/s', '$v_{\text{esc}} = \sqrt{2GM/R} \approx 11.2\text{ km/s}$ (low-Earth orbital speed is ~7.9 km/s).', 3, 'phys_gravity_orbits'),
('physics', 'In an ideal adiabatic compression of a gas (no heat exchanged, $Q = 0$), what happens to the gas temperature?', ARRAY['It increases', 'It decreases', 'It remains constant', 'It drops to 0 K'], 'It increases', 'Work done ON the gas goes straight into internal energy ($\Delta U = -W > 0$), raising temperature.', 3, 'phys_thermodynamics'),
('physics', 'How does the SI unit Tesla (T) express in terms of Newtons, Amperes, and meters?', ARRAY['$\text{N}/(\text{A·m})$', '$\text{N·m/A}$', '$\text{J}/(\text{A·m})$', '$\text{V·m/A}$'], '$\text{N}/(\text{A·m})$', 'From $F = BIL$, $B = F/(IL)$ gives $\text{N}/(\text{A·m})$.', 3, 'phys_units_dimensions'),
('physics', 'Which particle is emitted from a nucleus during beta-minus ($\beta^-$) radioactive decay?', ARRAY['An electron (and an antineutrino)', 'A helium-4 nucleus', 'A proton', 'A neutron'], 'An electron (and an antineutrino)', 'A neutron converts to a proton, ejecting a fast electron ($e^-$) and an electron antineutrino ($\bar{\nu}_e$).', 3, 'phys_modern_quantum'),
('physics', 'What happens to the resonant fundamental frequency of a guitar string if its tension is quadrupled (4×)?', ARRAY['It doubles (2×)', 'It quadruples (4×)', 'It halves', 'It stays the same'], 'It doubles (2×)', 'Wave speed $v = \sqrt{T/\mu}$, so $4\times$ tension doubles speed and doubles fundamental frequency.', 3, 'phys_waves_sound'),
('physics', 'A submarine maintains constant depth underwater. Its upward buoyant force compared to its weight is:', ARRAY['Exactly equal', 'Greater than its weight', 'Less than its weight', 'Zero'], 'Exactly equal', 'Neutral buoyancy (constant depth, zero vertical acceleration) requires $F_b = mg$.', 3, 'phys_fluids_density'),

-- ── PHYSICS TIER 4 (10 items) ───────────────────────────────────────────────
('physics', 'In Einstein''s photoelectric equation $K_{\max} = hf - \phi$, what does the symbol $\phi$ represent?', ARRAY['The metal''s work function (minimum binding energy)', 'The photon wavelength', 'The speed of electrons', 'The magnetic flux'], 'The metal''s work function (minimum binding energy)', 'The work function $\phi$ is the minimum energy required to liberate an electron from the metal surface.', 4, 'phys_modern_quantum'),
('physics', 'Two capacitors ($6\,\mu\text{F}$ and $3\,\mu\text{F}$) are connected in SERIES. What is their equivalent capacitance?', ARRAY['2 µF', '9 µF', '4.5 µF', '18 µF'], '2 µF', 'Series capacitors follow the reciprocal law: $\frac{6 \times 3}{6 + 3} = 2\,\mu\text{F}$.', 4, 'phys_em_fields'),
('physics', 'Which equation gives the de Broglie matter-wavelength of a particle with momentum $p$?', ARRAY['$\lambda = \frac{h}{p}$', '$\lambda = hp$', '$\lambda = \frac{p}{h}$', '$\lambda = \frac{h}{p^2}$'], '$\lambda = \frac{h}{p}$', 'Louis de Broglie proposed wave-particle duality for matter: $\lambda = h/p = h/(mv)$.', 4, 'phys_modern_quantum'),
('physics', 'Which Maxwell equation states mathematically that isolated magnetic monopoles do NOT exist?', ARRAY['$\nabla \cdot \mathbf{B} = 0$ (Gauss''s Law for Magnetism)', '$\nabla \cdot \mathbf{E} = \rho/\varepsilon_0$', 'Faraday''s Law of Induction', 'Ampère''s Law'], '$\nabla \cdot \mathbf{B} = 0$ (Gauss''s Law for Magnetism)', 'Zero divergence of B means magnetic field lines always form closed loops with no north/south monopoles.', 4, 'phys_em_fields'),
('physics', 'A solid cylinder and a hollow hoop of equal mass and radius roll without slipping down the same ramp. Which reaches the bottom first?', ARRAY['The solid cylinder', 'The hollow hoop', 'They tie exactly', 'Whichever is painted smoother'], 'The solid cylinder', 'The solid cylinder has smaller moment of inertia ($I = \frac{1}{2}mr^2$ vs $mr^2$), putting more energy into linear speed.', 4, 'phys_gravity_orbits'),
('physics', 'In an ideal Carnot engine operating between 600 K and 300 K, what is the maximum possible thermal efficiency?', ARRAY['50%', '25%', '75%', '100%'], '50%', '$\eta = 1 - \frac{300}{600} = 0.50 = 50\%$.', 4, 'phys_thermodynamics'),
('physics', 'What is the Brewster angle in optics?', ARRAY['The incidence angle where reflected light is completely linearly polarized', 'The angle where light stops moving', 'The minimum prism apex angle', 'Always 90° for every material'], 'The incidence angle where reflected light is completely linearly polarized', 'At $\tan\theta_B = n_2/n_1$, reflected and refracted rays are perpendicular and reflected light is 100% s-polarized.', 4, 'phys_optics_light'),
('physics', 'In an RC charging circuit, the time constant $\tau = RC$ has the physical dimension of:', ARRAY['Seconds (time)', 'Ohms', 'Joules', 'Hertz'], 'Seconds (time)', '$\Omega \times \text{F} = (\text{V/A})(\text{C/V}) = \text{C/A} = \text{s}$.', 4, 'phys_units_dimensions'),
('physics', 'According to the Stefan–Boltzmann Law, if a blackbody''s Kelvin temperature doubles, its total radiated power multiplies by:', ARRAY['16', '2', '4', '8'], '16', '$P \propto T^4$: doubling absolute temperature increases radiant power by $2^4 = 16\times$.', 4, 'phys_thermodynamics'),
('physics', 'In Special Relativity, at what fraction of $c$ does the Lorentz factor $\gamma = \frac{1}{\sqrt{1 - v^2/c^2}}$ equal $2$?', ARRAY['$\frac{\sqrt{3}}{2}c \approx 0.866c$', '$0.5c$', '$0.75c$', '$0.99c$'], '$\frac{\sqrt{3}}{2}c \approx 0.866c$', '$\sqrt{1 - v^2/c^2} = 1/2 \Rightarrow 1 - v^2/c^2 = 1/4 \Rightarrow v/c = \sqrt{3}/2 \approx 0.866$.', 4, 'phys_modern_quantum'),

-- ── PHYSICS TIER 5 (10 items) ───────────────────────────────────────────────
('physics', 'According to Noether''s Theorem, conservation of linear momentum arises directly from which continuous symmetry?', ARRAY['Spatial translation invariance', 'Time translation invariance', 'Rotational invariance', 'Charge conjugation'], 'Spatial translation invariance', 'Noether''s theorem links space-translation → momentum, time-translation → energy, rotation → angular momentum.', 5, 'phys_energy_momentum'),
('physics', 'In the Standard Model, which gauge boson mediates the electromagnetic interaction?', ARRAY['Photon', 'Gluon', 'W/Z boson', 'Higgs boson'], 'Photon', 'Photons mediate EM; gluons mediate the strong force; W± and Z⁰ mediate the weak force.', 5, 'phys_modern_quantum'),
('physics', 'Why does the Casimir effect pull two uncharged conducting plates together in vacuum?', ARRAY['Restricted quantum vacuum modes between plates create lower energy density than outside', 'Gravitational lensing bends the plates', 'Static air pressure leaks in', 'Thermal convection pushes them together'], 'Restricted quantum vacuum modes between plates create lower energy density than outside', 'Fewer zero-point electromagnetic modes fit between closely spaced mirrors than outside, creating net inward pressure.', 5, 'phys_modern_quantum'),
('physics', 'What is the Schwarzschild radius $r_s$ of a non-rotating black hole of mass $M$?', ARRAY['$\frac{2GM}{c^2}$', '$\frac{GM}{c^2}$', '$\frac{GM}{2c^2}$', '$\frac{2GM}{c}$'], '$\frac{2GM}{c^2}$', 'Setting escape velocity $\sqrt{2GM/r} = c$ yields $r_s = \frac{2GM}{c^2}$.', 5, 'phys_gravity_orbits'),
('physics', 'In Compton scattering of X-rays off free electrons, the wavelength shift $\Delta\lambda$ is maximum at what scattering angle?', ARRAY['180° (direct backscatter)', '90°', '45°', '0°'], '180° (direct backscatter)', '$\Delta\lambda = \frac{h}{m_e c}(1 - \cos\theta)$ peaks at $\theta = 180°$ where $1 - \cos 180° = 2$.', 5, 'phys_modern_quantum'),
('physics', 'Which phenomenon explains why a superconductor completely expels interior magnetic fields below its critical temperature?', ARRAY['Meissner effect', 'Hall effect', 'Zeeman effect', 'Seebeck effect'], 'Meissner effect', 'The Meissner effect makes superconductors perfect diamagnets, enabling stable magnetic levitation.', 5, 'phys_em_fields'),
('physics', 'In an ideal LC oscillating circuit, the resonant angular frequency $\omega_0$ equals:', ARRAY['$\frac{1}{\sqrt{LC}}$', '$\sqrt{LC}$', '$\frac{1}{LC}$', '$\frac{L}{C}$'], '$\frac{1}{\sqrt{LC}}$', 'Inductive and capacitive reactances match ($\omega L = 1/(\omega C)$) at $\omega_0 = 1/\sqrt{LC}$.', 5, 'phys_circuits_ohm'),
('physics', 'In the Euler–Lagrange equation of analytical mechanics, the Lagrangian $L$ is defined as:', ARRAY['$L = T - V$ (kinetic minus potential energy)', '$L = T + V$ (total mechanical energy)', '$L = T \cdot V$', '$L = V - T$'], '$L = T - V$ (kinetic minus potential energy)', 'Hamilton''s Principle of Stationary Action extremizes $\int (T - V)\,dt$, whereas the Hamiltonian is $H = T + V$.', 5, 'phys_energy_momentum'),
('physics', 'What does the Reynolds number ($Re$) quantify in fluid mechanics?', ARRAY['The ratio of inertial forces to viscous forces (laminar vs turbulent flow)', 'The compressibility of sound in air', 'The ratio of buoyancy to gravity', 'The speed of light in water'], 'The ratio of inertial forces to viscous forces (laminar vs turbulent flow)', 'Low $Re$ produces smooth laminar flow; high $Re$ transitions to chaotic turbulence.', 5, 'phys_fluids_density'),
('physics', 'In quantum mechanics, particles with half-integer spin ($1/2, 3/2, \dots$) that obey the Pauli Exclusion Principle are called:', ARRAY['Fermions', 'Bosons', 'Photons', 'Phonons'], 'Fermions', 'Fermions (electrons, quarks, protons) obey Fermi–Dirac statistics and cannot share an identical quantum state.', 5, 'phys_modern_quantum')
ON CONFLICT (prompt) DO UPDATE SET
    category = EXCLUDED.category,
    choices = EXCLUDED.choices,
    answer = EXCLUDED.answer,
    explanation = EXCLUDED.explanation,
    difficulty = EXCLUDED.difficulty,
    question_type = EXCLUDED.question_type;

-- 5. Remove 'chemistry' and 'physics' from OpenTDB auto-curation allowlist
CREATE OR REPLACE FUNCTION public.upsert_curated_otdb_questions(
  p_category TEXT,
  p_questions JSONB,
  p_ttl_days INT DEFAULT 30
)
RETURNS JSONB AS $$
DECLARE
  v_allowed TEXT[] := ARRAY[
    'computers', 'sports', 'geography', 'history', 'general_knowledge',
    'television', 'video_games', 'movies', 'music', 'animals', 'biology'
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

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
