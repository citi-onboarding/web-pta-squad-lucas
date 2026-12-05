import { formatCents } from "../lib/format-cents";
import { cardTexts } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

export function CreditBlock({ credit }: { credit: CustomerCard["credit"] }) {
  const isExceeded = credit.availableCents < 0;

  return (
    <section className="mt-6">
      <h2 className="text-lg font-semibold">{cardTexts.credit}</h2>
      <dl className="mt-2 grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm">{cardTexts.limit}</dt>
          <dd className="font-medium">{formatCents(credit.limitCents)}</dd>
        </div>
        <div>
          <dt className="text-sm">{cardTexts.open}</dt>
          <dd className="font-medium">{formatCents(credit.openCents)}</dd>
        </div>
        <div>
          <dt className="text-sm">{cardTexts.overdue}</dt>
          <dd className="font-medium">{formatCents(credit.overdueCents)}</dd>
        </div>
        <div>
          <dt className="text-sm">{cardTexts.available}</dt>
          <dd
            className={isExceeded ? "font-medium text-red-800" : "font-medium"}
          >
            {formatCents(credit.availableCents)}
            {/* In words, so that it does not depend on the color. */}
            {isExceeded ? (
              <p className="text-sm">
                {cardTexts.exceededBy} {formatCents(-credit.availableCents)}
              </p>
            ) : null}
          </dd>
        </div>
      </dl>
    </section>
  );
}
