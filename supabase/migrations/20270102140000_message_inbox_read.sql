-- One participant-scoped read for the inbox and already-authorized names.
-- SECURITY INVOKER keeps messages and profiles RLS in force.
CREATE OR REPLACE FUNCTION public.get_my_message_inbox()
RETURNS TABLE (
  id uuid,
  sender_id uuid,
  recipient_id uuid,
  quotation_request_id uuid,
  body text,
  created_at timestamptz,
  is_read boolean,
  partner_name text
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO ''
AS $function$
  WITH viewer AS (
    SELECT auth.uid() AS uid
  ),
  recent AS MATERIALIZED (
    SELECT m.id, m.sender_id, m.recipient_id, m.quotation_request_id,
           m.body, m.created_at, m.is_read,
           CASE WHEN m.sender_id = v.uid THEN m.recipient_id ELSE m.sender_id END AS partner_id
    FROM public.messages m
    CROSS JOIN viewer v
    WHERE v.uid IS NOT NULL
      AND (m.sender_id = v.uid OR m.recipient_id = v.uid)
      AND NOT EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = v.uid AND p.is_suspended IS TRUE
      )
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT 1000
  ),
  partner_ids AS (
    SELECT DISTINCT r.partner_id FROM recent r
  ),
  numbered AS (
    SELECT p.partner_id, (row_number() OVER (ORDER BY p.partner_id) - 1) / 100 AS batch
    FROM partner_ids p
  ),
  batches AS (
    SELECT array_agg(n.partner_id ORDER BY n.partner_id) AS ids FROM numbered n GROUP BY n.batch
  ),
  names AS (
    SELECT x.user_id, x.display_name
    FROM batches b
    CROSS JOIN LATERAL public.get_message_partner_names(b.ids) x
  )
  SELECT r.id, r.sender_id, r.recipient_id, r.quotation_request_id,
         r.body, r.created_at, r.is_read, n.display_name
  FROM recent r
  LEFT JOIN names n ON n.user_id = r.partner_id
  ORDER BY r.created_at DESC, r.id DESC;
$function$;

REVOKE ALL ON FUNCTION public.get_my_message_inbox() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_message_inbox() TO authenticated;
