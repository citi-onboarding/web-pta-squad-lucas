// The look of the two-indicator layout, shared by `MetricGroup` and its
// skeleton so that the block does not change when the values arrive.
//
// Side by side the cells share the width about 60/40; stacked, when the block is
// narrower than both bases. Each cell draws its rule on its top and left edges,
// shifted by one pixel, so the block clips the rule that would touch its own
// border: the rule is vertical side by side and horizontal when stacked.
export const twoItemGroup =
  "border-border-default bg-surface-card rounded-card flex flex-wrap overflow-hidden border";
export const twoItemCells = [
  "grow-[1.6] basis-[340px]",
  "grow basis-[240px]",
] as const;
export const twoItemCell =
  "border-border-default -mt-px -ml-px min-w-0 border-t border-l px-7 py-[22px]";
export const twoItemLabel = "text-text-secondary text-[13.5px] font-medium";

// The grid of the three- and four-indicator layouts, shared by `MetricGroup` and
// its skeleton.
export const gridLayouts = {
  3: "sm:grid-cols-3 sm:divide-x",
  4: "sm:grid-cols-2 lg:grid-cols-4 lg:divide-x",
} as const;
