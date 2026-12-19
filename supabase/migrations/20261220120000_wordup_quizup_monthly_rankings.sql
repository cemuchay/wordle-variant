-- 20261220120000_wordup_quizup_monthly_rankings.sql
-- Replaces WordUp's inflated ELO ranking system with an authentic QuizUp-style
-- Topic XP, Topic Level, Thematic Title, and auto-resetting Monthly Ranking system
-- anchored to West Africa Time (Africa/Lagos, WAT = UTC+1).
--
-- Key features:
--   1. Deterministic wordup_level_from_xp(xp) matching TypeScript quizupRanking.ts 1:1
--   2. Partitioned wordup_monthly_rankings (period_month 'YYYY-MM' in WAT) — clears automatically every 1st at 00:00 WAT
--   3. Idempotent wordup_match_reward_claims ledger preventing duplicate XP/stat writes
--   4. Atomic record_wordup_match_result(...) RPC computing QuizUp XP + fixed symmetric hidden MMR (600..2000)
--   5. Unified get_wordup_leaderboard(...) & get_wordup_user_topic_progress(...) RPCs
--   6. Fair synthetic bot rules (Option B): bots stay on leaderboards with 0 seeded monthly XP and capped all-time XP
--   7. Historical backfill from completed wordup_matches & wordup_async_matches + corrupted MMR repair

