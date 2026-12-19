-- 20261221120000_wordup_topic_affinity_cloud.sql
-- Cloud persistence for WordUp's invisible topic-strength & play-habit recommendation engine.
--
-- Features:
--   1. Extends wordup_category_profiles with per-topic question accuracy, response speed,
--      capped 12-match recent form window, and last_played_at timestamp.
--   2. Extends wordup_profiles with play_habits JSONB (recent category sequence for
--      Specialist/Balanced/Explorer habit profiling + cross-device nudge cooldowns).
--   3. Idempotent record_wordup_topic_affinity(...) RPC for live & async match completions.
--   4. Lightweight save_wordup_nudge_feedback(...) RPC for shown/accepted/dismissed tracking.
--   5. Upgrades get_wordup_user_topic_progress(p_user_id) to return affinity & habit fields
--      in the same single round-trip (zero extra network calls on lobby load).
--   6. Safe historical backfill from completed wordup_matches & wordup_async_matches.

-- ---------------------------------------------------------------------------
-- 1. Schema Extensions
-- ---------------------------------------------------------------------------
ALTER TABLE public.wordup_category_profiles
   ADD COLUMN IF NOT EXISTS total_questions INTEGER NOT NULL DEFAULT 0,
   ADD COLUMN IF NOT EXISTS correct_questions INTEGER NOT NULL DEFAULT 0,
   ADD COLUMN IF NOT EXISTS total_correct_time_ms BIGINT NOT NULL DEFAULT 0,
   ADD COLUMN IF NOT EXISTS recent_matches JSONB NOT NULL DEFAULT '[]'::jsonb,
   ADD COLUMN IF NOT EXISTS last_played_at TIMESTAMPTZ;

ALTER TABLE public.wordup_profiles
   ADD COLUMN IF NOT EXISTS play_habits JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ---------------------------------------------------------------------------
-- 2. Idempotent Match Affinity & Habit Recorder RPC
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.record_wordup_topic_affinity(UUID, TEXT, TEXT, INTEGER, INTEGER, BIGINT, TEXT, BOOLEAN);

