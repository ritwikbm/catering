-- Requires messages.is_read. Keep the existing partner-wide RPC for older clients.
CREATE OR REPLACE FUNCTION public.send_request_message(p_recipient_id uuid, p_request_id uuid, p_body text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_customer_id uuid;
  v_message_id uuid;
  v_is_vendor_participant boolean := false;
  v_is_recipient_participant boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended IS TRUE) THEN
    RAISE EXCEPTION 'Account suspended' USING ERRCODE = '42501';
  END IF;

  IF p_recipient_id IS NULL OR p_recipient_id = v_uid OR p_request_id IS NULL
     OR NULLIF(btrim(p_body), '') IS NULL OR char_length(p_body) > 10000 THEN
    RAISE EXCEPTION 'Invalid message details';
  END IF;

  SELECT r.customer_id
    INTO v_customer_id
  FROM public.quotation_requests r
  WHERE r.id = p_request_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  IF v_uid = v_customer_id THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.quotation_recipients qr
      JOIN public.vendor_members vm
        ON vm.vendor_id = qr.vendor_id
       AND vm.is_active = true
      WHERE qr.quotation_request_id = p_request_id
        AND vm.user_id = p_recipient_id
    ) OR EXISTS (
      SELECT 1
      FROM public.quotations q
      JOIN public.vendor_members vm
        ON vm.vendor_id = q.vendor_id
       AND vm.is_active = true
      WHERE q.quotation_request_id = p_request_id
        AND (
          q.status = 'sent'
          OR (
            q.status = 'accepted' AND EXISTS (
              SELECT 1 FROM public.orders o
              WHERE o.quotation_id = q.id
                AND o.customer_id = v_customer_id
                AND o.vendor_id = q.vendor_id
            )
          )
        )
        AND vm.user_id = p_recipient_id
    ) INTO v_is_recipient_participant;

    IF NOT v_is_recipient_participant THEN
      RAISE EXCEPTION 'Recipient is not a vendor participating in this request';
    END IF;
  ELSE
    IF p_recipient_id <> v_customer_id THEN
      RAISE EXCEPTION 'Messages must be sent to the request owner';
    END IF;

    SELECT EXISTS (
      SELECT 1
      FROM public.vendor_members vm
      WHERE vm.user_id = v_uid
        AND vm.is_active = true
        AND (
          EXISTS (
            SELECT 1 FROM public.quotation_recipients qr
            WHERE qr.quotation_request_id = p_request_id
              AND qr.vendor_id = vm.vendor_id
          )
          OR EXISTS (
            SELECT 1 FROM public.quotations q
            WHERE q.quotation_request_id = p_request_id
              AND q.vendor_id = vm.vendor_id
              AND (
                q.status = 'sent'
                OR (
                  q.status = 'accepted' AND EXISTS (
                    SELECT 1 FROM public.orders o
                    WHERE o.quotation_id = q.id
                      AND o.customer_id = v_customer_id
                      AND o.vendor_id = q.vendor_id
                  )
                )
              )
          )
        )
    ) INTO v_is_vendor_participant;

    IF NOT v_is_vendor_participant THEN
      RAISE EXCEPTION 'Only a participating vendor can message the request owner';
    END IF;
  END IF;

  INSERT INTO public.messages(sender_id, recipient_id, quotation_request_id, body)
  VALUES (v_uid, p_recipient_id, p_request_id, btrim(p_body))
  RETURNING id INTO v_message_id;

  RETURN v_message_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_message_thread_read(p_partner_id uuid, p_request_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_updated integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND is_suspended IS TRUE) THEN
    RAISE EXCEPTION 'Account suspended' USING ERRCODE = '42501';
  END IF;

  IF p_partner_id IS NULL OR p_partner_id = v_uid THEN
    RAISE EXCEPTION 'Invalid conversation partner';
  END IF;

  UPDATE public.messages
  SET is_read = true
  WHERE recipient_id = v_uid
    AND sender_id = p_partner_id
    AND quotation_request_id IS NOT DISTINCT FROM p_request_id
    AND is_read = false;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$function$;

REVOKE ALL ON FUNCTION public.mark_message_thread_read(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_message_thread_read(uuid, uuid) TO authenticated;
