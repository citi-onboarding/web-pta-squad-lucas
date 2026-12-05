import { Link } from "react-router-dom";

import { cardTexts, unavailableReason } from "../lib/texts";
import type { CustomerCard } from "../types/customer";

const control =
  "inline-block rounded border border-current px-4 py-2 font-medium";
const reasonId = "new-order-reason";

export function NewOrderAction({ customer }: { customer: CustomerCard }) {
  if (customer.newOrder.allowed) {
    return (
      <p className="mt-6">
        <Link
          className={control}
          to={`/pedidos/novo?clienteId=${encodeURIComponent(customer.id)}`}
        >
          {cardTexts.newOrder}
        </Link>
      </p>
    );
  }

  return (
    <div className="mt-6">
      {/* Not `disabled`: it stays focusable, so the reason can be reached. */}
      <button
        aria-describedby={reasonId}
        aria-disabled="true"
        className={`${control} cursor-not-allowed text-zinc-600`}
        type="button"
      >
        {cardTexts.newOrder}
      </button>
      <p className="mt-2 text-sm" id={reasonId}>
        {unavailableReason(customer.newOrder.reason, customer.status)}
      </p>
    </div>
  );
}
