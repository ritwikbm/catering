-- Preserve the existing owner policy. Require the same vendor folder used by uploads.
-- Legacy rows are not rewritten. Unsafe paths are also rejected by the signing helper.
ALTER TABLE public.vendor_documents ADD CONSTRAINT vendor_document_vendor_path CHECK (
  vendor_id IS NOT NULL AND coalesce(file_path,file_url) IS NOT NULL AND
  (file_path IS NULL OR file_url IS NULL OR file_path = file_url) AND
  coalesce(file_path,file_url) ~ ('^' || vendor_id::text || '/[A-Za-z0-9_-][A-Za-z0-9._-]*$')
) NOT VALID;
