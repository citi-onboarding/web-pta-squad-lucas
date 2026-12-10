import {
  gridLayouts,
  twoItemCell,
  twoItemCells,
  twoItemGroup,
  twoItemLabel,
} from "./metric-group-layout";

// Two cells that keep their labels, when given, over placeholder bars.
function TwoItemSkeleton({
  className,
  labels,
}: {
  className: string;
  labels?: readonly [string, string];
}) {
  return (
    <div className={`${twoItemGroup} ${className}`}>
      {twoItemCells.map((cell, index) => (
        <div className={`${twoItemCell} ${cell}`} key={cell}>
          {labels ? <p className={twoItemLabel}>{labels[index]}</p> : null}
          <div aria-hidden="true">
            {labels ? null : (
              <div className="bg-surface-track h-4 w-28 rounded" />
            )}
            {/* The heights of the value and note lines it stands for. */}
            <div className="bg-surface-track mt-2 h-10 w-36 rounded-md" />
            <div className="bg-surface-track mt-[9px] mb-[3px] h-[13px] w-4/5 max-w-md rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Placeholders shaped like `MetricGroup`. With two items it takes the two-item
// layout and may keep the labels, so the block does not jump when it loads.
export function MetricGroupSkeleton({
  className,
  items = 3,
  labels,
}: {
  className: string;
  items?: 2 | 3 | 4;
  labels?: readonly [string, string];
}) {
  if (items === 2) {
    return <TwoItemSkeleton className={className} labels={labels} />;
  }

  return (
    <div
      className={`border-border-default divide-border-default bg-surface-card grid grid-cols-1 rounded-lg border ${gridLayouts[items]} ${className}`}
    >
      {Array.from({ length: items }, (_, metric) => (
        <div className="px-6 py-5" key={metric}>
          <div className="bg-surface-track h-4 w-28 rounded" />
          <div className="bg-surface-track mt-3 h-8 w-36 rounded" />
          <div className="bg-surface-track mt-2 h-3 w-24 rounded" />
        </div>
      ))}
    </div>
  );
}