-- ---------------------------------------------------------------------------
-- 1. Deterministic Level Function (matches src/wordup/shared/quizupRanking.ts)
--    Level L -> L+1 requires LEAST(1500, 100 * L) XP.
--    Lv 1 = 0, Lv 2 = 100, Lv 5 = 1,000, Lv 10 = 4,500, Lv 15 = 10,500, +1,500/lv thereafter.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.wordup_level_from_xp(p_xp INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
   v_xp INTEGER := GREATEST(0, COALESCE(p_xp, 0));
   v_level INTEGER;
   v_next_threshold INTEGER;
   v_cur_threshold INTEGER;
BEGIN
   IF v_xp = 0 THEN
      RETURN 1;
   END IF;

   IF v_xp >= 10500 THEN
      RETURN 15 + ((v_xp - 10500) / 1500);
   END IF;

   v_level := FLOOR((1.0 + SQRT(1.0 + 0.08 * v_xp::DOUBLE PRECISION)) / 2.0)::INTEGER;
   IF v_level < 1 THEN
      v_level := 1;
   END IF;

   LOOP
      v_next_threshold := CASE
         WHEN (v_level + 1) <= 15 THEN 50 * v_level * (v_level + 1)
         ELSE 10500 + ((v_level + 1) - 15) * 1500
      END;
      EXIT WHEN v_next_threshold > v_xp;
      v_level := v_level + 1;
   END LOOP;

   LOOP
      EXIT WHEN v_level <= 1;
      v_cur_threshold := CASE
         WHEN v_level <= 15 THEN 50 * (v_level - 1) * v_level
         ELSE 10500 + (v_level - 15) * 1500
      END;
      EXIT WHEN v_cur_threshold <= v_xp;
      v_level := v_level - 1;
   END LOOP;

   RETURN v_level;
END;
$$;

GRANT EXECUTE ON FUNCTION public.wordup_level_from_xp(INTEGER) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. WAT (Africa/Lagos) Month Helpers
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.wordup_current_month_wat()
RETURNS VARCHAR(7)
LANGUAGE sql
STABLE
AS $$
   SELECT to_char(NOW() AT TIME ZONE 'Africa/Lagos', 'YYYY-MM')::VARCHAR(7);
$$;

CREATE OR REPLACE FUNCTION public.wordup_month_reset_at_wat(p_period_month VARCHAR DEFAULT NULL)
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
   v_month_start TIMESTAMP;
BEGIN
   IF p_period_month IS NOT NULL AND p_period_month ~ '^\d{4}-\d{2}$' THEN
      v_month_start := to_date(p_period_month || '-01', 'YYYY-MM-DD')::TIMESTAMP;
   ELSE
      v_month_start := date_trunc('month', NOW() AT TIME ZONE 'Africa/Lagos');
   END IF;
   RETURN (v_month_start + INTERVAL '1 month') AT TIME ZONE 'Africa/Lagos';
END;
$$;

GRANT EXECUTE ON FUNCTION public.wordup_current_month_wat() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wordup_month_reset_at_wat(VARCHAR) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Schema Upgrades: Level Columns, Monthly Rankings Table, Idempotency Ledger
-- ---------------------------------------------------------------------------
ALTER TABLE public.wordup_category_profiles
   ADD COLUMN IF NOT EXISTS level INTEGER NOT NULL DEFAULT 1;

ALTER TABLE public.wordup_profiles
   ADD COLUMN IF NOT EXISTS total_level INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS public.wordup_monthly_rankings (
   period_month VARCHAR(7) NOT NULL,
   user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
   category VARCHAR(50) NOT NULL,
   monthly_xp INTEGER NOT NULL DEFAULT 0,
   games_played INTEGER NOT NULL DEFAULT 0,
   games_won INTEGER NOT NULL DEFAULT 0,
   games_lost INTEGER NOT NULL DEFAULT 0,
   games_tied INTEGER NOT NULL DEFAULT 0,
   best_score INTEGER NOT NULL DEFAULT 0,
   updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   PRIMARY KEY (period_month, user_id, category)
);

CREATE INDEX IF NOT EXISTS idx_wordup_monthly_topic_rank
   ON public.wordup_monthly_rankings (period_month, category, monthly_xp DESC, games_won DESC, updated_at ASC);

CREATE INDEX IF NOT EXISTS idx_wordup_monthly_user
   ON public.wordup_monthly_rankings (period_month, user_id);

CREATE INDEX IF NOT EXISTS idx_wordup_cat_profiles_xp
   ON public.wordup_category_profiles (category, xp DESC, games_won DESC);

CREATE INDEX IF NOT EXISTS idx_wordup_profiles_xp
   ON public.wordup_profiles (xp DESC, total_level DESC);

ALTER TABLE public.wordup_monthly_rankings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Monthly rankings viewable by everyone" ON public.wordup_monthly_rankings;
CREATE POLICY "Monthly rankings viewable by everyone"
   ON public.wordup_monthly_rankings FOR SELECT
   TO anon, authenticated
   USING (true);

CREATE TABLE IF NOT EXISTS public.wordup_match_reward_claims (
   match_id UUID NOT NULL,
   user_id UUID NOT NULL,
   source VARCHAR(16) NOT NULL DEFAULT 'live',
   category VARCHAR(50) NOT NULL,
   xp_awarded INTEGER NOT NULL DEFAULT 0,
   period_month VARCHAR(7) NOT NULL,
   claimed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
   PRIMARY KEY (match_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_wordup_reward_claims_user
   ON public.wordup_match_reward_claims (user_id, claimed_at DESC);

ALTER TABLE public.wordup_match_reward_claims ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own reward claims" ON public.wordup_match_reward_claims;
CREATE POLICY "Users can view their own reward claims"
   ON public.wordup_match_reward_claims FOR SELECT
   TO authenticated
   USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 4. Atomic Match Reward RPC: public.record_wordup_match_result
--    Computes QuizUp XP (Match Score + Finish + Outcome + Perfect + Streak)
--    and fixed symmetric hidden MMR (600..2000), updates monthly + all-time
--    topic + overall profiles atomically, and enforces match_id idempotency.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_wordup_match_result(
   p_match_id UUID,
   p_user_id UUID,
   p_category VARCHAR,
   p_source VARCHAR DEFAULT 'live',
   p_sub_games JSONB DEFAULT '[]'::jsonb,
   p_opp_rating INTEGER DEFAULT 1000,
   p_is_bot_update BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
   v_category VARCHAR(50) := COALESCE(NULLIF(TRIM(p_category), ''), 'mixed');
   v_period_month VARCHAR(7) := public.wordup_current_month_wat();
   v_has_profile BOOLEAN := FALSE;
   v_is_bot_row BOOLEAN := FALSE;

   v_old_topic_xp INTEGER := 0;
   v_old_topic_level INTEGER := 1;
   v_old_topic_mmr INTEGER := 1000;
   v_topic_streak INTEGER := 0;
   v_topic_max_streak INTEGER := 0;

   v_old_global_xp INTEGER := 0;
   v_old_global_mmr INTEGER := 1000;
   v_global_streak INTEGER := 0;
   v_global_max_streak INTEGER := 0;

   v_opp_mmr INTEGER := GREATEST(600, LEAST(2000, COALESCE(p_opp_rating, 1000)));

   v_elem JSONB;
   v_my_score INTEGER;
   v_opp_score INTEGER;
   v_correct INTEGER;
   v_rounds INTEGER;
   v_best_score INTEGER := 0;

   v_match_score_xp INTEGER := 0;
   v_finish_bonus_xp INTEGER := 0;
   v_outcome_bonus_xp INTEGER := 0;
   v_perfect_bonus_xp INTEGER := 0;
   v_streak_bonus_xp INTEGER := 0;
   v_total_xp INTEGER := 0;

   v_played_inc INTEGER := 0;
   v_won_inc INTEGER := 0;
   v_lost_inc INTEGER := 0;
   v_tied_inc INTEGER := 0;

   v_expected DOUBLE PRECISION;
   v_actual DOUBLE PRECISION;
   v_mmr_delta INTEGER;
   v_cur_topic_mmr INTEGER;
   v_cur_global_mmr INTEGER;

   v_new_topic_xp INTEGER;
   v_new_topic_level INTEGER;
   v_new_global_xp INTEGER;
   v_new_total_level INTEGER;
   v_new_monthly_xp INTEGER := 0;
   v_monthly_rank INTEGER := NULL;
   v_all_time_rank INTEGER := NULL;
   v_topic_rank_name VARCHAR(50);
   v_global_rank_name VARCHAR(50);

   v_existing_claim RECORD;
BEGIN
   IF p_user_id IS NULL THEN
      RETURN jsonb_build_object('already_claimed', FALSE, 'skipped', TRUE);
   END IF;

   -- Auth guard
   IF COALESCE(p_is_bot_update, FALSE) THEN
      SELECT COALESCE(is_bot, FALSE) INTO v_is_bot_row
      FROM public.wordup_profiles
      WHERE id = p_user_id;
      IF NOT COALESCE(v_is_bot_row, FALSE) THEN
         RAISE EXCEPTION 'Target profile is not a synthetic bot';
      END IF;
   ELSE
      IF auth.uid() IS NOT NULL AND auth.uid() != p_user_id THEN
         RAISE EXCEPTION 'Unauthorized: cannot record results for another user';
      END IF;
   END IF;

   -- Ensure user exists in public.profiles (guests without profiles row return preview only)
   SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id = p_user_id) INTO v_has_profile;

   -- Serialize concurrent reward claims for the same (match_id, user_id)
   IF p_match_id IS NOT NULL THEN
      PERFORM pg_advisory_xact_lock(hashtext(p_match_id::TEXT || ':' || p_user_id::TEXT));

      SELECT * INTO v_existing_claim
      FROM public.wordup_match_reward_claims
      WHERE match_id = p_match_id AND user_id = p_user_id;

      IF v_existing_claim.match_id IS NOT NULL THEN
         SELECT COALESCE(xp, 0), COALESCE(level, 1), COALESCE(current_win_streak, 0), COALESCE(rating, 1000)
         INTO v_new_topic_xp, v_new_topic_level, v_topic_streak, v_cur_topic_mmr
         FROM public.wordup_category_profiles
         WHERE user_id = p_user_id AND category = v_category;

         SELECT COALESCE(monthly_xp, 0) INTO v_new_monthly_xp
         FROM public.wordup_monthly_rankings
         WHERE period_month = v_period_month AND user_id = p_user_id AND category = v_category;

         SELECT COUNT(*)::INTEGER + 1 INTO v_monthly_rank
         FROM public.wordup_monthly_rankings
         WHERE period_month = v_period_month
           AND category = v_category
           AND monthly_xp > COALESCE(v_new_monthly_xp, 0);

         SELECT COUNT(*)::INTEGER + 1 INTO v_all_time_rank
         FROM public.wordup_category_profiles
         WHERE category = v_category
           AND games_played > 0
           AND xp > COALESCE(v_new_topic_xp, 0);

         RETURN jsonb_build_object(
            'already_claimed', TRUE,
            'category', v_category,
            'period_month', v_period_month,
            'total_xp_earned', v_existing_claim.xp_awarded,
            'match_score_xp', 0,
            'finish_bonus_xp', 0,
            'outcome_bonus_xp', 0,
            'perfect_bonus_xp', 0,
            'streak_bonus_xp', 0,
            'old_topic_xp', COALESCE(v_new_topic_xp, 0),
            'new_topic_xp', COALESCE(v_new_topic_xp, 0),
            'old_level', COALESCE(v_new_topic_level, 1),
            'new_level', COALESCE(v_new_topic_level, 1),
            'leveled_up', FALSE,
            'monthly_xp', COALESCE(v_new_monthly_xp, 0),
            'monthly_rank', CASE WHEN COALESCE(v_new_monthly_xp, 0) > 0 THEN v_monthly_rank ELSE NULL END,
            'all_time_rank', v_all_time_rank,
            'new_topic_streak', COALESCE(v_topic_streak, 0),
            'new_hidden_mmr', COALESCE(v_cur_topic_mmr, 1000)
         );
      END IF;
   END IF;

   -- Load current user profiles if registered in public.profiles
   IF v_has_profile THEN
      INSERT INTO public.wordup_profiles (id, rating, xp, total_level, rank_name)
      VALUES (p_user_id, 1000, 0, 1, 'Bronze')
      ON CONFLICT (id) DO NOTHING;

      SELECT
         COALESCE(xp, 0),
         GREATEST(600, LEAST(2000, COALESCE(rating, 1000))),
         COALESCE(current_win_streak, 0),
         COALESCE(max_win_streak, 0)
      INTO v_old_global_xp, v_old_global_mmr, v_global_streak, v_global_max_streak
      FROM public.wordup_profiles
      WHERE id = p_user_id;

      SELECT
         COALESCE(xp, 0),
         GREATEST(1, COALESCE(level, public.wordup_level_from_xp(COALESCE(xp, 0)))),
         GREATEST(600, LEAST(2000, COALESCE(rating, 1000))),
         COALESCE(current_win_streak, 0),
         COALESCE(max_win_streak, 0)
      INTO v_old_topic_xp, v_old_topic_level, v_old_topic_mmr, v_topic_streak, v_topic_max_streak
      FROM public.wordup_category_profiles
      WHERE user_id = p_user_id AND category = v_category;

      IF NOT FOUND THEN
         v_old_topic_xp := 0;
         v_old_topic_level := 1;
         v_old_topic_mmr := 1000;
         v_topic_streak := 0;
         v_topic_max_streak := 0;
      END IF;
   END IF;

   v_cur_topic_mmr := v_old_topic_mmr;
   v_cur_global_mmr := v_old_global_mmr;

   -- Ensure at least 1 sub-game
   IF p_sub_games IS NULL OR jsonb_typeof(p_sub_games) != 'array' OR jsonb_array_length(p_sub_games) = 0 THEN
      p_sub_games := jsonb_build_array(jsonb_build_object('myScore', 0, 'oppScore', 0, 'correctCount', 0, 'totalRounds', 7));
   END IF;

   FOR v_elem IN SELECT value FROM jsonb_array_elements(p_sub_games)
   LOOP
      v_my_score := GREATEST(0, COALESCE((v_elem->>'myScore')::INTEGER, 0));
      v_opp_score := GREATEST(0, COALESCE((v_elem->>'oppScore')::INTEGER, 0));
      v_rounds := GREATEST(1, COALESCE((v_elem->>'totalRounds')::INTEGER, 7));
      v_correct := GREATEST(0, LEAST(v_rounds, COALESCE((v_elem->>'correctCount')::INTEGER, 0)));

      v_played_inc := v_played_inc + 1;
      IF v_my_score > v_best_score THEN
         v_best_score := v_my_score;
      END IF;

      -- 1) QuizUp XP Components
      v_match_score_xp := v_match_score_xp + LEAST(200, v_my_score);
      v_finish_bonus_xp := v_finish_bonus_xp + 40;

      IF v_my_score > v_opp_score THEN
         v_won_inc := v_won_inc + 1;
         v_outcome_bonus_xp := v_outcome_bonus_xp + 100;
         v_topic_streak := v_topic_streak + 1;
         v_topic_max_streak := GREATEST(v_topic_max_streak, v_topic_streak);
         v_global_streak := v_global_streak + 1;
         v_global_max_streak := GREATEST(v_global_max_streak, v_global_streak);
         IF v_topic_streak >= 2 THEN
            v_streak_bonus_xp := v_streak_bonus_xp + (LEAST(5, v_topic_streak - 1) * 10);
         END IF;
         v_actual := 1.0;
      ELSIF v_my_score = v_opp_score THEN
         v_tied_inc := v_tied_inc + 1;
         v_outcome_bonus_xp := v_outcome_bonus_xp + 50;
         v_actual := 0.5;
      ELSE
         v_lost_inc := v_lost_inc + 1;
         v_topic_streak := 0;
         v_global_streak := 0;
         v_actual := 0.0;
      END IF;

      IF v_rounds >= 7 AND v_correct >= v_rounds THEN
         v_perfect_bonus_xp := v_perfect_bonus_xp + 40;
      END IF;

      -- 2) Fixed Symmetric Hidden MMR (Topic)
      v_expected := 1.0 / (1.0 + POWER(10.0, (v_opp_mmr - v_cur_topic_mmr)::DOUBLE PRECISION / 400.0));
      v_mmr_delta := ROUND(32.0 * (v_actual - v_expected))::INTEGER;
      IF v_actual = 1.0 AND v_mmr_delta < 2 THEN
         v_mmr_delta := 2;
      ELSIF v_actual = 0.0 AND v_mmr_delta > -2 THEN
         v_mmr_delta := -2;
      END IF;
      v_cur_topic_mmr := GREATEST(600, LEAST(2000, v_cur_topic_mmr + v_mmr_delta));

      -- 3) Fixed Symmetric Hidden MMR (Global)
      v_expected := 1.0 / (1.0 + POWER(10.0, (v_opp_mmr - v_cur_global_mmr)::DOUBLE PRECISION / 400.0));
      v_mmr_delta := ROUND(32.0 * (v_actual - v_expected))::INTEGER;
      IF v_actual = 1.0 AND v_mmr_delta < 2 THEN
         v_mmr_delta := 2;
      ELSIF v_actual = 0.0 AND v_mmr_delta > -2 THEN
         v_mmr_delta := -2;
      END IF;
      v_cur_global_mmr := GREATEST(600, LEAST(2000, v_cur_global_mmr + v_mmr_delta));
   END LOOP;

   v_total_xp := v_match_score_xp + v_finish_bonus_xp + v_outcome_bonus_xp + v_perfect_bonus_xp + v_streak_bonus_xp;
   v_new_topic_xp := v_old_topic_xp + v_total_xp;
   v_new_topic_level := public.wordup_level_from_xp(v_new_topic_xp);
   v_new_global_xp := v_old_global_xp + v_total_xp;

   IF v_has_profile THEN
      v_topic_rank_name := CASE
         WHEN v_new_topic_level >= 50 THEN 'Master'
         WHEN v_new_topic_level >= 25 THEN 'Diamond'
         WHEN v_new_topic_level >= 15 THEN 'Gold'
         WHEN v_new_topic_level >= 5 THEN 'Silver'
         ELSE 'Bronze'
      END;

      -- Upsert All-Time Category Profile
      INSERT INTO public.wordup_category_profiles (
         user_id, category, rating, xp, level,
         games_played, games_won, games_lost, games_tied,
         current_win_streak, max_win_streak, rank_name, updated_at
      )
      VALUES (
         p_user_id, v_category, v_cur_topic_mmr, v_new_topic_xp, v_new_topic_level,
         v_played_inc, v_won_inc, v_lost_inc, v_tied_inc,
         v_topic_streak, v_topic_max_streak, v_topic_rank_name, NOW()
      )
      ON CONFLICT (user_id, category) DO UPDATE SET
         rating = v_cur_topic_mmr,
         xp = public.wordup_category_profiles.xp + v_total_xp,
         level = public.wordup_level_from_xp(public.wordup_category_profiles.xp + v_total_xp),
         games_played = public.wordup_category_profiles.games_played + v_played_inc,
         games_won = public.wordup_category_profiles.games_won + v_won_inc,
         games_lost = public.wordup_category_profiles.games_lost + v_lost_inc,
         games_tied = public.wordup_category_profiles.games_tied + v_tied_inc,
         current_win_streak = v_topic_streak,
         max_win_streak = GREATEST(public.wordup_category_profiles.max_win_streak, v_topic_max_streak),
         rank_name = v_topic_rank_name,
         updated_at = NOW();

      -- Upsert Monthly Ranking Row (WAT calendar month)
      INSERT INTO public.wordup_monthly_rankings (
         period_month, user_id, category, monthly_xp,
         games_played, games_won, games_lost, games_tied, best_score, updated_at
      )
      VALUES (
         v_period_month, p_user_id, v_category, v_total_xp,
         v_played_inc, v_won_inc, v_lost_inc, v_tied_inc, v_best_score, NOW()
      )
      ON CONFLICT (period_month, user_id, category) DO UPDATE SET
         monthly_xp = public.wordup_monthly_rankings.monthly_xp + v_total_xp,
         games_played = public.wordup_monthly_rankings.games_played + v_played_inc,
         games_won = public.wordup_monthly_rankings.games_won + v_won_inc,
         games_lost = public.wordup_monthly_rankings.games_lost + v_lost_inc,
         games_tied = public.wordup_monthly_rankings.games_tied + v_tied_inc,
         best_score = GREATEST(public.wordup_monthly_rankings.best_score, v_best_score),
         updated_at = NOW()
      RETURNING monthly_xp INTO v_new_monthly_xp;

      -- Update Overall Profile (total_level = sum of topic levels)
      SELECT GREATEST(1, COALESCE(SUM(level), 1))::INTEGER INTO v_new_total_level
      FROM public.wordup_category_profiles
      WHERE user_id = p_user_id;

      v_global_rank_name := CASE
         WHEN v_new_total_level >= 50 THEN 'Master'
         WHEN v_new_total_level >= 25 THEN 'Diamond'
         WHEN v_new_total_level >= 15 THEN 'Gold'
         WHEN v_new_total_level >= 5 THEN 'Silver'
         ELSE 'Bronze'
      END;

      UPDATE public.wordup_profiles
      SET
         rating = v_cur_global_mmr,
         xp = xp + v_total_xp,
         total_level = v_new_total_level,
         games_played = games_played + v_played_inc,
         games_won = games_won + v_won_inc,
         games_lost = games_lost + v_lost_inc,
         games_tied = games_tied + v_tied_inc,
         current_win_streak = v_global_streak,
         max_win_streak = GREATEST(max_win_streak, v_global_max_streak),
         rank_name = v_global_rank_name,
         updated_at = NOW()
      WHERE id = p_user_id;

      IF COALESCE(p_is_bot_update, FALSE) THEN
         UPDATE public.profiles
         SET last_seen_at = NOW(), updated_at = NOW()
         WHERE id = p_user_id AND is_bot = TRUE;
      END IF;

      -- Record idempotency claim
      IF p_match_id IS NOT NULL THEN
         INSERT INTO public.wordup_match_reward_claims (
            match_id, user_id, source, category, xp_awarded, period_month
         )
         VALUES (
            p_match_id, p_user_id, COALESCE(p_source, 'live'), v_category, v_total_xp, v_period_month
         )
         ON CONFLICT (match_id, user_id) DO NOTHING;
      END IF;

      -- Compute live ranks
      SELECT COUNT(*)::INTEGER + 1 INTO v_monthly_rank
      FROM public.wordup_monthly_rankings
      WHERE period_month = v_period_month
        AND category = v_category
        AND monthly_xp > v_new_monthly_xp;

      SELECT COUNT(*)::INTEGER + 1 INTO v_all_time_rank
      FROM public.wordup_category_profiles
      WHERE category = v_category
        AND games_played > 0
        AND xp > v_new_topic_xp;
   END IF;

   RETURN jsonb_build_object(
      'already_claimed', FALSE,
      'category', v_category,
      'period_month', v_period_month,
      'total_xp_earned', v_total_xp,
      'match_score_xp', v_match_score_xp,
      'finish_bonus_xp', v_finish_bonus_xp,
      'outcome_bonus_xp', v_outcome_bonus_xp,
      'perfect_bonus_xp', v_perfect_bonus_xp,
      'streak_bonus_xp', v_streak_bonus_xp,
      'old_topic_xp', v_old_topic_xp,
      'new_topic_xp', v_new_topic_xp,
      'old_level', v_old_topic_level,
      'new_level', v_new_topic_level,
      'leveled_up', v_new_topic_level > v_old_topic_level,
      'monthly_xp', v_new_monthly_xp,
      'monthly_rank', v_monthly_rank,
      'all_time_rank', v_all_time_rank,
      'new_topic_streak', v_topic_streak,
      'new_hidden_mmr', v_cur_topic_mmr
   );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_wordup_match_result(UUID, UUID, VARCHAR, VARCHAR, JSONB, INTEGER, BOOLEAN) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Unified QuizUp Leaderboard RPC: public.get_wordup_leaderboard
