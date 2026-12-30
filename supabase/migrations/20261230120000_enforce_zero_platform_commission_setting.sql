CREATE OR REPLACE FUNCTION public.admin_upsert_setting(p_key text, p_value text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL
     OR NOT EXISTS (
       SELECT 1
       FROM public.user_roles
       WHERE user_id = auth.uid()
         AND role = 'admin'
     ) THEN
    RETURN false;
  END IF;

  IF lower(btrim(COALESCE(p_key, ''))) IN (
    'default_commission_rate',
    'commission_percent',
    'commission_rate'
  ) THEN
    RAISE EXCEPTION 'Platform commission is fixed at 0 percent';
  END IF;

  IF NULLIF(btrim(COALESCE(p_key, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Setting key is required';
  END IF;

  UPDATE public.platform_settings
  SET value = p_value, updated_at = now()
  WHERE key = p_key;

  IF NOT FOUND THEN
    INSERT INTO public.platform_settings (key, value)
    VALUES (p_key, p_value);
  END IF;

  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_upsert_setting(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_upsert_setting(text,text) TO authenticated;
