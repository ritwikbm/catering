-- Local fixture only. Minimal synthetic privileges and dependencies for catalog RPCs.
create type payment_method as enum ('bkash','nagad','card','bank_transfer','cash','manual');
create table payments(id uuid primary key default gen_random_uuid(),order_id uuid,method payment_method,
  status payment_status, amount numeric,currency text,provider_ref text,idempotency_key text unique,
  initiated_at timestamptz,completed_at timestamptz,metadata jsonb);
create table vendor_documents(vendor_id uuid,file_path text,file_url text);
create table reviews(order_id uuid,customer_id uuid,vendor_id uuid,rating integer);
create table disputes(order_id uuid,customer_id uuid,vendor_id uuid,raised_by uuid);
create table fixture_admin(id uuid);
create function is_admin() returns boolean language sql security definer as $$select exists(select from public.fixture_admin where id=auth.uid())$$;
create function is_vendor_member(v uuid) returns boolean language sql as $$select exists(select from public.vendor_members where vendor_id=v and user_id=auth.uid() and is_active)$$;
grant insert on reviews,disputes,vendor_documents to authenticated;
grant select on orders to authenticated;
alter table reviews enable row level security;
alter table disputes enable row level security;
alter table vendor_documents enable row level security;
create policy reviews_customer_insert on reviews for insert with check (customer_id=auth.uid() and exists(select from orders o where o.id=reviews.order_id and o.customer_id=auth.uid() and o.vendor_id=reviews.vendor_id and o.status in ('delivered','completed')));
create policy disputes_insert on disputes for insert with check (raised_by=auth.uid() and customer_id=auth.uid() and exists(select from orders o where o.id=disputes.order_id and o.customer_id=auth.uid() and o.vendor_id=disputes.vendor_id));
create policy vendor_docs_owner_insert on vendor_documents for insert with check (exists(select from vendor_members vm where vm.vendor_id=vendor_documents.vendor_id and vm.user_id=auth.uid() and vm.is_active and vm.role='owner'));
CREATE OR REPLACE FUNCTION public.confirm_manual_payment(p_payment_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_pay record;
  v_from_status public.order_status;
BEGIN
  -- Only admins can confirm manual payments.
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'admin only';
  END IF;

  -- Lock payment to prevent concurrent confirmation.
  SELECT *
  INTO v_pay
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'payment not found';
  END IF;

  -- Idempotency: do not process an already paid payment again.
  IF v_pay.status = 'paid' THEN
    RETURN;
  END IF;

  -- Only valid submitted payment states can be confirmed.
  IF v_pay.status NOT IN ('pending', 'initiated', 'authorized') THEN
    RAISE EXCEPTION 'payment cannot be confirmed from status: %',
      v_pay.status;
  END IF;

  -- Lock order and capture its actual previous status.
  SELECT o.status
  INTO v_from_status
  FROM public.orders o
  WHERE o.id = v_pay.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'associated order not found';
  END IF;

  -- Do not confirm payments for cancelled or refunded orders.
  IF v_from_status IN ('cancelled', 'refunded') THEN
    RAISE EXCEPTION 'cannot confirm payment for cancelled or refunded order';
  END IF;

  -- Mark payment as paid.
  UPDATE public.payments
  SET
    status = 'paid',
    completed_at = now()
  WHERE id = p_payment_id;

  -- Confirm the order without regressing an advanced status.
  IF v_from_status IN (
    'draft',
    'pending_vendor_confirmation',
    'awaiting_payment',
    'awaiting_confirmation'
  ) THEN

    UPDATE public.orders
    SET
      payment_status = 'paid',
      status = 'confirmed',
      updated_at = now()
    WHERE id = v_pay.order_id;

    -- Record the actual status transition.
    INSERT INTO public.order_status_history (
      order_id,
      from_status,
      to_status,
      changed_by,
      note
    )
    VALUES (
      v_pay.order_id,
      v_from_status,
      'confirmed',
      auth.uid(),
      'Manual payment confirmed by admin'
    );

  ELSE
    -- Preserve an already advanced order status.
    UPDATE public.orders
    SET
      payment_status = 'paid',
      updated_at = now()
    WHERE id = v_pay.order_id;
  END IF;

END;
$function$;
CREATE OR REPLACE FUNCTION public.submit_manual_payment(p_order_id uuid, p_method payment_method, p_provider_ref text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid;
  v_order public.orders%ROWTYPE;
  v_provider_ref text;
  v_idempotency_key text;
  v_existing_payment public.payments%ROWTYPE;
  v_payment_id uuid;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  v_provider_ref := btrim(COALESCE(p_provider_ref, ''));

  IF length(v_provider_ref) < 3 THEN
    RAISE EXCEPTION 'A valid payment reference is required.';
  END IF;

  IF p_method IS NULL THEN
    RAISE EXCEPTION 'Payment method is required.';
  END IF;

  SELECT *
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.customer_id <> v_user_id THEN
    RAISE EXCEPTION 'You are not authorized to submit payment for this order.';
  END IF;

  -- Same method and reference must never be reused.
  SELECT *
  INTO v_existing_payment
  FROM public.payments
  WHERE method = p_method
    AND lower(btrim(provider_ref)) = lower(v_provider_ref)
  LIMIT 1;

  IF FOUND THEN
    IF v_existing_payment.order_id = p_order_id
       AND v_existing_payment.status::text IN ('initiated', 'authorized', 'paid') THEN
      RETURN v_existing_payment.id;
    END IF;

    RAISE EXCEPTION 'This payment reference has already been used.';
  END IF;

  IF v_order.payment_status::text IN ('paid', 'refunded') THEN
    RAISE EXCEPTION 'This order does not accept another payment.';
  END IF;

  IF v_order.status::text IN ('cancelled', 'refunded') THEN
    RAISE EXCEPTION 'Payment cannot be submitted for this order.';
  END IF;

  -- Deterministic key makes repeated submissions idempotent.
  v_idempotency_key := md5(
    p_method::text || ':' || lower(v_provider_ref)
  );

  INSERT INTO public.payments (
    order_id,
    method,
    status,
    amount,
    currency,
    provider_ref,
    idempotency_key,
    metadata
  )
  VALUES (
    p_order_id,
    p_method,
    'initiated',
    v_order.grand_total,
    COALESCE(v_order.currency, 'BDT'),
    v_provider_ref,
    v_idempotency_key,
    jsonb_build_object('submitted_by', v_user_id)
  )
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_payment_id;

  IF v_payment_id IS NULL THEN
    SELECT id, order_id
    INTO v_payment_id, v_existing_payment.order_id
    FROM public.payments
    WHERE idempotency_key = v_idempotency_key;

    IF v_existing_payment.order_id <> p_order_id THEN
      RAISE EXCEPTION 'This payment reference has already been used.';
    END IF;

    RETURN v_payment_id;
  END IF;

  UPDATE public.orders
  SET
    payment_status = 'initiated',
    updated_at = now()
  WHERE id = p_order_id;

  RETURN v_payment_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.update_order_status(p_order_id uuid, p_new_status order_status, p_note text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_is_vendor boolean;
  v_is_admin boolean;
  v_is_customer boolean;
  v_allowed boolean := false;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required.'; END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id=p_order_id
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found.'; END IF;

  v_is_admin := public.is_admin();
  v_is_vendor := public.is_vendor_member(v_order.vendor_id);
  v_is_customer := (v_order.customer_id=v_uid);

  IF NOT (v_is_admin OR v_is_vendor OR v_is_customer) THEN
    RAISE EXCEPTION 'Not authorized.';
  END IF;

  IF v_order.status=p_new_status THEN RETURN; END IF;

  IF v_is_admin THEN
    v_allowed := true;
  ELSIF v_is_vendor THEN
    v_allowed :=
      (v_order.status IN ('awaiting_confirmation','pending_vendor_confirmation') AND p_new_status='confirmed')
      OR (v_order.status='confirmed' AND p_new_status='preparing')
      OR (v_order.status='preparing' AND p_new_status='ready_for_dispatch')
      OR (v_order.status='ready_for_dispatch' AND p_new_status='out_for_delivery')
      OR (v_order.status='out_for_delivery' AND p_new_status='delivered')
      OR (v_order.status='delivered' AND p_new_status='completed');
  ELSIF v_is_customer THEN
    v_allowed :=
      p_new_status IN ('cancellation_requested','cancelled')
      AND v_order.status IN (
        'awaiting_confirmation',
        'awaiting_payment',
        'pending_vendor_confirmation',
        'confirmed'
      );
  END IF;

  IF NOT v_allowed THEN RAISE EXCEPTION 'This order status transition is not allowed.'; END IF;

  UPDATE public.orders
  SET status=p_new_status,updated_at=now()
  WHERE id=p_order_id;

  INSERT INTO public.order_status_history(order_id,from_status,to_status,changed_by,note)
  VALUES(p_order_id,v_order.status,p_new_status,v_uid,p_note);
END;
$function$;
