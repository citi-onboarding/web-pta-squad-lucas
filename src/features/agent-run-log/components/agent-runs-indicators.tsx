import { MetricGroup } from "@/shared/components/metric-group";
import { MetricGroupSkeleton } from "@/shared/components/metric-group-skeleton";

import { formatMoney } from "../lib/format-money";
import { formatCompletedRuns } from "../lib/run-counts";
import type { AgentRun } from "../types/agent-run";

const COST = "Custo médio por documento";
const COMPLETED = "Execuções concluídas";

// Two indicators without icons, built only from the response.
export function AgentRunsIndicators({
  averageCostPerDocumentMicrocents,
  runs,
}: {
  averageCostPerDocumentMicrocents: number | null;
  runs: AgentRun[];
}) {
  return (
    <MetricGroup
      className="mt-6"
      metrics={[
        {
          label: COST,
          value: formatMoney(averageCostPerDocumentMicrocents),
          detail:
            averageCostPerDocumentMicrocents === null
              ? "Sem custo calculado"
              : "Estimativa. Considera todas as execuções com custo calculado, não só as exibidas.",
        },
        {
          label: COMPLETED,
          value: formatCompletedRuns(runs),
          detail: "Das execuções exibidas abaixo.",
        },
      ]}
    />
  );
}

export function AgentRunsIndicatorsSkeleton() {
  return (
    <MetricGroupSkeleton
      className="mt-6"
      items={2}
      labels={[COST, COMPLETED]}
    />
  );
}
