import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabaseConfig } from "@/integrations/supabase/client";
import { probeSupabaseReachable } from "@/lib/supabaseConfig";

export type BackendStatus = "checking" | "missing" | "unavailable" | "ready";

export function useBackendStatus(): BackendStatus {
  const [status, setStatus] = useState<BackendStatus>(
    isSupabaseConfigured ? "checking" : "missing",
  );

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setStatus("missing");
      return;
    }

    let active = true;

    void probeSupabaseReachable(supabaseConfig.url).then((reachable) => {
      if (!active) return;
      setStatus(reachable ? "ready" : "unavailable");
    });

    return () => {
      active = false;
    };
  }, []);

  return status;
}
