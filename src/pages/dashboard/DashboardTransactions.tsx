import {
ArrowDownLeft,
ArrowUpRight,
CheckCircle2,
Clock,
Download,
Filter,
Receipt,
Search,
X,
XCircle
} from 'lucide-react';
import { useState,type ReactNode } from 'react';
import { WorkspaceEmpty,WorkspaceHeader,WorkspaceMetrics,WorkspacePage,WorkspacePanel,WorkspaceStat } from '../../components/dashboard/workspace/Workspace';
import { useTransactions,type Transaction } from '../../hooks/useBankingData';

import Dropdown from '../../components/dashboard/workspace/WorkspaceDropdown';
import {
getBrandFileSlug,
useBranding,
type BrandingSettings,
} from '../../contexts/BrandingContext';
import { useLanguage } from '../../contexts/LanguageContext';
import '../../i18n/dashboard-transactions/translations';
import {
createProfessionalInvoicePdf,
createTrxInvoiceNumber,
type PdfInvoiceDocument,
} from '../../lib/pdfInvoice';

type Translate = (key: string) => string;



function formatCurrencyByCode(amount: number, currency: string, locale: string) {
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount);
  } catch {
    return `${formatInvoiceNumber(amount, locale)} ${currency}`;
  }
}



function toSentenceCase(value: string) {
  if (!value) return 'Empty';
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDayMonthYear(dateStr: string) {
  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

type TransactionInvoice = PdfInvoiceDocument;

function formatInvoiceNumber(value: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8,
  }).format(value);
}

function normalizeAmountNumber(value: string) {
  const cleaned = value.replace(/\s/g, '');

  if (cleaned.includes(',') && cleaned.includes('.')) {
    return Number(cleaned.replace(/,/g, ''));
  }

  if (cleaned.includes(',') && !cleaned.includes('.')) {
    return Number(cleaned.replace(',', '.'));
  }

  return Number(cleaned.replace(/,/g, ''));
}

function normalizeFiatCurrency(value: string | undefined) {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return '';

  const map: Record<string, string> = {
    '$': 'USD',
    '€': 'EUR',
    '£': 'GBP',
    usd: 'USD',
    dollar: 'USD',
    dollars: 'USD',
    eur: 'EUR',
    euro: 'EUR',
    euros: 'EUR',
    gbp: 'GBP',
    pound: 'GBP',
    pounds: 'GBP',
    cad: 'CAD',
    chf: 'CHF',
    pln: 'PLN',
  };

  return map[normalized] || normalized.toUpperCase();
}

function parseFiatAmountFromText(value: string) {
  const text = value.trim();
  if (!text) return null;

  const symbolBefore = text.match(/([$€£])\s*(-?\d[\d\s,.]*)/);
  if (symbolBefore) {
    const amount = normalizeAmountNumber(symbolBefore[2]);
    if (Number.isFinite(amount)) return { amount, currency: normalizeFiatCurrency(symbolBefore[1]) };
  }

  const codeBefore = text.match(/\b(usd|dollar|dollars|eur|euro|euros|gbp|pound|pounds|cad|chf|pln)\s*(-?\d[\d\s,.]*)\b/i);
  if (codeBefore) {
    const amount = normalizeAmountNumber(codeBefore[2]);
    if (Number.isFinite(amount)) return { amount, currency: normalizeFiatCurrency(codeBefore[1]) };
  }

  const codeAfter = text.match(/(-?\d[\d\s,.]*)\s*(usd|dollar|dollars|eur|euro|euros|gbp|pound|pounds|cad|chf|pln)\b/i);
  if (codeAfter) {
    const amount = normalizeAmountNumber(codeAfter[1]);
    if (Number.isFinite(amount)) return { amount, currency: normalizeFiatCurrency(codeAfter[2]) };
  }

  return null;
}

function parseBareFiatAmount(value: string) {
  const text = value.trim();
  if (!text || !/^[+-]?\d[\d\s,.]*$/.test(text)) return null;

  const amount = normalizeAmountNumber(text);
  return Number.isFinite(amount) ? amount : null;
}

function translateValue(t: Translate, group: 'types' | 'statuses', value: string) {
  const normalized = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
  if (!normalized) return t('dashboardTransactions.common.empty');
  const key = `dashboardTransactions.${group}.${normalized}`;
  const translated = t(key);
  return translated === key ? toSentenceCase(value) : translated;
}

