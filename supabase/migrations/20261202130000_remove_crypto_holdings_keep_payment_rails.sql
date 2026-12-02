-- Permanently removes crypto holdings/trading data. Retains fiat accounts,
-- tax payments, funding requests, and their external payment destinations.
BEGIN;

-- Stop the old approval path before removing its destination table.
DROP TRIGGER IF EXISTS on_deposit_approved ON public.crypto_deposits;

-- Registration must continue to work after crypto_balances is removed.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.email, ''));

  INSERT INTO public.fiat_balances (user_id, currency, balance)
  VALUES (NEW.id, 'USD', 0), (NEW.id, 'EUR', 0), (NEW.id, 'CAD', 0);
  RETURN NEW;
END;
$$;

-- Remove cross-asset exchange history without touching fiat exchange history.
CREATE TEMP TABLE retired_crypto_assets (user_id uuid, symbol text) ON COMMIT DROP;
DO $$
DECLARE source_name text;
BEGIN
  FOREACH source_name IN ARRAY ARRAY['crypto_balances', 'crypto_transactions', 'crypto_wallets']
  LOOP
    IF to_regclass('public.' || source_name) IS NOT NULL THEN
      EXECUTE format('INSERT INTO retired_crypto_assets SELECT DISTINCT user_id, upper(trim(symbol)) FROM public.%I', source_name);
    END IF;
  END LOOP;
END;
$$;

DELETE FROM public.currency_exchanges AS exchange
WHERE EXISTS (
  SELECT 1 FROM retired_crypto_assets AS asset
  WHERE asset.user_id = exchange.user_id
    AND asset.symbol IN (upper(exchange.from_currency), upper(exchange.to_currency))
    AND NOT EXISTS (
      SELECT 1 FROM public.fiat_balances AS fiat
      WHERE fiat.user_id = asset.user_id AND upper(fiat.currency) = asset.symbol
    )
);

DELETE FROM public.balance_snapshots WHERE asset_type = 'crypto';
ALTER TABLE public.balance_snapshots
  DROP CONSTRAINT IF EXISTS balance_snapshots_asset_type_check;
ALTER TABLE public.balance_snapshots
  ADD CONSTRAINT balance_snapshots_asset_type_check CHECK (asset_type = 'fiat');

-- Bill Pay now supports bank payments only. Tax/funding payments are separate.
DELETE FROM public.bill_payments WHERE payment_method = 'crypto';
ALTER TABLE public.bill_payments
  DROP COLUMN IF EXISTS crypto_symbol,
  DROP COLUMN IF EXISTS crypto_wallet_address,
  ALTER COLUMN payment_method SET DEFAULT 'bank',
  DROP CONSTRAINT IF EXISTS bill_payments_payment_method_check;
ALTER TABLE public.bill_payments
  ADD CONSTRAINT bill_payments_payment_method_check CHECK (payment_method = 'bank');

-- No CASCADE: an unexpected dependency aborts the transaction for review.
DROP TABLE IF EXISTS public.staking_positions;
DROP TABLE IF EXISTS public.crypto_transfers;
DROP TABLE IF EXISTS public.crypto_transactions;
DROP TABLE IF EXISTS public.crypto_balances;

DROP FUNCTION IF EXISTS public.handle_deposit_approval();
DROP FUNCTION IF EXISTS public.handle_crypto_transfer_approved();
DROP FUNCTION IF EXISTS public.snapshot_crypto_balance();
DROP FUNCTION IF EXISTS public.seed_crypto_transactions_for_user(uuid);
DROP FUNCTION IF EXISTS public.execute_crypto_swap(uuid, text, text, numeric, numeric, numeric, numeric, numeric);
DROP FUNCTION IF EXISTS public.execute_cross_asset_exchange(uuid, text, text, text, numeric, numeric, numeric, numeric);

