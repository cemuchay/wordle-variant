-- ============================================================================
-- 20261223100000_engagement_engine_cloud.sql
--
-- Variant Pulse: Encrypted, ID-Masked Cross-Device Engagement Engine
-- Replaces legacy anonymous device-only tracking with:
--   1. user_engagement_profiles   (masked_user_id + AES-256-GCM ciphertext)
--   2. user_engagement_daily_logs (date, masked_user_id + AES-256-GCM ciphertext)
--   3. engagement_global_priors   (zero-ID aggregate Thompson Sampling priors
--                                  so new users get "what works" on Day 1)
--   4. Atomic RPC record_engagement_prior_delta(...) called by engagement-sync
-- ============================================================================

-- 1. Encrypted cross-device user engagement profile (NO raw user_id, email, or username)
CREATE TABLE IF NOT EXISTS public.user_engagement_profiles (
  masked_user_id TEXT PRIMARY KEY,
  encrypted_profile TEXT NOT NULL,
  schema_version SMALLINT NOT NULL DEFAULT 1,
  key_version SMALLINT NOT NULL DEFAULT 1,
  profile_rev INTEGER NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_engagement_profiles_updated
  ON public.user_engagement_profiles (updated_at DESC);

ALTER TABLE public.user_engagement_profiles ENABLE ROW LEVEL SECURITY;

-- Strict deny for direct client reads/writes — accessed strictly via Edge Functions
REVOKE ALL ON public.user_engagement_profiles FROM anon, authenticated;

-- 2. Encrypted cross-device daily activity logs (NO raw user_id)
CREATE TABLE IF NOT EXISTS public.user_engagement_daily_logs (
  date DATE NOT NULL,
  masked_user_id TEXT NOT NULL,
  encrypted_metrics TEXT NOT NULL,
  schema_version SMALLINT NOT NULL DEFAULT 1,
  key_version SMALLINT NOT NULL DEFAULT 1,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (date, masked_user_id)
);

CREATE INDEX IF NOT EXISTS idx_user_engagement_daily_logs_date
  ON public.user_engagement_daily_logs (date DESC);

ALTER TABLE public.user_engagement_daily_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_engagement_daily_logs FROM anon, authenticated;

-- 3. Global zero-PII Empirical Bayes / Thompson Sampling priors ("feed new users what works")
CREATE TABLE IF NOT EXISTS public.engagement_global_priors (
  arm_id TEXT NOT NULL,
  surface TEXT NOT NULL,
  cohort_bucket TEXT NOT NULL DEFAULT 'global',
  alpha_sum DOUBLE PRECISION NOT NULL DEFAULT 2.0,
  beta_sum DOUBLE PRECISION NOT NULL DEFAULT 4.0,
  impressions BIGINT NOT NULL DEFAULT 0,
  clicks BIGINT NOT NULL DEFAULT 0,
  completions BIGINT NOT NULL DEFAULT 0,
  dismissals BIGINT NOT NULL DEFAULT 0,
  d1_returns BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (arm_id, surface, cohort_bucket)
);

ALTER TABLE public.engagement_global_priors ENABLE ROW LEVEL SECURITY;

-- Allow read-only access to non-personal aggregate priors (used for cold-start guests & client seeding)
DROP POLICY IF EXISTS "Public read aggregate engagement priors" ON public.engagement_global_priors;
CREATE POLICY "Public read aggregate engagement priors"
  ON public.engagement_global_priors
  FOR SELECT
  TO anon, authenticated
  USING (true);

REVOKE INSERT, UPDATE, DELETE ON public.engagement_global_priors FROM anon, authenticated;

-- Seed sensible Day-1 empirical priors across primary surfaces so new users immediately get proven hooks
INSERT INTO public.engagement_global_priors (arm_id, surface, cohort_bucket, alpha_sum, beta_sum)
VALUES
  -- Post-Game Hero / Rail
  ('pending_wordgrid_turn', 'gameover', 'global', 6.5, 2.5),
  ('pending_wordup_turn',   'gameover', 'global', 6.2, 2.8),
  ('pending_challenge',     'gameover', 'global', 6.0, 3.0),
  ('marathon_next_game',    'gameover', 'global', 5.8, 3.2),
  ('wordup_topic_blitz',    'gameover', 'global', 4.6, 4.4),
  ('wordgrid_quick_match',  'gameover', 'global', 4.4, 4.6),
  ('daily_archive_pick',    'gameover', 'global', 4.1, 4.9),
  ('challenge_a_friend',    'gameover', 'global', 3.4, 5.6),
  ('leaderboard_chase',     'gameover', 'global', 3.3, 5.7),
  ('upscramble_discover',   'gameover', 'global', 3.0, 6.0),
  ('practice_unlimited',    'gameover', 'global', 1.6, 7.4),
  -- Victory Splash 1-Tap CTA
  ('pending_wordgrid_turn', 'victory_cta', 'global', 6.4, 2.6),
  ('pending_wordup_turn',   'victory_cta', 'global', 6.0, 3.0),
  ('pending_challenge',     'victory_cta', 'global', 5.8, 3.2),
  ('marathon_next_game',    'victory_cta', 'global', 5.6, 3.4),
  ('wordup_topic_blitz',    'victory_cta', 'global', 4.5, 4.5),
  ('wordgrid_quick_match',  'victory_cta', 'global', 4.2, 4.8),
  ('daily_archive_pick',    'victory_cta', 'global', 3.9, 5.1),
  -- Active Floating Nudge Popup
  ('pending_wordgrid_turn', 'active_popup', 'global', 6.2, 2.8),
  ('pending_wordup_turn',   'active_popup', 'global', 5.9, 3.1),
  ('pending_challenge',     'active_popup', 'global', 5.7, 3.3),
  ('marathon_next_game',    'active_popup', 'global', 5.5, 3.5),
  ('wordup_topic_blitz',    'active_popup', 'global', 4.2, 4.8),
  ('wordgrid_quick_match',  'active_popup', 'global', 4.1, 4.9),
  ('daily_archive_pick',    'active_popup', 'global', 3.6, 5.4),
  ('challenge_a_friend',    'active_popup', 'global', 3.1, 5.9),
  ('upscramble_discover',   'active_popup', 'global', 2.9, 6.1)
ON CONFLICT (arm_id, surface, cohort_bucket) DO NOTHING;

-- 4. Atomic increment RPC for engagement_global_priors (called by service_role Edge Function)
CREATE OR REPLACE FUNCTION public.record_engagement_prior_delta(
  p_arm_id TEXT,
  p_surface TEXT,
  p_cohort_bucket TEXT DEFAULT 'global',
  p_alpha_delta DOUBLE PRECISION DEFAULT 0,
  p_beta_delta DOUBLE PRECISION DEFAULT 0,
  p_impressions_delta BIGINT DEFAULT 0,
  p_clicks_delta BIGINT DEFAULT 0,
  p_completions_delta BIGINT DEFAULT 0,
  p_dismissals_delta BIGINT DEFAULT 0,
  p_d1_returns_delta BIGINT DEFAULT 0
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_arm_id IS NULL OR trim(p_arm_id) = '' OR p_surface IS NULL OR trim(p_surface) = '' THEN
    RETURN;
  END IF;

  INSERT INTO public.engagement_global_priors (
    arm_id,
    surface,
    cohort_bucket,
    alpha_sum,
    beta_sum,
    impressions,
    clicks,
    completions,
    dismissals,
    d1_returns,
    updated_at
  )
  VALUES (
    p_arm_id,
    p_surface,
    COALESCE(NULLIF(trim(p_cohort_bucket), ''), 'global'),
    GREATEST(1.0, 2.0 + COALESCE(p_alpha_delta, 0)),
    GREATEST(1.0, 4.0 + COALESCE(p_beta_delta, 0)),
    GREATEST(0, COALESCE(p_impressions_delta, 0)),
    GREATEST(0, COALESCE(p_clicks_delta, 0)),
    GREATEST(0, COALESCE(p_completions_delta, 0)),
    GREATEST(0, COALESCE(p_dismissals_delta, 0)),
    GREATEST(0, COALESCE(p_d1_returns_delta, 0)),
    NOW()
  )
  ON CONFLICT (arm_id, surface, cohort_bucket) DO UPDATE SET
    -- Soft exponential cap around ~2500 effective observations so global priors keep evolving with new trends
    alpha_sum = CASE
      WHEN (engagement_global_priors.alpha_sum + engagement_global_priors.beta_sum) > 2500
      THEN (engagement_global_priors.alpha_sum * 0.995) + GREATEST(0, COALESCE(p_alpha_delta, 0))
      ELSE engagement_global_priors.alpha_sum + GREATEST(0, COALESCE(p_alpha_delta, 0))
    END,
    beta_sum = CASE
      WHEN (engagement_global_priors.alpha_sum + engagement_global_priors.beta_sum) > 2500
      THEN (engagement_global_priors.beta_sum * 0.995) + GREATEST(0, COALESCE(p_beta_delta, 0))
      ELSE engagement_global_priors.beta_sum + GREATEST(0, COALESCE(p_beta_delta, 0))
    END,
    impressions = engagement_global_priors.impressions + GREATEST(0, COALESCE(p_impressions_delta, 0)),
    clicks = engagement_global_priors.clicks + GREATEST(0, COALESCE(p_clicks_delta, 0)),
    completions = engagement_global_priors.completions + GREATEST(0, COALESCE(p_completions_delta, 0)),
    dismissals = engagement_global_priors.dismissals + GREATEST(0, COALESCE(p_dismissals_delta, 0)),
    d1_returns = engagement_global_priors.d1_returns + GREATEST(0, COALESCE(p_d1_returns_delta, 0)),
    updated_at = NOW();
END;
$$;

REVOKE ALL ON FUNCTION public.record_engagement_prior_delta(
  TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, BIGINT, BIGINT, BIGINT, BIGINT, BIGINT
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_engagement_prior_delta(
  TEXT, TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, BIGINT, BIGINT, BIGINT, BIGINT, BIGINT
) TO service_role;
