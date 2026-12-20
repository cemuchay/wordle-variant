-- ============================================================================
-- 20261222120000_duolingo_engagement_reminders.sql
--
-- Overhauls daily push & email reminder architecture with Duolingo-style
-- behavioral targeting and anti-fatigue controls:
--  1) Adds per-user timezone, ignored-reminder counter, pause timestamp, and daily cap tracking.
--  2) Auto-resets fatigue & resumes paused reminders whenever the user plays a guess.
--  3) Exact 1-day Streak Freeze + mid-game board progress context helper.
--  4) Fixes mid-game abandoner (status = 'playing') exclusion in email & push queries.
--  5) Consolidates colliding push crons (evening-escalating-reminders + dispatch-hourly-reminders)
--     into a single smart hourly dispatcher capped at max 2 pushes/day:
--       - Slot 1: Personal habit hour (tailored by playing / frozen / streak / 4L / friends)
--       - Slot 2: Single 21:00 local rescue ONLY if stakes exist (playing / frozen / streak >= 2)
--       - Circuit breaker: Graceful Pause after 6 consecutive ignored reminder days.
--  6) Appends ?open=play&source=push_notification&campaign=... for telemetry attribution.
--  7) Updates handle_new_notification_push() to forward renotify boolean cleanly.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 1. Profile columns for timezone, fatigue suppression, and daily cap tracking
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Africa/Lagos',
  ADD COLUMN IF NOT EXISTS preferred_reminder_hour_local SMALLINT NOT NULL DEFAULT 18,
  ADD COLUMN IF NOT EXISTS daily_push_ignored_streak SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS daily_push_paused_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS last_daily_reminder_date DATE NULL,
  ADD COLUMN IF NOT EXISTS daily_reminder_count_today SMALLINT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_profiles_reminder_targeting
  ON public.profiles (preferred_reminder_hour_local, daily_push_paused_at);

