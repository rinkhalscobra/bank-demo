-- Apply after the fiat-only and customer tax-currency migrations.
-- Changes future defaults only; existing amounts and currencies are preserved.
BEGIN;

ALTER TABLE public.fiat_balances ALTER COLUMN currency SET DEFAULT 'EUR';
ALTER TABLE public.tax_summary_cards ALTER COLUMN currency SET DEFAULT 'EUR';
ALTER TABLE public.taxes ALTER COLUMN currency SET DEFAULT 'EUR';
ALTER TABLE public.cards ALTER COLUMN currency SET DEFAULT 'EUR';
ALTER TABLE public.crypto_deposits ALTER COLUMN fiat_currency SET DEFAULT 'EUR';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.email, ''));

  -- Keep the supported fiat accounts, with euro first and zero opening balances.
  INSERT INTO public.fiat_balances (user_id, currency, balance, display_order)
  VALUES (NEW.id, 'EUR', 0, 0), (NEW.id, 'USD', 0, 1), (NEW.id, 'CAD', 0, 2);
  RETURN NEW;
END;
$$;

NOTIFY pgrst, 'reload schema';
COMMIT;
