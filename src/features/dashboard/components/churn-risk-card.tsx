import { SectionHeader } from "@/shared/components/section-header";

// Customers at risk of leaving. The classification has no endpoint yet, so the
// card says it is unavailable instead of showing an invented figure. It is not
// the overdue or credit situation of a customer.
export function ChurnRiskCard() {
  return (
    <section
      aria-labelledby="churn-risk-title"
      className="border-border-default bg-surface-card min-w-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="users"
        title="Clientes em risco"
        titleId="churn-risk-title"
      />
      <div className="flex items-center gap-4 px-5 py-4">
        <div aria-hidden="true" className="relative size-20 shrink-0">
          <svg className="size-full -rotate-90" viewBox="0 0 36 36">
            <circle
              className="text-surface-track"
              cx="18"
              cy="18"
              fill="none"
              r="15.5"
              stroke="currentColor"
              strokeDasharray="2 2"
              strokeWidth="4"
            />
          </svg>
          <span className="text-text-muted absolute inset-0 grid place-items-center text-xl font-medium">
            —
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-brand-navy text-sm font-medium">
            Classificação indisponível no momento
          </p>
          <p className="text-text-secondary mt-1 text-xs">
            O risco de perda de clientes ainda não é calculado pelo sistema.
          </p>
        </div>
      </div>
    </section>
  );
}
