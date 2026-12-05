import { ModalDialog } from "@/shared/components/modal-dialog";

import { formatCents } from "../lib/format";
import type { Draft } from "../types/order";
import type { PriceChange } from "../types/submission";
import { button, card } from "./styles";

type PriceReviewProps = {
  draft: Draft;
  change: PriceChange;
  onBack: () => void;
  onConfirm: () => void;
};

export function PriceReview({
  draft,
  change,
  onBack,
  onConfirm,
}: PriceReviewProps) {
  return (
    <ModalDialog onClose={onBack} title="Preços mudaram no ERP">
      <ul className="mt-3 space-y-2">
        {change.items.map((item) => (
          <li className={card} key={item.productId}>
            <p className="font-medium break-words">
              {draft.items.find(({ productId }) => productId === item.productId)
                ?.product.description ?? "Produto"}
            </p>
            <p>Antes: {formatCents(item.oldUnitPriceCents)}</p>
            <p>Agora: {formatCents(item.newUnitPriceCents)}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 font-semibold">
        Novo total: {formatCents(change.totalCents)}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className={button} onClick={onBack} type="button">
          Voltar ao pedido
        </button>
        <button className={button} onClick={onConfirm} type="button">
          Confirmar novos preços e enviar
        </button>
      </div>
    </ModalDialog>
  );
}
