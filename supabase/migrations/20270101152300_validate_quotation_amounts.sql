CREATE OR REPLACE FUNCTION public.submit_vendor_quotation(p_request_id uuid, p_vendor_id uuid, p_event_item_id uuid, p_payload jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_request public.quotation_requests%ROWTYPE;
  v_procurement_structure text;
  v_vendor public.vendors%ROWTYPE;
  v_event_item public.event_items%ROWTYPE;
  v_quotation public.quotations%ROWTYPE;
  v_quotation_id uuid;
  v_version_id uuid;
  v_version_number integer;
  v_item jsonb;
  v_items jsonb;
  v_description text;
  v_quantity numeric;
  v_unit_price numeric;
  v_per_person boolean;
  v_sort_order integer := 0;
  v_subtotal numeric;
  v_service_charge numeric;
  v_delivery_charge numeric;
  v_discount numeric;
  v_tax numeric;
  v_total numeric;
  v_line_subtotal numeric := 0;
  v_valid_until date;
  v_payment_terms text;
  v_special_conditions text;
  v_notes text;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_payload IS NULL OR jsonb_typeof(p_payload) <> 'object' THEN
    RAISE EXCEPTION 'Invalid quotation payload';
  END IF;

  v_subtotal := (p_payload->>'subtotal')::numeric;
  v_service_charge := COALESCE((p_payload->>'service_charge')::numeric,0);
  v_delivery_charge := COALESCE((p_payload->>'delivery_charge')::numeric,0);
  v_discount := COALESCE((p_payload->>'discount')::numeric,0);
  v_tax := COALESCE((p_payload->>'tax')::numeric,0);
  v_total := (p_payload->>'total_amount')::numeric;
  v_valid_until := NULLIF(p_payload->>'valid_until','')::date;
  v_payment_terms := NULLIF(p_payload->>'payment_terms','');
  v_special_conditions := NULLIF(p_payload->>'special_conditions','');
  v_notes := NULLIF(p_payload->>'notes','');
  v_items := COALESCE(p_payload->'items','[]'::jsonb);

  IF v_valid_until < (clock_timestamp() AT TIME ZONE 'Asia/Dhaka')::date THEN
    RAISE EXCEPTION 'Quotation expired';
  END IF;
  IF EXISTS (
    SELECT FROM unnest(ARRAY[v_subtotal,v_total,v_service_charge,v_delivery_charge,v_tax,v_discount]) AS n
    WHERE n IS NULL OR n < 0 OR n > 9999999999.99 OR n <> round(n,2)
  ) THEN RAISE EXCEPTION 'Invalid quotation amounts'; END IF;

  IF v_subtotal < 0 OR v_service_charge < 0 OR v_delivery_charge < 0
     OR v_discount < 0 OR v_tax < 0 OR v_total <= 0 THEN
    RAISE EXCEPTION 'Invalid quotation amounts';
  END IF;
  IF v_discount > v_subtotal + v_service_charge + v_delivery_charge THEN
    RAISE EXCEPTION 'Discount exceeds the pre-tax quotation amount';
  END IF;
  IF abs(v_total - (v_subtotal + v_service_charge + v_delivery_charge - v_discount + v_tax)) <> 0 THEN
    RAISE EXCEPTION 'Invalid quotation total';
  END IF;
  IF jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items)=0 THEN
    RAISE EXCEPTION 'At least one quotation line item is required';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items)
  LOOP
    IF jsonb_typeof(v_item)<>'object' THEN RAISE EXCEPTION 'Invalid quotation line item'; END IF;
    v_description := NULLIF(btrim(v_item->>'description'),'');
    v_quantity := (v_item->>'quantity')::numeric;
    v_unit_price := (v_item->>'unit_price')::numeric;
    IF v_description IS NULL OR length(v_description)>500 OR v_quantity IS NULL OR v_quantity<=0 OR v_unit_price IS NULL OR v_unit_price<0 THEN
      RAISE EXCEPTION 'Invalid quotation line item values';
    END IF;
    IF v_quantity > 99999999.99 OR v_unit_price > 99999999.99 OR
       v_quantity <> round(v_quantity,2) OR v_unit_price <> round(v_unit_price,2) THEN
      RAISE EXCEPTION 'Invalid quotation line item precision';
    END IF;
    v_line_subtotal := v_line_subtotal + round(v_quantity*v_unit_price,2);
  END LOOP;
  IF abs(v_line_subtotal-v_subtotal)<>0 THEN
    RAISE EXCEPTION 'Quotation line items do not match subtotal';
  END IF;

  SELECT * INTO v_request FROM public.quotation_requests WHERE id=p_request_id FOR UPDATE;
  IF NOT FOUND OR v_request.status<>'open' THEN RAISE EXCEPTION 'Request is not open'; END IF;

  IF v_request.event_id IS NOT NULL THEN
    SELECT e.procurement_structure INTO v_procurement_structure
    FROM public.events e WHERE e.id=v_request.event_id;
    IF v_procurement_structure='item_wise' AND p_event_item_id IS NULL THEN
      RAISE EXCEPTION 'This event requires item-wise quotations';
    ELSIF v_procurement_structure='complete' AND p_event_item_id IS NOT NULL THEN
      RAISE EXCEPTION 'This event accepts complete-order quotations only';
    END IF;
  ELSIF p_event_item_id IS NOT NULL THEN
    RAISE EXCEPTION 'An event item is required for item-specific quotations';
  END IF;

  SELECT * INTO v_vendor FROM public.vendors
  WHERE id=p_vendor_id AND status='verified'::public.vendor_status;
  IF NOT FOUND THEN RAISE EXCEPTION 'Vendor is not verified'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.vendor_members vm
    WHERE vm.vendor_id=p_vendor_id AND vm.user_id=v_user_id AND vm.is_active=true
  ) THEN RAISE EXCEPTION 'Not authorized for this vendor'; END IF;

  IF NOT v_request.is_public AND NOT EXISTS (
    SELECT 1 FROM public.quotation_recipients qr
    WHERE qr.quotation_request_id=p_request_id AND qr.vendor_id=p_vendor_id
  ) THEN RAISE EXCEPTION 'This request is not available to this vendor'; END IF;

  IF p_event_item_id IS NOT NULL THEN
    SELECT * INTO v_event_item FROM public.event_items
    WHERE id=p_event_item_id AND quotation_request_id=p_request_id
      AND event_id IS NOT DISTINCT FROM v_request.event_id
    FOR UPDATE;
    IF NOT FOUND OR v_event_item.status<>'open' THEN RAISE EXCEPTION 'Event item is not available'; END IF;
    IF COALESCE(cardinality(v_event_item.eligible_vendor_types),0)>0
       AND NOT (v_vendor.business_type=ANY(v_event_item.eligible_vendor_types)) THEN
      RAISE EXCEPTION 'Vendor is not eligible for this event item';
    END IF;
  END IF;

  SELECT * INTO v_quotation FROM public.quotations
  WHERE quotation_request_id=p_request_id AND vendor_id=p_vendor_id
    AND event_item_id IS NOT DISTINCT FROM p_event_item_id
  FOR UPDATE;

  IF FOUND THEN
    IF v_quotation.status NOT IN ('draft','sent') THEN
      RAISE EXCEPTION 'This quotation can no longer be revised';
    END IF;
    v_quotation_id:=v_quotation.id;
  ELSE
    INSERT INTO public.quotations(
      quotation_request_id,vendor_id,event_item_id,status,total_amount,
      valid_until,payment_terms,special_conditions
    ) VALUES (
      p_request_id,p_vendor_id,p_event_item_id,'draft',v_total,
      v_valid_until,v_payment_terms,v_special_conditions
    ) RETURNING id INTO v_quotation_id;
  END IF;

  SELECT COALESCE(MAX(version_number),0)+1 INTO v_version_number
  FROM public.quotation_versions WHERE quotation_id=v_quotation_id;

  INSERT INTO public.quotation_versions(
    quotation_id,version_number,total_amount,subtotal,service_charge,
    delivery_charge,discount,tax,notes,created_by
  ) VALUES (
    v_quotation_id,v_version_number,v_total,v_subtotal,v_service_charge,
    v_delivery_charge,v_discount,v_tax,v_notes,v_user_id
  ) RETURNING id INTO v_version_id;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items)
  LOOP
    v_description:=NULLIF(btrim(v_item->>'description'),'');
    v_quantity:=(v_item->>'quantity')::numeric;
    v_unit_price:=(v_item->>'unit_price')::numeric;
    v_per_person:=COALESCE((v_item->>'per_person')::boolean,false);

    INSERT INTO public.quotation_items(
      quotation_version_id,description,quantity,unit_price,per_person,sort_order
    ) VALUES (
      v_version_id,v_description,v_quantity,v_unit_price,v_per_person,v_sort_order
    );
    v_sort_order:=v_sort_order+1;
  END LOOP;

  UPDATE public.quotations
  SET current_version_id=v_version_id,status='sent',total_amount=v_total,
      valid_until=v_valid_until,payment_terms=v_payment_terms,
      special_conditions=v_special_conditions,updated_at=now()
  WHERE id=v_quotation_id;

  UPDATE public.quotation_recipients SET status='quoted'
  WHERE quotation_request_id=p_request_id AND vendor_id=p_vendor_id;

  RETURN v_quotation_id;
