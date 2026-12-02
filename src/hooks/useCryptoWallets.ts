import { useCallback,useEffect,useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export interface CryptoWallet {
  id: string;
  user_id: string;
  symbol: string;
  name: string;
  wallet_address: string;
  network: string;
  payment_uri?: string;
  created_at: string;
}









export function useCryptoWallets() {
  const { user } = useAuth();
  const [wallets, setWallets] = useState<CryptoWallet[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWallets = useCallback(async () => {
    if (!user) {
      setWallets([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('crypto_wallets')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });
    setWallets(((data as CryptoWallet[]) || []).map((wallet) => ({
      ...wallet,
      symbol: String(wallet.symbol || '').trim().toUpperCase(),
      name: String(wallet.name || '').trim(),
      network: String(wallet.network || '').trim(),
      wallet_address: String(wallet.wallet_address || '').trim(),
      payment_uri: String(wallet.payment_uri || '').trim(),
    })));
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchWallets();
  }, [fetchWallets]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`crypto-wallets-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'crypto_wallets',
          filter: `user_id=eq.${user.id}`,
        },
        () => void fetchWallets(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [fetchWallets, user]);

  return { wallets, loading, refetch: fetchWallets };
}
