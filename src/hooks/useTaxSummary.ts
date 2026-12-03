import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { createTaxSummary, loadTaxSummary } from '../lib/taxSummary';

type State = ReturnType<typeof createTaxSummary> & { userId: string | null; loading: boolean; error: boolean };

export function useTaxSummary() {
  const { user } = useAuth();
  const userId = user?.id || null;
  const activeUser = useRef(userId);
  activeUser.current = userId;
  const request = useRef(0);
  const inFlight = useRef<{ userId: string; requestId: number } | null>(null);
  const [state, setState] = useState<State>(() => ({ ...createTaxSummary([]), userId, loading: true, error: false }));

  const fetchTaxSummary = useCallback(async (showLoading = false) => {
    if (!showLoading && userId && inFlight.current?.userId === userId) return;
    const requestId = ++request.current;
    if (!userId) {
      setState({ ...createTaxSummary([]), userId: null, loading: false, error: false });
      return;
    }
    inFlight.current = { userId, requestId };
    if (showLoading) setState(previous => ({
      ...(previous.userId === userId ? previous : createTaxSummary([])), userId, loading: true, error: false,
    }));
    try {
      const data = await loadTaxSummary(supabase, userId);
      if (request.current === requestId && activeUser.current === userId) {
        setState({ ...data, userId, loading: false, error: false });
      }
    } catch {
      if (request.current === requestId && activeUser.current === userId) {
        setState(previous => ({
          ...(previous.userId === userId ? previous : createTaxSummary([])), userId, loading: false, error: true,
        }));
      }
    } finally {
      if (inFlight.current?.requestId === requestId) inFlight.current = null;
    }
  }, [userId]);

  useEffect(() => {
    void fetchTaxSummary(true);
    if (!userId) return;
    const refresh = () => { if (document.visibilityState !== 'hidden') void fetchTaxSummary(); };
    const channel = supabase.channel(`tax-summary-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tax_summary_cards', filter: `user_id=eq.${userId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'taxes', filter: `user_id=eq.${userId}` }, refresh)
      .subscribe();
    // Keep an open client page current even when Realtime is unavailable.
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      ++request.current;
      inFlight.current = null;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      void supabase.removeChannel(channel);
    };
  }, [userId, fetchTaxSummary]);

  return {
    ...(state.userId === userId ? state : { ...createTaxSummary([]), userId, loading: true, error: false }),
    refetch: () => fetchTaxSummary(),
  };
}
