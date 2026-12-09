import { useQueryClient } from "@tanstack/react-query";

import { AgentRunsScreen } from "@/features/agent-run-log/components/agent-runs-screen";
import { identityQueryOptions } from "@/features/auth/queries/identity-query";

import { getApiClient } from "../api-client";

export function AgentRunsRoute() {
  const queryClient = useQueryClient();
  const apiClient = getApiClient();

  return (
    <AgentRunsScreen
      apiClient={apiClient}
      // The page guard redirects when the new check finds no session.
      onUnauthorized={() =>
        void queryClient.refetchQueries({
          queryKey: identityQueryOptions(apiClient).queryKey,
        })
      }
    />
  );
}