-- The amount sent on-chain remains a payment record, never a crypto holding.
-- Staff enter the verified fiat settlement amount before approving a payment.
ALTER TABLE public.crypto_deposits
  ADD COLUMN IF NOT EXISTS fiat_currency text NOT NULL DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS fiat_amount numeric,
  ADD COLUMN IF NOT EXISTS credited_at timestamptz;

ALTER TABLE public.crypto_deposits
  DROP CONSTRAINT IF EXISTS crypto_deposits_fiat_amount_check;
ALTER TABLE public.crypto_deposits
  ADD CONSTRAINT crypto_deposits_fiat_amount_check
  CHECK (fiat_amount IS NULL OR (fiat_amount > 0 AND fiat_amount < 'Infinity'::numeric));

-- Existing approved payments were handled by the retired crypto ledger.
-- Mark them settled so rerunning an approval cannot issue a second credit.
UPDATE public.crypto_deposits
SET credited_at = COALESCE(created_at, now())
WHERE status IN ('approved', 'completed') AND credited_at IS NULL;

CREATE OR REPLACE FUNCTION public.handle_funding_payment_approval()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE target_balance public.fiat_balances%ROWTYPE;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'pending' OR NEW.credited_at IS NOT NULL THEN
      RAISE EXCEPTION 'New funding payments must start pending and uncredited.';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.credited_at IS NOT NULL THEN
    IF NEW.user_id IS DISTINCT FROM OLD.user_id
       OR NEW.wallet_id IS DISTINCT FROM OLD.wallet_id
       OR NEW.symbol IS DISTINCT FROM OLD.symbol
       OR NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.fiat_currency IS DISTINCT FROM OLD.fiat_currency
       OR NEW.fiat_amount IS DISTINCT FROM OLD.fiat_amount
       OR NEW.credited_at IS DISTINCT FROM OLD.credited_at
       OR NEW.status NOT IN ('approved', 'completed') THEN
      RAISE EXCEPTION 'A settled funding payment cannot be changed or credited again.';
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.credited_at IS NOT NULL THEN
    RAISE EXCEPTION 'The settlement timestamp is managed automatically.';
  END IF;
  IF NEW.status NOT IN ('approved', 'completed') THEN RETURN NEW; END IF;
  IF NEW.fiat_amount IS NULL OR NEW.fiat_amount <= 0 THEN
    RAISE EXCEPTION 'Enter the verified fiat settlement amount before approval.';
  END IF;

  NEW.fiat_currency := upper(trim(NEW.fiat_currency));
  SELECT * INTO target_balance FROM public.fiat_balances
  WHERE user_id = NEW.user_id AND currency = NEW.fiat_currency FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'The selected fiat account does not exist.'; END IF;
  IF COALESCE(target_balance.status, 'available') <> 'available' THEN
    RAISE EXCEPTION 'The selected fiat account is not available for settlement.';
  END IF;

  UPDATE public.fiat_balances
  SET balance = balance + NEW.fiat_amount WHERE id = target_balance.id;
  NEW.credited_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_funding_payment_approved ON public.crypto_deposits;
CREATE TRIGGER on_funding_payment_approved
  BEFORE INSERT OR UPDATE ON public.crypto_deposits
  FOR EACH ROW EXECUTE FUNCTION public.handle_funding_payment_approval();

-- Customers cannot nominate their own approved settlement amount.
DROP POLICY IF EXISTS "Users can insert own crypto deposits" ON public.crypto_deposits;
CREATE POLICY "Users can insert own crypto deposits" ON public.crypto_deposits
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND wallet_id IS NOT NULL AND status = 'pending'
    AND fiat_amount IS NULL AND credited_at IS NULL
  );

COMMENT ON TABLE public.crypto_wallets IS 'External payment destinations for adding fiat funds; contains no customer crypto balances.';
COMMENT ON TABLE public.crypto_deposits IS 'External crypto payment requests and verified fiat settlements; not a crypto holdings ledger.';
COMMENT ON COLUMN public.crypto_deposits.fiat_amount IS 'Verified fiat amount entered by authorized staff before approval.';

NOTIFY pgrst, 'reload schema';
COMMIT;
