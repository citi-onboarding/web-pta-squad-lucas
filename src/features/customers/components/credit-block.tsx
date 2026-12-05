import { formatCents } from "../lib/format-cents";
import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";
import { CardSection } from "./card-section";
import { LabeledValue } from "./labeled-value";

export function CreditBlock({ credit }: { credit: CustomerCard["credit"] }) {
  const isExceeded = credit.availableCents < 0;

  return (
    <CardSection title={cardTexts.credit}>
      <dl className="mt-2 grid gap-3 sm:grid-cols-2">
        <LabeledValue label={cardTexts.limit}>
          {formatCents(credit.limitCents)}
        </LabeledValue>
        <LabeledValue label={cardTexts.open}>
          {formatCents(credit.openCents)}
        </LabeledValue>
        <LabeledValue label={cardTexts.overdue}>
          {formatCents(credit.overdueCents)}
        </LabeledValue>
        <LabeledValue
          label={cardTexts.available}
          valueClassName={isExceeded ? "text-red-800" : ""}
        >
          {formatCents(credit.availableCents)}
          {/* In words too, so that it does not depend on the color. */}
          {isExceeded ? (
            <p className="text-sm">
              {cardTexts.exceededBy} {formatCents(-credit.availableCents)}
            </p>
          ) : null}
        </LabeledValue>
      </dl>
    </CardSection>
  );
}
