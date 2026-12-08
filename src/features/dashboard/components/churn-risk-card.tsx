import { Link } from "react-router-dom";

import { SectionHeader } from "@/shared/components/section-header";

type Props = {
  counts: { high: number; medium: number } | null;
  isPending: boolean;
};

export function ChurnRiskCard({ counts, isPending }: Props) {
  const total = counts ? counts.high + counts.medium : null;
  const highDegrees = counts && total ? (counts.high / total) * 360 : 0;
  const chartStyle = total
    ? {
        background: `conic-gradient(var(--color-danger) ${highDegrees}deg, var(--color-brand-amber) 0)`,
      }
    : undefined;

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
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
        {counts ? (
          <div
            className="bg-surface-track relative grid size-28 shrink-0 place-items-center rounded-full"
            style={chartStyle}
          >
            <p className="bg-surface-card text-brand-navy grid size-[4.75rem] place-content-center rounded-full text-2xl font-semibold tabular-nums">
              <span className="sr-only">Total de clientes em risco: </span>
              <span>{total}</span>
            </p>
          </div>
        ) : null}
        <div className="min-w-0 text-sm">
          {counts ? (
            <ul className="text-text-primary space-y-1.5">
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="bg-danger size-2 rounded-full"
                />
                <span>
                  <strong>{counts.high}</strong> risco alto
                </span>
              </li>
              <li className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="bg-brand-amber size-2 rounded-full"
                />
                <span>
                  <strong>{counts.medium}</strong> risco médio
                </span>
              </li>
            </ul>
          ) : (
            <p className="text-text-secondary" role="status">
              {isPending
                ? "Carregando classificação de risco."
                : "Classificação indisponível no momento"}
            </p>
          )}
          <Link
            className="text-brand-navy mt-2 inline-block font-semibold hover:underline"
            to="/clientes-em-risco"
          >
            Ver clientes
          </Link>
        </div>
      </div>
    </section>
  );
}
