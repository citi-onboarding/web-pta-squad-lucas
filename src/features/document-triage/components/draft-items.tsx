import type { ReviewItem } from "../lib/order-review";

type Props = {
  items: ReviewItem[];
  onConfirmChange: (productId: string, confirmed: boolean) => void;
};

export function DraftItems({ items, onConfirmChange }: Props) {
  return (
    <>
      <h3 className="mt-4 font-semibold">Itens do rascunho</h3>
      <ul aria-label="Itens do rascunho" className="list-none pl-0">
        {items.map((item) => (
          <li key={item.productId}>
            {item.erpId} · quantidade {item.quantity}
            {item.sumText ? (
              <>
                <p>{item.sumText}</p>
                <label className="flex items-center gap-2">
                  <input
                    checked={item.sumConfirmed}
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
    </>
  );
}
