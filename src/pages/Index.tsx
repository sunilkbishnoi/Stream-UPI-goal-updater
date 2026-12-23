import { Link } from 'react-router-dom';
import { QRBox } from '@/components/QRBox';
import { UPIInput } from '@/components/UPIInput';
import { GoalDisplay } from '@/components/GoalDisplay';
import { AmountButtons } from '@/components/AmountButtons';
import { CustomAmountInput } from '@/components/CustomAmountInput';
import { ActionButtons } from '@/components/ActionButtons';
import { TransactionHistory } from '@/components/TransactionHistory';
import { DonorList } from '@/components/DonorList';
import { TopDonors } from '@/components/TopDonors';
import { VolumeControl } from '@/components/VolumeControl';
import { SyncInstructions } from '@/components/SyncInstructions';
import { Button } from '@/components/ui/button';
import { useDonationStore } from '@/hooks/useDonationStore';
import { useFreechargeSync } from '@/hooks/useFreechargeSync';
import { useAuth } from '@/hooks/useAuth';
import { useOverlayPublisher } from '@/hooks/useOverlayState';
import { toast } from '@/hooks/use-toast';
import { aggregateTopDonors } from '@/lib/donationState';
import { buildOverlayPath } from '@/lib/overlay';

const Index = () => {
  const { user, signOut } = useAuth();
  const {
    goal,
    current,
    percentage,
    transactions,
    freechargeTransactions,
    hiddenTxIds,
    upiId,
    addAmount,
    deleteTransaction,
    importFreechargeTransactions,
    setGoal,
    reset,
    resetFreecharge,
    setUpiId,
  } = useDonationStore();

  useFreechargeSync(importFreechargeTransactions, user?.id);
  const { overlayToken } = useOverlayPublisher(user?.id, goal, current, upiId);

  const handleAddAmount = (amount: number) => {
    addAmount(amount);
    toast({
      title: 'Donation Added!',
      description: `₹${amount.toLocaleString('en-IN')} has been added.`,
    });
  };

  const handleDeleteTransaction = (id: string) => {
    deleteTransaction(id);
    toast({
      title: 'Transaction Deleted',
      description: 'The transaction has been removed.',
    });
  };

  const hidden = new Set(hiddenTxIds);
  const visibleTransactions = freechargeTransactions.filter(
    (tx) => !hidden.has(tx.transactionId || tx.id),
  );

  const donors = visibleTransactions.map((tx) => ({
    id: tx.id,
    name: tx.name,
    amount: tx.amount,
    date: tx.date,
  }));

  const topDonors = aggregateTopDonors(visibleTransactions);
  const qrOverlayPath = overlayToken ? buildOverlayPath('/qr', overlayToken) : '/qr';
  const donorsOverlayPath = overlayToken ? buildOverlayPath('/top-donors', overlayToken) : '/top-donors';

  return (
    <main className="min-h-screen bg-background py-8 px-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Donation dashboard</h1>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SyncInstructions />
            <Button variant="outline" asChild>
              <Link to="/privacy">Privacy</Link>
            </Button>
            <Button variant="ghost" onClick={() => void signOut()}>
              Sign out
            </Button>
          </div>
        </div>

        {overlayToken && (
          <div className="border border-border rounded-xl bg-card p-4 space-y-2 text-sm">
            <p className="font-medium text-foreground">OBS overlay links</p>
            <p className="text-muted-foreground">
              These public links show the goal total and UPI ID. They do not show payer names.
            </p>
            <p>
              QR overlay:{' '}
              <Link className="underline" to={qrOverlayPath}>
                {qrOverlayPath}
              </Link>
            </p>
            <p>
              Goal overlay:{' '}
              <Link className="underline" to={donorsOverlayPath}>
                {donorsOverlayPath}
              </Link>
            </p>
          </div>
        )}

        <div className="flex-col lg:flex-row gap-8 w-full flex items-center justify-center">
          <div className="shrink-0">
            <QRBox upiId={upiId} current={current} goal={goal} overlayPath={qrOverlayPath} />
          </div>

          <div className="flex-1 flex flex-col gap-4 max-w-md">
            <GoalDisplay current={current} goal={goal} percentage={percentage} />
            <AmountButtons onAdd={handleAddAmount} />
            <CustomAmountInput onAdd={handleAddAmount} />

            <div className="border border-border rounded-xl bg-card p-4 space-y-4">
              <UPIInput upiId={upiId} onSave={setUpiId} />

              <div className="border-t border-border pt-3">
                <VolumeControl />
              </div>

              <div className="border-t border-border pt-3">
                <ActionButtons currentGoal={goal} onSetGoal={setGoal} onReset={reset} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          <TransactionHistory transactions={transactions} onDelete={handleDeleteTransaction} />
          <DonorList donors={donors} onClear={resetFreecharge} />
        </div>

        <div className="w-full max-w-md">
          <TopDonors donors={topDonors} overlayPath={donorsOverlayPath} />
        </div>
      </div>
    </main>
  );
};

export default Index;