--    Supports per-topic (including 'mixed' as Words!) and 'overall',
--    'monthly' (WAT YYYY-MM) and 'all_time', optional country filter,
--    pinned user standing with xp_to_next_rank, and Last Month's #1 Champion.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_wordup_leaderboard(
   p_category VARCHAR DEFAULT 'overall',
   p_timeframe VARCHAR DEFAULT 'monthly',
   p_period_month VARCHAR DEFAULT NULL,
   p_country_code VARCHAR DEFAULT NULL,
   p_user_id UUID DEFAULT NULL,
   p_limit INTEGER DEFAULT 50
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
   v_category VARCHAR(50) := COALESCE(NULLIF(TRIM(p_category), ''), 'overall');
   v_timeframe VARCHAR(16) := CASE WHEN LOWER(COALESCE(p_timeframe, 'monthly')) = 'all_time' THEN 'all_time' ELSE 'monthly' END;
   v_period_month VARCHAR(7) := CASE
      WHEN p_period_month IS NOT NULL AND p_period_month ~ '^\d{4}-\d{2}$' THEN p_period_month
      ELSE public.wordup_current_month_wat()
   END;
   v_prev_month VARCHAR(7) := to_char(
      (to_date(v_period_month || '-01', 'YYYY-MM-DD') - INTERVAL '1 month'),
      'YYYY-MM'
   );
   v_resets_at TIMESTAMPTZ := public.wordup_month_reset_at_wat(v_period_month);
   v_country VARCHAR(8) := NULLIF(UPPER(TRIM(COALESCE(p_country_code, ''))), '');
   v_limit INTEGER := GREATEST(1, LEAST(100, COALESCE(p_limit, 50)));

   v_entries JSONB := '[]'::jsonb;
   v_my_entry JSONB := NULL;
   v_total_players INTEGER := 0;
   v_champion JSONB := NULL;
