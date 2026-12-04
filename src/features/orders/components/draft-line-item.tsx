import { useState } from "react";
import type { FormEvent } from "react";

import { formatCents } from "../lib/format";
import { parseQuantity, quantityRule } from "../lib/quantity";
import type { DraftLine } from "../types/order";
import { button, card, failure, input, muted } from "./styles";

type DraftLineItemProps = {
  line: DraftLine;
  // Null until the server confirms the subtotal of the current quantity.
  subtotalCents: number | null;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
};

export function DraftLineItem({
  line,
  subtotalCents,
  onQuantityChange,
  onRemove,
}: DraftLineItemProps) {
  // Text being typed; null while the field mirrors the line.
  const [typed, setTyped] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);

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
    <li className={card}>
      <p className="font-medium break-words">{line.description}</p>
      {line.active ? null : (
        <p className={`text-sm ${failure}`}>
          Produto inativo no ERP. Remova este item para salvar o pedido.
        </p>
      )}
      <p className={muted}>
        {line.erpId} · {line.unit} · Preço unitário{" "}
        {formatCents(line.unitPriceCents)}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <form noValidate onSubmit={commit}>
          <label className="flex items-center gap-2 text-sm">
            Quantidade
            <input
              aria-invalid={invalid}
              aria-label={`Quantidade de ${line.description}`}
              className={`${input} w-24`}
              inputMode="numeric"
              min={1}
              onBlur={() => commit()}
              onChange={(event) => setTyped(event.target.value)}
              step={1}
              type="number"
              value={typed ?? String(line.quantity)}
            />
          </label>
        </form>
        <p className="text-sm">
          Subtotal:{" "}
          {subtotalCents === null
            ? "calculado após o salvamento"
            : formatCents(subtotalCents)}
        </p>
        <button
          aria-label={`Remover ${line.description}`}
          className={`${button} text-sm`}
          onClick={onRemove}
          type="button"
        >
          Remover
        </button>
      </div>
      {invalid ? (
        <p className={`mt-2 text-sm ${failure}`} role="alert">
          {quantityRule}
        </p>
      ) : null}
    </li>
  );
}
