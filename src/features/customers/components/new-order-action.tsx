import { Link } from "react-router-dom";

import { cardTexts, unavailableReason } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

// The ring is white: it is drawn on the navy header.
const control =
  "inline-flex min-h-11 items-center justify-center rounded-[10px] px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const reasonId = "new-order-reason";

export function NewOrderAction({ customer }: { customer: CustomerCard }) {
  if (customer.newOrder.allowed) {
    return (
      <Link
        className={`${control} bg-brand-amber text-brand-navy`}
        to={`/pedidos/novo?clienteId=${encodeURIComponent(customer.id)}`}
      >
        {cardTexts.newOrder}
      </Link>
    );
  }

  return (
    // Not `disabled`: it stays focusable, so the reason can be reached.
    <button
      aria-describedby={reasonId}
      aria-disabled="true"
      className={`${control} bg-disabled-surface text-muted cursor-not-allowed`}
      type="button"
    >
      {cardTexts.newOrder}
    </button>
  );
}

// Below the header, outside the navy block; the control points to it.
export function NewOrderReason({ customer }: { customer: CustomerCard }) {
  if (customer.newOrder.allowed) {
    return null;
  }

  return (
    <p className="-mt-2 text-sm" id={reasonId}>
      {unavailableReason(customer.newOrder.reason, customer.status)}
    </p>
  );
}