BEGIN
   IF v_category = 'overall' THEN
      IF v_timeframe = 'monthly' THEN
         WITH monthly_agg AS (
            SELECT
               mr.user_id,
               SUM(mr.monthly_xp)::INTEGER AS xp,
               SUM(mr.games_played)::INTEGER AS games_played,
               SUM(mr.games_won)::INTEGER AS games_won,
               SUM(mr.games_lost)::INTEGER AS games_lost,
               SUM(mr.games_tied)::INTEGER AS games_tied,
               MAX(mr.updated_at) AS updated_at
            FROM public.wordup_monthly_rankings mr
            WHERE mr.period_month = v_period_month
              AND mr.monthly_xp > 0
            GROUP BY mr.user_id
         ),
         top_topics AS (
            SELECT DISTINCT ON (cp.user_id)
               cp.user_id,
               cp.category AS top_topic,
               GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(cp.xp))) AS top_topic_level
            FROM public.wordup_category_profiles cp
            WHERE cp.games_played > 0
            ORDER BY cp.user_id, cp.xp DESC, cp.games_won DESC
         ),
         ranked AS (
            SELECT
               ROW_NUMBER() OVER (ORDER BY ma.xp DESC, ma.games_won DESC, ma.updated_at ASC)::INTEGER AS rank_position,
               ma.user_id,
               COALESCE(pr.username, 'Player') AS username,
               pr.avatar_url,
               pr.country_code,
               COALESCE(pr.is_bot, FALSE) AS is_bot,
               ma.xp,
               COALESCE(wp.xp, ma.xp) AS all_time_xp,
               GREATEST(1, COALESCE(wp.total_level, 1)) AS level,
               ma.games_played,
               ma.games_won,
               ma.games_lost,
               ma.games_tied,
               tt.top_topic,
               tt.top_topic_level,
               LAG(ma.xp) OVER (ORDER BY ma.xp DESC, ma.games_won DESC, ma.updated_at ASC) AS prev_xp
            FROM monthly_agg ma
            JOIN public.profiles pr ON pr.id = ma.user_id
            LEFT JOIN public.wordup_profiles wp ON wp.id = ma.user_id
            LEFT JOIN top_topics tt ON tt.user_id = ma.user_id
            WHERE (v_country IS NULL OR UPPER(COALESCE(pr.country_code, '')) = v_country)
         )
         SELECT
            (SELECT COUNT(*)::INTEGER FROM ranked),
            COALESCE((
               SELECT jsonb_agg(jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied,
                  'top_topic', r.top_topic,
                  'top_topic_level', r.top_topic_level
               ) ORDER BY r.rank_position ASC)
               FROM (SELECT * FROM ranked ORDER BY rank_position ASC LIMIT v_limit) r
            ), '[]'::jsonb),
            (
               SELECT jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied,
                  'top_topic', r.top_topic,
                  'top_topic_level', r.top_topic_level,
                  'xp_to_next_rank', CASE WHEN r.prev_xp IS NOT NULL THEN GREATEST(1, r.prev_xp - r.xp + 1) ELSE NULL END
               )
               FROM ranked r
               WHERE p_user_id IS NOT NULL AND r.user_id = p_user_id
               LIMIT 1
            )
         INTO v_total_players, v_entries, v_my_entry;
      ELSE
         -- Overall All-Time
         WITH top_topics AS (
            SELECT DISTINCT ON (cp.user_id)
               cp.user_id,
               cp.category AS top_topic,
               GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(cp.xp))) AS top_topic_level
            FROM public.wordup_category_profiles cp
            WHERE cp.games_played > 0
            ORDER BY cp.user_id, cp.xp DESC, cp.games_won DESC
         ),
         ranked AS (
            SELECT
               ROW_NUMBER() OVER (ORDER BY wp.xp DESC, wp.total_level DESC, wp.games_won DESC, wp.updated_at ASC)::INTEGER AS rank_position,
               wp.id AS user_id,
               COALESCE(pr.username, 'Player') AS username,
               pr.avatar_url,
               pr.country_code,
               COALESCE(pr.is_bot, wp.is_bot, FALSE) AS is_bot,
               wp.xp,
               wp.xp AS all_time_xp,
               GREATEST(1, COALESCE(wp.total_level, 1)) AS level,
               wp.games_played,
               wp.games_won,
               wp.games_lost,
               wp.games_tied,
               tt.top_topic,
               tt.top_topic_level,
               LAG(wp.xp) OVER (ORDER BY wp.xp DESC, wp.total_level DESC, wp.games_won DESC, wp.updated_at ASC) AS prev_xp
            FROM public.wordup_profiles wp
            JOIN public.profiles pr ON pr.id = wp.id
            LEFT JOIN top_topics tt ON tt.user_id = wp.id
            WHERE wp.games_played > 0
              AND wp.xp > 0
              AND (v_country IS NULL OR UPPER(COALESCE(pr.country_code, '')) = v_country)
         )
         SELECT
            (SELECT COUNT(*)::INTEGER FROM ranked),
            COALESCE((
               SELECT jsonb_agg(jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied,
                  'top_topic', r.top_topic,
                  'top_topic_level', r.top_topic_level
               ) ORDER BY r.rank_position ASC)
               FROM (SELECT * FROM ranked ORDER BY rank_position ASC LIMIT v_limit) r
            ), '[]'::jsonb),
            (
               SELECT jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied,
                  'top_topic', r.top_topic,
                  'top_topic_level', r.top_topic_level,
                  'xp_to_next_rank', CASE WHEN r.prev_xp IS NOT NULL THEN GREATEST(1, r.prev_xp - r.xp + 1) ELSE NULL END
               )
               FROM ranked r
               WHERE p_user_id IS NOT NULL AND r.user_id = p_user_id
               LIMIT 1
            )
         INTO v_total_players, v_entries, v_my_entry;
      END IF;

      -- Last month's overall champion
      SELECT jsonb_build_object(
         'period_month', v_prev_month,
         'user_id', c.user_id,
         'username', c.username,
         'avatar_url', c.avatar_url,
         'country_code', c.country_code,
         'monthly_xp', c.monthly_xp,
         'level', c.level,
         'games_won', c.games_won
      ) INTO v_champion
      FROM (
         SELECT
            mr.user_id,
            COALESCE(pr.username, 'Player') AS username,
            pr.avatar_url,
            pr.country_code,
            SUM(mr.monthly_xp)::INTEGER AS monthly_xp,
            GREATEST(1, COALESCE(wp.total_level, 1)) AS level,
            SUM(mr.games_won)::INTEGER AS games_won
         FROM public.wordup_monthly_rankings mr
         JOIN public.profiles pr ON pr.id = mr.user_id
         LEFT JOIN public.wordup_profiles wp ON wp.id = mr.user_id
         WHERE mr.period_month = v_prev_month
           AND mr.monthly_xp > 0
           AND (v_country IS NULL OR UPPER(COALESCE(pr.country_code, '')) = v_country)
         GROUP BY mr.user_id, pr.username, pr.avatar_url, pr.country_code, wp.total_level
         ORDER BY SUM(mr.monthly_xp) DESC, SUM(mr.games_won) DESC
         LIMIT 1
      ) c;
   ELSE
      -- Specific Topic Leaderboard (including 'mixed' as Words)
      IF v_timeframe = 'monthly' THEN
         WITH ranked AS (
            SELECT
               ROW_NUMBER() OVER (ORDER BY mr.monthly_xp DESC, mr.games_won DESC, mr.updated_at ASC)::INTEGER AS rank_position,
               mr.user_id,
               COALESCE(pr.username, 'Player') AS username,
               pr.avatar_url,
               pr.country_code,
               COALESCE(pr.is_bot, FALSE) AS is_bot,
               mr.monthly_xp AS xp,
               COALESCE(cp.xp, mr.monthly_xp) AS all_time_xp,
               GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(COALESCE(cp.xp, mr.monthly_xp)))) AS level,
               mr.games_played,
               mr.games_won,
               mr.games_lost,
               mr.games_tied,
               LAG(mr.monthly_xp) OVER (ORDER BY mr.monthly_xp DESC, mr.games_won DESC, mr.updated_at ASC) AS prev_xp
            FROM public.wordup_monthly_rankings mr
            JOIN public.profiles pr ON pr.id = mr.user_id
            LEFT JOIN public.wordup_category_profiles cp
              ON cp.user_id = mr.user_id AND cp.category = mr.category
            WHERE mr.period_month = v_period_month
              AND mr.category = v_category
              AND mr.monthly_xp > 0
              AND (v_country IS NULL OR UPPER(COALESCE(pr.country_code, '')) = v_country)
         )
         SELECT
            (SELECT COUNT(*)::INTEGER FROM ranked),
            COALESCE((
               SELECT jsonb_agg(jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied
               ) ORDER BY r.rank_position ASC)
               FROM (SELECT * FROM ranked ORDER BY rank_position ASC LIMIT v_limit) r
            ), '[]'::jsonb),
            (
               SELECT jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied,
                  'xp_to_next_rank', CASE WHEN r.prev_xp IS NOT NULL THEN GREATEST(1, r.prev_xp - r.xp + 1) ELSE NULL END
               )
               FROM ranked r
               WHERE p_user_id IS NOT NULL AND r.user_id = p_user_id
               LIMIT 1
            )
         INTO v_total_players, v_entries, v_my_entry;
      ELSE
         -- Specific Topic All-Time
         WITH ranked AS (
            SELECT
               ROW_NUMBER() OVER (ORDER BY cp.xp DESC, cp.games_won DESC, cp.updated_at ASC)::INTEGER AS rank_position,
               cp.user_id,
               COALESCE(pr.username, 'Player') AS username,
               pr.avatar_url,
               pr.country_code,
               COALESCE(pr.is_bot, FALSE) AS is_bot,
               cp.xp,
               cp.xp AS all_time_xp,
               GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(cp.xp))) AS level,
               cp.games_played,
               cp.games_won,
               cp.games_lost,
               cp.games_tied,
               LAG(cp.xp) OVER (ORDER BY cp.xp DESC, cp.games_won DESC, cp.updated_at ASC) AS prev_xp
            FROM public.wordup_category_profiles cp
            JOIN public.profiles pr ON pr.id = cp.user_id
            WHERE cp.category = v_category
              AND cp.games_played > 0
              AND cp.xp > 0
              AND (v_country IS NULL OR UPPER(COALESCE(pr.country_code, '')) = v_country)
         )
         SELECT
            (SELECT COUNT(*)::INTEGER FROM ranked),
            COALESCE((
               SELECT jsonb_agg(jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied
               ) ORDER BY r.rank_position ASC)
               FROM (SELECT * FROM ranked ORDER BY rank_position ASC LIMIT v_limit) r
            ), '[]'::jsonb),
            (
               SELECT jsonb_build_object(
                  'rank_position', r.rank_position,
                  'user_id', r.user_id,
                  'username', r.username,
                  'avatar_url', r.avatar_url,
                  'country_code', r.country_code,
                  'is_bot', r.is_bot,
                  'xp', r.xp,
                  'all_time_xp', r.all_time_xp,
                  'level', r.level,
                  'games_played', r.games_played,
                  'games_won', r.games_won,
                  'games_lost', r.games_lost,
                  'games_tied', r.games_tied,
                  'xp_to_next_rank', CASE WHEN r.prev_xp IS NOT NULL THEN GREATEST(1, r.prev_xp - r.xp + 1) ELSE NULL END
               )
               FROM ranked r
               WHERE p_user_id IS NOT NULL AND r.user_id = p_user_id
               LIMIT 1
            )
         INTO v_total_players, v_entries, v_my_entry;
      END IF;

      -- Last month's topic champion
      SELECT jsonb_build_object(
         'period_month', v_prev_month,
         'user_id', mr.user_id,
         'username', COALESCE(pr.username, 'Player'),
         'avatar_url', pr.avatar_url,
         'country_code', pr.country_code,
         'monthly_xp', mr.monthly_xp,
         'level', GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(COALESCE(cp.xp, mr.monthly_xp)))),
         'games_won', mr.games_won
      ) INTO v_champion
      FROM public.wordup_monthly_rankings mr
      JOIN public.profiles pr ON pr.id = mr.user_id
      LEFT JOIN public.wordup_category_profiles cp
        ON cp.user_id = mr.user_id AND cp.category = mr.category
      WHERE mr.period_month = v_prev_month
        AND mr.category = v_category
        AND mr.monthly_xp > 0
        AND (v_country IS NULL OR UPPER(COALESCE(pr.country_code, '')) = v_country)
      ORDER BY mr.monthly_xp DESC, mr.games_won DESC, mr.updated_at ASC
      LIMIT 1;
   END IF;

   RETURN jsonb_build_object(
      'category', v_category,
      'timeframe', v_timeframe,
      'period_month', v_period_month,
      'previous_month', v_prev_month,
      'resets_at', v_resets_at,
      'total_players', COALESCE(v_total_players, 0),
      'entries', COALESCE(v_entries, '[]'::jsonb),
      'my_entry', v_my_entry,
      'last_month_champion', v_champion
   );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_wordup_leaderboard(VARCHAR, VARCHAR, VARCHAR, VARCHAR, UUID, INTEGER) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 6. User Per-Topic Progress Summary RPC (Home Topic Cards + Profile Card)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_wordup_user_topic_progress(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
   v_period_month VARCHAR(7) := public.wordup_current_month_wat();
   v_topics JSONB := '[]'::jsonb;
   v_total_monthly_xp INTEGER := 0;
BEGIN
   IF p_user_id IS NULL THEN
      RETURN jsonb_build_object('period_month', v_period_month, 'total_monthly_xp', 0, 'topics', '[]'::jsonb);
   END IF;

   WITH topic_ranks AS (
      SELECT
         mr.category,
         mr.user_id,
         mr.monthly_xp,
         ROW_NUMBER() OVER (
            PARTITION BY mr.category
            ORDER BY mr.monthly_xp DESC, mr.games_won DESC, mr.updated_at ASC
         )::INTEGER AS monthly_rank
      FROM public.wordup_monthly_rankings mr
      WHERE mr.period_month = v_period_month
        AND mr.monthly_xp > 0
   )
   SELECT
      COALESCE(SUM(COALESCE(tr.monthly_xp, 0)), 0)::INTEGER,
      COALESCE(jsonb_agg(jsonb_build_object(
         'category', cp.category,
         'xp', cp.xp,
         'level', GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(cp.xp))),
         'monthly_xp', COALESCE(tr.monthly_xp, 0),
         'monthly_rank', tr.monthly_rank,
         'games_played', cp.games_played,
         'games_won', cp.games_won,
         'games_lost', cp.games_lost,
         'games_tied', cp.games_tied,
         'current_win_streak', COALESCE(cp.current_win_streak, 0),
         'max_win_streak', COALESCE(cp.max_win_streak, 0),
         'rating', GREATEST(600, LEAST(2000, COALESCE(cp.rating, 1000)))
      ) ORDER BY cp.xp DESC), '[]'::jsonb)
   INTO v_total_monthly_xp, v_topics
   FROM public.wordup_category_profiles cp
   LEFT JOIN topic_ranks tr
     ON tr.user_id = cp.user_id AND tr.category = cp.category
   WHERE cp.user_id = p_user_id
     AND cp.games_played > 0;

   RETURN jsonb_build_object(
      'period_month', v_period_month,
      'total_monthly_xp', COALESCE(v_total_monthly_xp, 0),
      'topics', COALESCE(v_topics, '[]'::jsonb)
   );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_wordup_user_topic_progress(UUID) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. Update Legacy Unified View (XP + Level ordering, no inactivity decay)
