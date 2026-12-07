import { SectionHeader } from "@/shared/components/section-header";

import { cardTexts } from "../lib/texts";

// Reserved for the churn risk band (F27). The answer's `risk` is not read yet.
// No evaluation is shown as such, never as a low risk.
export function RiskBlock() {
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
        <p className="text-text-primary text-sm font-medium">
          {cardTexts.riskUnavailable}
        </p>
        <p className="text-text-secondary mt-1 text-sm">{cardTexts.riskNote}</p>
      </div>
    </section>
  );
}
