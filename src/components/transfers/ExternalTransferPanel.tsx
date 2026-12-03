import { DEFAULT_ACCOUNT_CURRENCY } from '../../lib/currencyDefaults';
import { useState } from 'react';
import { Send, CheckCircle2, AlertCircle, Building2 } from 'lucide-react';
import type { FiatBalance } from '../../hooks/useFiatBalances';
import type { ExternalTransferPayload } from '../../hooks/useTransfers';
import Dropdown from '../dashboard/workspace/WorkspaceDropdown';
import { useLanguage } from '../../contexts/LanguageContext';
import { isBalanceAvailable } from '../../lib/balanceStatus';
import { getLocalizedTransferError } from '../../lib/transferErrorI18n';
import '../../i18n/external-transfer-panel/translations';

function formatCurrency(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

interface ExternalTransferPanelProps {
  fiatBalances: FiatBalance[];
  submitting: boolean;
  onSubmit: (payload: ExternalTransferPayload) => Promise<{ error: string | null }>;
  onSuccess: () => void;
}

export default function ExternalTransferPanel({
  fiatBalances,
  submitting,
  onSubmit,
  onSuccess,
}: ExternalTransferPanelProps) {
  const { language, t } = useLanguage();
  const actionableBalances = fiatBalances.filter((balance) => isBalanceAvailable(balance.status));
  const restrictedCount = fiatBalances.length - actionableBalances.length;

  const [currency, setCurrency] = useState(actionableBalances[0]?.currency || DEFAULT_ACCOUNT_CURRENCY);
  const [amount, setAmount] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [bankName, setBankName] = useState('');
  const [iban, setIban] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [swiftCode, setSwiftCode] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const sourceBalance = actionableBalances.find((b) => b.currency === currency);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    const numAmount = parseFloat(amount);

    if (!numAmount || numAmount <= 0) {
      setError(t('externalTransfer.errors.invalidAmount'));
      return;
    }
    if (!recipientName.trim()) {
      setError(t('externalTransfer.errors.recipientRequired'));
      return;
    }
    if (!bankName.trim()) {
      setError(t('externalTransfer.errors.bankRequired'));
      return;
    }
    if (!iban.trim()) {
      setError(t('externalTransfer.errors.ibanRequired'));
      return;
    }
    if (!accountNumber.trim()) {
      setError(t('externalTransfer.errors.accountRequired'));
      return;
    }

    const result = await onSubmit({
      amount: numAmount,
      currency,
      recipient_name: recipientName.trim(),
      bank_name: bankName.trim(),
      iban: iban.replace(/\s/g, '').toUpperCase(),
      account_number: accountNumber.trim(),
      swift_code: swiftCode.trim(),
      description: description.trim(),
    });

    if (result.error) {
      setError(getLocalizedTransferError(result.error, t, language));
    } else {
      setSuccess(true);
      setAmount('');
      setRecipientName('');
      setBankName('');
      setIban('');
      setAccountNumber('');
      setSwiftCode('');
      setDescription('');
      onSuccess();
      setTimeout(() => setSuccess(false), 4000);
    }
  };

  return (
    <div className="rounded-2xl border border-[#AA151B]/14 bg-white shadow-[0_24px_60px_-48px_rgba(170,21,27,0.45)]">
      <div className="border-b border-[#AA151B]/10 px-6 pb-4 pt-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#AA151B]/10">
            <Building2 className="w-5 h-5 text-[#AA151B]" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              {t('externalTransfer.title')}
            </h2>
            <p className="text-sm text-neutral-500">
              {t('externalTransfer.subtitle')}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-5">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-[#AA151B]/14 bg-[#AA151B]/[0.04] px-4 py-3 text-sm text-[#AA151B]">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {restrictedCount > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {t('externalTransfer.restrictedBalances')}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-[#AA151B]/14 bg-[#AA151B]/[0.04] px-4 py-3 text-sm text-[#AA151B]">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            {t('externalTransfer.success')}
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              {t('externalTransfer.fields.sourceCurrency')}
            </label>
            <Dropdown accent="spain"
              value={currency}
              onChange={setCurrency}
              options={actionableBalances.map((b) => ({
                value: b.currency,
                label: `${b.currency} (${formatCurrency(b.balance, b.currency, language)})`,
              }))}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1.5">
              {t('externalTransfer.fields.amount')}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400 text-sm font-medium">
                {currency}
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={t('externalTransfer.placeholders.amount')}
                className="w-full rounded-xl border border-[#AA151B]/14 py-3 pl-14 pr-4 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
              />
            </div>
            {sourceBalance && (
              <p className="mt-1 text-xs text-neutral-400">
                {t('externalTransfer.available')} {formatCurrency(sourceBalance.balance, sourceBalance.currency, language)}
              </p>
            )}
          </div>
        </div>

        <div className="pt-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3">
            {t('externalTransfer.recipientSection')}
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                {t('externalTransfer.fields.recipientName')}
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={t('externalTransfer.placeholders.recipientName')}
                className="w-full rounded-xl border border-[#AA151B]/14 px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                {t('externalTransfer.fields.bankName')}
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder={t('externalTransfer.placeholders.bankName')}
                className="w-full rounded-xl border border-[#AA151B]/14 px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                  {t('externalTransfer.fields.iban')}
                </label>
                <input
                  type="text"
                  value={iban}
                  onChange={(e) => setIban(e.target.value.toUpperCase())}
                  placeholder={t('externalTransfer.placeholders.iban')}
                  maxLength={42}
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="w-full rounded-xl border border-[#AA151B]/14 px-4 py-3 font-mono text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                  {t('externalTransfer.fields.accountNumber')}
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder={t('externalTransfer.placeholders.accountNumber')}
                  className="w-full rounded-xl border border-[#AA151B]/14 px-4 py-3 font-mono text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1.5">
                {t('externalTransfer.fields.swiftCode')}{' '}
                <span className="text-neutral-400 font-normal">
                  ({t('externalTransfer.optionalInternational')})
                </span>
              </label>
              <input
                type="text"
                value={swiftCode}
                onChange={(e) => setSwiftCode(e.target.value)}
                placeholder={t('externalTransfer.placeholders.swiftCode')}
                maxLength={11}
                className="w-full rounded-xl border border-[#AA151B]/14 px-4 py-3 font-mono text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-neutral-700 mb-1.5">
            {t('externalTransfer.fields.note')}{' '}
            <span className="text-neutral-400 font-normal">
              ({t('externalTransfer.optional')})
            </span>
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('externalTransfer.placeholders.note')}
            className="w-full rounded-xl border border-[#AA151B]/14 px-4 py-3 text-sm focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#AA151B]/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !amount || !recipientName || !bankName || !iban || !accountNumber || actionableBalances.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#AA151B] py-3.5 font-semibold text-white transition-colors hover:bg-[#710D14] disabled:cursor-not-allowed disabled:bg-neutral-300"
        >
          {submitting ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4" />
              {t('externalTransfer.actions.send')}
            </>
          )}
        </button>

        {actionableBalances.length === 0 ? (
          <p className="text-xs text-neutral-400 text-center">
            {t('externalTransfer.noAvailableBalances')}
          </p>
        ) : null}
      </form>
    </div>
  );
}
