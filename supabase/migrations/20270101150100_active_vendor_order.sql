-- Keep the existing authenticated profile contract and break membership ties.
CREATE OR REPLACE FUNCTION public.get_my_vendor_profile()
 RETURNS TABLE(id uuid, business_name text, slug text, tagline text, description text,
   logo_url text, cover_url text, status text, phone text, email text, website text,
   min_order_quantity integer, lead_time_hours integer, city text, district text,
   is_featured boolean, created_at timestamp with time zone, updated_at timestamp with time zone,
   business_type text, onboarding_step integer, category_details jsonb, service_categories text[],
   portfolio_urls text[], years_experience integer, approval_notes text, submitted_at timestamp with time zone,
   gallery_urls text[])
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  RETURN QUERY
  SELECT v.id,v.business_name,v.slug,v.tagline,v.description,
    v.logo_url,v.cover_url,v.status::text,v.phone,v.email,v.website,
    v.min_order_quantity,v.lead_time_hours,v.city,v.district,
    v.is_featured,v.created_at,v.updated_at,v.business_type,
    v.onboarding_step,v.category_details,v.service_categories,
    v.portfolio_urls,v.years_experience,v.approval_notes,
    v.submitted_at,v.gallery_urls
  FROM public.vendors v
  JOIN public.vendor_members vm ON vm.vendor_id=v.id
  WHERE vm.user_id=v_uid AND vm.is_active=true
  ORDER BY vm.created_at DESC NULLS LAST, vm.vendor_id ASC
  LIMIT 1;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.get_my_vendor_profile() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_vendor_profile() TO authenticated;
