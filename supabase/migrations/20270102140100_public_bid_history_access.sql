-- Retain read-only access to a public request for the active membership of
-- a vendor whose genuine quotation was submitted while it was available.
-- No write grants, new table visibility or anonymous access.
CREATE OR REPLACE FUNCTION private.is_quoted_public_vendor_for_request(p_request_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.quotation_requests r
    JOIN public.quotations q ON q.quotation_request_id = r.id
    JOIN public.vendor_members vm ON vm.vendor_id = q.vendor_id
    WHERE r.id = p_request_id
      AND r.is_public IS TRUE
      AND q.status::text <> 'draft'
      AND vm.user_id = auth.uid()
      AND vm.is_active IS TRUE
      AND NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_suspended IS TRUE
      )
  );
$function$;
REVOKE ALL ON FUNCTION private.is_quoted_public_vendor_for_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_quoted_public_vendor_for_request(uuid) TO authenticated;

CREATE POLICY qr_quoted_public_vendor_select ON public.quotation_requests
  FOR SELECT TO authenticated USING (private.is_quoted_public_vendor_for_request(id));

CREATE POLICY ei_quoted_public_vendor_select ON public.event_items
  FOR SELECT TO authenticated USING (private.is_quoted_public_vendor_for_request(quotation_request_id));

CREATE POLICY events_quoted_public_vendor_select ON public.events
  FOR SELECT TO authenticated USING (
    EXISTS (
      SELECT 1 FROM public.quotation_requests qr
      WHERE qr.event_id = events.id AND private.is_quoted_public_vendor_for_request(qr.id)
    )
  );