CREATE OR REPLACE FUNCTION public.record_wordup_topic_affinity(
   p_user_id UUID,
   p_match_id TEXT,
   p_category TEXT,
   p_total_questions INTEGER,
   p_correct_questions INTEGER,
   p_total_correct_time_ms BIGINT,
   p_outcome TEXT,
   p_perfect BOOLEAN DEFAULT FALSE,
   p_played_at TIMESTAMPTZ DEFAULT NOW()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
   v_cat TEXT := COALESCE(NULLIF(TRIM(p_category), ''), 'mixed');
   v_match_id TEXT := COALESCE(NULLIF(TRIM(p_match_id), ''), gen_random_uuid()::TEXT);
   v_total_q INTEGER := GREATEST(0, COALESCE(p_total_questions, 0));
   v_correct_q INTEGER := GREATEST(0, LEAST(v_total_q, COALESCE(p_correct_questions, 0)));
   v_time_ms BIGINT := GREATEST(0, COALESCE(p_total_correct_time_ms, 0));
   v_outcome TEXT := CASE WHEN p_outcome IN ('win', 'loss', 'tie') THEN p_outcome ELSE 'tie' END;
   v_now TIMESTAMPTZ := COALESCE(p_played_at, NOW());
   v_now_ms BIGINT := (EXTRACT(EPOCH FROM v_now) * 1000)::BIGINT;
   v_avg_sec NUMERIC := CASE
      WHEN v_correct_q > 0 THEN ROUND((v_time_ms::NUMERIC / v_correct_q::NUMERIC) / 1000.0, 2)
      ELSE NULL
   END;
   v_existing_recent JSONB := '[]'::jsonb;
   v_new_entry JSONB;
   v_updated_recent JSONB;
   v_habits JSONB := '{}'::jsonb;
   v_seq JSONB := '[]'::jsonb;
   v_updated_seq JSONB;
   v_already_recorded BOOLEAN := FALSE;
BEGIN
   IF p_user_id IS NULL OR v_total_q <= 0 THEN
      RETURN jsonb_build_object('recorded', FALSE);
   END IF;

   -- Ensure user exists in profiles (skip guest / synthetic ids without profile row)
   IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
      RETURN jsonb_build_object('recorded', FALSE, 'reason', 'no_profile');
   END IF;

   -- Ensure wordup_category_profiles row exists
   INSERT INTO public.wordup_category_profiles (user_id, category, updated_at, last_played_at)
   VALUES (p_user_id, v_cat, v_now, v_now)
   ON CONFLICT (user_id, category) DO NOTHING;

   SELECT COALESCE(recent_matches, '[]'::jsonb)
   INTO v_existing_recent
   FROM public.wordup_category_profiles
   WHERE user_id = p_user_id AND category = v_cat
   FOR UPDATE;

   -- Idempotency check by match_id inside recent_matches
   IF jsonb_typeof(v_existing_recent) = 'array' THEN
      SELECT EXISTS (
         SELECT 1
         FROM jsonb_array_elements(v_existing_recent) elem
         WHERE elem->>'id' = v_match_id
      ) INTO v_already_recorded;
   ELSE
      v_existing_recent := '[]'::jsonb;
   END IF;

   IF v_already_recorded THEN
      RETURN jsonb_build_object('recorded', FALSE, 'already_recorded', TRUE);
   END IF;

   v_new_entry := jsonb_build_object(
      'id', v_match_id,
      'ts', v_now_ms,
      'totalQ', v_total_q,
      'correctQ', v_correct_q,
      'avgCorrectTimeSec', v_avg_sec,
      'outcome', v_outcome,
      'perfect', COALESCE(p_perfect, FALSE)
   );

   -- Keep most recent 12 matches (newest first)
   SELECT COALESCE(jsonb_agg(item ORDER BY ord), '[]'::jsonb)
   INTO v_updated_recent
   FROM (
      SELECT item, ord
      FROM jsonb_array_elements(jsonb_build_array(v_new_entry) || v_existing_recent) WITH ORDINALITY AS t(item, ord)
      LIMIT 12
   ) sub;

   UPDATE public.wordup_category_profiles
   SET
      total_questions = COALESCE(total_questions, 0) + v_total_q,
      correct_questions = COALESCE(correct_questions, 0) + v_correct_q,
      total_correct_time_ms = COALESCE(total_correct_time_ms, 0) + v_time_ms,
      recent_matches = v_updated_recent,
      last_played_at = GREATEST(COALESCE(last_played_at, v_now), v_now),
      updated_at = GREATEST(COALESCE(updated_at, v_now), v_now)
   WHERE user_id = p_user_id AND category = v_cat;

   -- Update rolling recent topic sequence (last 25 matches) in wordup_profiles.play_habits
   SELECT COALESCE(play_habits, '{}'::jsonb)
   INTO v_habits
   FROM public.wordup_profiles
   WHERE id = p_user_id
   FOR UPDATE;

   IF FOUND THEN
      v_seq := CASE
         WHEN jsonb_typeof(v_habits->'recent_sequence') = 'array' THEN v_habits->'recent_sequence'
         ELSE '[]'::jsonb
      END;

      SELECT COALESCE(jsonb_agg(item ORDER BY ord), '[]'::jsonb)
      INTO v_updated_seq
      FROM (
         SELECT item, ord
         FROM jsonb_array_elements(v_seq || jsonb_build_array(to_jsonb(v_cat))) WITH ORDINALITY AS t(item, ord)
         ORDER BY ord DESC
         LIMIT 25
      ) tail;

      UPDATE public.wordup_profiles
      SET play_habits = jsonb_set(
         COALESCE(v_habits, '{}'::jsonb),
         '{recent_sequence}',
         COALESCE(v_updated_seq, '[]'::jsonb),
         TRUE
      )
      WHERE id = p_user_id;
   END IF;

   RETURN jsonb_build_object(
      'recorded', TRUE,
      'category', v_cat,
      'recent_count', jsonb_array_length(v_updated_recent)
   );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_wordup_topic_affinity(UUID, TEXT, TEXT, INTEGER, INTEGER, BIGINT, TEXT, BOOLEAN, TIMESTAMPTZ) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Cloud Nudge Feedback & Cooldown RPC
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.save_wordup_nudge_feedback(
   p_user_id UUID,
   p_category TEXT,
   p_action TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
   v_cat TEXT := NULLIF(TRIM(p_category), '');
   v_action TEXT := LOWER(TRIM(COALESCE(p_action, '')));
   v_now_ms BIGINT := (EXTRACT(EPOCH FROM NOW()) * 1000)::BIGINT;
   v_habits JSONB;
   v_nudge JSONB;
   v_cooldowns JSONB;
   v_total_shown INTEGER;
   v_total_accepted INTEGER;
   v_total_dismissed INTEGER;
BEGIN
   IF p_user_id IS NULL OR v_cat IS NULL OR v_action NOT IN ('shown', 'accepted', 'dismissed') THEN
      RETURN jsonb_build_object('saved', FALSE);
   END IF;

   SELECT COALESCE(play_habits, '{}'::jsonb)
   INTO v_habits
   FROM public.wordup_profiles
   WHERE id = p_user_id
   FOR UPDATE;

   IF NOT FOUND THEN
      RETURN jsonb_build_object('saved', FALSE);
   END IF;

   v_nudge := CASE
      WHEN jsonb_typeof(v_habits->'nudge_state') = 'object' THEN v_habits->'nudge_state'
      ELSE '{}'::jsonb
   END;
   v_cooldowns := CASE
      WHEN jsonb_typeof(v_nudge->'cooldown_by_category') = 'object' THEN v_nudge->'cooldown_by_category'
      ELSE '{}'::jsonb
   END;

   v_total_shown := COALESCE((v_nudge->>'total_shown')::INTEGER, 0);
   v_total_accepted := COALESCE((v_nudge->>'total_accepted')::INTEGER, 0);
   v_total_dismissed := COALESCE((v_nudge->>'total_dismissed')::INTEGER, 0);

   IF v_action = 'shown' THEN
      v_total_shown := v_total_shown + 1;
      v_nudge := v_nudge || jsonb_build_object(
         'last_shown_at', v_now_ms,
         'last_category', v_cat,
         'total_shown', v_total_shown
      );
   ELSIF v_action = 'accepted' THEN
      v_total_accepted := v_total_accepted + 1;
      v_nudge := v_nudge || jsonb_build_object(
         'last_accepted_at', v_now_ms,
         'last_category', v_cat,
         'total_accepted', v_total_accepted
      );
   ELSIF v_action = 'dismissed' THEN
      v_total_dismissed := v_total_dismissed + 1;
      -- 24-hour per-category cooldown after dismiss
      v_cooldowns := v_cooldowns || jsonb_build_object(v_cat, v_now_ms + 86400000);
      v_nudge := v_nudge || jsonb_build_object(
         'last_dismissed_at', v_now_ms,
         'last_category', v_cat,
         'total_dismissed', v_total_dismissed,
         'cooldown_by_category', v_cooldowns
      );
   END IF;

   UPDATE public.wordup_profiles
   SET play_habits = jsonb_set(v_habits, '{nudge_state}', v_nudge, TRUE)
   WHERE id = p_user_id;

   RETURN jsonb_build_object('saved', TRUE, 'nudge_state', v_nudge);
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_wordup_nudge_feedback(UUID, TEXT, TEXT) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Upgrade get_wordup_user_topic_progress to include affinity & play_habits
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
   v_play_habits JSONB := '{}'::jsonb;
BEGIN
   IF p_user_id IS NULL THEN
      RETURN jsonb_build_object(
         'period_month', v_period_month,
         'total_monthly_xp', 0,
         'topics', '[]'::jsonb,
         'play_habits', '{}'::jsonb
      );
   END IF;

   SELECT COALESCE(play_habits, '{}'::jsonb)
   INTO v_play_habits
   FROM public.wordup_profiles
   WHERE id = p_user_id;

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
         'rating', GREATEST(600, LEAST(2000, COALESCE(cp.rating, 1000))),
         'total_questions', COALESCE(cp.total_questions, 0),
         'correct_questions', COALESCE(cp.correct_questions, 0),
         'total_correct_time_ms', COALESCE(cp.total_correct_time_ms, 0),
         'recent_matches', COALESCE(cp.recent_matches, '[]'::jsonb),
         'last_played_at', cp.last_played_at
      ) ORDER BY cp.xp DESC), '[]'::jsonb)
   INTO v_total_monthly_xp, v_topics
   FROM public.wordup_category_profiles cp
   LEFT JOIN topic_ranks tr
     ON tr.user_id = cp.user_id AND tr.category = cp.category
   WHERE cp.user_id = p_user_id
     AND (cp.games_played > 0 OR COALESCE(cp.total_questions, 0) > 0);

   RETURN jsonb_build_object(
      'period_month', v_period_month,
      'total_monthly_xp', COALESCE(v_total_monthly_xp, 0),
      'topics', COALESCE(v_topics, '[]'::jsonb),
      'play_habits', COALESCE(v_play_habits, '{}'::jsonb)
   );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_wordup_user_topic_progress(UUID) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Safe Historical Backfill from Completed Matches
