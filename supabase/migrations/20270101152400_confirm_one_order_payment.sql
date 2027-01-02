CREATE OR REPLACE FUNCTION public.confirm_manual_payment(p_payment_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_pay record;
  v_from_status public.order_status;
  v_order public.orders%ROWTYPE;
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
  SELECT o.* INTO v_order
  FROM public.orders o
  WHERE o.id = v_pay.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'associated order not found';
  END IF;

  -- Do not confirm payments for cancelled or refunded orders.
  v_from_status := v_order.status;
  IF v_order.payment_status IN ('paid', 'refunded') THEN
    RAISE EXCEPTION 'Order already settled';
  END IF;
  IF v_order.grand_total IS NULL OR v_order.grand_total <= 0 OR v_order.grand_total >= 'Infinity'::numeric
     OR v_pay.amount IS DISTINCT FROM v_order.grand_total
     OR v_pay.currency IS DISTINCT FROM coalesce(v_order.currency, 'BDT') THEN
    RAISE EXCEPTION 'Payment does not match order';
  END IF;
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
