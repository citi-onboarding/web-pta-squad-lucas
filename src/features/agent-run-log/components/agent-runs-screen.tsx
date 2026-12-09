import type { FunctionComponent } from "react";

import type { ApiClient } from "@/shared/lib/api/create-client";

type AgentRunsScreenProps = {
  apiClient: ApiClient;
  // Lets the application check the session again when the runs are refused.
  onUnauthorized: () => void;
};

// Only the page title, so that the route has a component: the indicators, the
// history and the states are still to be built.
export const AgentRunsScreen: FunctionComponent<AgentRunsScreenProps> = () => (
  <main>
    <h1>Execuções do agente</h1>
  </main>
);
