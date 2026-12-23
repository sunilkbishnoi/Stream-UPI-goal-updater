import { useLocation } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import { usePublicOverlayState } from '@/hooks/useOverlayState';
import { readOverlayToken } from '@/lib/overlay';

const TopDonorsPage = () => {
  const location = useLocation();
  const token = readOverlayToken(location.search);
  const { state, loading, missing } = usePublicOverlayState(token);

  return (
    <main className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Trophy className="w-8 h-8 text-amber-500" />
          <h1 className="text-3xl font-bold text-foreground">Donation goal</h1>
        </div>

        <div className="border border-border rounded-xl bg-card p-8 text-center space-y-3">
          {loading ? (
            <p className="text-muted-foreground">Loading overlay…</p>
          ) : missing || !state ? (
            <p className="text-muted-foreground">
              Open this overlay with the streamer&apos;s overlay link.
            </p>
          ) : (
            <>
              <p className="text-4xl font-black tracking-tight text-foreground">
                ₹{state.current.toLocaleString('en-IN')} / ₹{state.goal.toLocaleString('en-IN')}
              </p>
              <p className="text-sm text-muted-foreground">
                Public overlays show the aggregate goal only. Payer names stay on the signed-in dashboard.
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
};

export default TopDonorsPage;
