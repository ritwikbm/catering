-- Existing profile policies allow self/admin reads and self-only updates.
GRANT SELECT (preferences), UPDATE (preferences) ON public.profiles TO authenticated;

-- Replace broad table access without disturbing column UPDATE grants.
-- Private fields stay behind get_my_vendor_profile and admin_list_vendors.
REVOKE SELECT ON public.vendors FROM PUBLIC, anon, authenticated;
REVOKE SELECT (owner_id, phone, email, website, commission_rate, verified_at,
  onboarding_step, category_details, approval_notes, submitted_at, admin_notes)
  ON public.vendors FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, business_name, slug, tagline, description, logo_url, cover_url,
  status, min_order_quantity, lead_time_hours, city, district, is_featured,
  created_at, updated_at, business_type, service_categories, portfolio_urls,
  years_experience, gallery_urls) ON public.vendors TO anon, authenticated;

-- Match the existing admin_set_vendor_status request-completion transition.
ALTER TABLE public.vendor_documents
  DROP CONSTRAINT vendor_documents_status_check,
  ADD CONSTRAINT vendor_documents_status_check
    CHECK (status IN ('pending', 'approved', 'rejected', 'action_required'));
