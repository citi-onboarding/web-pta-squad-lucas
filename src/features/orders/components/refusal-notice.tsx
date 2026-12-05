import { MAX_DRAFT_LINES } from "../types/order";
import type { Draft } from "../types/order";
import type { Reason, Refusal, Violation } from "../types/submission";
import { failure } from "./styles";

export const uncertainMessage = "Não foi possível confirmar o envio ao ERP";

export const retryNote =
  "O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.";

function describeViolation({ code, productId }: Violation, draft: Draft) {
  const product =
    draft.items.find((item) => item.productId === productId)?.product
      .description ?? "Um produto";

  switch (code) {
    case "empty":
      return "O pedido está sem itens. Inclua ao menos um produto.";
    case "too-many-items":
      return `O pedido passou do limite de ${MAX_DRAFT_LINES} produtos distintos.`;
    case "quantity-out-of-range":
      return `${product}: quantidade fora do permitido.`;
    case "product-unavailable":
      return `${product}: produto indisponível no ERP.`;
  }
}

const unknownItem = "um dos itens";

function describeReason({ code, productId }: Reason, draft: Draft) {
  const item = draft.items.find((line) => line.productId === productId);
  const name = item?.product.description ?? unknownItem;

  switch (code) {
    case "customer":
      return "o cliente deste pedido não foi aceito pelo ERP";
    case "product":
      return `o produto ${name} não foi aceito pelo ERP`;
    case "quantity":
      return `a quantidade de ${name} não foi aceita pelo ERP`;
    case "items":
      return "os itens do pedido não foram aceitos pelo ERP";
    case "other":
      return null;
  }
}

function ErpRefusal({ reasons, draft }: { reasons: Reason[]; draft: Draft }) {
  const names = (reason: Reason) =>
    draft.items.some((line) => line.productId === reason.productId);
  // Distinct reasons can read the same, as two items outside the draft do.
  const texts = [
    ...new Set(
      reasons
        .map((reason) => describeReason(reason, draft))
        .filter((text) => text !== null),
    ),
  ];
  const closing = reasons.some(names)
    ? "Ajuste o item e envie de novo."
    : "Ajuste o pedido e envie de novo.";

  return (
    <div className={failure}>
      <p>O ERP recusou o pedido.</p>
      {texts.length > 0 ? (
        <ul>
          {texts.map((text) => (
            <li key={text}>Motivo: {text}.</li>
          ))}
        </ul>
      ) : null}
      <p>{closing}</p>
    </div>
  );
}

// Words a refusal that keeps the draft editable. Server text is never shown.
export function RefusalNotice({
  refusal,
  draft,
}: {
  refusal: Refusal;
  draft: Draft;
}) {
  switch (refusal.code) {
    case "order-items-invalid":
      return (
        <ul className={failure}>
          {refusal.violations.map((violation) => (
            <li key={`${violation.code}:${violation.productId}`}>
              {describeViolation(violation, draft)}
            </li>
          ))}
        </ul>
      );
    case "order-erp-refused":
      return <ErpRefusal draft={draft} reasons={refusal.reasons} />;
    case "order-send-unavailable":
      return (
        <p className={failure}>
          Erro de envio. Não foi possível concluir a verificação antes do envio.
        </p>
      );
    case "order-send-uncertain":
      return <p className={failure}>{uncertainMessage}</p>;
    default:
      return null;
  }
}
