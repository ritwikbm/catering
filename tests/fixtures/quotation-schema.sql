-- TEST ONLY. Catalog column types and enum values. Synthetic defaults, grants and policies.
create role authenticated;
create role anon;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('fixture.uid',true),'')::uuid$$;
grant usage on schema auth to authenticated;
create type order_status as enum ('draft','pending_vendor_confirmation','quotation_sent','awaiting_customer_acceptance','awaiting_payment','confirmed','preparing','ready_for_dispatch','out_for_delivery','delivered','completed','cancellation_requested','cancelled','disputed','refunded','awaiting_confirmation','in_preparation','ready');
create type payment_status as enum ('pending','initiated','authorized','paid','failed','refunded','partially_refunded','unpaid');
create type quotation_status as enum ('draft','sent','accepted','rejected','expired','withdrawn');
create type vendor_status as enum ('draft','pending_verification','verified','rejected','suspended','action_required','submitted','pending','under_review','approved');
create table event_items (
  id uuid primary key default gen_random_uuid(),
  event_id uuid,
  quotation_request_id uuid,
  customer_id uuid,
  name text,
  quantity numeric,
  unit text,
  notes text,
  eligible_vendor_types text[],
  status text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
);
create table events (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid,
  event_name text,
  event_type text,
  custom_event_type text,
  event_date date,
  event_time text,
  guest_count integer,
  event_location text,
  delivery_location text,
  serving_time text,
  budget_min numeric(12,2),
  budget_max numeric(12,2),
  special_instructions text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  event_code text,
  visibility text,
  procurement_state text,
  procurement_structure text,
  vendor_access text
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid,
  recipient_id uuid,
  quotation_request_id uuid,
  body text,
  created_at timestamp with time zone,
  event_id uuid,
  order_id uuid
);
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid,
  description text,
  quantity numeric(10,2),
  unit_price numeric(10,2),
  per_person boolean,
  line_total numeric(12,2),
  sort_order integer
);
create table order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid,
  from_status order_status,
  to_status order_status,
  changed_by uuid,
  note text,
  created_at timestamp with time zone
);
create table orders (
  id uuid primary key default gen_random_uuid(),
  order_number text,
  customer_id uuid,
  corporate_account_id uuid,
  vendor_id uuid,
  quotation_id uuid,
  status order_status,
  payment_status payment_status,
  event_type text,
  event_date date,
  event_time text,
  guest_count integer,
  delivery_address text,
  delivery_district text,
  delivery_city text,
  delivery_area text,
  special_instructions text,
  subtotal numeric(12,2),
  discount_total numeric(12,2),
  delivery_charge numeric(12,2),
  service_charge numeric(12,2),
  tax_total numeric(12,2),
  platform_commission numeric(12,2),
  vendor_payable numeric(12,2),
  grand_total numeric(12,2),
  currency text,
  purchase_order_ref text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  ordering_method text,
  event_id uuid,
  event_item_id uuid,
  package_id uuid
);
create table profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text,
  phone text,
  avatar_url text,
  locale text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  contact_verified boolean,
  is_suspended boolean,
  internal_admin_notes text,
  customer_type text,
  org_name text,
  org_type text,
  contact_person text,
  cover_url text,
  email text,
  city text,
  about text,
  preferences jsonb
);
create table quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_version_id uuid,
  description text,
  quantity numeric(10,2),
  unit_price numeric(10,2),
  per_person boolean,
  sort_order integer
);
create table quotation_recipients (
  id uuid primary key default gen_random_uuid(),
  quotation_request_id uuid,
  vendor_id uuid,
  status text,
  created_at timestamp with time zone
);
create table quotation_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid,
  corporate_account_id uuid,
  event_type text,
  event_date date,
  event_time text,
  event_location text,
  guest_count integer,
  budget_min numeric(12,2),
  budget_max numeric(12,2),
  cuisine_preferences text[],
  dietary_requirements text,
  service_type text,
  additional_instructions text,
  attachment_path text,
  status text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  ordering_method text,
  title text,
  is_public boolean,
  event_id uuid,
  package_id uuid
);
create table quotation_versions (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid,
  version_number integer,
  total_amount numeric(12,2),
  subtotal numeric(12,2),
  service_charge numeric(12,2),
  delivery_charge numeric(12,2),
  discount numeric(12,2),
  tax numeric(12,2),
  notes text,
  created_by uuid,
  created_at timestamp with time zone
);
create table quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_request_id uuid,
  vendor_id uuid,
  current_version_id uuid,
  status quotation_status,
  total_amount numeric(12,2),
  currency text,
  valid_until date,
  payment_terms text,
  special_conditions text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  notes text,
  event_item_id uuid
);
create table vendor_members (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid,
  user_id uuid,
  role text,
  is_active boolean,
  created_at timestamp with time zone
);
create table vendors (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid,
  business_name text,
  slug text,
  tagline text,
  description text,
  logo_url text,
  cover_url text,
  status vendor_status,
  phone text,
  email text,
  website text,
  min_order_quantity integer,
  lead_time_hours integer,
  commission_rate numeric(5,4),
  city text,
  district text,
  is_featured boolean,
  verified_at timestamp with time zone,
  created_at timestamp with time zone,
  updated_at timestamp with time zone,
  business_type text,
  onboarding_step integer,
  category_details jsonb,
  service_categories text[],
  portfolio_urls text[],
  years_experience integer,
  approval_notes text,
  submitted_at timestamp with time zone,
  gallery_urls text[],
  admin_notes text
);
create unique index order_once on orders(quotation_id) where quotation_id is not null;
create unique index offer_once on quotations(quotation_request_id,vendor_id,event_item_id) where event_item_id is not null;
create schema storage;
create schema private;
create table storage.objects(bucket_id text, name text);
create table storage.buckets(id text,file_size_limit bigint,allowed_mime_types text[]);
create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
create function private.is_verified_vendor_member() returns boolean language sql as $$select exists(select 1 from vendor_members m join vendors v on m.vendor_id=v.id where m.user_id=auth.uid() and m.is_active and v.status='verified')$$;
alter table storage.objects enable row level security;
grant usage on schema storage,private to authenticated;
grant select on storage.objects, quotation_requests,quotation_recipients,vendor_members,vendors to authenticated;
-- Catalog definition, included solely for the temporary fixture.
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

  IF v_subtotal < 0 OR v_service_charge < 0 OR v_delivery_charge < 0
     OR v_discount < 0 OR v_tax < 0 OR v_total <= 0 THEN
    RAISE EXCEPTION 'Invalid quotation amounts';
  END IF;
  IF v_discount > v_subtotal + v_service_charge + v_delivery_charge THEN
    RAISE EXCEPTION 'Discount exceeds the pre-tax quotation amount';
  END IF;
  IF abs(v_total - (v_subtotal + v_service_charge + v_delivery_charge - v_discount + v_tax)) > 0.01 THEN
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
    v_line_subtotal := v_line_subtotal + (v_quantity*v_unit_price);
  END LOOP;
  IF abs(v_line_subtotal-v_subtotal)>0.01 THEN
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
        AND q.status = 'sent'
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
              AND q.status = 'sent'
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
