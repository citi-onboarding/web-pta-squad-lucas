import { formatCents } from "../lib/format";
import { creditMeter } from "../lib/credit-meter";
import type { CreditMeterInput } from "../lib/credit-meter";
import "./order-motion.css";

const segments = [
  { key: "open", label: "Em aberto", color: "bg-brand-navy" },
  { key: "overdue", label: "Vencido", color: "bg-danger" },
  { key: "order", label: "Este pedido", color: "bg-brand-amber" },
] as const;

type CreditMeterProps = CreditMeterInput;

// A thin bar of the credit commitment, projected with the order being built.
export function CreditMeterBar(props: CreditMeterProps) {
  const meter = creditMeter(props);
  const percents = {
    open: meter.openPercent,
    overdue: meter.overduePercent,
    order: meter.orderPercent,
  };
  const amounts = {
    open: props.openCents,
    overdue: props.overdueCents,
    order: props.totalCents,
  };
  const known = meter.base === "limit";
  const description =
    meter.committedPercent === null
      ? "Sem limite para medir o comprometimento."
      : `Comprometimento projetado de ${meter.committedPercent}% ${
          known ? "do limite" : "do crédito disponível"
        }.`;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-xs">
        <span className="text-text-secondary">Comprometimento projetado</span>
        <span
          className={`font-semibold tabular-nums ${meter.over ? "text-danger" : "text-text-primary"}`}
        >
          {meter.committedPercent === null
            ? "—"
            : `${meter.committedPercent}% ${known ? "do limite" : "do disponível"}`}
        </span>
      </div>
      <div
        aria-label={description}
        className={`credit-bar bg-surface-track flex h-3 overflow-hidden rounded-full ${meter.over ? "ring-danger ring-1" : ""}`}
        role="img"
      >
        {segments.map(({ key, color }) => (
          <span
            className={`credit-segment ${color} block h-full`}
            key={key}
            style={{ width: `${percents[key]}%` }}
          />
        ))}
      </div>
      <ul className="text-text-secondary mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {segments
          .filter(({ key }) => known || key === "order")
          .map(({ key, label, color }) => (
            <li className="inline-flex items-center gap-1.5" key={key}>
              <span
                aria-hidden="true"
                className={`${color} size-2 rounded-full`}
              />
              {label}
              <span className="text-text-primary tabular-nums">
                {formatCents(amounts[key])}
              </span>
            </li>
          ))}
        <li className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="bg-surface-track ring-border-default size-2 rounded-full ring-1"
          />
          Restante
        </li>
      </ul>
    </div>
  );
}
