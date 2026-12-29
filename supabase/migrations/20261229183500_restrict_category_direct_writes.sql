-- Category changes are performed through admin_add_category/admin_delete_category RPCs.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.categories
FROM anon, authenticated;

GRANT SELECT ON TABLE public.categories TO anon, authenticated;
