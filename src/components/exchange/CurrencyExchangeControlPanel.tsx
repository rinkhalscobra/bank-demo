import { AlertCircle,ArrowRightLeft,CheckCircle,RefreshCw } from 'lucide-react';
import { useEffect,useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useCurrencyExchange,useLiveRates } from '../../hooks/useCurrencyExchange';
import { useFiatBalances } from '../../hooks/useFiatBalances';
import '../../i18n/dashboard-currency-exchange/translations';
import { isBalanceAvailable } from '../../lib/balanceStatus';
import RestrictedBalanceReference from '../dashboard/RestrictedBalanceReference';
import { WorkspaceEmpty,WorkspaceHeader,WorkspacePage,WorkspacePanel } from '../dashboard/workspace/Workspace';
import Dropdown from '../dashboard/workspace/WorkspaceDropdown';

type Props = { userId?: string; variant?: 'dashboard' | 'crm'; onSuccess?: () => Promise<void> | void };

export default function CurrencyExchangeControlPanel({ userId, variant = 'dashboard', onSuccess }: Props) {
  const { t, language } = useLanguage();
  const { fiatBalances, loading: balancesLoading, refetch } = useFiatBalances(userId);
  const available = fiatBalances.filter(balance => isBalanceAvailable(balance.status));
  const { rates, loading: ratesLoading, ready, error, refetchRates } = useLiveRates(fiatBalances.map(balance => balance.currency));
  const { exchanges, executeExchange } = useCurrencyExchange(userId);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => { setFrom(''); setTo(''); setAmount(''); setResult(null); }, [userId]);
  const source = available.find(balance => balance.currency === from);
  const destination = available.find(balance => balance.currency === to);
  const value = Number(amount);
  const rate = rates[from]?.[to] || 0;
  const valid = Boolean(source && destination && from !== to && Number.isFinite(value) && value > 0 && value <= source.balance && rate > 0);
  const format = (value: number, currency: string) => new Intl.NumberFormat(language, { style: 'currency', currency }).format(value);
  const options = available.map(balance => ({ value: balance.currency, label: `${balance.name || balance.currency} - ${format(balance.balance, balance.currency)}` }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true); setResult(null);
    try {
      const latest = await refetchRates();
      const liveRate = latest?.rates[from]?.[to] || 0;
      if (!Number.isFinite(liveRate) || liveRate <= 0) throw new Error('Rate unavailable');
      const received = Math.round(value * liveRate * 100) / 100;
      if (received <= 0) throw new Error('Amount too small');
      const response = await executeExchange({ fromCurrency: from, toCurrency: to, fromAmount: value, toAmount: received, exchangeRate: liveRate });
      if (response.error) throw new Error(response.error);
      setResult({ success: true, message: `${t('dashboardCurrencyExchange.messages.exchanged')} ${format(value, from)} ${t('dashboardCurrencyExchange.messages.to')} ${format(received, to)}` });
      setAmount(''); await refetch(); await onSuccess?.();
    } catch {
      setResult({ success: false, message: t('dashboardCurrencyExchange.messages.genericError') });
    } finally { setSubmitting(false); }
  };

  if (variant === 'crm' && !userId) return <p>{t('dashboardCurrencyExchange.messages.selectCustomer')}</p>;
  if (balancesLoading || (!ready && ratesLoading)) return <div className="flex h-64 items-center justify-center" aria-busy="true"><RefreshCw className="animate-spin" /></div>;
  return <WorkspacePage className="workspace-fx">
    <WorkspaceHeader title={t('dashboardCurrencyExchange.title')} description={t('dashboardCurrencyExchange.fiat.liveRatesSource')} icon={ArrowRightLeft}
      actions={<button type="button" className="workspace-button" onClick={() => void refetchRates()} disabled={ratesLoading}><RefreshCw size={16} />{t('dashboardCurrencyExchange.actions.refresh')}</button>} />
    {error && <div className="workspace-note" role="alert"><AlertCircle size={18} />{t('dashboardCurrencyExchange.messages.ratesError')}</div>}
    <RestrictedBalanceReference t={t} fiatBalances={fiatBalances} />
    <WorkspacePanel title={t('dashboardCurrencyExchange.fiat.title')}>
      {result && <div className="workspace-note" role="status">{result.success ? <CheckCircle size={18} /> : <AlertCircle size={18} />}{result.message}</div>}
      {available.length < 2 ? <WorkspaceEmpty icon={ArrowRightLeft} title={t('balanceStatus.restrictions.needTwoFiat')} /> :
        <form onSubmit={submit} className="workspace-profile-fields">
          <label>{t('dashboardCurrencyExchange.fields.from')}<Dropdown options={options} value={from} onChange={setFrom} /></label>
          <label>{t('dashboardCurrencyExchange.fields.to')}<Dropdown options={options.filter(option => option.value !== from)} value={to} onChange={setTo} /></label>
          <label>{t('dashboardCurrencyExchange.fields.amount')}<input type="number" min="0" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} required /></label>
          {valid && <p className="workspace-note">{format(value, from)} = {format(value * rate, to)}</p>}
          <footer><button type="submit" className="workspace-button workspace-button--primary" disabled={!valid || submitting}>{t(submitting ? 'dashboardCurrencyExchange.actions.processing' : 'dashboardCurrencyExchange.actions.exchange')}</button></footer>
        </form>}
    </WorkspacePanel>
    <WorkspacePanel title={t('dashboardWorkspace.activity')} bodyClassName="workspace-panel-body--flush">
      <div className="workspace-scroll"><table className="workspace-table"><tbody>{exchanges.map(exchange => <tr key={exchange.id}>
        <td>{format(exchange.from_amount, exchange.from_currency)}</td><td>{format(exchange.to_amount, exchange.to_currency)}</td><td>{new Date(exchange.created_at).toLocaleDateString(language)}</td>
      </tr>)}</tbody></table></div>
    </WorkspacePanel>
  </WorkspacePage>;
}