END;
$function$
;
-- Catalog message functions. No hosted calls.
CREATE OR REPLACE FUNCTION public.send_direct_message(p_recipient_id uuid, p_body text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_sender_is_vendor boolean;
  v_message_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF p_recipient_id IS NULL OR p_recipient_id = v_uid
     OR NULLIF(btrim(p_body),'') IS NULL OR char_length(p_body)>10000 THEN
    RAISE EXCEPTION 'Invalid message details';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.vendor_members vm
    WHERE vm.user_id=v_uid AND vm.is_active=true
  ) INTO v_sender_is_vendor;

  IF v_sender_is_vendor THEN
    -- A vendor may only reply after the customer initiated this direct thread.
    IF NOT EXISTS (
      SELECT 1 FROM public.messages m
      WHERE m.sender_id=p_recipient_id
        AND m.recipient_id=v_uid
        AND m.quotation_request_id IS NULL
    ) THEN
      RAISE EXCEPTION 'A vendor can only reply to a customer-initiated conversation';
    END IF;
  ELSE
    -- Customers may initiate a direct conversation with a verified vendor member.
    IF NOT EXISTS (
      SELECT 1
      FROM public.vendor_members vm
      JOIN public.vendors v ON v.id=vm.vendor_id
      WHERE vm.user_id=p_recipient_id
        AND vm.is_active=true
        AND v.status::text IN ('verified','approved')
    ) THEN
      RAISE EXCEPTION 'Recipient is not an active member of a verified vendor';
    END IF;
  END IF;

  INSERT INTO public.messages(sender_id,recipient_id,body)
  VALUES (v_uid,p_recipient_id,btrim(p_body))
  RETURNING id INTO v_message_id;

  RETURN v_message_id;
END;
$function$;
