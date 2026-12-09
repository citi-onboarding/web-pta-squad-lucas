import { LineIcon } from "./line-icon";
import type { LineIconName } from "./line-icon";
import {
  twoItemCell,
  twoItemCells,
  twoItemGroup,
  twoItemLabel,
} from "./metric-group-layout";

export type Metric = {
  label: string;
  // Drawn next to the label when given.
  icon?: LineIconName;
  value: string;
  detail?: string;
  // Colors the detail line, which always carries the meaning in words too.
  detailTone?: "positive" | "negative";
};

const layouts = {
  3: "sm:grid-cols-3 sm:divide-x",
  4: "sm:grid-cols-2 lg:grid-cols-4 lg:divide-x",
};

function detailClassName(tone: Metric["detailTone"]) {
  return tone === "negative"
    ? "text-danger font-medium"
    : tone === "positive"
      ? "text-success font-medium"
      : "text-text-secondary";
}

// Two indicators side by side, or stacked when narrow: a layout of its own.
function TwoItemMetricGroup({
  metrics,
  className,
}: {
  metrics: Metric[];
  className: string;
}) {
  return (
    <dl className={`${twoItemGroup} ${className}`}>
      {metrics.map(({ label, icon, value, detail, detailTone }, index) => (
        <div className={`${twoItemCell} ${twoItemCells[index]}`} key={label}>
          <dt className={`${twoItemLabel} flex items-center gap-2`}>
            {icon ? <LineIcon name={icon} /> : null}
            {label}
          </dt>
          <dd className="text-brand-navy mt-2 text-[32px] leading-10 font-[650] tracking-[-0.01em] tabular-nums">
            {value}
          </dd>
          {detail ? (
            <dd
              className={`mt-1.5 text-[13px] leading-[1.45] ${detailClassName(detailTone)}`}
            >
              {detail}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

// Indicators sharing one white surface, split by rules.
export function MetricGroup({
  metrics,
  className = "mt-8",
}: {
  metrics: Metric[];
  className?: string;
}) {
  if (metrics.length === 2) {
    return <TwoItemMetricGroup className={className} metrics={metrics} />;
  }

  const layout = layouts[metrics.length === 4 ? 4 : 3];

  return (
    <dl
      className={`border-border-default divide-border-default ${className} bg-surface-card grid grid-cols-1 overflow-hidden rounded-lg border ${layout}`}
    >
      {metrics.map(({ label, icon, value, detail, detailTone }) => (
        <div className="min-w-0 px-6 py-5" key={label}>
          <dt className="text-text-secondary flex items-center gap-2 text-sm">
            {icon ? <LineIcon name={icon} /> : null}
            {label}
          </dt>
          <dd className="text-brand-navy mt-2 text-[32px] leading-10 font-medium tabular-nums">
            {value}
          </dd>
          {detail ? (
            <dd
              className={`mt-0.5 line-clamp-2 text-xs ${detailClassName(detailTone)}`}
            >
              {detail}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