-- ---------------------------------------------------------------------------
DROP VIEW IF EXISTS public.wordup_unified_leaderboard_view;
CREATE VIEW public.wordup_unified_leaderboard_view AS
SELECT
   p.id AS user_id,
   'global'::VARCHAR(50) AS category,
   pr.username,
   pr.avatar_url,
   p.games_played,
   p.games_won,
   p.games_lost,
   p.games_tied,
   p.xp,
   GREATEST(1, COALESCE(p.total_level, 1)) AS level,
   p.updated_at,
   GREATEST(600, LEAST(2000, p.rating)) AS rating,
   RANK() OVER (ORDER BY p.xp DESC, p.total_level DESC, p.games_won DESC) AS rank_position
FROM public.wordup_profiles p
LEFT JOIN public.profiles pr ON pr.id = p.id
WHERE p.games_played > 0

UNION ALL

SELECT
   cp.user_id,
   cp.category,
   pr.username,
   pr.avatar_url,
   cp.games_played,
   cp.games_won,
   cp.games_lost,
   cp.games_tied,
   cp.xp,
   GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(cp.xp))) AS level,
   cp.updated_at,
   GREATEST(600, LEAST(2000, cp.rating)) AS rating,
   RANK() OVER (PARTITION BY cp.category ORDER BY cp.xp DESC, cp.games_won DESC) AS rank_position
FROM public.wordup_category_profiles cp
LEFT JOIN public.profiles pr ON pr.id = cp.user_id
WHERE cp.games_played > 0;

