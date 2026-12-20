-- ============================================================================
-- 20261222110000_popular_starters_rpc.sql
--
-- Aggregates the top historical starter words for a given word length,
-- ranked by Bayesian-smoothed final skill_score over the last N days.
-- Strictly excludes today's scores (game_date < p_today_date) to prevent
-- leaking any information about today's hidden target word.
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_scores_starters_lookup
  ON public.scores (word_length, game_date DESC)
  WHERE status IN ('won', 'lost');

CREATE OR REPLACE FUNCTION public.get_popular_starters_by_length(
  p_word_length INT,
  p_today_date DATE DEFAULT (timezone('Africa/Lagos', now()))::date,
  p_lookback_days INT DEFAULT 60,
  p_min_uses INT DEFAULT 8,
  p_limit INT DEFAULT 3
)
RETURNS TABLE (
  word TEXT,
  play_count INT,
  weighted_score NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH extracted AS (
    SELECT
      (
        SELECT string_agg(upper(elem->>'letter'), '' ORDER BY ord)
        FROM jsonb_array_elements(s.guesses->0) WITH ORDINALITY AS t(elem, ord)
      ) AS starter_word,
      s.skill_score::NUMERIC AS final_score
    FROM public.scores s
    WHERE s.word_length = p_word_length
      AND s.status IN ('won', 'lost')
      AND s.game_date >= (p_today_date - GREATEST(p_lookback_days, 1))
      AND s.game_date < p_today_date
      AND s.guesses IS NOT NULL
      AND jsonb_typeof(s.guesses) = 'array'
      AND jsonb_array_length(s.guesses) > 0
      AND jsonb_typeof(s.guesses->0) = 'array'
      AND jsonb_array_length(s.guesses->0) = p_word_length
  ),
  clean_rows AS (
    SELECT starter_word, final_score
    FROM extracted
    WHERE starter_word IS NOT NULL
      AND length(starter_word) = p_word_length
      AND starter_word ~ '^[A-Z]+$'
  ),
  global_prior AS (
    SELECT COALESCE(AVG(final_score), 500)::NUMERIC AS prior_mean
    FROM clean_rows
  ),
  grouped AS (
    SELECT
      cr.starter_word,
      COUNT(*)::INT AS cnt,
      AVG(cr.final_score)::NUMERIC AS avg_score
    FROM clean_rows cr
    GROUP BY cr.starter_word
    HAVING COUNT(*) >= GREATEST(p_min_uses, 1)
  )
  SELECT
    g.starter_word AS word,
    g.cnt AS play_count,
    ROUND(((g.cnt * g.avg_score) + (10 * gp.prior_mean)) / (g.cnt + 10), 2) AS weighted_score
  FROM grouped g
  CROSS JOIN global_prior gp
  ORDER BY weighted_score DESC, g.cnt DESC, g.starter_word ASC
  LIMIT GREATEST(p_limit, 1);
$$;

GRANT EXECUTE ON FUNCTION public.get_popular_starters_by_length(INT, DATE, INT, INT, INT) TO anon, authenticated;
