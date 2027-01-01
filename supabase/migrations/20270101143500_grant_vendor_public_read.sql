-- Public vendor discovery and public vendor profile pages read these tables directly.
-- RLS remains enabled and continues to limit visible vendor rows to verified vendors,
-- plus a signed-in vendor's own records and admin access.
GRANT SELECT ON TABLE public.vendors TO anon, authenticated;
GRANT SELECT ON TABLE public.reviews TO anon, authenticated;