GRANT SELECT ON public.wordup_unified_leaderboard_view TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 8. Update Synthetic Bot Spawn & Match Result RPCs (Option B: Fair Bots)
--    - Clamps hidden MMR strictly to 600..1950 (never clones inflated ratings)
--    - Caps seeded All-Time XP at 4,500 (<= Lv 10)
--    - Seeds 0 Monthly XP (bots only earn Monthly XP from actual matches played!)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.spawn_or_fetch_wordup_bot(
  p_target_rating INTEGER DEFAULT 1000,
  p_category VARCHAR DEFAULT 'mixed',
  p_region VARCHAR DEFAULT 'NG',
  p_force_spawn BOOLEAN DEFAULT FALSE,
  p_exclude_bot_id UUID DEFAULT NULL,
  p_spawn_payload JSONB DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_clamped_target INTEGER := GREATEST(600, LEAST(1950, COALESCE(p_target_rating, 1000)));
  v_category VARCHAR(50) := COALESCE(NULLIF(TRIM(p_category), ''), 'mixed');
  v_bot RECORD;
  v_new_id UUID;
  v_username TEXT;
  v_avatar_url TEXT;
  v_country_code VARCHAR(8);
  v_initial_rating INTEGER;
  v_initial_xp INTEGER;
  v_initial_level INTEGER;
  v_games_played INTEGER;
  v_games_won INTEGER;
  v_games_lost INTEGER;
  v_games_tied INTEGER;
  v_rank_name VARCHAR(50);
  v_personality JSONB;
BEGIN
  IF NOT COALESCE(p_force_spawn, FALSE) THEN
    SELECT
      wp.id,
      pr.username,
      pr.avatar_url,
      pr.country_code,
      GREATEST(600, LEAST(1950, wp.rating)) AS global_rating,
      wp.xp,
      GREATEST(1, COALESCE(cp.level, public.wordup_level_from_xp(COALESCE(cp.xp, wp.xp)))) AS effective_level,
      wp.games_played,
      wp.games_won,
      wp.games_lost,
      wp.games_tied,
      wp.rank_name,
      wp.bot_personality,
      GREATEST(600, LEAST(1950, COALESCE(cp.rating, wp.rating))) AS effective_rating,
      COALESCE(cp.rank_name, wp.rank_name) AS effective_rank_name
    INTO v_bot
    FROM public.wordup_profiles wp
    JOIN public.profiles pr ON pr.id = wp.id
    LEFT JOIN public.wordup_category_profiles cp
      ON cp.user_id = wp.id AND cp.category = v_category
    WHERE wp.is_bot = TRUE
      AND pr.is_bot = TRUE
      AND wp.id != '00000000-0000-0000-0000-000000000b0b'
      AND (p_exclude_bot_id IS NULL OR wp.id != p_exclude_bot_id)
      AND ABS(GREATEST(600, LEAST(1950, COALESCE(cp.rating, wp.rating))) - v_clamped_target) <= 300
      AND public.is_bot_active_now(wp.id, wp.bot_personality, pr.country_code) = TRUE
    ORDER BY
      (CASE WHEN pr.country_code = p_region THEN 0 ELSE 1 END) ASC,
      RANDOM()
    LIMIT 1;

    IF v_bot.id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'id', v_bot.id,
        'username', v_bot.username,
        'avatar_url', v_bot.avatar_url,
        'country_code', v_bot.country_code,
        'rating', v_bot.effective_rating,
        'global_rating', v_bot.global_rating,
        'xp', v_bot.xp,
        'level', v_bot.effective_level,
        'games_played', v_bot.games_played,
        'games_won', v_bot.games_won,
        'games_lost', v_bot.games_lost,
        'games_tied', v_bot.games_tied,
        'rank_name', v_bot.effective_rank_name,
        'is_bot', TRUE,
        'bot_personality', v_bot.bot_personality,
        'spawned_new', FALSE
      );
    END IF;
  END IF;

  IF p_spawn_payload IS NULL THEN
    RAISE EXCEPTION 'p_spawn_payload is required when spawning a new bot profile';
  END IF;

  v_new_id := COALESCE((p_spawn_payload->>'id')::UUID, gen_random_uuid());
  v_username := COALESCE(p_spawn_payload->>'username', 'Player_' || SUBSTRING(v_new_id::TEXT, 1, 5));
  v_avatar_url := p_spawn_payload->>'avatar_url';
  v_country_code := COALESCE(p_spawn_payload->>'country_code', p_region, 'NG');
  v_initial_rating := GREATEST(600, LEAST(1950, COALESCE((p_spawn_payload->>'rating')::INTEGER, v_clamped_target, 1000)));
  -- Cap seeded all-time XP at 4,500 (<= Level 10); monthly XP starts strictly at 0
  v_initial_xp := GREATEST(100, LEAST(4500, COALESCE((p_spawn_payload->>'xp')::INTEGER, 450)));
  v_initial_level := public.wordup_level_from_xp(v_initial_xp);
  v_games_played := GREATEST(1, LEAST(15, COALESCE((p_spawn_payload->>'games_played')::INTEGER, 3)));
  v_games_won := GREATEST(0, LEAST(v_games_played, COALESCE((p_spawn_payload->>'games_won')::INTEGER, 2)));
  v_games_lost := GREATEST(0, LEAST(v_games_played - v_games_won, COALESCE((p_spawn_payload->>'games_lost')::INTEGER, 1)));
  v_games_tied := GREATEST(0, v_games_played - v_games_won - v_games_lost);
  v_personality := COALESCE(p_spawn_payload->'bot_personality', '{}'::JSONB);

  v_rank_name := CASE
    WHEN v_initial_level >= 25 THEN 'Diamond'
    WHEN v_initial_level >= 15 THEN 'Gold'
    WHEN v_initial_level >= 5 THEN 'Silver'
    ELSE 'Bronze'
  END;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE LOWER(username) = LOWER(v_username)) THEN
    v_username := SUBSTRING(v_username, 1, 11) || '_' || SUBSTRING(REPLACE(v_new_id::TEXT, '-', ''), 1, 3);
  END IF;

  INSERT INTO public.profiles (id, username, avatar_url, is_bot, country_code, updated_at, last_seen_at)
  VALUES (v_new_id, v_username, v_avatar_url, TRUE, v_country_code, NOW(), NOW())
  ON CONFLICT (id) DO UPDATE SET
    username = EXCLUDED.username,
    avatar_url = EXCLUDED.avatar_url,
    is_bot = TRUE,
    country_code = EXCLUDED.country_code,
    last_seen_at = NOW();

  INSERT INTO public.wordup_profiles (
    id, rating, xp, total_level, games_played, games_won, games_lost, games_tied, rank_name, is_bot, bot_personality, updated_at
  )
  VALUES (
    v_new_id, v_initial_rating, v_initial_xp, v_initial_level, v_games_played, v_games_won, v_games_lost, v_games_tied, v_rank_name, TRUE, v_personality, NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    rating = EXCLUDED.rating,
    xp = EXCLUDED.xp,
    total_level = EXCLUDED.total_level,
    games_played = EXCLUDED.games_played,
    games_won = EXCLUDED.games_won,
    games_lost = EXCLUDED.games_lost,
    games_tied = EXCLUDED.games_tied,
    rank_name = EXCLUDED.rank_name,
    is_bot = TRUE,
    bot_personality = EXCLUDED.bot_personality,
    updated_at = NOW();

  INSERT INTO public.wordup_category_profiles (
    user_id, category, rating, xp, level, games_played, games_won, games_lost, games_tied, rank_name, updated_at
  )
  VALUES (
    v_new_id, v_category, v_initial_rating, v_initial_xp, v_initial_level, v_games_played, v_games_won, v_games_lost, v_games_tied, v_rank_name, NOW()
  )
  ON CONFLICT (user_id, category) DO UPDATE SET
    rating = EXCLUDED.rating,
    xp = EXCLUDED.xp,
    level = EXCLUDED.level,
    games_played = EXCLUDED.games_played,
    games_won = EXCLUDED.games_won,
    games_lost = EXCLUDED.games_lost,
    games_tied = EXCLUDED.games_tied,
    rank_name = EXCLUDED.rank_name,
    updated_at = NOW();

  -- NOTE: Deliberately NOT inserting into wordup_monthly_rankings so spawned bots start at 0 monthly XP.

  RETURN jsonb_build_object(
    'id', v_new_id,
    'username', v_username,
    'avatar_url', v_avatar_url,
    'country_code', v_country_code,
    'rating', v_initial_rating,
    'global_rating', v_initial_rating,
    'xp', v_initial_xp,
    'level', v_initial_level,
    'games_played', v_games_played,
    'games_won', v_games_won,
    'games_lost', v_games_lost,
    'games_tied', v_games_tied,
    'rank_name', v_rank_name,
    'is_bot', TRUE,
    'bot_personality', v_personality,
    'spawned_new', TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.spawn_or_fetch_wordup_bot(INTEGER, VARCHAR, VARCHAR, BOOLEAN, UUID, JSONB) TO anon, authenticated;

-- Keep legacy record_wordup_bot_match_result compatible while also updating monthly_rankings & bounded MMR
CREATE OR REPLACE FUNCTION public.record_wordup_bot_match_result(
  p_bot_id UUID,
  p_category VARCHAR,
  p_elo_gain INTEGER,
  p_xp_reward INTEGER,
  p_played_inc INTEGER DEFAULT 1,
  p_won_inc INTEGER DEFAULT 0,
  p_lost_inc INTEGER DEFAULT 0,
  p_tied_inc INTEGER DEFAULT 0
)
RETURNS VOID AS $$
DECLARE
  v_category VARCHAR(50) := COALESCE(NULLIF(TRIM(p_category), ''), 'mixed');
  v_period_month VARCHAR(7) := public.wordup_current_month_wat();
  v_xp_gain INTEGER := GREATEST(0, COALESCE(p_xp_reward, 0));
  v_cur_rating INTEGER;
  v_new_rating INTEGER;
  v_cat_rating INTEGER;
  v_new_cat_rating INTEGER;
  v_new_total_level INTEGER;
BEGIN
  IF p_bot_id IS NULL OR p_bot_id = '00000000-0000-0000-0000-000000000b0b' THEN
    RETURN;
  END IF;

  SELECT GREATEST(600, LEAST(2000, rating)) INTO v_cur_rating
  FROM public.wordup_profiles
  WHERE id = p_bot_id AND is_bot = TRUE;

  IF v_cur_rating IS NULL THEN
    RETURN;
  END IF;

  v_new_rating := GREATEST(600, LEAST(2000, v_cur_rating + COALESCE(p_elo_gain, 0)));

  SELECT GREATEST(600, LEAST(2000, rating)) INTO v_cat_rating
  FROM public.wordup_category_profiles
  WHERE user_id = p_bot_id AND category = v_category;

  v_new_cat_rating := GREATEST(600, LEAST(2000, COALESCE(v_cat_rating, v_cur_rating, 1000) + COALESCE(p_elo_gain, 0)));

  INSERT INTO public.wordup_category_profiles (
    user_id, category, rating, xp, level,
    games_played, games_won, games_lost, games_tied, rank_name, updated_at
  )
  VALUES (
    p_bot_id, v_category, v_new_cat_rating, v_xp_gain, public.wordup_level_from_xp(v_xp_gain),
    GREATEST(1, COALESCE(p_played_inc, 1)), GREATEST(0, COALESCE(p_won_inc, 0)),
    GREATEST(0, COALESCE(p_lost_inc, 0)), GREATEST(0, COALESCE(p_tied_inc, 0)), 'Bronze', NOW()
  )
  ON CONFLICT (user_id, category) DO UPDATE SET
    rating = v_new_cat_rating,
    xp = public.wordup_category_profiles.xp + v_xp_gain,
    level = public.wordup_level_from_xp(public.wordup_category_profiles.xp + v_xp_gain),
    games_played = public.wordup_category_profiles.games_played + GREATEST(1, COALESCE(p_played_inc, 1)),
    games_won = public.wordup_category_profiles.games_won + GREATEST(0, COALESCE(p_won_inc, 0)),
    games_lost = public.wordup_category_profiles.games_lost + GREATEST(0, COALESCE(p_lost_inc, 0)),
    games_tied = public.wordup_category_profiles.games_tied + GREATEST(0, COALESCE(p_tied_inc, 0)),
    updated_at = NOW();

  INSERT INTO public.wordup_monthly_rankings (
    period_month, user_id, category, monthly_xp,
    games_played, games_won, games_lost, games_tied, best_score, updated_at
  )
  VALUES (
    v_period_month, p_bot_id, v_category, v_xp_gain,
    GREATEST(1, COALESCE(p_played_inc, 1)), GREATEST(0, COALESCE(p_won_inc, 0)),
    GREATEST(0, COALESCE(p_lost_inc, 0)), GREATEST(0, COALESCE(p_tied_inc, 0)), 0, NOW()
  )
  ON CONFLICT (period_month, user_id, category) DO UPDATE SET
    monthly_xp = public.wordup_monthly_rankings.monthly_xp + v_xp_gain,
    games_played = public.wordup_monthly_rankings.games_played + GREATEST(1, COALESCE(p_played_inc, 1)),
    games_won = public.wordup_monthly_rankings.games_won + GREATEST(0, COALESCE(p_won_inc, 0)),
    games_lost = public.wordup_monthly_rankings.games_lost + GREATEST(0, COALESCE(p_lost_inc, 0)),
    games_tied = public.wordup_monthly_rankings.games_tied + GREATEST(0, COALESCE(p_tied_inc, 0)),
    updated_at = NOW();

  SELECT GREATEST(1, COALESCE(SUM(level), 1))::INTEGER INTO v_new_total_level
  FROM public.wordup_category_profiles
  WHERE user_id = p_bot_id;

  UPDATE public.wordup_profiles
  SET
    rating = v_new_rating,
    xp = xp + v_xp_gain,
    total_level = v_new_total_level,
    games_played = games_played + GREATEST(1, COALESCE(p_played_inc, 1)),
    games_won = games_won + GREATEST(0, COALESCE(p_won_inc, 0)),
    games_lost = games_lost + GREATEST(0, COALESCE(p_lost_inc, 0)),
    games_tied = games_tied + GREATEST(0, COALESCE(p_tied_inc, 0)),
    updated_at = NOW()
  WHERE id = p_bot_id;

  UPDATE public.profiles
  SET last_seen_at = NOW(), updated_at = NOW()
  WHERE id = p_bot_id AND is_bot = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.record_wordup_bot_match_result(UUID, VARCHAR, INTEGER, INTEGER, INTEGER, INTEGER, INTEGER, INTEGER) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 9. Historical Backfill & Corrupted ELO Repair
--    Replays all completed wordup_matches and wordup_async_matches chronologically
--    (splitting Marathons into 7-round sub-games), computing accurate QuizUp
--    All-Time XP/Levels, WAT Monthly Rankings, win streaks, and bounded hidden MMR.
--    Synthetic bots without inflated stats retain capped seeded all-time XP (<=4,500)
--    and earn monthly XP strictly from actual completed matches.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.backfill_wordup_quizup_rankings()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
   r RECORD;
   v_cat VARCHAR(50);
   v_month VARCHAR(7);
   v_p1_valid BOOLEAN;
   v_p2_valid BOOLEAN;
   v_sub_count INTEGER;
   v_g INTEGER;
   v_start_idx INTEGER;
   v_end_idx INTEGER;

   v_p1_pts INTEGER;
   v_p2_pts INTEGER;
   v_p1_correct INTEGER;
   v_p2_correct INTEGER;

   v_p1_streak INTEGER;
   v_p1_max_streak INTEGER;
   v_p2_streak INTEGER;
   v_p2_max_streak INTEGER;
   v_p1_g_streak INTEGER;
   v_p1_g_max INTEGER;
   v_p2_g_streak INTEGER;
   v_p2_g_max INTEGER;

   v_p1_mmr INTEGER;
   v_p2_mmr INTEGER;
   v_p1_xp_gain INTEGER;
   v_p2_xp_gain INTEGER;
   v_match_p1_xp INTEGER;
   v_match_p2_xp INTEGER;
   v_expected DOUBLE PRECISION;
   v_actual DOUBLE PRECISION;
   v_delta INTEGER;
   v_p1_new_mmr INTEGER;
   v_p2_new_mmr INTEGER;
BEGIN
   -- A) Clear monthly rankings & reward claims for clean deterministic rebuild
   TRUNCATE TABLE public.wordup_monthly_rankings;

   -- B) Reset all human (non-bot) profiles and category profiles so backfill is authoritative;
   --    for synthetic bots, repair corrupted inflated ratings (>1950) and cap seeded XP (<=4500).
   DELETE FROM public.wordup_category_profiles cp
   USING public.profiles pr
   WHERE pr.id = cp.user_id AND COALESCE(pr.is_bot, FALSE) = FALSE;

   UPDATE public.wordup_category_profiles cp
   SET
      rating = GREATEST(600, LEAST(1950, cp.rating)),
      xp = LEAST(4500, GREATEST(0, cp.xp)),
      level = public.wordup_level_from_xp(LEAST(4500, GREATEST(0, cp.xp)))
   FROM public.profiles pr
   WHERE pr.id = cp.user_id AND COALESCE(pr.is_bot, FALSE) = TRUE;

   UPDATE public.wordup_profiles wp
   SET
      rating = 1000,
      xp = 0,
      total_level = 1,
      games_played = 0,
      games_won = 0,
      games_lost = 0,
      games_tied = 0,
      current_win_streak = 0,
      max_win_streak = 0,
      rank_name = 'Bronze'
   FROM public.profiles pr
   WHERE pr.id = wp.id AND COALESCE(pr.is_bot, FALSE) = FALSE;

   UPDATE public.wordup_profiles wp
   SET
      rating = GREATEST(600, LEAST(1950, wp.rating)),
      xp = LEAST(4500, GREATEST(0, wp.xp)),
      total_level = public.wordup_level_from_xp(LEAST(4500, GREATEST(0, wp.xp)))
   FROM public.profiles pr
   WHERE pr.id = wp.id AND COALESCE(pr.is_bot, FALSE) = TRUE;

   -- C) Replay all completed matches chronologically
   FOR r IN (
      SELECT
         id,
         COALESCE(NULLIF(TRIM(category), ''), 'mixed') AS category,
         player1_id,
         player2_id,
         COALESCE(p1_score, 0) AS p1_score,
         COALESCE(p2_score, 0) AS p2_score,
         COALESCE(p1_answers, '[]'::jsonb) AS p1_answers,
         COALESCE(p2_answers, '[]'::jsonb) AS p2_answers,
         COALESCE(is_marathon, FALSE) AS is_marathon,
         COALESCE(total_rounds, 7) AS total_rounds,
         COALESCE(completed_at, created_at, NOW()) AS played_at,
         'live'::VARCHAR(16) AS source
      FROM public.wordup_matches
      WHERE status = 'completed'

      UNION ALL

      SELECT
         id,
         COALESCE(NULLIF(TRIM(category), ''), 'mixed') AS category,
         player1_id,
         player2_id,
         COALESCE(p1_score, 0) AS p1_score,
         COALESCE(p2_score, 0) AS p2_score,
         COALESCE(p1_answers, '[]'::jsonb) AS p1_answers,
         COALESCE(p2_answers, '[]'::jsonb) AS p2_answers,
         COALESCE(is_marathon, FALSE) AS is_marathon,
         COALESCE(total_rounds, 7) AS total_rounds,
         COALESCE(completed_at, created_at, NOW()) AS played_at,
         'async'::VARCHAR(16) AS source
      FROM public.wordup_async_matches
      WHERE status = 'completed'

      ORDER BY played_at ASC, id ASC
   ) LOOP
      v_cat := r.category;
      v_month := to_char(r.played_at AT TIME ZONE 'Africa/Lagos', 'YYYY-MM');

      SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id = r.player1_id) INTO v_p1_valid;
      SELECT EXISTS(
         SELECT 1 FROM public.profiles
         WHERE id = r.player2_id
           AND r.player2_id != '00000000-0000-0000-0000-000000000b0b'
      ) INTO v_p2_valid;

      IF NOT v_p1_valid AND NOT v_p2_valid THEN
         CONTINUE;
      END IF;

      -- Ensure wordup_profiles rows exist
      IF v_p1_valid THEN
         INSERT INTO public.wordup_profiles (id, rating, xp, total_level, rank_name)
         VALUES (r.player1_id, 1000, 0, 1, 'Bronze')
         ON CONFLICT (id) DO NOTHING;
      END IF;
      IF v_p2_valid THEN
         INSERT INTO public.wordup_profiles (id, rating, xp, total_level, rank_name)
         VALUES (r.player2_id, 1000, 0, 1, 'Bronze')
         ON CONFLICT (id) DO NOTHING;
      END IF;

      -- Determine sub-game count (split marathons into 7-round games)
      v_match_p1_xp := 0;
      v_match_p2_xp := 0;
      IF r.is_marathon OR r.total_rounds > 7 OR (jsonb_typeof(r.p1_answers) = 'array' AND jsonb_array_length(r.p1_answers) > 7) THEN
         v_sub_count := GREATEST(1, ROUND(GREATEST(
            r.total_rounds,
            CASE WHEN jsonb_typeof(r.p1_answers) = 'array' THEN jsonb_array_length(r.p1_answers) ELSE 7 END
         )::NUMERIC / 7.0)::INTEGER);
      ELSE
         v_sub_count := 1;
      END IF;

      FOR v_g IN 0..(v_sub_count - 1) LOOP
         IF v_sub_count = 1 THEN
            v_p1_pts := GREATEST(0, r.p1_score);
            v_p2_pts := GREATEST(0, r.p2_score);
            v_p1_correct := CASE
               WHEN jsonb_typeof(r.p1_answers) = 'array' THEN
                  COALESCE((SELECT COUNT(*)::INTEGER FROM jsonb_array_elements(r.p1_answers) x WHERE (x->>'correct')::BOOLEAN = TRUE), 0)
               ELSE 0
            END;
            v_p2_correct := CASE
               WHEN jsonb_typeof(r.p2_answers) = 'array' THEN
                  COALESCE((SELECT COUNT(*)::INTEGER FROM jsonb_array_elements(r.p2_answers) x WHERE (x->>'correct')::BOOLEAN = TRUE), 0)
               ELSE 0
            END;
         ELSE
            v_start_idx := v_g * 7;
            v_end_idx := v_start_idx + 7;
            IF jsonb_typeof(r.p1_answers) = 'array' THEN
               SELECT
                  COALESCE(SUM(COALESCE((x->>'points')::INTEGER, 0)), 0),
                  COALESCE(COUNT(*) FILTER (WHERE (x->>'correct')::BOOLEAN = TRUE), 0)
               INTO v_p1_pts, v_p1_correct
               FROM jsonb_array_elements(r.p1_answers) x
               WHERE COALESCE((x->>'question_idx')::INTEGER, 0) >= v_start_idx
                 AND COALESCE((x->>'question_idx')::INTEGER, 0) < v_end_idx;
            ELSE
               v_p1_pts := 0;
               v_p1_correct := 0;
            END IF;

            IF jsonb_typeof(r.p2_answers) = 'array' THEN
               SELECT
                  COALESCE(SUM(COALESCE((x->>'points')::INTEGER, 0)), 0),
                  COALESCE(COUNT(*) FILTER (WHERE (x->>'correct')::BOOLEAN = TRUE), 0)
               INTO v_p2_pts, v_p2_correct
               FROM jsonb_array_elements(r.p2_answers) x
               WHERE COALESCE((x->>'question_idx')::INTEGER, 0) >= v_start_idx
                 AND COALESCE((x->>'question_idx')::INTEGER, 0) < v_end_idx;
            ELSE
               v_p2_pts := 0;
               v_p2_correct := 0;
            END IF;
         END IF;

         -- Read pre-chunk hidden MMR for both sides
         IF v_p1_valid THEN
            SELECT GREATEST(600, LEAST(2000, COALESCE(rating, 1000))), COALESCE(current_win_streak, 0), COALESCE(max_win_streak, 0)
            INTO v_p1_mmr, v_p1_streak, v_p1_max_streak
            FROM public.wordup_category_profiles
            WHERE user_id = r.player1_id AND category = v_cat;
            IF NOT FOUND THEN
               v_p1_mmr := 1000; v_p1_streak := 0; v_p1_max_streak := 0;
            END IF;
            SELECT COALESCE(current_win_streak, 0), COALESCE(max_win_streak, 0)
            INTO v_p1_g_streak, v_p1_g_max
            FROM public.wordup_profiles WHERE id = r.player1_id;
         ELSE
            v_p1_mmr := 1000;
         END IF;

         IF v_p2_valid THEN
            SELECT GREATEST(600, LEAST(2000, COALESCE(rating, 1000))), COALESCE(current_win_streak, 0), COALESCE(max_win_streak, 0)
            INTO v_p2_mmr, v_p2_streak, v_p2_max_streak
            FROM public.wordup_category_profiles
            WHERE user_id = r.player2_id AND category = v_cat;
            IF NOT FOUND THEN
               v_p2_mmr := 1000; v_p2_streak := 0; v_p2_max_streak := 0;
            END IF;
            SELECT COALESCE(current_win_streak, 0), COALESCE(max_win_streak, 0)
            INTO v_p2_g_streak, v_p2_g_max
            FROM public.wordup_profiles WHERE id = r.player2_id;
         ELSE
            v_p2_mmr := 1000;
         END IF;

         -- Player 1 update
         IF v_p1_valid THEN
            IF v_p1_pts > v_p2_pts THEN
               v_p1_streak := v_p1_streak + 1;
               v_p1_max_streak := GREATEST(v_p1_max_streak, v_p1_streak);
               v_p1_g_streak := v_p1_g_streak + 1;
               v_p1_g_max := GREATEST(v_p1_g_max, v_p1_g_streak);
               v_actual := 1.0;
            ELSIF v_p1_pts = v_p2_pts THEN
               v_actual := 0.5;
            ELSE
               v_p1_streak := 0;
               v_p1_g_streak := 0;
               v_actual := 0.0;
            END IF;

            v_p1_xp_gain := LEAST(200, v_p1_pts) + 40
               + (CASE WHEN v_actual = 1.0 THEN 100 WHEN v_actual = 0.5 THEN 50 ELSE 0 END)
               + (CASE WHEN v_p1_correct >= 7 THEN 40 ELSE 0 END)
               + (CASE WHEN v_actual = 1.0 AND v_p1_streak >= 2 THEN LEAST(5, v_p1_streak - 1) * 10 ELSE 0 END);
            v_match_p1_xp := v_match_p1_xp + v_p1_xp_gain;

            v_expected := 1.0 / (1.0 + POWER(10.0, (v_p2_mmr - v_p1_mmr)::DOUBLE PRECISION / 400.0));
            v_delta := ROUND(32.0 * (v_actual - v_expected))::INTEGER;
            IF v_actual = 1.0 AND v_delta < 2 THEN v_delta := 2;
            ELSIF v_actual = 0.0 AND v_delta > -2 THEN v_delta := -2;
            END IF;
            v_p1_new_mmr := GREATEST(600, LEAST(2000, v_p1_mmr + v_delta));

            INSERT INTO public.wordup_category_profiles (
               user_id, category, rating, xp, level,
               games_played, games_won, games_lost, games_tied,
               current_win_streak, max_win_streak, rank_name, updated_at
            )
            VALUES (
               r.player1_id, v_cat, v_p1_new_mmr, v_p1_xp_gain, public.wordup_level_from_xp(v_p1_xp_gain),
               1, (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               v_p1_streak, v_p1_max_streak, 'Bronze', r.played_at
            )
            ON CONFLICT (user_id, category) DO UPDATE SET
               rating = v_p1_new_mmr,
               xp = public.wordup_category_profiles.xp + v_p1_xp_gain,
               level = public.wordup_level_from_xp(public.wordup_category_profiles.xp + v_p1_xp_gain),
               games_played = public.wordup_category_profiles.games_played + 1,
               games_won = public.wordup_category_profiles.games_won + (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               games_lost = public.wordup_category_profiles.games_lost + (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               games_tied = public.wordup_category_profiles.games_tied + (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               current_win_streak = v_p1_streak,
               max_win_streak = GREATEST(public.wordup_category_profiles.max_win_streak, v_p1_max_streak),
               updated_at = GREATEST(public.wordup_category_profiles.updated_at, r.played_at);

            INSERT INTO public.wordup_monthly_rankings (
               period_month, user_id, category, monthly_xp,
               games_played, games_won, games_lost, games_tied, best_score, updated_at
            )
            VALUES (
               v_month, r.player1_id, v_cat, v_p1_xp_gain,
               1, (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               v_p1_pts, r.played_at
            )
            ON CONFLICT (period_month, user_id, category) DO UPDATE SET
               monthly_xp = public.wordup_monthly_rankings.monthly_xp + v_p1_xp_gain,
               games_played = public.wordup_monthly_rankings.games_played + 1,
               games_won = public.wordup_monthly_rankings.games_won + (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               games_lost = public.wordup_monthly_rankings.games_lost + (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               games_tied = public.wordup_monthly_rankings.games_tied + (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               best_score = GREATEST(public.wordup_monthly_rankings.best_score, v_p1_pts),
               updated_at = GREATEST(public.wordup_monthly_rankings.updated_at, r.played_at);

            UPDATE public.wordup_profiles
            SET
               rating = v_p1_new_mmr,
               xp = xp + v_p1_xp_gain,
               games_played = games_played + 1,
               games_won = games_won + (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               games_lost = games_lost + (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               games_tied = games_tied + (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               current_win_streak = v_p1_g_streak,
               max_win_streak = GREATEST(max_win_streak, v_p1_g_max),
               updated_at = GREATEST(updated_at, r.played_at)
            WHERE id = r.player1_id;
         END IF;

         -- Player 2 update (real human or synthetic bot with profile row)
         IF v_p2_valid THEN
            IF v_p2_pts > v_p1_pts THEN
               v_p2_streak := v_p2_streak + 1;
               v_p2_max_streak := GREATEST(v_p2_max_streak, v_p2_streak);
               v_p2_g_streak := v_p2_g_streak + 1;
               v_p2_g_max := GREATEST(v_p2_g_max, v_p2_g_streak);
               v_actual := 1.0;
            ELSIF v_p2_pts = v_p1_pts THEN
               v_actual := 0.5;
            ELSE
               v_p2_streak := 0;
               v_p2_g_streak := 0;
               v_actual := 0.0;
            END IF;

            v_p2_xp_gain := LEAST(200, v_p2_pts) + 40
               + (CASE WHEN v_actual = 1.0 THEN 100 WHEN v_actual = 0.5 THEN 50 ELSE 0 END)
               + (CASE WHEN v_p2_correct >= 7 THEN 40 ELSE 0 END)
               + (CASE WHEN v_actual = 1.0 AND v_p2_streak >= 2 THEN LEAST(5, v_p2_streak - 1) * 10 ELSE 0 END);
            v_match_p2_xp := v_match_p2_xp + v_p2_xp_gain;

            v_expected := 1.0 / (1.0 + POWER(10.0, (v_p1_mmr - v_p2_mmr)::DOUBLE PRECISION / 400.0));
            v_delta := ROUND(32.0 * (v_actual - v_expected))::INTEGER;
            IF v_actual = 1.0 AND v_delta < 2 THEN v_delta := 2;
            ELSIF v_actual = 0.0 AND v_delta > -2 THEN v_delta := -2;
            END IF;
            v_p2_new_mmr := GREATEST(600, LEAST(2000, v_p2_mmr + v_delta));

            INSERT INTO public.wordup_category_profiles (
               user_id, category, rating, xp, level,
               games_played, games_won, games_lost, games_tied,
               current_win_streak, max_win_streak, rank_name, updated_at
            )
            VALUES (
               r.player2_id, v_cat, v_p2_new_mmr, v_p2_xp_gain, public.wordup_level_from_xp(v_p2_xp_gain),
               1, (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               v_p2_streak, v_p2_max_streak, 'Bronze', r.played_at
            )
            ON CONFLICT (user_id, category) DO UPDATE SET
               rating = v_p2_new_mmr,
               xp = public.wordup_category_profiles.xp + v_p2_xp_gain,
               level = public.wordup_level_from_xp(public.wordup_category_profiles.xp + v_p2_xp_gain),
               games_played = public.wordup_category_profiles.games_played + 1,
               games_won = public.wordup_category_profiles.games_won + (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               games_lost = public.wordup_category_profiles.games_lost + (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               games_tied = public.wordup_category_profiles.games_tied + (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               current_win_streak = v_p2_streak,
               max_win_streak = GREATEST(public.wordup_category_profiles.max_win_streak, v_p2_max_streak),
               updated_at = GREATEST(public.wordup_category_profiles.updated_at, r.played_at);

            INSERT INTO public.wordup_monthly_rankings (
               period_month, user_id, category, monthly_xp,
               games_played, games_won, games_lost, games_tied, best_score, updated_at
            )
            VALUES (
               v_month, r.player2_id, v_cat, v_p2_xp_gain,
               1, (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               v_p2_pts, r.played_at
            )
            ON CONFLICT (period_month, user_id, category) DO UPDATE SET
               monthly_xp = public.wordup_monthly_rankings.monthly_xp + v_p2_xp_gain,
               games_played = public.wordup_monthly_rankings.games_played + 1,
               games_won = public.wordup_monthly_rankings.games_won + (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               games_lost = public.wordup_monthly_rankings.games_lost + (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               games_tied = public.wordup_monthly_rankings.games_tied + (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               best_score = GREATEST(public.wordup_monthly_rankings.best_score, v_p2_pts),
               updated_at = GREATEST(public.wordup_monthly_rankings.updated_at, r.played_at);

            UPDATE public.wordup_profiles
            SET
               rating = v_p2_new_mmr,
               xp = xp + v_p2_xp_gain,
               games_played = games_played + 1,
               games_won = games_won + (CASE WHEN v_actual = 1.0 THEN 1 ELSE 0 END),
               games_lost = games_lost + (CASE WHEN v_actual = 0.0 THEN 1 ELSE 0 END),
               games_tied = games_tied + (CASE WHEN v_actual = 0.5 THEN 1 ELSE 0 END),
               current_win_streak = v_p2_g_streak,
               max_win_streak = GREATEST(max_win_streak, v_p2_g_max),
               updated_at = GREATEST(updated_at, r.played_at)
            WHERE id = r.player2_id;
         END IF;
      END LOOP;

      -- Mark historical matches as already claimed so reopening old matches never double-awards
      IF v_p1_valid THEN
         INSERT INTO public.wordup_match_reward_claims (match_id, user_id, source, category, xp_awarded, period_month, claimed_at)
         VALUES (r.id, r.player1_id, r.source, v_cat, v_match_p1_xp, v_month, r.played_at)
         ON CONFLICT (match_id, user_id) DO NOTHING;
      END IF;
      IF v_p2_valid THEN
         INSERT INTO public.wordup_match_reward_claims (match_id, user_id, source, category, xp_awarded, period_month, claimed_at)
         VALUES (r.id, r.player2_id, r.source, v_cat, v_match_p2_xp, v_month, r.played_at)
         ON CONFLICT (match_id, user_id) DO NOTHING;
      END IF;
   END LOOP;

   -- D) Recompute summed total_level & legacy rank_name across all wordup_profiles
   UPDATE public.wordup_category_profiles
   SET
      level = public.wordup_level_from_xp(xp),
      rank_name = CASE
         WHEN public.wordup_level_from_xp(xp) >= 50 THEN 'Master'
         WHEN public.wordup_level_from_xp(xp) >= 25 THEN 'Diamond'
         WHEN public.wordup_level_from_xp(xp) >= 15 THEN 'Gold'
         WHEN public.wordup_level_from_xp(xp) >= 5 THEN 'Silver'
         ELSE 'Bronze'
      END;

   WITH sums AS (
      SELECT
         user_id,
         GREATEST(1, COALESCE(SUM(level), 1))::INTEGER AS total_level
      FROM public.wordup_category_profiles
      GROUP BY user_id
   )
   UPDATE public.wordup_profiles wp
   SET
      total_level = COALESCE(s.total_level, 1),
      rank_name = CASE
         WHEN COALESCE(s.total_level, 1) >= 50 THEN 'Master'
         WHEN COALESCE(s.total_level, 1) >= 25 THEN 'Diamond'
         WHEN COALESCE(s.total_level, 1) >= 15 THEN 'Gold'
         WHEN COALESCE(s.total_level, 1) >= 5 THEN 'Silver'
         ELSE 'Bronze'
      END
   FROM sums s
   WHERE wp.id = s.user_id;
END;
$$;

-- Execute one-time backfill during migration
SELECT public.backfill_wordup_quizup_rankings();

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
