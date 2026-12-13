-- 153_drop_stale_get_wordup_entities_v2_overloads.sql
-- Drop stale overloaded signatures of public.get_wordup_entities_v2 left behind
-- by earlier CREATE OR REPLACE migrations (70/88/93 with 3 args, 108 with 4 args).
-- Because PostgreSQL treats different parameter counts as distinct overloads,
-- calling get_wordup_entities_v2 with 4 named arguments (omitting p_difficulty_min
-- and p_exclude_seen) caused PostgREST PGRST203 ambiguity between the 4-arg and
-- 6-arg overloads, breaking Pass-2 entity pool widening.

DROP FUNCTION IF EXISTS public.get_wordup_entities_v2(VARCHAR, UUID[], INT);
DROP FUNCTION IF EXISTS public.get_wordup_entities_v2(VARCHAR, UUID[], INT, INT);

-- Re-assert the single canonical 6-parameter signature with null-safe defaults.
CREATE OR REPLACE FUNCTION public.get_wordup_entities_v2(
    p_category VARCHAR,
    p_user_ids UUID[],
    p_limit_per_type INT DEFAULT 40,
    p_difficulty_max INT DEFAULT NULL,
    p_difficulty_min INT DEFAULT NULL,
    p_exclude_seen BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
    id UUID,
    type VARCHAR,
    label VARCHAR,
    metadata JSONB,
    difficulty INT,
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE,
    total_seen INT
) AS $$
DECLARE
    v_topic_ids UUID[];
BEGIN
    IF p_category = 'english_language' THEN
        SELECT COALESCE(array_agg(t.id), ARRAY[]::UUID[])
        INTO v_topic_ids
        FROM public.topics t
        WHERE t.slug LIKE 'english_%' OR t.slug = 'english_language';
    ELSIF p_category = 'maths' THEN
        SELECT COALESCE(array_agg(t.id), ARRAY[]::UUID[])
        INTO v_topic_ids
        FROM public.topics t
        WHERE t.slug = 'math_fundamentals' OR t.slug = 'maths';
    ELSIF p_category IN ('element_arena', 'periodic-table', 'periodic_table', 'chemistry') THEN
        SELECT COALESCE(array_agg(t.id), ARRAY[]::UUID[])
        INTO v_topic_ids
        FROM public.topics t
        WHERE t.slug = 'chemistry';
    ELSE
        SELECT COALESCE(array_agg(t.id), ARRAY[]::UUID[])
        INTO v_topic_ids
        FROM public.topics t
        WHERE t.slug = p_category;
    END IF;

    RETURN QUERY
    WITH ranked_entities AS (
        SELECT
            e.id,
            p_category AS type,
            e.label,
            COALESCE(
                (
                    SELECT jsonb_object_agg(key, val)
                    FROM (
                        SELECT p.name AS key, f.value AS val
                        FROM public.facts f
                        JOIN public.predicates p ON f.predicate_id = p.id
                        WHERE f.subject_id = e.id
                        UNION ALL
                        SELECT '_entity_type'::varchar AS key, et.name::text AS val
                        FROM public.entity_types et
                        WHERE et.id = e.type_id
                        UNION ALL
                        SELECT 'image'::varchar AS key, max(a.file) AS val
                        FROM public.assets a
                        WHERE a.entity_id = e.id AND a.asset_type = 'image'
                        GROUP BY a.entity_id
                        HAVING count(a.id) = 1
                        UNION ALL
                        SELECT 'images'::varchar AS key, jsonb_agg(a.file)::text AS val
                        FROM public.assets a
                        WHERE a.entity_id = e.id AND a.asset_type = 'image'
                        GROUP BY a.entity_id
                        HAVING count(a.id) > 1
                    ) sub
                    WHERE val IS NOT NULL
                ),
                '{}'::jsonb
            ) AS metadata,
            e.difficulty,
            e.tags,
            e.created_at,
            COALESCE(h.total_occurrences, 0) AS total_seen,
            ROW_NUMBER() OVER (
                PARTITION BY e.type_id
                ORDER BY COALESCE(h.total_occurrences, 0) ASC, random()
            ) AS rank_in_type
        FROM public.entities e
        JOIN public.topics t ON e.topic_id = t.id
        LEFT JOIN (
            SELECT entity_id, SUM(occurrences)::INT AS total_occurrences
            FROM public.wordup_user_entity_history
            WHERE user_id = ANY(p_user_ids)
            GROUP BY entity_id
        ) h ON e.id = h.entity_id
        WHERE e.topic_id = ANY(v_topic_ids)
            AND (p_difficulty_max IS NULL OR e.difficulty <= p_difficulty_max)
            AND (p_difficulty_min IS NULL OR e.difficulty >= p_difficulty_min)
            AND (NOT COALESCE(p_exclude_seen, FALSE) OR h.total_occurrences IS NULL)
    )
    SELECT
        re.id,
        re.type,
        re.label,
        re.metadata,
        re.difficulty,
        re.tags,
        re.created_at,
        re.total_seen
    FROM ranked_entities re
    WHERE re.rank_in_type <= COALESCE(p_limit_per_type, 40);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

NOTIFY pgrst, 'reload schema';