-- ---------------------------------------------------------------------------
DO $$
DECLARE
   r RECORD;
   v_p1_total INTEGER;
   v_p1_correct INTEGER;
   v_p1_time_ms BIGINT;
   v_p2_total INTEGER;
   v_p2_correct INTEGER;
   v_p2_time_ms BIGINT;
   v_p1_outcome TEXT;
   v_p2_outcome TEXT;
   v_p1_human BOOLEAN;
   v_p2_human BOOLEAN;
BEGIN
   FOR r IN (
      SELECT
         id::TEXT AS match_id,
         COALESCE(NULLIF(TRIM(category), ''), 'mixed') AS category,
         player1_id,
         player2_id,
         COALESCE(p1_score, 0) AS p1_score,
         COALESCE(p2_score, 0) AS p2_score,
         p1_answers,
         p2_answers,
         COALESCE(completed_at, created_at, NOW()) AS played_at
      FROM public.wordup_matches
      WHERE status = 'completed'
      UNION ALL
      SELECT
         id::TEXT AS match_id,
         COALESCE(NULLIF(TRIM(category), ''), 'mixed') AS category,
         player1_id,
         player2_id,
         COALESCE(p1_score, 0) AS p1_score,
         COALESCE(p2_score, 0) AS p2_score,
         p1_answers,
         p2_answers,
         COALESCE(completed_at, created_at, NOW()) AS played_at
      FROM public.wordup_async_matches
      WHERE status = 'completed'
      ORDER BY played_at ASC
   ) LOOP
      v_p1_outcome := CASE WHEN r.p1_score > r.p2_score THEN 'win' WHEN r.p1_score < r.p2_score THEN 'loss' ELSE 'tie' END;
      v_p2_outcome := CASE WHEN r.p2_score > r.p1_score THEN 'win' WHEN r.p2_score < r.p1_score THEN 'loss' ELSE 'tie' END;

      IF r.player1_id IS NOT NULL AND jsonb_typeof(r.p1_answers) = 'array' AND jsonb_array_length(r.p1_answers) > 0 THEN
         SELECT EXISTS (
            SELECT 1 FROM public.profiles WHERE id = r.player1_id AND COALESCE(is_bot, FALSE) = FALSE
         ) INTO v_p1_human;

         IF v_p1_human THEN
            SELECT
               COUNT(*)::INTEGER,
               COUNT(*) FILTER (WHERE LOWER(COALESCE(x->>'correct', '')) = 'true')::INTEGER,
               COALESCE(
                  SUM(
                     CASE
                        WHEN (x->>'time_taken') ~ '^[0-9]+(\.[0-9]+)?$'
                        THEN GREATEST(0, ROUND((x->>'time_taken')::NUMERIC * 1000))
                        ELSE 0
                     END
                  ) FILTER (WHERE LOWER(COALESCE(x->>'correct', '')) = 'true'),
                  0
               )::BIGINT
            INTO v_p1_total, v_p1_correct, v_p1_time_ms
            FROM jsonb_array_elements(r.p1_answers) x;

            IF v_p1_total > 0 THEN
               PERFORM public.record_wordup_topic_affinity(
                  r.player1_id,
                  r.match_id,
                  r.category,
                  v_p1_total,
                  v_p1_correct,
                  v_p1_time_ms,
                  v_p1_outcome,
                  v_p1_correct >= 7 AND v_p1_correct = v_p1_total,
                  r.played_at
               );
            END IF;
         END IF;
      END IF;

      IF r.player2_id IS NOT NULL AND jsonb_typeof(r.p2_answers) = 'array' AND jsonb_array_length(r.p2_answers) > 0 THEN
         SELECT EXISTS (
            SELECT 1 FROM public.profiles WHERE id = r.player2_id AND COALESCE(is_bot, FALSE) = FALSE
         ) INTO v_p2_human;

         IF v_p2_human THEN
            SELECT
               COUNT(*)::INTEGER,
               COUNT(*) FILTER (WHERE LOWER(COALESCE(x->>'correct', '')) = 'true')::INTEGER,
               COALESCE(
                  SUM(
                     CASE
                        WHEN (x->>'time_taken') ~ '^[0-9]+(\.[0-9]+)?$'
                        THEN GREATEST(0, ROUND((x->>'time_taken')::NUMERIC * 1000))
                        ELSE 0
                     END
                  ) FILTER (WHERE LOWER(COALESCE(x->>'correct', '')) = 'true'),
                  0
               )::BIGINT
            INTO v_p2_total, v_p2_correct, v_p2_time_ms
            FROM jsonb_array_elements(r.p2_answers) x;

            IF v_p2_total > 0 THEN
               PERFORM public.record_wordup_topic_affinity(
                  r.player2_id,
                  r.match_id,
                  r.category,
                  v_p2_total,
                  v_p2_correct,
                  v_p2_time_ms,
                  v_p2_outcome,
                  v_p2_correct >= 7 AND v_p2_correct = v_p2_total,
                  r.played_at
               );
            END IF;
         END IF;
      END IF;
   END LOOP;
END $$;
