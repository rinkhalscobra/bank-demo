BEGIN;

-- Preserve the denomination in both supported tax storage layouts.
ALTER TABLE public.tax_summary_cards
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';
ALTER TABLE public.taxes
  ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'USD';

UPDATE public.tax_summary_cards SET currency = upper(btrim(currency));
UPDATE public.taxes SET currency = upper(btrim(currency));

ALTER TABLE public.tax_summary_cards DROP CONSTRAINT IF EXISTS tax_summary_cards_currency_check;
ALTER TABLE public.tax_summary_cards ADD CONSTRAINT tax_summary_cards_currency_check CHECK (currency ~ '^[A-Z]{3}$');
ALTER TABLE public.taxes DROP CONSTRAINT IF EXISTS taxes_currency_check;
ALTER TABLE public.taxes ADD CONSTRAINT taxes_currency_check CHECK (currency ~ '^[A-Z]{3}$');

-- Customer reads must expose the same saved cards that staff edit in CRM.
ALTER TABLE public.tax_summary_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxes ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.tax_summary_cards, public.taxes TO authenticated;
DROP POLICY IF EXISTS "Users can view own tax summary cards" ON public.tax_summary_cards;
CREATE POLICY "Users can view own tax summary cards" ON public.tax_summary_cards
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can view own taxes" ON public.taxes;
CREATE POLICY "Users can view own taxes" ON public.taxes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Staff can view scoped tax summary cards" ON public.tax_summary_cards;
CREATE POLICY "Staff can view scoped tax summary cards" ON public.tax_summary_cards
  FOR SELECT TO authenticated USING (public.is_crm_staff() AND public.can_manage_user_scope(user_id));
DROP POLICY IF EXISTS "Staff can view scoped taxes" ON public.taxes;
CREATE POLICY "Staff can view scoped taxes" ON public.taxes
  FOR SELECT TO authenticated USING (public.is_crm_staff() AND public.can_manage_user_scope(user_id));

-- One atomic write applies the chosen ISO currency to all three status cards,
-- preserves other amounts/notes, and stays within the staff member's scope.
DROP FUNCTION IF EXISTS public.set_tax_summary_card(uuid, text, numeric, text);
CREATE OR REPLACE FUNCTION public.set_tax_summary_card(
  target_user_id uuid, target_status text, target_amount numeric,
  target_currency text, target_notes text DEFAULT NULL
)
RETURNS SETOF public.tax_summary_cards
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  normalized_currency text := upper(btrim(COALESCE(target_currency, '')));
  summary_status text;
BEGIN
  IF public.is_crm_staff() IS NOT TRUE OR public.can_manage_user_scope(target_user_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'You are not authorized to manage this customer tax summary' USING ERRCODE = '42501';
  END IF;
  IF target_status IS NULL OR target_status NOT IN ('pending', 'on_hold', 'paid') THEN
    RAISE EXCEPTION 'Invalid tax status' USING ERRCODE = '22023';
  END IF;
  IF target_amount IS NULL OR target_amount < 0 OR target_amount >= 'Infinity'::numeric THEN
    RAISE EXCEPTION 'Tax amount must be a finite number, zero or greater' USING ERRCODE = '22023';
  END IF;
  IF normalized_currency !~ '^[A-Z]{3}$' THEN
    RAISE EXCEPTION 'Currency must be a three-letter ISO code' USING ERRCODE = '22023';
  END IF;
  IF char_length(btrim(COALESCE(target_notes, ''))) > 2000 THEN
    RAISE EXCEPTION 'Tax notes must be 2000 characters or fewer' USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = target_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Customer profile not found' USING ERRCODE = '22023'; END IF;

  FOREACH summary_status IN ARRAY ARRAY['pending', 'on_hold', 'paid'] LOOP
    INSERT INTO public.tax_summary_cards (user_id, status, amount, currency, notes, updated_at)
    VALUES (
      target_user_id, summary_status,
      CASE WHEN summary_status = target_status THEN target_amount ELSE 0 END,
      normalized_currency,
      CASE WHEN summary_status = target_status THEN btrim(COALESCE(target_notes, '')) ELSE '' END,
      now()
    ) ON CONFLICT (user_id, status) DO UPDATE SET
      amount = CASE WHEN tax_summary_cards.status = target_status THEN target_amount ELSE tax_summary_cards.amount END,
      notes = CASE WHEN tax_summary_cards.status = target_status AND target_notes IS NOT NULL THEN btrim(target_notes) ELSE tax_summary_cards.notes END,
      currency = normalized_currency, updated_at = now();
  END LOOP;
  RETURN QUERY SELECT * FROM public.tax_summary_cards WHERE user_id = target_user_id ORDER BY status;
END;
$$;
REVOKE ALL ON FUNCTION public.set_tax_summary_card(uuid, text, numeric, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_tax_summary_card(uuid, text, numeric, text, text) TO authenticated;

ALTER TABLE public.tax_summary_cards REPLICA IDENTITY FULL;
ALTER TABLE public.taxes REPLICA IDENTITY FULL;
DO $$
DECLARE table_name text;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    FOREACH table_name IN ARRAY ARRAY['tax_summary_cards', 'taxes'] LOOP
      IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = table_name) THEN
        EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', table_name);
      END IF;
    END LOOP;
  END IF;
END;
$$;
NOTIFY pgrst, 'reload schema';
COMMIT;
