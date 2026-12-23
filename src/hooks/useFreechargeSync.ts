import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { FreechargeTransaction } from '@/lib/donationState';

export const useFreechargeSync = (
  onNewTransactions: (transactions: FreechargeTransaction[]) => void,
  ownerId: string | undefined,
) => {
  const fetchTransactions = useCallback(async () => {
    if (!ownerId) {
      return;
    }

    const { data, error } = await supabase
      .from('freecharge_transactions')
      .select('id, name, date, transaction_id, status, amount')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching freecharge transactions:', error.message);
      return;
    }

    const formatted: FreechargeTransaction[] = (data ?? []).map((tx) => ({
      id: tx.id,
      name: tx.name,
      date: tx.date,
      transactionId: tx.transaction_id,
      status: tx.status,
      amount: Number(tx.amount),
    }));
    onNewTransactions(formatted);
  }, [onNewTransactions, ownerId]);

  useEffect(() => {
    if (!ownerId) {
      return;
    }

    fetchTransactions();

    const channel = supabase
      .channel(`freecharge-sync-${ownerId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'freecharge_transactions',
          filter: `owner_id=eq.${ownerId}`,
        },
        () => {
          fetchTransactions();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTransactions, ownerId]);

  return { refetch: fetchTransactions };
};
