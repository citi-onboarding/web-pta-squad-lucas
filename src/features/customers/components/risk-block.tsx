import { SectionHeader } from "@/shared/components/section-header";
import { formatRecifeDay } from "@/shared/lib/format-recife-day";

import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

const bands = {
  HIGH: {
    label: "Alto",
    tone: "bg-danger-soft text-danger",
  },
  MEDIUM: {
    label: "Médio",
    tone: "bg-surface-hover text-warning",
  },
  LOW: {
    label: "Baixo",
    tone: "bg-surface-muted text-success",
  },
};

export function RiskBlock({ risk }: { risk: CustomerCard["risk"] }) {
  const band = risk && bands[risk.band];
  return (
    <section
      aria-labelledby="risk-title"
      className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="triangleAlert"
        title={cardTexts.risk}
        titleId="risk-title"
      />
      <div className="px-4 py-5">
        {risk && band ? (
          <>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${band.tone}`}
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-current"
              />
              {band.label}
            </span>
            <p className="text-text-primary mt-2 text-sm font-medium">
              {risk.mainReason}
            </p>
            <p className="text-text-secondary mt-1 text-sm">
              Calculado em {formatRecifeDay(risk.calculatedAt)}
            </p>
          </>
        ) : (
          <>
            <p className="text-text-primary text-sm font-medium">
              {cardTexts.riskUnavailable}
            </p>
            <p className="text-text-secondary mt-1 text-sm">
              {cardTexts.riskNote}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