function formatCount(count: number, prefix: 'fiat', language: string, t: Translate) {
  const pluralCategory = new Intl.PluralRules(language).select(count);
  const key = `dashboardTransactions.${prefix}.count.${pluralCategory}`;
  const translated = t(key);
  return translated === key ? t(`dashboardTransactions.${prefix}.count`) : translated;
}

function interpolate(template: string, values: Record<string, string>) {
  return Object.entries(values).reduce(
    (result, [key, value]) => result.split(`{${key}}`).join(value),
    template
  );
}

function getInvoiceLabels(t: Translate) {
  return {
    date: t('dashboardTransactions.invoice.date'),
    invoiceNumber: t('dashboardTransactions.invoice.invoiceNumber'),
    reference: t('dashboardTransactions.invoice.reference'),
    status: t('dashboardTransactions.invoice.status'),
    issued: t('dashboardTransactions.invoice.issued'),
    scanToVerify: t('dashboardTransactions.invoice.scanToVerify'),
    description: t('dashboardTransactions.invoice.description'),
    amount: t('dashboardTransactions.invoice.amount'),
    totalAmount: t('dashboardTransactions.invoice.totalAmount'),
    notes: t('dashboardTransactions.invoice.notes'),
  };
}

function getFiatTransactionAmount(tx: Transaction, t: Translate, locale: string) {
  const enteredAmount = tx.amount.trim();
  const currency = 'USD';
  const numericAmount = parseBareFiatAmount(enteredAmount);

  if (numericAmount !== null) {
    return {
      amount: Math.abs(numericAmount),
      currency,
      hasAmount: true,
      signed: `${numericAmount < 0 ? '-' : isBankingInflow(tx.type) ? '+' : '-'}${formatCurrencyByCode(Math.abs(numericAmount), currency, locale)}`,
      plain: formatCurrencyByCode(Math.abs(numericAmount), currency, locale),
    };
  }

  const parsed = parseFiatAmountFromText(enteredAmount);
  if (parsed) {
    const parsedCurrency = parsed.currency || currency;
    return {
      amount: Math.abs(parsed.amount),
      currency: parsedCurrency,
      hasAmount: true,
      signed: `${parsed.amount < 0 ? '-' : isBankingInflow(tx.type) ? '+' : '-'}${formatCurrencyByCode(Math.abs(parsed.amount), parsedCurrency, locale)}`,
      plain: formatCurrencyByCode(Math.abs(parsed.amount), parsedCurrency, locale),
    };
  }

  return {
    amount: 0,
    currency,
    hasAmount: false,
    signed: t('dashboardTransactions.common.amountUnavailable'),
    plain: t('dashboardTransactions.common.amountUnavailable'),
  };
}

function getFiatTransactionTitle(tx: Transaction, t: Translate) {
  if (tx.description) return tx.description;
  if (tx.type) return translateValue(t, 'types', tx.type);

  return t('dashboardTransactions.common.bankingTransaction');
}





function buildFiatTransactionInvoice(tx: Transaction, formatDate: (dateStr: string) => string, t: Translate, locale: string): TransactionInvoice {
  const reference = tx.reference || tx.id;
  const resolvedAmount = getFiatTransactionAmount(tx, t, locale);
  const description = tx.description.trim()
    || (tx.type ? translateValue(t, 'types', tx.type) : t('dashboardTransactions.common.bankingTransaction'));
  const amount = tx.amount.trim() || resolvedAmount.signed;

  return {
    title: description,
    documentTitle: t('dashboardTransactions.invoice.documentTitle'),
    sectionTitle: t('dashboardTransactions.invoice.sectionTitle'),
    subtitle: t('dashboardTransactions.invoice.subtitle'),
    labels: getInvoiceLabels(t),
    invoiceNumber: createTrxInvoiceNumber(),
    referenceId: reference,
    date: formatDate(tx.created_at),
    status: translateValue(t, 'statuses', tx.status || 'completed'),
    amount,
    notes: tx.notes.trim() || t('dashboardTransactions.common.bankingConfirmation'),
    fields: [
      { label: t('dashboardTransactions.details.transactionDate'), value: formatDate(tx.created_at) },
      { label: t('dashboardTransactions.details.transactionType'), value: translateValue(t, 'types', tx.type) },
      { label: t('dashboardTransactions.details.status'), value: translateValue(t, 'statuses', tx.status || 'completed') },
      { label: t('dashboardTransactions.details.referenceId'), value: reference },
      { label: t('dashboardTransactions.details.transactionId'), value: tx.id },
      { label: t('dashboardTransactions.details.amount'), value: amount },
      { label: t('dashboardTransactions.details.description'), value: tx.description },
      { label: t('dashboardTransactions.details.notes'), value: tx.notes },
    ],
  };
}



