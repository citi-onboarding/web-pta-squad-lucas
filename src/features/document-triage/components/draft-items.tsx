import { useId } from "react";

import type { ReviewItem } from "../lib/order-review";
import { CardSection } from "./proposal-section";
import {
  capsLabel,
  choiceControl,
  choiceRow,
  keyValue,
  valueCard,
} from "./proposal-styles";

type Props = {
  items: ReviewItem[];
  onConfirmChange: (productId: string, confirmed: boolean) => void;
};

// "Itens do rascunho": each product once, as a key value on its card.
export function DraftItems({ items, onConfirmChange }: Props) {
  const titleId = useId();

  return (
    <CardSection
      index={5}
      picture="items"
      title="Itens do rascunho"
      titleId={titleId}
    >
      <ul
        aria-labelledby={titleId}
        className="flex list-none flex-col gap-2.5 pl-0"
      >
        {items.map((item, index) => (
          <li
            className={valueCard.default}
            data-state="default"
            key={item.productId}
          >
            <p className={capsLabel}>Item {index + 1}</p>
            <p className={`${keyValue} mt-1.5`}>
              {item.erpId} · quantidade {item.quantity}
            </p>
            {item.sumText ? (
              <>
                <p className="text-ink-soft mt-1.5 text-[13px] tabular-nums">
                  {item.sumText}
                </p>
                <label className={choiceRow}>
                  <input
                    checked={item.sumConfirmed}
                    className={choiceControl}
                    onChange={(event) =>
                      onConfirmChange(item.productId, event.target.checked)
                    }
                    type="checkbox"
                  />
                  Confirmo a soma
                </label>
              </>
            ) : null}
          </li>
        ))}
      </ul>
      {items.length === 0 ? (
        <p className="text-ink-soft text-[13px]">
          Nenhum item ligado ao catálogo.
        </p>
      ) : null}
    </CardSection>
  );
}
