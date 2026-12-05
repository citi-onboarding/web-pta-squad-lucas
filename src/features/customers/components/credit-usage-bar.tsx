import { creditUsage } from "../lib/credit-usage";
import { formatCents } from "../lib/format-cents";
import { cardTexts, creditUsageMessage } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { cardSurface } from "./card-surface";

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
        className="bg-line flex h-2.5 overflow-hidden rounded-full"
        role="img"
      >
        <div
          className="bg-brand-navy"
          style={{
            width: `${usage.openPercent}%`,
            // A small open amount stays visible.
            minWidth: usage.openPercent > 0 ? "4px" : undefined,
          }}
        />
        <div
          className="bg-danger"
          style={{ width: `${usage.overduePercent}%` }}
        />
      </div>
      <p className="text-muted flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]">
        <LegendItem color="bg-brand-navy" label={cardTexts.open} />
        <LegendItem color="bg-danger" label={cardTexts.overdue} />
        <LegendItem
          color="border border-highlight-line bg-line"
          label={cardTexts.available}
        />
      </p>
    </div>
  );
}
