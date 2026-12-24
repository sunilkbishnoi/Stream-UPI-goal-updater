import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { createOverlayToken, isOverlayToken } from '@/lib/overlay';
import { isValidUpiId } from '@/lib/upi';

export interface OverlayPublicState {
  goal: number;
  current: number;
  upiId: string;
}

export function useOverlayPublisher(
  ownerId: string | undefined,
  goal: number,
  current: number,
  upiId: string,
) {
  const [overlayToken, setOverlayToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const publish = useCallback(async () => {
    if (!ownerId) {
      return;
    }

    const publicUpiId = isValidUpiId(upiId) ? upiId : null;

    const existing = await supabase
      .from('overlay_public_state')
      .select('overlay_token')
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (existing.error) {
      setError(existing.error.message);
      return;
    }

    const token = existing.data?.overlay_token && isOverlayToken(existing.data.overlay_token)
      ? existing.data.overlay_token
      : createOverlayToken();

    const { error: upsertError } = await supabase
      .from('overlay_public_state')
      .upsert({
        owner_id: ownerId,
        overlay_token: token,
        goal,
        current,
        upi_id: publicUpiId,
        updated_at: new Date().toISOString(),
      });

    if (upsertError) {
      setError(upsertError.message);
      return;
    }

    setOverlayToken(token);
    setError(null);
  }, [ownerId, goal, current, upiId]);

  useEffect(() => {
    const publishOverlay = async () => {
      await publish();
    };

    void publishOverlay();
  }, [publish]);

  return { overlayToken, error, republish: publish };
}

export function usePublicOverlayState(token: string | null) {
  const [state, setState] = useState<OverlayPublicState | null>(null);
  const [loading, setLoading] = useState(Boolean(token));
  const [missing, setMissing] = useState(!token);
  const [seenToken, setSeenToken] = useState(token);

  if (token !== seenToken) {
    setSeenToken(token);
    setState(null);
    setLoading(Boolean(token));
    setMissing(!token);
  }

  useEffect(() => {
    if (!token) {
      return;
    }

    let active = true;

    const load = async () => {
      const { data, error } = await supabase.rpc('get_overlay_state', { p_token: token });
      if (!active) return;

      if (error || !data || data.length === 0) {
        setState(null);
        setMissing(true);
        setLoading(false);
        return;
      }

      const row = data[0];
      setState({
        goal: Number(row.goal) || 0,
        current: Number(row.current) || 0,
        upiId: row.upi_id ?? '',
      });
      setMissing(false);
      setLoading(false);
    };

    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 2000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [token]);

  return { state, loading, missing };
}
