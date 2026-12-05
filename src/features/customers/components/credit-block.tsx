import { formatCents } from "../lib/format-cents";
import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CardSection } from "./card-section";
import { cardSurface } from "./card-surface";
import { CreditUsageBar } from "./credit-usage-bar";
import { LabeledValue } from "./labeled-value";

const tile = "min-w-0 flex-[1_1_12.5rem] px-5 py-[18px]";
const amount = "mt-1.5 text-[22px] font-bold tabular-nums";

export function CreditBlock({ credit }: { credit: CustomerCard["credit"] }) {
  const isExceeded = credit.availableCents < 0;

  return (
    <CardSection title={cardTexts.credit}>
      <dl className="flex flex-wrap gap-3">
        <LabeledValue
          className={`${cardSurface} ${tile}`}
          label={cardTexts.limit}
          valueClassName={amount}
        >
          {formatCents(credit.limitCents)}
        </LabeledValue>
        <LabeledValue
          className={`${cardSurface} ${tile}`}
          label={cardTexts.open}
          valueClassName={amount}
        >
          {formatCents(credit.openCents)}
        </LabeledValue>
        <LabeledValue
          className={`${cardSurface} ${tile}`}
          label={cardTexts.overdue}
          valueClassName={`${amount} text-danger`}
        >
          {formatCents(credit.overdueCents)}
        </LabeledValue>
        <LabeledValue
          className={`${tile} rounded-card border-highlight-line bg-highlight border`}
          label={cardTexts.available}
          labelClassName="text-ink-soft"
          valueClassName={`mt-1.5 text-[26px] font-bold tabular-nums ${isExceeded ? "text-danger" : ""}`}
        >
          {formatCents(credit.availableCents)}
          {/* In words too, so that it does not depend on the color. */}
          {isExceeded ? (
            <p className="mt-1 text-sm font-semibold">
              {cardTexts.exceededBy} {formatCents(-credit.availableCents)}
            </p>
          ) : null}
        </LabeledValue>
      </dl>
      <CreditUsageBar credit={credit} />
    </CardSection>
  );
}
