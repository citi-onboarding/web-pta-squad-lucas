import { formatCents } from "@/shared/lib/format-cents";

import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CardSection } from "./card-section";
import { cardSurface } from "./card-surface";
import { CreditUsageBar } from "./credit-usage-bar";
import { LabeledValue } from "./labeled-value";

// Each tile is a size container, so that its amount can follow its width.
const tile = "@container min-w-0 px-5 py-[18px]";
// An amount never wraps. Its size is capped at 10.5% of the tile's inner
// width, which keeps the widest one (-R$ 99.999.999,99) on one line.
const amount = "mt-1.5 font-bold whitespace-nowrap tabular-nums";
const regularSize = "text-[length:min(22px,10.5cqi)]";
const highlightedSize = "text-[length:min(24px,10.5cqi)]";

export function CreditBlock({ credit }: { credit: CustomerCard["credit"] }) {
  const isExceeded = credit.availableCents < 0;

  return (
    <CardSection title={cardTexts.credit}>
      {/* One, two or four tiles per row, from the width of the card. */}
      <div className="@container">
        <dl className="grid grid-cols-1 gap-3 @min-[30rem]:grid-cols-2 @min-[56rem]:grid-cols-4">
          <LabeledValue
            className={`${cardSurface} ${tile}`}
            label={cardTexts.limit}
            valueClassName={`${amount} ${regularSize}`}
          >
            {formatCents(credit.limitCents)}
          </LabeledValue>
          <LabeledValue
            className={`${cardSurface} ${tile}`}
            label={cardTexts.open}
            valueClassName={`${amount} ${regularSize}`}
          >
            {formatCents(credit.openCents)}
          </LabeledValue>
          <LabeledValue
            className={`${cardSurface} ${tile}`}
            label={cardTexts.overdue}
            valueClassName={`${amount} ${regularSize} text-danger`}
          >
            {formatCents(credit.overdueCents)}
          </LabeledValue>
          <LabeledValue
            className={`${tile} rounded-card border-highlight-line bg-highlight border`}
            label={cardTexts.available}
            labelClassName="text-ink-soft"
            valueClassName={`${amount} ${highlightedSize} ${isExceeded ? "text-danger" : ""}`}
          >
            {formatCents(credit.availableCents)}
            {/* In words too, so that it does not depend on the color. */}
            {isExceeded ? (
              <p className="mt-1 text-sm font-semibold whitespace-normal">
                {cardTexts.exceededBy}{" "}
                <span className="whitespace-nowrap">
                  {formatCents(-credit.availableCents)}
                </span>
              </p>
            ) : null}
          </LabeledValue>
        </dl>
      </div>
      <CreditUsageBar credit={credit} />
    </CardSection>
  );
}
