DROP POLICY IF EXISTS quotation_attachments_authorized_read ON storage.objects;

CREATE POLICY quotation_attachments_authorized_read
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'quotation-attachments'
  AND EXISTS (
    SELECT 1
    FROM public.quotation_requests qr
    WHERE qr.id::text = (storage.foldername(name))[2]
      AND (
        qr.customer_id = auth.uid()
        OR EXISTS (
          SELECT 1
          FROM public.vendor_members vm
          WHERE vm.user_id = auth.uid()
            AND vm.is_active = true
            AND (
              (
                qr.is_public = true
                AND qr.status = 'open'
                AND private.is_verified_vendor_member()
              )
              OR EXISTS (
                SELECT 1
                FROM public.quotation_recipients rec
                WHERE rec.quotation_request_id = qr.id
                  AND rec.vendor_id = vm.vendor_id
              )
            )
        )
      )
  )
);

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp']
WHERE id = 'quotation-attachments';
