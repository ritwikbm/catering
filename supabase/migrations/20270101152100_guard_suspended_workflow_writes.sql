-- Apply once per statement even inside a definer RPC. No change to profile reads,
-- account administration, background jobs without a user, or session management.
CREATE OR REPLACE FUNCTION public.check_workflow_actor()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF EXISTS (SELECT FROM public.profiles WHERE id = auth.uid() AND is_suspended IS TRUE) THEN
    RAISE EXCEPTION 'Account suspended' USING ERRCODE = '42501';
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.check_workflow_actor() FROM PUBLIC, anon, authenticated;
DO $$
DECLARE target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['quotation_requests','quotations','orders','payments',
    'messages','reviews','disputes','vendor_documents','vendors'] LOOP
    EXECUTE format('CREATE TRIGGER check_workflow_actor BEFORE INSERT OR UPDATE OR DELETE ON public.%I FOR EACH STATEMENT EXECUTE FUNCTION public.check_workflow_actor()',target);
  END LOOP;
END;
$$;