-- Helper: validate IANA timezone safely (falls back to Africa/Lagos if invalid/unknown)
CREATE OR REPLACE FUNCTION public.safe_user_timezone(p_tz TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_valid BOOLEAN;
BEGIN
  IF p_tz IS NULL OR trim(p_tz) = '' THEN
    RETURN 'Africa/Lagos';
  END IF;
  SELECT EXISTS (SELECT 1 FROM pg_timezone_names WHERE name = p_tz) INTO v_valid;
  IF v_valid THEN
    RETURN p_tz;
  END IF;
  RETURN 'Africa/Lagos';
END;
$$;

-- 2. Auto-resume & reset fatigue whenever the user plays (insert/update on scores)
CREATE OR REPLACE FUNCTION public.handle_score_reset_reminder_fatigue()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    UPDATE public.profiles
    SET
      daily_push_ignored_streak = 0,
      daily_push_paused_at = NULL
    WHERE id = NEW.user_id
      AND (daily_push_ignored_streak > 0 OR daily_push_paused_at IS NOT NULL);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_reset_reminder_fatigue_on_score ON public.scores;
CREATE TRIGGER trigger_reset_reminder_fatigue_on_score
  AFTER INSERT OR UPDATE ON public.scores
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_score_reset_reminder_fatigue();

-- 3. Unified streak + Streak Freeze + today's board progress + social context helper
CREATE OR REPLACE FUNCTION public.get_daily_reminder_context(
  p_today_date DATE DEFAULT (timezone('Africa/Lagos', now()))::date
)
RETURNS TABLE (
  user_id UUID,
  current_streak INT,
  is_frozen BOOLEAN,
  today_status TEXT,
  today_attempts INT,
  today_greens INT,
  today_yellows INT,
  friends_solved_today INT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH won_days AS (
    SELECT DISTINCT s.user_id, s.game_date::date AS d
    FROM public.scores s
    WHERE s.status = 'won'
      AND s.user_id IS NOT NULL
      AND s.game_date::date <= p_today_date
  ),
  ordered_wins AS (
    SELECT
      wd.user_id,
      wd.d,
      LAG(wd.d) OVER (PARTITION BY wd.user_id ORDER BY wd.d) AS prev_d
    FROM won_days wd
  ),
  streak_breaks AS (
    SELECT
      ow.user_id,
      ow.d,
      CASE
        WHEN ow.prev_d IS NULL THEN 1
        WHEN (ow.d - ow.prev_d) = 1 THEN 0
        WHEN (ow.d - ow.prev_d) = 2 AND ow.d >= DATE '2026-09-01' THEN 0
        ELSE 1
      END AS is_break
    FROM ordered_wins ow
  ),
  streak_groups AS (
    SELECT
      sb.user_id,
      sb.d,
      SUM(sb.is_break) OVER (PARTITION BY sb.user_id ORDER BY sb.d) AS grp
    FROM streak_breaks sb
  ),
  latest_group AS (
    SELECT DISTINCT ON (sg.user_id)
      sg.user_id,
      sg.grp AS last_grp,
      sg.d AS last_won_date
    FROM streak_groups sg
    ORDER BY sg.user_id, sg.d DESC
  ),
  streak_state AS (
    SELECT
      lg.user_id,
      CASE
        WHEN (p_today_date - lg.last_won_date) <= 1 THEN COUNT(*)::INT
        WHEN (p_today_date - lg.last_won_date) = 2 AND p_today_date >= DATE '2026-09-01' THEN COUNT(*)::INT
        ELSE 0
      END AS current_streak,
      ((p_today_date - lg.last_won_date) = 2 AND p_today_date >= DATE '2026-09-01') AS is_frozen
    FROM latest_group lg
    JOIN streak_groups sg
      ON sg.user_id = lg.user_id AND sg.grp = lg.last_grp
    GROUP BY lg.user_id, lg.last_won_date
  ),
  today_boards AS (
    SELECT
      s.user_id,
      COALESCE(s.status, 'playing') AS status,
      COALESCE(s.attempts, 0)::INT AS attempts,
      COALESCE((
        SELECT COUNT(DISTINCT cell_ord)::INT
        FROM jsonb_array_elements(s.guesses) AS row_el,
             jsonb_array_elements(row_el) WITH ORDINALITY AS c(cell_el, cell_ord)
        WHERE jsonb_typeof(s.guesses) = 'array'
          AND jsonb_typeof(row_el) = 'array'
          AND cell_el->>'status' = 'correct'
      ), 0) AS greens,
      COALESCE((
        SELECT COUNT(DISTINCT upper(cell_el->>'letter'))::INT
        FROM jsonb_array_elements(s.guesses) AS row_el,
             jsonb_array_elements(row_el) AS cell_el
        WHERE jsonb_typeof(s.guesses) = 'array'
          AND jsonb_typeof(row_el) = 'array'
          AND cell_el->>'status' = 'present'
      ), 0) AS yellows
    FROM public.scores s
    WHERE s.game_date::date = p_today_date
      AND s.user_id IS NOT NULL
  ),
  friends_today AS (
    SELECT
      f.follower_id AS user_id,
      COUNT(DISTINCT s.user_id)::INT AS solved_count
    FROM public.follows f
    JOIN public.scores s
      ON s.user_id = f.following_id
     AND s.game_date::date = p_today_date
     AND s.status IN ('won', 'lost')
    GROUP BY f.follower_id
  )
  SELECT
    p.id AS user_id,
    COALESCE(st.current_streak, 0) AS current_streak,
    COALESCE(st.is_frozen, FALSE) AS is_frozen,
    COALESCE(tb.status, 'not_started') AS today_status,
    COALESCE(tb.attempts, 0) AS today_attempts,
    COALESCE(tb.greens, 0) AS today_greens,
    COALESCE(tb.yellows, 0) AS today_yellows,
    COALESCE(ft.solved_count, 0) AS friends_solved_today
  FROM public.profiles p
  LEFT JOIN streak_state st ON st.user_id = p.id
  LEFT JOIN today_boards tb ON tb.user_id = p.id
  LEFT JOIN friends_today ft ON ft.user_id = p.id;
$$;

-- 4. Fix email recipient RPCs so mid-game abandoners (status = 'playing') & frozen streaks are included
DROP FUNCTION IF EXISTS public.get_skipped_day_recipients();
CREATE OR REPLACE FUNCTION public.get_skipped_day_recipients()
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  email TEXT,
  current_streak INT,
  is_frozen BOOLEAN,
  today_status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (timezone('Africa/Lagos', now()))::date;
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.username,
    u.email::text,
    ctx.current_streak,
    ctx.is_frozen,
    ctx.today_status
  FROM public.profiles p
  JOIN auth.users u ON p.id = u.id
  JOIN public.get_daily_reminder_context(v_today) ctx ON ctx.user_id = p.id
  LEFT JOIN public.email_preferences ep ON p.id = ep.user_id
  WHERE COALESCE(ep.receive_emails, true) = true
    -- Completed D-2
    AND EXISTS (
      SELECT 1 FROM public.scores s
      WHERE s.user_id = p.id
        AND s.game_date::date = (v_today - 2)
        AND s.status IN ('won', 'lost')
    )
    -- Did NOT complete D-1 (catches both unplayed and abandoned mid-game)
    AND NOT EXISTS (
      SELECT 1 FROM public.scores s
      WHERE s.user_id = p.id
        AND s.game_date::date = (v_today - 1)
        AND s.status IN ('won', 'lost')
    )
    -- Has NOT completed today yet
    AND ctx.today_status NOT IN ('won', 'lost');
END;
$$;

DROP FUNCTION IF EXISTS public.get_streak_warning_recipients();
CREATE OR REPLACE FUNCTION public.get_streak_warning_recipients()
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  email TEXT,
  current_streak INT,
  is_frozen BOOLEAN,
  today_status TEXT,
  today_attempts INT,
  today_greens INT,
  today_yellows INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (timezone('Africa/Lagos', now()))::date;
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.username,
    u.email::text,
    ctx.current_streak,
    ctx.is_frozen,
    ctx.today_status,
    ctx.today_attempts,
    ctx.today_greens,
    ctx.today_yellows
  FROM public.profiles p
  JOIN auth.users u ON p.id = u.id
  JOIN public.get_daily_reminder_context(v_today) ctx ON ctx.user_id = p.id
  LEFT JOIN public.email_preferences ep ON p.id = ep.user_id
  WHERE COALESCE(ep.receive_emails, true) = true
    AND ctx.today_status NOT IN ('won', 'lost')
    AND (
      ctx.today_status = 'playing'
      OR ctx.is_frozen = TRUE
      OR ctx.current_streak > 1
    );
END;
$$;

-- 5. Update nightly preferred-hour sync to use completed games in each user's local timezone
CREATE OR REPLACE FUNCTION public.sync_user_reminder_preferences()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles p
  SET preferred_reminder_hour_local = sub.target_hour
  FROM (
    SELECT
      s.user_id,
      LEAST(20, GREATEST(8,
        (MODE() WITHIN GROUP (
          ORDER BY EXTRACT(HOUR FROM timezone(public.safe_user_timezone(pr.timezone), s.created_at))::int
        ))
      ))::smallint AS target_hour
    FROM public.scores s
    JOIN public.profiles pr ON pr.id = s.user_id
    WHERE s.created_at >= NOW() - INTERVAL '30 days'
      AND s.user_id IS NOT NULL
      AND s.status IN ('won', 'lost')
    GROUP BY s.user_id
    HAVING COUNT(*) >= 3
  ) sub
  WHERE p.id = sub.user_id;
END;
$$;

-- 6. Forward renotify boolean in push webhook trigger
CREATE OR REPLACE FUNCTION public.handle_new_notification_push()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public, net
LANGUAGE plpgsql
AS $$
DECLARE
  payload JSONB;
  target_url TEXT := '/';
  ef_url TEXT;
  ef_secret TEXT;
  base_url TEXT;
BEGIN
  IF NEW.type IN ('DM_MESSAGE', 'CHAT_MENTION') THEN
    RETURN NEW;
  END IF;

  IF NEW.type IN (
    'CHALLENGE_INVITE',
    'CHALLENGE_STARTED',
    'CHALLENGE_COMPLETED',
    'MARATHON_GAME_COMPLETED',
    'BOT_MARATHON_NEW',
    'BOT_MARATHON_OVERTAKEN',
    'BOT_MARATHON_FINALE'
  ) THEN
    IF NEW.data ? 'challenge_id' THEN
      target_url := '/?challenge=' || (NEW.data->>'challenge_id');
    ELSIF (NEW.data->>'mode') = 'wordgrid' THEN
      target_url := '/wordgrid';
    ELSIF (NEW.data->>'mode') IN ('wordup', 'wordup_async') THEN
      target_url := '/wordup';
    END IF;
  ELSIF NEW.type = 'DM_REMINDER' THEN
    IF NEW.data ? 'group_id' THEN
      target_url := '/?open=chat&group_id=' || (NEW.data->>'group_id');
    ELSE
      target_url := '/?open=chat';
    END IF;
  ELSIF NEW.type IN (
    'LEADERBOARD_OVERTAKEN',
    'NEW_COMMENT',
    'FOLLOWEE_STARTED_PLAYING',
    'FOLLOWEE_FINISHED_PLAYING'
  ) THEN
    target_url := '/?open=leaderboard';
  ELSIF NEW.type = 'NEW_FOLLOWER' THEN
    IF NEW.data ? 'follower_id' THEN
      target_url := '/?open=profile&user_id=' || (NEW.data->>'follower_id');
    END IF;
  ELSIF NEW.type IN ('ADMIN_BROADCAST', 'SYSTEM') THEN
    target_url := COALESCE(NEW.data->>'url', NEW.data->>'action_url', '/');
  END IF;

  payload := jsonb_build_object(
    'user_id', NEW.user_id,
    'notification_id', NEW.id,
    'title', COALESCE(NEW.title, 'New Notification'),
    'body', COALESCE(NEW.message, 'You have a new update.'),
    'url', target_url,
    'tag', NEW.data->>'tag',
    'renotify', COALESCE((NEW.data->>'renotify')::boolean, false)
  );

  SELECT value INTO ef_url FROM public.cache_settings WHERE key = 'edge_function_url';
  SELECT value INTO ef_secret FROM public.cache_settings WHERE key = 'internal_secret';

  IF ef_url IS NULL OR ef_secret IS NULL OR ef_url = '' OR ef_secret = '' THEN
    RETURN NEW;
  END IF;

  base_url := substring(ef_url from '(^.*/functions/v1/)');
  IF base_url IS NOT NULL THEN
     ef_url := base_url || 'send-push';
  ELSE
     ef_url := REPLACE(REPLACE(ef_url, 'redis-cache', 'send-push'), 'email-notifications', 'send-push');
  END IF;

  PERFORM net.http_post(
    url := ef_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-internal-secret', ef_secret
    ),
    body := payload
  );

  RETURN NEW;
END;
$$;

-- 7. Consolidated Duolingo-style Smart Daily Push Dispatcher (max 2/day + Graceful Pause)
CREATE OR REPLACE FUNCTION public.send_smart_daily_push_reminders()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today_date DATE := (timezone('Africa/Lagos', now()))::date;
  v_today_len INT;
BEGIN
  -- Infer today's puzzle length from any started/completed score today (if available)
  SELECT s.word_length INTO v_today_len
  FROM public.scores s
  WHERE s.game_date::date = v_today_date
  LIMIT 1;

  WITH subscribed AS (
    SELECT DISTINCT sub.user_id
    FROM public.push_subscriptions sub
  ),
  candidates AS (
    SELECT
      p.id AS user_id,
      p.username,
      p.preferred_reminder_hour_local,
      p.daily_push_ignored_streak,
      p.last_daily_reminder_date,
      CASE
        WHEN p.last_daily_reminder_date = v_today_date THEN p.daily_reminder_count_today
        ELSE 0
      END AS sent_today,
      EXTRACT(HOUR FROM timezone(public.safe_user_timezone(p.timezone), now()))::int AS local_hour,
      ctx.current_streak,
      ctx.is_frozen,
      ctx.today_status,
      ctx.today_attempts,
      ctx.today_greens,
      ctx.today_yellows,
      ctx.friends_solved_today
    FROM subscribed s
    JOIN public.profiles p ON p.id = s.user_id
    JOIN public.get_daily_reminder_context(v_today_date) ctx ON ctx.user_id = p.id
    WHERE ctx.today_status NOT IN ('won', 'lost')
      AND p.daily_push_paused_at IS NULL
      -- Avoid duplicate sends within the same hour window
      AND NOT EXISTS (
        SELECT 1
        FROM public.notifications n
        WHERE n.user_id = p.id
          AND n.created_at >= (NOW() - INTERVAL '50 minutes')
          AND (n.data->>'type') = 'smart_daily_reminder'
      )
  ),
  targeted AS (
    SELECT
      c.*,
      CASE
        -- Circuit breaker: 6 consecutive ignored reminder days -> 1 graceful pause notice
        WHEN c.sent_today = 0
         AND c.local_hour = c.preferred_reminder_hour_local
         AND c.daily_push_ignored_streak >= 6
          THEN 'graceful_pause'

        -- Slot 1: Personal habit hour (1st push of the day)
        WHEN c.sent_today = 0
         AND c.local_hour = c.preferred_reminder_hour_local
          THEN 'habit_anchor'

        -- Slot 2: Single evening rescue at 21:00 local ONLY if real stakes exist
        WHEN c.sent_today < 2
         AND c.local_hour = 21
         AND c.preferred_reminder_hour_local <> 21
         AND (c.today_status = 'playing' OR c.is_frozen = TRUE OR c.current_streak >= 2)
          THEN 'evening_rescue'

        ELSE NULL
      END AS slot_type
    FROM candidates c
  ),
  composed AS (
    SELECT
      t.user_id,
      t.slot_type,
      t.sent_today,
      t.last_daily_reminder_date,
      CASE
        WHEN t.slot_type = 'graceful_pause' THEN
          ARRAY[
            'We''ll pause reminders for now',
            'These nudges don''t seem to be working. Your board will be here whenever you''re ready.'
          ]

        WHEN t.today_status = 'playing' AND t.slot_type = 'evening_rescue' THEN
          ARRAY[
            'Finish your board before midnight',
            CASE
              WHEN t.today_greens > 0 THEN
                'You already locked in ' || t.today_greens || ' green' || CASE WHEN t.today_greens > 1 THEN 's' ELSE '' END || ' — ' || GREATEST(1, 6 - t.today_attempts) || ' tries left to solve it.'
              ELSE
                'Your clues are saved (' || GREATEST(1, 6 - t.today_attempts) || ' tries left). Wrap up today''s word!'
            END
          ]

        WHEN t.today_status = 'playing' THEN
          ARRAY[
            'Your board is waiting',
            CASE
              WHEN t.today_greens > 0 THEN
                'You have ' || t.today_greens || ' green' || CASE WHEN t.today_greens > 1 THEN 's' ELSE '' END || ' so far — jump back in and crack it.'
              WHEN t.today_yellows > 0 THEN
                'You''ve spotted ' || t.today_yellows || ' letter' || CASE WHEN t.today_yellows > 1 THEN 's' ELSE '' END || '. Ready for your next guess?'
              ELSE
                'You started today''s word earlier — pick up right where you left off.'
            END
          ]

        WHEN t.is_frozen = TRUE THEN
          ARRAY[
            'Last chance to save your ' || t.current_streak || '-day streak ❄️',
            'Streak Freeze protected you yesterday. Solve today''s ' || COALESCE(v_today_len::text || '-letter ', '') || 'word to keep it alive!'
          ]

        WHEN t.current_streak >= 2 AND t.slot_type = 'evening_rescue' THEN
          ARRAY[
            'Protect your ' || t.current_streak || '-day streak 🔥',
            'A few hours left before midnight — solve today''s ' || COALESCE(v_today_len::text || '-letter ', '') || 'word.'
          ]

        WHEN t.current_streak >= 2 THEN
          ARRAY[
            'Keep your ' || t.current_streak || '-day streak going 🔥',
            'Today''s ' || COALESCE(v_today_len::text || '-letter ', '') || 'word is live. Takes 2 minutes.'
          ]

        WHEN v_today_len = 4 THEN
          ARRAY[
            'Quick 4-letter word today ⚡',
            'Short and snappy — takes under 60 seconds to solve.'
          ]

        WHEN t.friends_solved_today > 0 THEN
          ARRAY[
            t.friends_solved_today || ' friend' || CASE WHEN t.friends_solved_today > 1 THEN 's' ELSE '' END || ' solved today''s word',
            'Today''s ' || COALESCE(v_today_len::text || '-letter ', '') || 'puzzle is live. Can you beat their score?'
          ]

        ELSE
          ARRAY[
            'Today''s ' || COALESCE(v_today_len::text || '-letter ', '') || 'word is ready',
            'Need a spark? Tap a top starter word and jump right in.'
          ]
      END AS copy_pair
    FROM targeted t
    WHERE t.slot_type IS NOT NULL
  ),
  inserted AS (
    INSERT INTO public.notifications (user_id, type, title, message, data)
    SELECT
      c.user_id,
      'SYSTEM',
      (c.copy_pair)[1],
      (c.copy_pair)[2],
      jsonb_build_object(
        'type', 'smart_daily_reminder',
        'campaign', c.slot_type,
        'tag', 'variant-daily-reminder',
        'renotify', (c.slot_type = 'evening_rescue'),
        'url', '/?open=play&source=push_notification&campaign=' || c.slot_type
      )
    FROM composed c
    RETURNING user_id, (data->>'campaign') AS campaign
  )
  UPDATE public.profiles p
  SET
    daily_push_paused_at = CASE
      WHEN ins.campaign = 'graceful_pause' THEN NOW()
      ELSE p.daily_push_paused_at
    END,
    daily_push_ignored_streak = CASE
      WHEN ins.campaign = 'graceful_pause' THEN p.daily_push_ignored_streak
      WHEN p.last_daily_reminder_date IS DISTINCT FROM v_today_date THEN LEAST(30, p.daily_push_ignored_streak + 1)
      ELSE p.daily_push_ignored_streak
    END,
    daily_reminder_count_today = CASE
      WHEN p.last_daily_reminder_date = v_today_date THEN p.daily_reminder_count_today + 1
      ELSE 1
    END,
    last_daily_reminder_date = v_today_date
  FROM inserted ins
  WHERE p.id = ins.user_id;
END;
$$;

-- 8. Unschedule legacy colliding push crons and register consolidated hourly scheduler
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'evening-escalating-reminders') THEN
    PERFORM cron.unschedule('evening-escalating-reminders');
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'dispatch-hourly-reminders') THEN
    PERFORM cron.unschedule('dispatch-hourly-reminders');
  END IF;
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'smart-daily-push-reminders') THEN
    PERFORM cron.unschedule('smart-daily-push-reminders');
  END IF;
END $$;

SELECT cron.schedule(
  'smart-daily-push-reminders',
  '0 * * * *',
  $$ SELECT public.send_smart_daily_push_reminders(); $$
);
