import { useCallback,useEffect,useRef,useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
fetchLiveMarketData,
type LiveMarketData,
} from '../lib/exchangeRates';
import { supabase } from '../lib/supabase';

export interface CurrencyExchange {
  id: string;
  user_id: string;
  from_currency: string;
  to_currency: string;
  from_amount: number;
  to_amount: number;
  exchange_rate: number;
  status: 'completed' | 'pending' | 'failed';
  created_at: string;
}





function toCodeKey(codes: string[] | undefined) {
  if (codes === undefined) return null;
  return Array.from(new Set(codes.map((code) => code.trim().toUpperCase()).filter(Boolean)))
    .sort()
    .join(',');
}

export function useLiveRates(fiatCurrencies?: string[]) {
  const [rates, setRates] = useState<Record<string, Record<string, number>>>({});
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [marketData, setMarketData] = useState<LiveMarketData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestRequestRef = useRef(0);
  const fiatKey = toCodeKey(fiatCurrencies);
  const requestKey = fiatKey ?? 'default';
  const [loadedRequestKey, setLoadedRequestKey] = useState<string | null>(null);

  const fetchRates = useCallback(async () => {
    const requestId = latestRequestRef.current + 1;
    latestRequestRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchLiveMarketData({
        fiatCurrencies: fiatKey === null ? undefined : fiatKey.split(',').filter(Boolean),
      });
      if (requestId !== latestRequestRef.current) return data;

      setRates(data.rates || {});
      setFetchedAt(data.fetched_at);
      setMarketData(data);
      setLoadedRequestKey(requestKey);
      setError(data.fiat_error || null);
      return data;
    } catch (caughtError) {
      if (requestId === latestRequestRef.current) {
        setError(caughtError instanceof Error ? caughtError.message : 'Unable to load live rates');
      }
      return null;
    } finally {
      if (requestId === latestRequestRef.current) {
        setLoading(false);
      }
    }
  }, [fiatKey, requestKey]);

  useEffect(() => {
    fetchRates();
    const interval = setInterval(fetchRates, 60_000);
    return () => clearInterval(interval);
  }, [fetchRates]);

  return {
    rates,
    fetchedAt,
    loading,
    ready: loadedRequestKey === requestKey,
    error,
    unsupportedFiatCurrencies: marketData?.unsupported_fiat_currencies || [],
    refetchRates: fetchRates,
  };
}

export function useCurrencyExchange(targetUserId?: string) {
  const { user } = useAuth();
  const [exchanges, setExchanges] = useState<CurrencyExchange[]>([]);
  const [loading, setLoading] = useState(true);
  const resolvedUserId = targetUserId ?? user?.id ?? null;

  const fetchExchanges = useCallback(async () => {
    if (!resolvedUserId) {
      setExchanges([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data } = await supabase
      .from('currency_exchanges')
      .select('*')
      .eq('user_id', resolvedUserId)
      .order('created_at', { ascending: false })
      .limit(50);
    setExchanges((data as CurrencyExchange[]) || []);
    setLoading(false);
  }, [resolvedUserId]);

  const executeExchange = async (params: {
    fromCurrency: string;
    toCurrency: string;
    fromAmount: number;
    toAmount: number;
    exchangeRate: number;
  }) => {
    if (!resolvedUserId) return { error: 'Not authenticated' };
    const { error } = await supabase.rpc('execute_currency_exchange', {
      p_user_id: resolvedUserId,
      p_from_currency: params.fromCurrency,
      p_to_currency: params.toCurrency,
      p_from_amount: params.fromAmount,
      p_to_amount: params.toAmount,
      p_exchange_rate: params.exchangeRate,
      p_fee: 0,
    });
    if (!error) await fetchExchanges();
    return { error: error?.message || null };
  };

  useEffect(() => {
    void fetchExchanges();
  }, [fetchExchanges]);

  return {
    exchanges,
    loading,
    refetch: fetchExchanges,
    executeExchange,
  };
}
