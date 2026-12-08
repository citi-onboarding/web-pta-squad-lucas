import { LineIcon } from "./line-icon";
import type { LineIconName } from "./line-icon";

export type Metric = {
  label: string;
  icon: LineIconName;
  value: string;
  detail?: string;
  // Colors the detail line, which always carries the meaning in words too.
  detailTone?: "positive" | "negative";
};

const layouts = {
  3: "sm:grid-cols-3 sm:divide-x",
  4: "sm:grid-cols-2 lg:grid-cols-4 lg:divide-x",
};

// Indicators sharing one white surface, split by vertical rules.
export function MetricGroup({
  metrics,
  className = "mt-8",
}: {
  metrics: Metric[];
  className?: string;
}) {
  const layout = layouts[metrics.length === 4 ? 4 : 3];

  return (
    <dl
      className={`border-border-default divide-border-default ${className} bg-surface-card grid grid-cols-1 overflow-hidden rounded-lg border ${layout}`}
    >
      {metrics.map(({ label, icon, value, detail, detailTone }) => (
        <div className="min-w-0 px-6 py-5" key={label}>
          <dt className="text-text-secondary flex items-center gap-2 text-sm">
            <LineIcon name={icon} />
            {label}
          </dt>
          <dd className="text-brand-navy mt-2 text-[32px] leading-10 font-medium tabular-nums">
            {value}
          </dd>
          {detail ? (
            <dd
              className={`mt-0.5 line-clamp-2 text-xs ${
                detailTone === "negative"
                  ? "text-danger font-medium"
                  : detailTone === "positive"
                    ? "text-success font-medium"
                    : "text-text-secondary"
              }`}
            >
              {detail}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}
