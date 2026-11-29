import { useCallback, useMemo, useState } from "react";

import { SyncRunsScreen } from "@/features/erp-sync/components/sync-runs-screen";
import { createBrowserApiClient } from "@/shared/lib/api/client";

// Provisional until login (F01) exists: the admin token lives only in this
// component's state, so a reload or leaving the screen forgets it. It is never
// written to a browser store, the URL, or logs. See ADR-0004.
export function SyncRunsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [tokenRejected, setTokenRejected] = useState(false);

  const client = useMemo(
    () =>
      token === null
        ? null
        : createBrowserApiClient({
            getAuthHeaders: () => ({ Authorization: `Bearer ${token}` }),
          }),
    [token],
  );

  const handleSubmitToken = useCallback((nextToken: string) => {
    setTokenRejected(false);
    setToken(nextToken);
  }, []);

  const handleTokenRejected = useCallback(() => {
    setToken(null);
    setTokenRejected(true);
  }, []);

  return (
    <SyncRunsScreen
      client={client}
      onSubmitToken={handleSubmitToken}
      onTokenRejected={handleTokenRejected}
      tokenRejected={tokenRejected}
    />
  );
}
