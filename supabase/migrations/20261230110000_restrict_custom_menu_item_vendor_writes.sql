-- Keep customer-authored custom-menu item details immutable to vendors.
-- Vendors may only set their own availability response and optional alternative note.
REVOKE INSERT, UPDATE ON TABLE public.custom_menu_request_items FROM anon, authenticated;

REVOKE INSERT (
  id, quotation_request_id, item_name, quantity, unit, notes,
  vendor_availability, alternative_note, created_at
) ON TABLE public.custom_menu_request_items FROM authenticated;

REVOKE UPDATE (
  id, quotation_request_id, item_name, quantity, unit, notes,
  vendor_availability, alternative_note, created_at
) ON TABLE public.custom_menu_request_items FROM authenticated;

GRANT INSERT (
  quotation_request_id, item_name, quantity, unit, notes
) ON TABLE public.custom_menu_request_items TO authenticated;

GRANT UPDATE (
  vendor_availability, alternative_note
) ON TABLE public.custom_menu_request_items TO authenticated;
