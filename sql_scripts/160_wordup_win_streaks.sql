-- 160_wordup_win_streaks.sql
-- Adds current_win_streak and max_win_streak to wordup_profiles and wordup_category_profiles,
-- and performs an idempotent historical backfill from completed matches.
-- Streak rules:
--   - Win  -> current_win_streak + 1; max_win_streak = GREATEST(max_win_streak, current_win_streak)
--   - Draw -> current_win_streak unchanged (neither increments nor resets)
--   - Loss -> current_win_streak = 0; max_win_streak unchanged

ALTER TABLE public.wordup_profiles
   ADD COLUMN IF NOT EXISTS current_win_streak INTEGER NOT NULL DEFAULT 0,
   ADD COLUMN IF NOT EXISTS max_win_streak INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.wordup_category_profiles
   ADD COLUMN IF NOT EXISTS current_win_streak INTEGER NOT NULL DEFAULT 0,
   ADD COLUMN IF NOT EXISTS max_win_streak INTEGER NOT NULL DEFAULT 0;

-- Backfill overall wordup_profiles streaks (idempotent: only populates rows still at 0/0)
WITH raw_matches AS (
   SELECT
      id AS match_id,
      player1_id,
      player2_id,
      COALESCE(p1_score, 0) AS p1_score,
      COALESCE(p2_score, 0) AS p2_score,
      COALESCE(completed_at, created_at, NOW()) AS finished_at
   FROM public.wordup_matches
   WHERE status = 'completed'
   UNION ALL
   SELECT
      id AS match_id,
      player1_id,
      player2_id,
      COALESCE(p1_score, 0) AS p1_score,
      COALESCE(p2_score, 0) AS p2_score,
      COALESCE(completed_at, created_at, NOW()) AS finished_at
   FROM public.wordup_async_matches
   WHERE status = 'completed'
),
player_outcomes AS (
   SELECT
      player1_id AS user_id,
      match_id,
      finished_at,
      CASE
         WHEN p1_score > p2_score THEN 'win'
         WHEN p1_score < p2_score THEN 'loss'
         ELSE 'tie'
      END AS outcome
   FROM raw_matches
   WHERE player1_id IS NOT NULL
   UNION ALL
   SELECT
      player2_id AS user_id,
      match_id,
      finished_at,
      CASE
         WHEN p2_score > p1_score THEN 'win'
         WHEN p2_score < p1_score THEN 'loss'
         ELSE 'tie'
      END AS outcome
   FROM raw_matches
   WHERE player2_id IS NOT NULL
),
grouped AS (
   SELECT
      user_id,
      match_id,
      finished_at,
      outcome,
      COUNT(*) FILTER (WHERE outcome = 'loss') OVER (
         PARTITION BY user_id
         ORDER BY finished_at ASC, match_id ASC
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
      ) AS loss_group
   FROM player_outcomes
),
running AS (
   SELECT
      user_id,
      finished_at,
      match_id,
      CASE
         WHEN outcome = 'loss' THEN 0
         ELSE COUNT(*) FILTER (WHERE outcome = 'win') OVER (
            PARTITION BY user_id, loss_group
            ORDER BY finished_at ASC, match_id ASC
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
         )::INTEGER
      END AS streak_after
   FROM grouped
),
ranked AS (
   SELECT
      user_id,
      streak_after,
      ROW_NUMBER() OVER (
         PARTITION BY user_id
         ORDER BY finished_at DESC, match_id DESC
      ) AS rn
   FROM running
),
summary AS (
   SELECT
      user_id,
      COALESCE(MAX(streak_after), 0)::INTEGER AS max_win_streak,
      COALESCE(MAX(CASE WHEN rn = 1 THEN streak_after END), 0)::INTEGER AS current_win_streak
   FROM ranked
   GROUP BY user_id
)
UPDATE public.wordup_profiles wp
SET
   current_win_streak = s.current_win_streak,
   max_win_streak = s.max_win_streak
FROM summary s
WHERE wp.id = s.user_id
  AND wp.current_win_streak = 0
  AND wp.max_win_streak = 0
  AND (s.current_win_streak > 0 OR s.max_win_streak > 0);

-- Backfill per-category wordup_category_profiles streaks (idempotent: only populates rows still at 0/0)
WITH raw_cat_matches AS (
   SELECT
      id AS match_id,
      category,
      player1_id,
      player2_id,
      COALESCE(p1_score, 0) AS p1_score,
      COALESCE(p2_score, 0) AS p2_score,
      COALESCE(completed_at, created_at, NOW()) AS finished_at
   FROM public.wordup_matches
   WHERE status = 'completed' AND category IS NOT NULL
   UNION ALL
   SELECT
      id AS match_id,
      category,
      player1_id,
      player2_id,
      COALESCE(p1_score, 0) AS p1_score,
      COALESCE(p2_score, 0) AS p2_score,
      COALESCE(completed_at, created_at, NOW()) AS finished_at
   FROM public.wordup_async_matches
   WHERE status = 'completed' AND category IS NOT NULL
),
cat_outcomes AS (
   SELECT
      player1_id AS user_id,
      category,
      match_id,
      finished_at,
      CASE
         WHEN p1_score > p2_score THEN 'win'
         WHEN p1_score < p2_score THEN 'loss'
         ELSE 'tie'
      END AS outcome
   FROM raw_cat_matches
   WHERE player1_id IS NOT NULL
   UNION ALL
   SELECT
      player2_id AS user_id,
      category,
      match_id,
      finished_at,
      CASE
         WHEN p2_score > p1_score THEN 'win'
         WHEN p2_score < p1_score THEN 'loss'
         ELSE 'tie'
      END AS outcome
   FROM raw_cat_matches
   WHERE player2_id IS NOT NULL
),
cat_grouped AS (
   SELECT
      user_id,
      category,
      match_id,
      finished_at,
      outcome,
      COUNT(*) FILTER (WHERE outcome = 'loss') OVER (
         PARTITION BY user_id, category
         ORDER BY finished_at ASC, match_id ASC
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
      ) AS loss_group
   FROM cat_outcomes
),
cat_running AS (
   SELECT
      user_id,
      category,
      finished_at,
      match_id,
      CASE
         WHEN outcome = 'loss' THEN 0
         ELSE COUNT(*) FILTER (WHERE outcome = 'win') OVER (
            PARTITION BY user_id, category, loss_group
            ORDER BY finished_at ASC, match_id ASC
            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
         )::INTEGER
      END AS streak_after
   FROM cat_grouped
),
cat_ranked AS (
   SELECT
      user_id,
      category,
      streak_after,
      ROW_NUMBER() OVER (
         PARTITION BY user_id, category
         ORDER BY finished_at DESC, match_id DESC
      ) AS rn
   FROM cat_running
),
cat_summary AS (
   SELECT
      user_id,
      category,
      COALESCE(MAX(streak_after), 0)::INTEGER AS max_win_streak,
      COALESCE(MAX(CASE WHEN rn = 1 THEN streak_after END), 0)::INTEGER AS current_win_streak
   FROM cat_ranked
   GROUP BY user_id, category
)
UPDATE public.wordup_category_profiles wcp
SET
   current_win_streak = s.current_win_streak,
   max_win_streak = s.max_win_streak
FROM cat_summary s
WHERE wcp.user_id = s.user_id
  AND wcp.category = s.category
  AND wcp.current_win_streak = 0
  AND wcp.max_win_streak = 0
  AND (s.current_win_streak > 0 OR s.max_win_streak > 0);