function createTransactionInvoicePdf(invoice: TransactionInvoice, branding: BrandingSettings) {
  return createProfessionalInvoicePdf(invoice, branding);
}

function downloadTransactionInvoice(invoice: TransactionInvoice, branding: BrandingSettings) {
  const blob = new Blob([createTransactionInvoicePdf(invoice, branding)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = `${getBrandFileSlug(branding)}-${invoice.invoiceNumber.toLowerCase()}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function isBankingInflow(type: string) {
  const normalized = type.toLowerCase();
  return ['credit', 'deposit', 'income', 'refund', 'received'].includes(normalized);
}

function bankingStatusClasses(status: string) {
  const normalized = status.toLowerCase();

  if (normalized === 'completed') {
    return 'border-[#AA151B]/15 bg-[#AA151B]/10 text-[#AA151B]';
  }

  if (normalized === 'pending') {
    return 'border-amber-200 bg-amber-50 text-amber-700';
  }

  if (normalized === 'failed' || normalized === 'rejected' || normalized === 'cancelled') {
    return 'border-red-200 bg-red-50 text-red-600';
  }

  return 'border-neutral-200 bg-neutral-50 text-neutral-600';
}










export default function DashboardTransactions() {
  const { language, t } = useLanguage();
  const { branding } = useBranding();


  const [selectedType, setSelectedType] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [search, setSearch] = useState('');


  const { transactions: fiatTransactions, loading: fiatLoading } = useTransactions();

  const formatDate = formatDayMonthYear;

  const fiatTypeOptions = [
    { value: 'all', label: t('dashboardTransactions.fiat.filters.types.all') },
    ...Array.from(new Set(fiatTransactions.map((tx) => tx.type).filter(Boolean))).map((type) => ({
      value: type,
      label: translateValue(t, 'types', type),
    })),
  ];

  const fiatStatusOptions = [
    { value: 'all', label: t('dashboardTransactions.fiat.filters.statuses.all') },
    ...Array.from(new Set(fiatTransactions.map((tx) => tx.status).filter(Boolean))).map((status) => ({
      value: status,
      label: translateValue(t, 'statuses', status),
    })),
  ];

  const filteredFiat = fiatTransactions.filter((tx) => {
    if (selectedType !== 'all' && tx.type !== selectedType) return false;
    if (selectedStatus !== 'all' && tx.status !== selectedStatus) return false;
    if (
      search &&
      !tx.description.toLowerCase().includes(search.toLowerCase()) &&
      !tx.reference.toLowerCase().includes(search.toLowerCase()) &&
      !tx.amount.toLowerCase().includes(search.toLowerCase()) &&
      !tx.notes.toLowerCase().includes(search.toLowerCase())
    ) return false;
    return true;
  });

  return (
    <WorkspacePage className="workspace-transactions">
      <WorkspaceHeader title={t('dashboardTransactions.title')} description={t('dashboardTransactions.subtitle')} icon={Receipt} />
      <WorkspaceMetrics>
        <WorkspaceStat icon={Receipt} label={t('dashboardTransactions.title')} value={fiatTransactions.length} />
        <WorkspaceStat icon={CheckCircle2} label={t('dashboardTransactions.statuses.completed')} value={fiatTransactions.filter((transaction) => transaction.status === 'completed').length} />
        <WorkspaceStat icon={Clock} label={t('dashboardTransactions.statuses.pending')} value={fiatTransactions.filter((transaction) => transaction.status === 'pending').length} />
      </WorkspaceMetrics>

        <FiatTransactionsView
          t={t}
          language={language}
          branding={branding}
          formatDate={formatDate}
          search={search}
          setSearch={setSearch}
          selectedType={selectedType}
          setSelectedType={setSelectedType}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
          filtered={filteredFiat}
          loading={fiatLoading}
          fiatTypeOptions={fiatTypeOptions}
          fiatStatusOptions={fiatStatusOptions}
        />
    </WorkspacePage>
  );
}

function StatusBadge({ status, t }: { status: string; t: (key: string) => string }) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-[#AA151B]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#AA151B]">
        <CheckCircle2 className="w-3 h-3" /> {t('dashboardTransactions.statuses.completed')}
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-[#AA151B]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#AA151B]">
        <Clock className="w-3 h-3" /> {t('dashboardTransactions.statuses.pending')}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm bg-[#AA151B]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#AA151B]">
      <XCircle className="w-3 h-3" /> {translateValue(t, 'statuses', status)}
    </span>
  );
}

function DetailRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: ReactNode;
  mono?: boolean;
}) {
  if (value === null || value === undefined || value === '') return null;

  return (
    <div className="rounded-xl border border-[#AA151B]/10 bg-[#AA151B]/[0.03] px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#AA151B]">{label}</p>
      <div className={`mt-1 break-words text-sm text-neutral-900 ${mono ? 'font-mono' : ''}`}>{value}</div>
    </div>
  );
}

function TransactionDetailShell({
  t,
  title,
  subtitle,
  children,
  onClose,
  onDownloadInvoice,
  invoiceAvailable,
}: {
  t: Translate;
  title: string;
  subtitle: string;
  children: ReactNode;
  onClose: () => void;
  onDownloadInvoice: () => void;
  invoiceAvailable: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-transparent p-4">
      <button
        type="button"
        aria-label={t('dashboardTransactions.details.close')}
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />

      <section className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#AA151B]/14 bg-white shadow-[0_28px_80px_-36px_rgba(15,23,42,0.55)]">
        <div className="sticky top-0 z-10 flex flex-col gap-4 border-b border-[#AA151B]/10 bg-white px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#AA151B]">
              {t('dashboardTransactions.details.heading')}
            </p>
            <h3 className="mt-1 text-xl font-serif font-bold text-neutral-950">{title}</h3>
            <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>
          </div>

          <div className="flex flex-shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onDownloadInvoice}
              disabled={!invoiceAvailable}
              title={invoiceAvailable
                ? t('dashboardTransactions.details.downloadTitle')
                : t('dashboardTransactions.details.invoiceUnavailable')}
              className={`inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                invoiceAvailable
                  ? 'bg-[#AA151B] text-white shadow-[0_14px_28px_-20px_rgba(170,21,27,0.85)] hover:bg-[#8C1118]'
                  : 'cursor-not-allowed border border-neutral-200 bg-neutral-100 text-neutral-400'
              }`}
            >
              <Download className="h-4 w-4" />
              {t('dashboardTransactions.details.downloadInvoice')}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-[#AA151B]/12 text-[#AA151B] transition-colors hover:bg-[#AA151B]/[0.05]"
              aria-label={t('dashboardTransactions.details.close')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 px-6 py-5">{children}</div>
      </section>
    </div>
  );
}

function FiatTransactionDetailModal({
  t,
  language,
  branding,
  formatDate,
  transaction,
  onClose,
}: {
  t: (key: string) => string;
  language: string;
  branding: BrandingSettings;
  formatDate: (dateStr: string) => string;
  transaction: Transaction;
  onClose: () => void;
}) {
  const inflow = isBankingInflow(transaction.type);
  const resolvedAmount = getFiatTransactionAmount(transaction, t, language);
  const amount = resolvedAmount.signed;
  const title = getFiatTransactionTitle(transaction, t);

  return (
    <TransactionDetailShell
      t={t}
      title={title}
      subtitle={interpolate(t('dashboardTransactions.details.fiatSubtitle'), {
        type: translateValue(t, 'types', transaction.type),
        date: formatDate(transaction.created_at),
      })}
      onClose={onClose}
      onDownloadInvoice={() => downloadTransactionInvoice(buildFiatTransactionInvoice(transaction, formatDate, t, language), branding)}
      invoiceAvailable={(transaction.status || 'completed') === 'completed'}
    >
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#AA151B]/10 bg-white px-4 py-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#AA151B]/10 text-[#AA151B]">
          {inflow ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-neutral-950">{amount}</p>
          <p className="text-xs text-neutral-500">{transaction.reference || transaction.id}</p>
        </div>
        <StatusBadge status={transaction.status || 'completed'} t={t} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <DetailRow label={t('dashboardTransactions.details.created')} value={formatDate(transaction.created_at)} />
        <DetailRow label={t('dashboardTransactions.details.transactionType')} value={translateValue(t, 'types', transaction.type)} />
        <DetailRow label={t('dashboardTransactions.details.status')} value={translateValue(t, 'statuses', transaction.status || 'completed')} />
        <DetailRow label={t('dashboardTransactions.details.amount')} value={amount} />
        <DetailRow label={t('dashboardTransactions.details.reference')} value={transaction.reference || transaction.id} mono />
        <DetailRow label={t('dashboardTransactions.details.description')} value={transaction.description} />
        <DetailRow label={t('dashboardTransactions.details.notes')} value={transaction.notes} />
      </div>
    </TransactionDetailShell>
  );
}



function FiatTransactionsView({
  t,
  language,
  branding,
  formatDate,
  search,
  setSearch,
  selectedType,
  setSelectedType,
  selectedStatus,
  setSelectedStatus,
  filtered,
  loading,
  fiatTypeOptions,
  fiatStatusOptions,
}: {
  t: (key: string) => string;
  language: string;
  branding: BrandingSettings;
  formatDate: (dateStr: string) => string;
  search: string;
  setSearch: (v: string) => void;
  selectedType: string;
  setSelectedType: (v: string) => void;
  selectedStatus: string;
  setSelectedStatus: (v: string) => void;
  filtered: Transaction[];
  loading: boolean;
  fiatTypeOptions: { value: string; label: string }[];
  fiatStatusOptions: { value: string; label: string }[];
}) {
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  return (
    <>
      <div className="workspace-filter-layout">
        <aside>
          <WorkspacePanel title={t('dashboardWorkspace.filters')} icon={Filter}>
            <div className="workspace-filters">
              <label>{t('dashboardTransactions.fiat.searchPlaceholder')}<div className="workspace-search"><Search size={16} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('dashboardTransactions.fiat.searchPlaceholder')} /></div></label>
              <label>{t('dashboardTransactions.details.transactionType')}<Dropdown accent="spain" value={selectedType} onChange={setSelectedType} options={fiatTypeOptions} /></label>
              <label>{t('dashboardTransactions.details.status')}<Dropdown accent="spain" value={selectedStatus} onChange={setSelectedStatus} options={fiatStatusOptions} /></label>
            </div>
          </WorkspacePanel>
        </aside>
        <WorkspacePanel title={t('dashboardTransactions.tabs.banking')} action={<span className="workspace-badge">{filtered.length} {formatCount(filtered.length, 'fiat', language, t)}</span>} bodyClassName="workspace-panel-body--flush">
          {loading ? <div className="flex justify-center py-16"><span className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-slate-600" /></div> : filtered.length ? <div className="workspace-result-list">{filtered.map((transaction) => {
            const title = getFiatTransactionTitle(transaction, t);
            const amount = getFiatTransactionAmount(transaction, t, language);
            return <button key={transaction.id} type="button" className="workspace-transaction-row" onClick={() => setSelectedTransaction(transaction)}>
              <span>{isBankingInflow(transaction.type) ? <ArrowDownLeft size={19} /> : <ArrowUpRight size={19} />}</span>
              <span><strong>{title || t('dashboardTransactions.common.noDetails')}</strong><small>{formatDate(transaction.created_at)} · {translateValue(t, 'types', transaction.type)}</small><small>{transaction.reference || t('dashboardTransactions.common.empty')}</small>{transaction.notes && transaction.notes !== title && <small>{transaction.notes}</small>}</span>
              <span><strong>{amount.signed}</strong><span className={`workspace-badge ${bankingStatusClasses(transaction.status)}`}>{translateValue(t, 'statuses', transaction.status || 'completed')}</span></span>
            </button>;
          })}</div> : <WorkspaceEmpty icon={Receipt} title={t('dashboardTransactions.fiat.empty')} />}
        </WorkspacePanel>
      </div>
      {selectedTransaction && <FiatTransactionDetailModal t={t} language={language} branding={branding} formatDate={formatDate} transaction={selectedTransaction} onClose={() => setSelectedTransaction(null)} />}
    </>
  );
}
