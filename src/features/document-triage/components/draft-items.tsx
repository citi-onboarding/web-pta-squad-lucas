import type { ReviewItem } from "../lib/order-review";

type Props = {
  items: ReviewItem[];
  onConfirmChange: (productId: string, confirmed: boolean) => void;
};

import { reviewCard, reviewMuted, reviewSubtitle } from "./review-styles";

export function DraftItems({ items, onConfirmChange }: Props) {
  return (
    <>
      <h4 className={reviewSubtitle}>Itens do rascunho</h4>
      <ul aria-label="Itens do rascunho" className="list-none pl-0">
        {items.map((item) => (
          <li className={reviewCard} key={item.productId}>
            <span className="tabular-nums">
              {item.erpId} · quantidade {item.quantity}
            </span>
            {item.sumText ? (
              <>
                <p className="text-text-secondary mt-1 tabular-nums">
                  {item.sumText}
                </p>
                <label className="mt-1 flex cursor-pointer items-center gap-2">
                  <input
                    checked={item.sumConfirmed}
                    className="accent-brand-navy"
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
        <p className={reviewMuted}>Nenhum item ligado ao catálogo.</p>
      ) : null}
    </>
  );
}
