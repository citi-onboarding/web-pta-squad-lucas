// Four numbers sharing one surface, split by rules: two by two on a phone,
// four across from `lg` (large) or `sm` (compact).
export function MetricStrip({
  items,
  size,
}: {
  items: { label: string; value: string }[];
  size: "large" | "compact";
}) {
  const large = size === "large";

  return (
    <dl
      className={`border-border-default bg-border-default grid grid-cols-2 gap-px overflow-hidden rounded-lg border ${
        large ? "lg:grid-cols-4" : "mt-3 sm:grid-cols-4"
      }`}
    >
      {items.map(({ label, value }) => (
        <div
          className={`bg-surface-card min-w-0 ${
            large ? "px-4 py-4 sm:px-6 sm:py-5" : "px-4 py-3"
          }`}
          key={label}
        >
          <dt
            className={`text-text-secondary ${large ? "text-sm" : "text-xs"}`}
          >
            {label}
          </dt>
          <dd
            className={`text-brand-navy font-medium tabular-nums ${
              large
                ? "mt-1 text-[28px] leading-9 sm:mt-2 sm:text-[32px] sm:leading-10"
                : "mt-0.5 text-xl"
            }`}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
