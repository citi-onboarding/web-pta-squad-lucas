import { SectionHeader } from "@/shared/components/section-header";
import { formatCents } from "@/shared/lib/format-cents";

import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CreditUsageBar } from "./credit-usage-bar";

// Each tile is a size container, so that its amount can follow its width.
const tile = "@container min-w-0 px-5 py-4";
// An amount never wraps. Its size is capped at 10.5% of the tile's inner
// width, which keeps the widest one (-R$ 99.999.999,99) on one line.
const amount =
  "mt-1.5 text-[length:min(26px,10.5cqi)] leading-8 font-medium whitespace-nowrap tabular-nums";

export function CreditBlock({ credit }: { credit: CustomerCard["credit"] }) {
  const isExceeded = credit.availableCents < 0;

  return (
    <section
      aria-labelledby="credit-title"
      className="border-border-default bg-surface-card shrink-0 overflow-hidden rounded-lg border"
    >
      <SectionHeader
        icon="wallet"
        title={cardTexts.credit}
        titleId="credit-title"
      />
      <dl className="divide-border-default grid grid-cols-1 sm:grid-cols-2 sm:divide-x lg:grid-cols-4">
        <div className={tile}>
          <dt className="text-text-secondary text-sm">{cardTexts.limit}</dt>
          <dd className={`${amount} text-brand-navy`}>
            {formatCents(credit.limitCents)}
          </dd>
        </div>
        <div className={tile}>
          <dt className="text-text-secondary text-sm">{cardTexts.open}</dt>
          <dd className={`${amount} text-brand-navy`}>
            {formatCents(credit.openCents)}
          </dd>
        </div>
        <div className={tile}>
          <dt className="text-text-secondary text-sm">{cardTexts.overdue}</dt>
          <dd
            className={`${amount} ${credit.overdueCents > 0 ? "text-danger" : "text-brand-navy"}`}
          >
            {formatCents(credit.overdueCents)}
          </dd>
        </div>
        <div className={`${tile} bg-highlight`}>
          <dt className="text-ink-soft text-sm font-medium">
            {cardTexts.available}
          </dt>
          <dd
            className={`${amount} font-semibold ${isExceeded ? "text-danger" : "text-brand-navy"}`}
          >
            {formatCents(credit.availableCents)}
            {/* In words too, so that it does not depend on the color. */}
            {isExceeded ? (
              <span className="text-danger mt-0.5 block text-xs font-semibold whitespace-normal">
                {cardTexts.exceededBy}{" "}
                <span className="whitespace-nowrap">
                  {formatCents(-credit.availableCents)}
                </span>
              </span>
            ) : null}
          </dd>
        </div>
      </dl>
      {credit.limitCents <= 0 ? (
        <p className="border-border-default text-text-secondary border-t px-5 py-3 text-sm">
          {cardTexts.noLimit}
        </p>
      ) : (
        <CreditUsageBar credit={credit} />
      )}
    </section>
  );
}
