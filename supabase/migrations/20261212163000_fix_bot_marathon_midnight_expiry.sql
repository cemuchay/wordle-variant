-- Extend existing active (or earlier-today expired) auto-created Daily Bot Challenges
-- so they expire at midnight (23:59:59.999 Africa/Lagos, i.e. 22:59:59.999 UTC)
-- of their closing calendar day (at most 7 calendar days after creation in Africa/Lagos).
-- Safe & idempotent: only updates rows where the target midnight is both in the future
-- and strictly later than the current expires_at.

UPDATE public.challenges
SET expires_at = (
  (
    LEAST(
      (expires_at AT TIME ZONE 'Africa/Lagos')::date,
      (created_at AT TIME ZONE 'Africa/Lagos')::date + 7
    ) + time '23:59:59.999'
  ) AT TIME ZONE 'Africa/Lagos'
)
WHERE is_bot_marathon = true
  AND creator_id = '00000000-0000-0000-0000-000000000b0b'
  AND target_word <> 'MARATHON'
  AND (
    (
      LEAST(
        (expires_at AT TIME ZONE 'Africa/Lagos')::date,
        (created_at AT TIME ZONE 'Africa/Lagos')::date + 7
      ) + time '23:59:59.999'
    ) AT TIME ZONE 'Africa/Lagos'
  ) > now()
  AND expires_at < (
    (
      LEAST(
        (expires_at AT TIME ZONE 'Africa/Lagos')::date,
        (created_at AT TIME ZONE 'Africa/Lagos')::date + 7
      ) + time '23:59:59.999'
    ) AT TIME ZONE 'Africa/Lagos'
  );
