import { useState, useEffect, useCallback } from 'react';
import { playDonationSound, playGoalSound } from '@/lib/sounds';
import {
  applyAddAmount,
  applyDeleteTransaction,
  applyImportFreechargeTransactions,
  applyReset,
  applyResetFreecharge,
  applySetGoal,
  applySetUpiId,
  loadDonationState,
  saveDonationState,
  type DonationState,
  type FreechargeTransaction,
  type Transaction,
} from '@/lib/donationState';

export type { FreechargeTransaction, Transaction };

export const useDonationStore = () => {
  const [state, setState] = useState<DonationState>(loadDonationState);

  useEffect(() => {
    try {
      saveDonationState(state);
    } catch (error) {
      console.error('Failed to save state:', error);
    }
  }, [state]);

  const addAmount = useCallback((amount: number) => {
    setState((prev) => {
      const next = applyAddAmount(prev, amount);
      if (next === prev) {
        return prev;
      }

      playDonationSound(amount);
      if (next.current >= next.goal && prev.current < prev.goal) {
        setTimeout(() => playGoalSound(), 500);
      }
      return next;
    });
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setState((prev) => applyDeleteTransaction(prev, id));
  }, []);

  const importFreechargeTransactions = useCallback((newTransactions: FreechargeTransaction[]) => {
    setState((prev) => {
      const result = applyImportFreechargeTransactions(prev, newTransactions);
      result.credited.forEach((tx) => {
        setTimeout(() => playDonationSound(tx.amount), 100);
      });
      if (result.reachedGoal) {
        setTimeout(() => playGoalSound(), 500);
      }
      return result.state;
    });
  }, []);

  const setGoal = useCallback((goal: number) => {
    setState((prev) => applySetGoal(prev, goal));
  }, []);

  const reset = useCallback(() => {
    setState((prev) => applyReset(prev));
  }, []);

  const resetFreecharge = useCallback(() => {
    setState((prev) => applyResetFreecharge(prev));
  }, []);

  const setUpiId = useCallback((upiId: string) => {
    setState((prev) => applySetUpiId(prev, upiId));
  }, []);

  const percentage = state.goal > 0 ? Math.min((state.current / state.goal) * 100, 100) : 0;

  return {
    ...state,
    percentage,
    addAmount,
    deleteTransaction,
    importFreechargeTransactions,
    setGoal,
    reset,
    resetFreecharge,
    setUpiId,
  };
};
