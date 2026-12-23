import { useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { usePublicOverlayState } from '@/hooks/useOverlayState';
import { readOverlayToken } from '@/lib/overlay';
import { buildUpiPayUrl } from '@/lib/upi';

const QRPage = () => {
  const location = useLocation();
  const token = readOverlayToken(location.search);
  const { state, loading, missing } = usePublicOverlayState(token);
  const upiLink = state ? buildUpiPayUrl(state.upiId) : null;

  const formatAmount = (amount: number) => amount.toLocaleString('en-IN');

  return (
    <main className="min-h-screen bg-transparent flex items-center justify-center p-8">
      <div className="inline-flex flex-col border-4 border-foreground rounded-lg overflow-hidden bg-background">
        <div className="w-64 h-64 flex items-center justify-center bg-background p-4">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center">Loading overlay…</p>
          ) : missing || !state ? (
            <p className="text-sm text-muted-foreground text-center px-4">
              Open this overlay with the streamer&apos;s overlay link.
            </p>
          ) : upiLink ? (
            <QRCodeSVG
              value={upiLink}
              size={220}
              level="H"
              bgColor="transparent"
              fgColor="currentColor"
              className="text-foreground"
            />
          ) : (
            <p className="text-sm text-muted-foreground text-center px-4">
              Save a valid UPI ID on the dashboard to show the payment QR.
            </p>
          )}
        </div>

        <div className="border-t-4 border-foreground bg-background px-4 py-3">
          <p className="text-center text-2xl font-black tracking-tight text-foreground">
            {formatAmount(state?.current ?? 0)}/{formatAmount(state?.goal ?? 0)}
          </p>
        </div>
      </div>
    </main>
  );
};

export default QRPage;
