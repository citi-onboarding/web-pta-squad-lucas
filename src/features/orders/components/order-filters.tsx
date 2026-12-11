import { useId } from "react";

import { selectClass } from "@/shared/components/toolbar-controls";

import { toFilters } from "../lib/order-filters";
import { orderStatusLabels } from "../lib/order-status-labels";
import { filterTexts } from "../lib/tracked-order-texts";
import type { TrackedOrderFilters } from "../types/tracked-order";
import { outlineButton } from "./styles";

export function ClearFiltersButton({ onClear }: { onClear: () => void }) {
  return (
    <button
      className={`${outlineButton} h-9 min-h-9 px-3`}
      onClick={onClear}
      type="button"
    >
      {filterTexts.clear}
    </button>
  );
}

type OrderFiltersProps = {
  filters: TrackedOrderFilters;
  customers: { id: string; name: string }[];
  sellers?: { id: string; name: string }[];
  onChange: (filters: TrackedOrderFilters) => void;
};

// The toolbar of the orders table: customer, optional seller, and status.
export function OrderFilters({
  filters,
  customers,
  sellers,
  onChange,
}: OrderFiltersProps) {
  const customerFieldId = useId();
  const customerNoteId = useId();
  const sellerFieldId = useId();
  const statusFieldId = useId();
  const hasFilters = Boolean(
    filters.customerId ?? filters.sellerId ?? filters.status,
  );

  return (
    <form
      className="border-border-default flex flex-col gap-2 border-b px-4 py-2.5"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="sr-only" htmlFor={customerFieldId}>
          {filterTexts.customer}
        </label>
        <select
          aria-describedby={customerNoteId}
          className={`${selectClass} w-full sm:w-64`}
          id={customerFieldId}
          onChange={(event) =>
            onChange(
              toFilters(
                event.target.value,
                filters.status ?? null,
                filters.sellerId ?? null,
              ),
            )
          }
          value={filters.customerId ?? ""}
        >
          <option value="">{filterTexts.allCustomers}</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name}
            </option>
          ))}
        </select>
        {sellers ? (
          <>
            <label className="sr-only" htmlFor={sellerFieldId}>
              {filterTexts.seller}
            </label>
            <select
              className={`${selectClass} w-full sm:w-56`}
              id={sellerFieldId}
              onChange={(event) =>
                onChange(
                  toFilters(
                    filters.customerId ?? null,
                    filters.status ?? null,
                    event.target.value,
                  ),
                )
              }
              value={filters.sellerId ?? ""}
            >
              <option value="">{filterTexts.allSellers}</option>
              {sellers.map((seller) => (
                <option key={seller.id} value={seller.id}>
                  {seller.name}
                </option>
              ))}
            </select>
          </>
        ) : null}
        <label className="sr-only" htmlFor={statusFieldId}>
          {filterTexts.status}
        </label>
        <select
          className={`${selectClass} w-full sm:w-56`}
          id={statusFieldId}
          onChange={(event) =>
            onChange(
              toFilters(
                filters.customerId ?? null,
                event.target.value,
                filters.sellerId ?? null,
              ),
            )
          }
          value={filters.status ?? ""}
        >
          <option value="">{filterTexts.allStatuses}</option>
          {Object.entries(orderStatusLabels).map(([status, label]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </select>
        {hasFilters ? (
          <ClearFiltersButton onClear={() => onChange({})} />
        ) : null}
      </div>
      <p className="text-text-muted text-xs" id={customerNoteId}>
        {filterTexts.customerNote}
      </p>
    </form>
  );
}
