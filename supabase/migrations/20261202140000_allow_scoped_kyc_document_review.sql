BEGIN;

-- Customer uploads remain private. Read access follows the existing CRM
-- hierarchy: admins, or the customer's assigned manager/agent.
DROP POLICY IF EXISTS "Staff can view managed KYC submissions" ON public.kyc_submissions;
CREATE POLICY "Staff can view managed KYC submissions"
  ON public.kyc_submissions FOR SELECT TO authenticated
  USING (public.is_crm_staff() AND public.can_manage_user_scope(user_id));

DROP POLICY IF EXISTS "Staff can view managed KYC documents" ON storage.objects;
CREATE POLICY "Staff can view managed KYC documents"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'kyc-documents'
    AND public.is_crm_staff()
    AND EXISTS (
      SELECT 1 FROM public.profiles AS customer
      WHERE customer.id::text = (storage.foldername(name))[1]
        AND public.can_manage_profile(customer.id)
    )
  );

NOTIFY pgrst, 'reload schema';
COMMIT;
