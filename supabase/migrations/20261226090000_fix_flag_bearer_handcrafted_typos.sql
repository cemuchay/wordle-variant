-- 169_fix_flag_bearer_handcrafted_typos.sql
-- Fixes 3 factually contradictory beginner Flags rows originally seeded by
-- 109_seed_beginner_handcrafted.sql (Ukraine horizontal vs vertical,
-- Scotland white-on-blue saltire vs red-and-white, and China "entirely red").
-- Fully idempotent and safe against the unique constraint on prompt.

DO $$
BEGIN
   -- 1. China: "entirely red" -> specific five yellow stars description
   UPDATE public.wordup_handcrafted_questions
   SET
      prompt = 'Which country has a red flag with five yellow stars in the upper-left corner?',
      explanation = 'China''s flag is red with one large yellow star and four smaller yellow stars in the upper-left corner.'
   WHERE category = 'flag_bearer'
     AND prompt = 'Which country flag is entirely red?'
     AND NOT EXISTS (
        SELECT 1
        FROM public.wordup_handcrafted_questions
        WHERE prompt = 'Which country has a red flag with five yellow stars in the upper-left corner?'
     );

   DELETE FROM public.wordup_handcrafted_questions
   WHERE category = 'flag_bearer'
     AND prompt = 'Which country flag is entirely red?';

   -- 2. Ukraine: "vertical blue and yellow stripes" -> horizontal bands
   UPDATE public.wordup_handcrafted_questions
   SET
      prompt = 'Which country flag has two horizontal bands of blue over yellow?',
      explanation = 'Ukraine''s flag features two equal horizontal bands: blue on top and yellow on the bottom.'
   WHERE category = 'flag_bearer'
     AND prompt = 'Which country flag has vertical blue and yellow stripes?'
     AND NOT EXISTS (
        SELECT 1
        FROM public.wordup_handcrafted_questions
        WHERE prompt = 'Which country flag has two horizontal bands of blue over yellow?'
     );

   DELETE FROM public.wordup_handcrafted_questions
   WHERE category = 'flag_bearer'
     AND prompt = 'Which country flag has vertical blue and yellow stripes?';

   -- 3. Scotland: "red and white diagonal cross" -> white diagonal cross on blue
   UPDATE public.wordup_handcrafted_questions
   SET
      prompt = 'Which country flag features a white diagonal cross (saltire) on a blue background?',
      explanation = 'Scotland''s flag (the St Andrew''s Cross) is a white diagonal cross on a blue background.'
   WHERE category = 'flag_bearer'
     AND prompt = 'Which country flag has a red and white diagonal cross?'
     AND NOT EXISTS (
        SELECT 1
        FROM public.wordup_handcrafted_questions
        WHERE prompt = 'Which country flag features a white diagonal cross (saltire) on a blue background?'
     );

   DELETE FROM public.wordup_handcrafted_questions
   WHERE category = 'flag_bearer'
     AND prompt = 'Which country flag has a red and white diagonal cross?';
END $$;
