-- Carry the accepted quotation's exact financial breakdown into the order.
-- The platform commission remains 0%, so vendor_payable equals grand_total.
CREATE OR REPLACE FUNCTION public.accept_customer_quotation(p_quotation_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_quotation public.quotations%ROWTYPE;
  v_request public.quotation_requests%ROWTYPE;
  v_item public.event_items%ROWTYPE;
  v_version public.quotation_versions%ROWTYPE;
  v_procurement_structure text;
  v_subtotal numeric;
  v_discount numeric;
  v_delivery_charge numeric;
  v_service_charge numeric;
  v_tax numeric;
  v_order_id uuid;
  v_order_number text;
  v_total numeric;
  v_total_items integer;
  v_unawarded_items integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Identify the request first.
  SELECT *
  INTO v_quotation
  FROM public.quotations
  WHERE id = p_quotation_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Quotation not found';
  END IF;

  -- Lock the request first to serialize acceptance and closure.
  SELECT *
  INTO v_request
  FROM public.quotation_requests
  WHERE id = v_quotation.quotation_request_id
  FOR UPDATE;

  IF NOT FOUND OR v_request.customer_id <> v_user_id THEN
    RAISE EXCEPTION 'Request not found or access denied';
  END IF;

  -- Lock quotation after request.
  SELECT *
  INTO v_quotation
  FROM public.quotations
  WHERE id = p_quotation_id
  FOR UPDATE;

  IF NOT FOUND OR v_quotation.quotation_request_id <> v_request.id THEN
    RAISE EXCEPTION 'Quotation not found';
  END IF;

  -- Idempotency check must happen before request-status validation.
  SELECT id
  INTO v_order_id
  FROM public.orders
  WHERE quotation_id = p_quotation_id;

  IF FOUND THEN
    RETURN v_order_id;
  END IF;


  -- Existing orders have already returned above, including after expiry.
  IF v_quotation.valid_until < (clock_timestamp() AT TIME ZONE 'Asia/Dhaka')::date THEN
    RAISE EXCEPTION 'Quotation expired';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.vendors v
    WHERE v.id = v_quotation.vendor_id
      AND v.status = 'verified'::public.vendor_status
  ) THEN
    RAISE EXCEPTION 'Vendor is no longer verified';
  END IF;

  IF v_request.status <> 'open' THEN
    RAISE EXCEPTION 'This request is no longer open';
  END IF;

  IF v_quotation.status <> 'sent' THEN
    RAISE EXCEPTION 'Only sent quotations can be accepted';
  END IF;

  v_total := v_quotation.total_amount;

  IF v_total IS NULL OR v_total <= 0 OR v_total >= 'Infinity'::numeric THEN
    RAISE EXCEPTION 'Invalid quotation amount';
  END IF;

  -- Preserve the accepted quotation's financial breakdown on the order.
  -- Older quotations without a version retain the legacy total-as-subtotal fallback.
  v_subtotal := v_total;
  v_discount := 0;
  v_delivery_charge := 0;
  v_service_charge := 0;
  v_tax := 0;

  IF v_quotation.current_version_id IS NOT NULL THEN
    SELECT *
    INTO v_version
    FROM public.quotation_versions
    WHERE id = v_quotation.current_version_id
      AND quotation_id = v_quotation.id
    FOR SHARE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Current quotation version not found';
    END IF;

    IF abs(COALESCE(v_version.total_amount, v_total) - v_total) <> 0 THEN
      RAISE EXCEPTION 'Quotation total does not match its current version';
    END IF;

    v_subtotal := COALESCE(v_version.subtotal, v_total);
    v_discount := COALESCE(v_version.discount, 0);
    v_delivery_charge := COALESCE(v_version.delivery_charge, 0);
    v_service_charge := COALESCE(v_version.service_charge, 0);
    v_tax := COALESCE(v_version.tax, 0);

    IF (SELECT sum(round(quantity * unit_price, 2)) FROM public.quotation_items
        WHERE quotation_version_id = v_version.id) IS DISTINCT FROM v_subtotal THEN
      RAISE EXCEPTION 'Quotation line items do not match subtotal';
    END IF;

    IF v_subtotal < 0 OR v_discount < 0 OR v_delivery_charge < 0
       OR v_service_charge < 0 OR v_tax < 0
       OR abs(v_total - (v_subtotal + v_service_charge + v_delivery_charge - v_discount + v_tax)) <> 0 THEN
      RAISE EXCEPTION 'Quotation financial breakdown is invalid';
    END IF;
  END IF;

  IF v_request.event_id IS NOT NULL THEN
    SELECT e.procurement_structure INTO v_procurement_structure
    FROM public.events e
    WHERE e.id = v_request.event_id;

    IF v_procurement_structure = 'item_wise'
       AND v_quotation.event_item_id IS NULL THEN
      RAISE EXCEPTION 'This event requires item-wise quotation acceptance';
    ELSIF v_procurement_structure = 'complete'
       AND v_quotation.event_item_id IS NOT NULL THEN
      RAISE EXCEPTION 'This event accepts complete-order quotations only';
    END IF;
  ELSIF v_quotation.event_item_id IS NOT NULL THEN
    RAISE EXCEPTION 'An event item cannot be accepted for a non-event request';
  END IF;

  -- Award the requested item, if this is an item-wise quotation.
  IF v_quotation.event_item_id IS NOT NULL THEN
    SELECT *
    INTO v_item
    FROM public.event_items
    WHERE id = v_quotation.event_item_id
      AND quotation_request_id = v_request.id
      AND event_id IS NOT DISTINCT FROM v_request.event_id
    FOR UPDATE;

    IF NOT FOUND OR v_item.status <> 'open' THEN
      RAISE EXCEPTION 'This event item is no longer available';
    END IF;

    UPDATE public.event_items
    SET
      status = 'awarded',
      updated_at = now()
    WHERE id = v_item.id;
  END IF;

  v_order_number :=
    'ORD-' ||
    to_char(clock_timestamp(), 'YYMMDDHH24MISS') ||
    '-' ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  -- Commission is 0% for now.
  INSERT INTO public.orders (
    order_number,
    customer_id,
    corporate_account_id,
    vendor_id,
    quotation_id,
    event_id,
    event_item_id,
    package_id,
    event_type,
    event_date,
    event_time,
    guest_count,
    delivery_address,
    special_instructions,
    status,
    payment_status,
    subtotal,
    discount_total,
    delivery_charge,
    service_charge,
    tax_total,
    platform_commission,
    vendor_payable,
    grand_total,
    currency,
    ordering_method
  )
  VALUES (
    v_order_number,
    v_user_id,
    v_request.corporate_account_id,
    v_quotation.vendor_id,
    v_quotation.id,
    v_request.event_id,
    v_quotation.event_item_id,
    v_request.package_id,
    v_request.event_type,
    v_request.event_date,
    v_request.event_time,
    v_request.guest_count,
    v_request.event_location,
    v_request.additional_instructions,
    'awaiting_confirmation',
    'unpaid',
    v_subtotal,
    v_discount,
    v_delivery_charge,
    v_service_charge,
    v_tax,
    0,
    v_total,
    v_total,
    COALESCE(v_quotation.currency, 'BDT'),
    v_request.ordering_method
  )
  RETURNING id INTO v_order_id;

  -- Copy the accepted quotation's current line items into the order.
  IF v_quotation.current_version_id IS NOT NULL THEN
    INSERT INTO public.order_items (
      order_id,
      description,
      quantity,
      unit_price,
      per_person,
      line_total,
      sort_order
    )
    SELECT
      v_order_id,
      description,
      quantity,
      unit_price,
      per_person,
      round(quantity * unit_price, 2),
      sort_order
    FROM public.quotation_items
    WHERE quotation_version_id = v_quotation.current_version_id;
  END IF;

  UPDATE public.quotations
  SET
    status = 'accepted',
    updated_at = now()
  WHERE id = v_quotation.id;

  -- Reject competing quotations within the same procurement scope.
  UPDATE public.quotations
  SET
    status = 'rejected',
    updated_at = now()
  WHERE quotation_request_id = v_request.id
    AND id <> v_quotation.id
    AND status IN ('draft', 'sent')
    AND (
      (
        v_quotation.event_item_id IS NOT NULL
        AND event_item_id = v_quotation.event_item_id
      )
      OR
      (
        v_quotation.event_item_id IS NULL
        AND event_item_id IS NULL
      )
    );

  IF v_quotation.event_item_id IS NOT NULL THEN
    -- Convert only when every item belonging to this request is awarded.
    SELECT
      COUNT(*),
      COUNT(*) FILTER (WHERE status <> 'awarded')
    INTO
      v_total_items,
      v_unawarded_items
    FROM public.event_items
    WHERE quotation_request_id = v_request.id;

    IF v_total_items > 0 AND v_unawarded_items = 0 THEN
      UPDATE public.quotation_requests
      SET
        status = 'converted',
        updated_at = now()
      WHERE id = v_request.id
        AND status = 'open';
    END IF;
  ELSE
    -- A request-level acceptance converts the whole request.
    UPDATE public.quotation_requests
    SET
      status = 'converted',
      updated_at = now()
    WHERE id = v_request.id
      AND status = 'open';
  END IF;

  INSERT INTO public.order_status_history (
    order_id,
    from_status,
    to_status,
    changed_by,
    note
  )
  VALUES (
    v_order_id,
    NULL,
    'awaiting_confirmation',
    v_user_id,
    'Order created from accepted quotation; platform commission is currently 0%'
  );

  RETURN v_order_id;
END;
$function$;
