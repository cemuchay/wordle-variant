-- Track active hours spent on Variant (2go / Nairaland style) with decaying star tiers.
-- Stored in a dedicated table to avoid firing profiles' Redis cache invalidation trigger on sync.

CREATE TABLE IF NOT EXISTS public.user_activity_time (
    user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    lifetime_seconds bigint NOT NULL DEFAULT 0 CHECK (lifetime_seconds >= 0),
    effective_seconds double precision NOT NULL DEFAULT 0 CHECK (effective_seconds >= 0),
    peak_tier smallint NOT NULL DEFAULT 0 CHECK (peak_tier >= 0 AND peak_tier <= 4),
    last_active_at timestamptz NOT NULL DEFAULT now(),
    last_sync_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Partial index for fast badge map reads (only users with any recorded effective time)
CREATE INDEX IF NOT EXISTS idx_user_activity_time_active
    ON public.user_activity_time (user_id)
    WHERE effective_seconds > 0;

ALTER TABLE public.user_activity_time ENABLE ROW LEVEL SECURITY;

-- Public/authenticated read access so star badges and profiles can render for everyone
DROP POLICY IF EXISTS "Anyone can view user activity time" ON public.user_activity_time;
CREATE POLICY "Anyone can view user activity time"
    ON public.user_activity_time
    FOR SELECT
    USING (true);

-- Direct client INSERT/UPDATE/DELETE is intentionally disallowed; all writes go through sync_active_time RPC.

-- Helper: map effective active seconds to tier (0..4)
-- Tier 0: Tourist (< 1h)
-- Tier 1: Newbie (1h - 5h)
-- Tier 2: Lurker (5h - 20h)
-- Tier 3: Hardcore (20h - 50h)
-- Tier 4: No-Lifer (50h+)
CREATE OR REPLACE FUNCTION public.compute_activity_tier(p_effective_seconds double precision)
RETURNS smallint
LANGUAGE sql
IMMUTABLE
AS $$
    SELECT CASE
        WHEN p_effective_seconds >= 180000 THEN 4::smallint
        WHEN p_effective_seconds >= 72000  THEN 3::smallint
        WHEN p_effective_seconds >= 18000  THEN 2::smallint
        WHEN p_effective_seconds >= 3600   THEN 1::smallint
        ELSE 0::smallint
    END;
$$;

-- Server-authoritative additive sync RPC (cross-device safe, anti-double-count, lazy 24h-grace decay)
CREATE OR REPLACE FUNCTION public.sync_active_time(p_client_delta_seconds integer)
RETURNS TABLE (
    user_id uuid,
    lifetime_seconds bigint,
    effective_seconds double precision,
    peak_tier smallint,
    last_active_at timestamptz,
    credited_seconds integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_now timestamptz := now();
    v_is_bot boolean := false;
    v_max_chunk constant integer := 900; -- Max 15 minutes credited per sync call
    v_row public.user_activity_time%ROWTYPE;
    v_server_elapsed double precision;
    v_credited integer;
    v_inactive_days double precision;
    v_decayed double precision;
    v_new_effective double precision;
    v_new_lifetime bigint;
    v_new_tier smallint;
    v_new_peak smallint;
BEGIN
    IF v_uid IS NULL THEN
        RETURN;
    END IF;

    -- Skip synthetic bot accounts
    SELECT COALESCE(p.is_bot, false) INTO v_is_bot
    FROM public.profiles p
    WHERE p.id = v_uid;

    IF v_is_bot THEN
        RETURN;
    END IF;

    -- Lock existing row if present to prevent race conditions across simultaneous devices
    SELECT * INTO v_row
    FROM public.user_activity_time u
    WHERE u.user_id = v_uid
    FOR UPDATE;

    IF NOT FOUND THEN
        v_credited := LEAST(GREATEST(COALESCE(p_client_delta_seconds, 0), 0), v_max_chunk);
        IF v_credited <= 0 THEN
            RETURN QUERY SELECT v_uid, 0::bigint, 0::double precision, 0::smallint, v_now, 0;
            RETURN;
        END IF;

        v_new_tier := public.compute_activity_tier(v_credited::double precision);

        INSERT INTO public.user_activity_time (
            user_id,
            lifetime_seconds,
            effective_seconds,
            peak_tier,
            last_active_at,
            last_sync_at,
            updated_at
        ) VALUES (
            v_uid,
            v_credited,
            v_credited::double precision,
            v_new_tier,
            v_now,
            v_now,
            v_now
        );

        RETURN QUERY SELECT v_uid, v_credited::bigint, v_credited::double precision, v_new_tier, v_now, v_credited;
        RETURN;
    END IF;

    -- Anti-double-count clamp across multiple open tabs/devices using server wall clock
    v_server_elapsed := GREATEST(0.0, EXTRACT(EPOCH FROM (v_now - v_row.last_sync_at)));
    v_credited := LEAST(
        GREATEST(COALESCE(p_client_delta_seconds, 0), 0),
        FLOOR(v_server_elapsed)::integer,
        v_max_chunk
    );

    -- Lazy exponential decay: 24-hour (1 skipped day) grace period, then 10% per inactive day
    v_inactive_days := GREATEST(0.0, EXTRACT(EPOCH FROM (v_now - v_row.last_active_at)) / 86400.0 - 1.0);
    v_decayed := v_row.effective_seconds * POWER(0.90::double precision, v_inactive_days);

    IF v_credited <= 0 THEN
        RETURN QUERY SELECT
            v_row.user_id,
            v_row.lifetime_seconds,
            v_decayed,
            v_row.peak_tier,
            v_row.last_active_at,
            0;
        RETURN;
    END IF;

    v_new_effective := v_decayed + v_credited::double precision;
    v_new_lifetime := v_row.lifetime_seconds + v_credited;
    v_new_tier := public.compute_activity_tier(v_new_effective);
    v_new_peak := GREATEST(v_row.peak_tier, v_new_tier);

    UPDATE public.user_activity_time
    SET
        lifetime_seconds = v_new_lifetime,
        effective_seconds = v_new_effective,
        peak_tier = v_new_peak,
        last_active_at = v_now,
        last_sync_at = v_now,
        updated_at = v_now
    WHERE public.user_activity_time.user_id = v_uid;

    RETURN QUERY SELECT
        v_uid,
        v_new_lifetime,
        v_new_effective,
        v_new_peak,
        v_now,
        v_credited;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_active_time(integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.compute_activity_tier(double precision) TO anon, authenticated;
