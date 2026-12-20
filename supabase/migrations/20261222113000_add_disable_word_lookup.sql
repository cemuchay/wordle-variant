-- ============================================================================
-- 20261222113000_add_disable_word_lookup.sql
--
-- Enables Word Lookup in challenges by default (FALSE = enabled) and lets
-- challenge creators opt out by setting disable_word_lookup = TRUE.
-- ============================================================================

ALTER TABLE public.challenges
  ADD COLUMN IF NOT EXISTS disable_word_lookup BOOLEAN NOT NULL DEFAULT FALSE;
