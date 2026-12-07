import { ModalDialog } from "@/shared/components/modal-dialog";

import { formatCents, formatSignedCents } from "../lib/format";
import type { Draft } from "../types/order";
import type { PriceChange } from "../types/submission";
import { outlineButton, primaryButton } from "./styles";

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
      <p className="text-text-secondary mt-1 text-sm">
        Confira os itens afetados. O pedido só é enviado com os novos preços
        depois da sua confirmação.
      </p>
      <div className="border-border-default bg-surface-card mt-3 overflow-hidden rounded-lg border">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-table-head text-text-secondary border-border-default border-b text-xs">
            <tr>
              <th className="px-3 py-2 font-medium" scope="col">
                Produto
              </th>
              <th className="px-3 py-2 text-right font-medium" scope="col">
                Antes
              </th>
              <th className="px-3 py-2 text-right font-medium" scope="col">
                Agora
              </th>
            </tr>
          </thead>
          <tbody>
            {change.items.map((item) => {
              const rise = item.newUnitPriceCents - item.oldUnitPriceCents;

              return (
                <tr
                  className="border-border-default border-b last:border-b-0"
                  key={item.productId}
                >
                  <td className="px-3 py-2 font-medium break-words">
                    {draft.items.find(
                      ({ productId }) => productId === item.productId,
                    )?.product.description ?? "Produto"}
                  </td>
                  <td className="text-text-secondary px-3 py-2 text-right whitespace-nowrap tabular-nums">
                    {formatCents(item.oldUnitPriceCents)}
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                    <span className="font-semibold">
                      {formatCents(item.newUnitPriceCents)}
                    </span>
                    <span
                      className={`block text-xs ${rise > 0 ? "text-danger" : "text-success"}`}
                    >
                      {formatSignedCents(rise)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 flex items-baseline justify-between text-sm">
        <span className="text-text-secondary">Novo total</span>
        <span className="text-brand-navy text-xl font-semibold tabular-nums">
          {formatCents(change.totalCents)}
        </span>
      </p>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button className={outlineButton} onClick={onBack} type="button">
          Voltar ao pedido
        </button>
        <button className={primaryButton} onClick={onConfirm} type="button">
          Confirmar novos preços e enviar
        </button>
      </div>
    </ModalDialog>
  );
}
