CREATE OR REPLACE FUNCTION public.get_verified_vendor_contact(p_vendor_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_contact uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.vendors v
    WHERE v.id = p_vendor_id
      AND v.status::text IN ('verified','approved')
  ) THEN
    RETURN NULL;
  END IF;

  -- Only a customer who owns a request with an actual quotation from this
  -- vendor may resolve a vendor member ID for the in-request messaging link.
  IF NOT EXISTS (
    SELECT 1
    FROM public.quotations q
    JOIN public.quotation_requests qr
      ON qr.id = q.quotation_request_id
    WHERE q.vendor_id = p_vendor_id
      AND qr.customer_id = v_uid
  ) THEN
    RETURN NULL;
  END IF;

  SELECT vm.user_id
    INTO v_contact
  FROM public.vendor_members vm
  WHERE vm.vendor_id = p_vendor_id
    AND vm.is_active = true
  ORDER BY CASE vm.role
    WHEN 'owner' THEN 0
    WHEN 'manager' THEN 1
    ELSE 2
  END, vm.created_at
  LIMIT 1;

  RETURN v_contact;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_verified_vendor_contact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_verified_vendor_contact(uuid) TO authenticated;
