-- Allow anonymous visitors to evaluate the boolean helper functions used by public-read RLS policies.
-- These helpers return only whether auth.uid() is an admin/vendor member; for anon, auth.uid() is NULL.
GRANT USAGE ON SCHEMA private TO anon;
GRANT EXECUTE ON FUNCTION private.is_vendor_member_for(uuid) TO anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon;
GRANT EXECUTE ON FUNCTION public.is_vendor_member(uuid) TO anon;
