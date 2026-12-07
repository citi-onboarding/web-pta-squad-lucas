import { Link } from "react-router-dom";

import { cardTexts, unavailableReason } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

// The ring is white: it is drawn on the navy header.
const control =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const reasonId = "new-order-reason";

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth="2.25"
      viewBox="0 0 24 24"
    >
      <path d="M5 12h14M12 5v14" />
    </svg>
  );
}

export function NewOrderAction({ customer }: { customer: CustomerCard }) {
  if (customer.newOrder.allowed) {
    return (
      <Link
        className={`${control} bg-brand-amber text-brand-navy [--color-brand-navy:#0b1633] hover:bg-[#f7b84d]`}
        to={`/pedidos/novo?clienteId=${encodeURIComponent(customer.id)}`}
      >
        <PlusIcon />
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
      <PlusIcon />
      {cardTexts.newOrder}
    </button>
  );
}

// Inside the header, under the status; the control points to it.
export function NewOrderReason({ customer }: { customer: CustomerCard }) {
  if (customer.newOrder.allowed) {
    return null;
  }

  return (
    <p className="text-on-navy-muted mt-2 text-sm" id={reasonId}>
      {unavailableReason(customer.newOrder.reason, customer.status)}
    </p>
  );
}
