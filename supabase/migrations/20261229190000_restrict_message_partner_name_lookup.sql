-- Restrict message partner name lookup to users who actually share a conversation.
CREATE OR REPLACE FUNCTION public.get_message_partner_names(p_user_ids uuid[])
RETURNS TABLE(user_id uuid, display_name text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_user_ids IS NULL OR cardinality(p_user_ids) > 100 THEN
    RAISE EXCEPTION 'Invalid partner list';
  END IF;

  RETURN QUERY
  WITH allowed_partners AS (
    SELECT DISTINCT
      CASE WHEN m.sender_id = v_uid THEN m.recipient_id ELSE m.sender_id END AS partner_id
    FROM public.messages m
    WHERE (m.sender_id = v_uid OR m.recipient_id = v_uid)
      AND (
        m.sender_id = ANY(p_user_ids)
        OR m.recipient_id = ANY(p_user_ids)
      )
  )
  SELECT
    a.partner_id,
    COALESCE(
      (
        SELECT v.business_name
        FROM public.vendor_members vm
        JOIN public.vendors v ON v.id = vm.vendor_id
        WHERE vm.user_id = a.partner_id
          AND vm.is_active = true
          AND v.status::text IN ('verified', 'approved')
        ORDER BY vm.created_at NULLS LAST
        LIMIT 1
      ),
      NULLIF(btrim(p.full_name), ''),
      NULLIF(btrim(p.org_name), ''),
      'User'
    ) AS display_name
  FROM allowed_partners a
  LEFT JOIN public.profiles p ON p.id = a.partner_id
  WHERE a.partner_id = ANY(p_user_ids);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_message_partner_names(uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_message_partner_names(uuid[]) TO authenticated;
