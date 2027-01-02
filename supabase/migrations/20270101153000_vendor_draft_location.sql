-- Optional draft locations use empty text for the required vendor columns.
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_role text;
  v_full_name text;
  v_phone text;
  v_customer_type text;
  v_org_name text;
  v_org_type text;
  v_contact_person text;
  v_business_name text;
  v_business_type text;
  v_city text;
  v_district text;
  v_slug_base text;
  v_vendor_id uuid;
BEGIN
  v_role := lower(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'role'), ''), 'customer'));
  v_full_name := nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), '');
  v_phone := nullif(btrim(NEW.raw_user_meta_data ->> 'phone'), '');
  v_customer_type := lower(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'customer_type'), ''), 'individual'));
  v_org_name := nullif(btrim(NEW.raw_user_meta_data ->> 'org_name'), '');
  v_org_type := nullif(btrim(NEW.raw_user_meta_data ->> 'org_type'), '');
  v_contact_person := nullif(btrim(NEW.raw_user_meta_data ->> 'contact_person'), '');

  IF v_role NOT IN ('customer', 'vendor') THEN
    RAISE EXCEPTION 'Unsupported account role: %', v_role;
  END IF;

  IF v_customer_type NOT IN ('individual', 'organization') THEN
    v_customer_type := 'individual';
  END IF;

  INSERT INTO public.profiles (
    id,
    full_name,
    email,
    phone,
    customer_type,
    org_name,
    org_type,
    contact_person
  )
  VALUES (
    NEW.id,
    coalesce(v_full_name, v_contact_person, v_org_name, ''),
    NEW.email,
    v_phone,
    CASE WHEN v_role = 'vendor' THEN 'individual' ELSE v_customer_type END,
    CASE WHEN v_role = 'vendor' THEN NULL ELSE v_org_name END,
    CASE WHEN v_role = 'vendor' THEN NULL ELSE v_org_type END,
    CASE WHEN v_role = 'vendor' THEN NULL ELSE v_contact_person END
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'vendor' THEN
    v_business_name := nullif(btrim(NEW.raw_user_meta_data ->> 'business_name'), '');
    v_business_type := lower(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'business_type'), ''), 'individual_caterer'));
    v_city := coalesce(btrim(NEW.raw_user_meta_data ->> 'city'), '');
    v_district := coalesce(btrim(NEW.raw_user_meta_data ->> 'district'), '');

    IF v_business_name IS NULL THEN
      RAISE EXCEPTION 'Business name is required for vendor registration';
    END IF;

    IF v_business_type NOT IN (
      'individual_caterer',
      'catering_company',
      'restaurant',
      'home_food',
      'hotel_banquet',
      'event_management'
    ) THEN
      RAISE EXCEPTION 'Unsupported vendor business type: %', v_business_type;
    END IF;

    v_slug_base := trim(
      BOTH '-'
      FROM pg_catalog.regexp_replace(
        pg_catalog.lower(v_business_name),
        '[^a-z0-9]+',
        '-',
        'g'
      )
    );

    IF v_slug_base IS NULL OR v_slug_base = '' THEN
      v_slug_base := 'vendor';
    END IF;

    INSERT INTO public.vendors (
      owner_id,
      business_name,
      slug,
      business_type,
      city,
      district,
      status,
      phone,
      email,
      onboarding_step
    )
    VALUES (
      NEW.id,
      v_business_name,
      pg_catalog.left(v_slug_base, 48) || '-' || pg_catalog.left(NEW.id::text, 8),
      v_business_type,
      v_city,
      v_district,
      'draft',
      v_phone,
      NEW.email,
      1
    )
    RETURNING id INTO v_vendor_id;

    INSERT INTO public.vendor_members (
      vendor_id,
      user_id,
      role,
      is_active
    )
    VALUES (
      v_vendor_id,
      NEW.id,
      'owner',
      true
    )
    ON CONFLICT (vendor_id, user_id)
    DO UPDATE SET
      role = 'owner',
      is_active = true;

    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'vendor')
    ON CONFLICT DO NOTHING;

  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'customer')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;
