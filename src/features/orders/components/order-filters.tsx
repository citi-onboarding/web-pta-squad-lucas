import { useId } from "react";

import { toFilters } from "../lib/order-filters";
import { orderStatusLabels } from "../lib/order-status-labels";
import { filterTexts } from "../lib/tracked-order-texts";
import type { TrackedOrderFilters } from "../types/tracked-order";
import { button, input, muted } from "./styles";

export function ClearFiltersButton({ onClear }: { onClear: () => void }) {
  return (
    <button className={button} onClick={onClear} type="button">
      {filterTexts.clear}
    </button>
  );
}

type OrderFiltersProps = {
  filters: TrackedOrderFilters;
  customers: { id: string; name: string }[];
  onChange: (filters: TrackedOrderFilters) => void;
};

export function OrderFilters({
  filters,
  customers,
  onChange,
}: OrderFiltersProps) {
  const customerFieldId = useId();
  const customerNoteId = useId();
  const statusFieldId = useId();

  return (
    <form
      className="mt-4 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-end"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="flex w-full flex-col gap-1 sm:w-auto">
        <label htmlFor={customerFieldId}>{filterTexts.customer}</label>
        <select
          aria-describedby={customerNoteId}
          className={input}
          id={customerFieldId}
          onChange={(event) =>
            onChange(toFilters(event.target.value, filters.status ?? null))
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
        <p className={muted} id={customerNoteId}>
          {filterTexts.customerNote}
        </p>
      </div>
      <div className="flex w-full flex-col gap-1 sm:w-auto">
        <label htmlFor={statusFieldId}>{filterTexts.status}</label>
        <select
          className={input}
          id={statusFieldId}
          onChange={(event) =>
            onChange(toFilters(filters.customerId ?? null, event.target.value))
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
      </div>
      <ClearFiltersButton onClear={() => onChange({})} />
    </form>
  );
}
