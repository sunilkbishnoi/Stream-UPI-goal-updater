import { Button } from '@/components/ui/button';
import { Info } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { FREECHARGE_SYNC_SUMMARY } from '@/lib/freechargeSync';

export const SyncInstructions = () => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Info className="w-4 h-4" />
          Sync setup
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Sync Freecharge donations</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2 text-sm">
          <p>{FREECHARGE_SYNC_SUMMARY}</p>
          <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
            <li>Sign in on this dashboard with your streamer account.</li>
            <li>Load the Freecharge extension and sign in with the same email and password.</li>
            <li>Open your Freecharge transactions page and start a sync from the extension.</li>
            <li>New successful donations of ₹10 or more are added to this goal.</li>
          </ol>
          <p className="text-xs text-muted-foreground">
            Copy the OBS overlay links from the dashboard. Those pages show the goal total and UPI ID only.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
