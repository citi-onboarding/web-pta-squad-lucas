import { useState } from "react";
import type { FormEvent } from "react";

import { formatCents } from "../lib/format";
import { parseQuantity, quantityRule } from "../lib/quantity";
import type { DraftLine } from "../types/order";
import { useChangeFeedback } from "../lib/use-change-feedback";
import { cell, fieldInput } from "./styles";
import "./order-motion.css";

type DraftLineItemProps = {
  line: DraftLine;
  // Null until the server confirms the subtotal of the current quantity.
  subtotalCents: number | null;
  // A product just added or incremented, for a moment.
  flash: boolean;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
};

// One row of the order items table.
export function DraftLineItem({
  line,
  subtotalCents,
  flash,
  onQuantityChange,
  onRemove,
}: DraftLineItemProps) {
  // Text being typed; null while the field mirrors the line.
  const [typed, setTyped] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  // The subtotal confirmed by the server, marked when it changes.
  const subtotalChange = useChangeFeedback(subtotalCents ?? 0, 600);

  function commit(event?: FormEvent) {
    event?.preventDefault();

    if (typed === null) {
      return;
    }

    const quantity = parseQuantity(typed);
    setInvalid(quantity === null);

    if (quantity === null) {
      return;
    }

    setTyped(null);

    if (quantity !== line.quantity) {
      onQuantityChange(quantity);
    }
  }

  return (
    <tr
      className="order-row border-border-default hover:bg-surface-hover border-b align-top last:border-b-0"
      data-flash={flash}
    >
      <td className={cell}>
        <p className="font-medium break-words">{line.description}</p>
        <p className="text-text-secondary text-xs">
          <span className="font-mono tabular-nums">{line.erpId}</span> ·{" "}
          {line.unit}
        </p>
        {line.active ? null : (
          <p className="text-danger mt-1 text-xs font-medium">
            Produto inativo no ERP. Remova este item para salvar o pedido.
          </p>
        )}
      </td>
      <td className={`${cell} text-right whitespace-nowrap tabular-nums`}>
        {formatCents(line.unitPriceCents)}
      </td>
      <td className={cell}>
        <form className="flex justify-end" noValidate onSubmit={commit}>
          <input
            aria-invalid={invalid}
            aria-label={`Quantidade de ${line.description}`}
            className={`${fieldInput} w-20 text-right tabular-nums`}
            inputMode="numeric"
            min={1}
            onBlur={() => commit()}
            onChange={(event) => setTyped(event.target.value)}
            step={1}
            type="number"
            value={typed ?? String(line.quantity)}
          />
        </form>
        {invalid ? (
          <p
            className="text-danger mt-1 max-w-40 text-right text-xs"
            role="alert"
          >
            {quantityRule}
          </p>
        ) : null}
      </td>
      <td
        className={`${cell} text-right font-semibold whitespace-nowrap tabular-nums`}
      >
        {subtotalCents === null ? (
          <span className="text-text-muted text-xs font-normal whitespace-normal">
            calculado após o salvamento
          </span>
        ) : (
          <span
            className="order-subtotal px-1"
            data-changed={subtotalChange !== null && subtotalChange !== 0}
          >
            {formatCents(subtotalCents)}
          </span>
        )}
      </td>
      <td className="py-2.5 pr-3 text-right">
        <button
          aria-label={`Remover ${line.description}`}
          className="text-text-muted hover:text-danger focus-visible:outline-brand-navy inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-red-50 focus-visible:outline-2 motion-reduce:transition-none"
          onClick={onRemove}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.75"
            viewBox="0 0 24 24"
          >
            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" />
          </svg>
        </button>
      </td>
    </tr>
  );
}
