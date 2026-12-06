import { formatCents } from "@/shared/lib/format-cents";

import { creditUsage } from "../lib/credit-usage";
import {
  cardTexts,
  creditUsageMessage,
  creditUsageSummary,
} from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { cardSurface } from "./card-surface";

// One color per part, shared by the bar and its legend swatch.
// The free part of the limit is the bar's empty track.
const partColor = {
  open: "bg-brand-navy",
  overdue: "bg-danger",
  available: "bg-line",
} as const;

const swatch = "inline-block size-2.5 rounded-[3px]";

function LegendItem({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={`${swatch} ${color}`} />
      {label}
    </span>
  );
}

type CreditUsageBarProps = { credit: CustomerCard["credit"] };

// Without a limit there is no share to draw.
export function CreditUsageBar({ credit }: CreditUsageBarProps) {
  if (credit.limitCents <= 0) {
    return null;
  }

  const usage = creditUsage(credit);
  const description = creditUsageMessage(
    usage.committedPercent,
    formatCents(credit.openCents),
    formatCents(credit.overdueCents),
  );

  return (
    <div className={`${cardSurface} flex flex-col gap-2.5 px-5 py-4`}>
      <div
        aria-label={description}
        className={`flex h-2.5 overflow-hidden rounded-full ${partColor.available}`}
        role="img"
      >
        <div
          className={partColor.open}
          style={{
            width: `${usage.openPercent}%`,
            // A small open amount stays visible.
            minWidth: usage.openPercent > 0 ? "4px" : undefined,
          }}
        />
        <div
          className={partColor.overdue}
          style={{ width: `${usage.overduePercent}%` }}
        />
      </div>
      <p className="text-muted flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
        <LegendItem color={partColor.open} label={cardTexts.open} />
        <LegendItem color={partColor.overdue} label={cardTexts.overdue} />
        {/* A border, so that the swatch shows on the white card. */}
        <LegendItem
          color={`${partColor.available} border border-highlight-line`}
          label={cardTexts.available}
        />
        {/* At the end of the row, or under the legend when it is narrow. */}
        <span className="ml-auto font-semibold">
          {creditUsageSummary(usage.committedPercent)}
        </span>
      </p>
    </div>
  );
}
