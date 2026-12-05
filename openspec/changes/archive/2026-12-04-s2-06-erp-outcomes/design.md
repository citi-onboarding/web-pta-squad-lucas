## Context

The archived S2-06 change delivered submission, price review and recovery. Its `order-erp-refused` handling is a generic sentence and its status is shown only through messages. The backend now emits structured refusal reasons and distinguishes errors where the order was not created from uncertain ones. The web reads status from the same snapshot after a reload, so the new data must come from there too.

## Goals / Non-Goals

**Goals:** Align the screen with the prototype's status vocabulary, retry note and refusal wording. Keep the refusal after a reload. Keep the raw ERP text out of the browser.

**Non-Goals:** A new route, history rendering, changes to price review or credit handling, and any browser-side retry loop.

## Decisions

1. **Status chip derived from the snapshot.** The chip text comes from the submission status: `SENDING` shows “Enviando”, `SENT_TO_ERP` shows “Enviado ao ERP” and `SEND_ERROR` shows “Erro de envio”. A draft shows no chip, because the editor already conveys “Rascunho” and an order returned by a refusal is again a draft. The chip uses text plus color and no icon-only meaning, so the state does not depend on color, and it is announced by the existing status region. Rejected: keeping only the messages. A reader scanning the screen could not tell the state at a glance and the card names the status.
2. **One error state, two next actions.** Every `SEND_ERROR` shows “Erro de envio” and “Tentar de novo”. With `retry-send` the screen also shows the prototype note “O pedido não foi criado no ERP. Tentar de novo usa a mesma chave de envio: não duplica.” With `reconcile` it keeps “Não foi possível confirmar o envio ao ERP” and does not claim that the order was not created, because that is unknown. The next action selects the text and the browser never infers it. Rejected: showing the note for both, which would be false for an uncertain result.
3. **Retry can end anywhere.** “Tentar de novo” issues the same recovery POST as today. Since the backend may now recheck and resend in that request, the response is handled like a first submission: sent, error again, or a draft with a price review, credit block or refusal. The screen shows progress, then the resulting state, and never assumes the order was sent. Rejected: a dedicated retry result type, which would duplicate the snapshot handling.
4. **Refusal reasons.** `refusal` data carries `reasons` from the problem response or from the status `outcome`, validated with Zod at the endpoint boundary. The reasons are a closed enum, and the list is required, nonempty and without duplicates, as in the backend contract. A response that breaks it fails validation like any malformed response. The refusal is rendered from the saved draft, using the item description found by `productId`. Because the draft is `DRAFT` again, the status read after a reload returns the same `outcome`, so the refusal persists like the other refusals. Editing the draft clears the displayed refusal, as with credit and item outcomes.
5. **Proposed wording.** The notice begins with “O ERP recusou o pedido.” followed by one line per reason, prefixed by “Motivo:”, and ends with a closing sentence.

   | Reason     | Text                                                         |
   | ---------- | ------------------------------------------------------------ |
   | `customer` | Motivo: o cliente deste pedido não foi aceito pelo ERP.      |
   | `product`  | Motivo: o produto {descrição} não foi aceito pelo ERP.       |
   | `quantity` | Motivo: a quantidade de {descrição} não foi aceita pelo ERP. |
   | `items`    | Motivo: os itens do pedido não foram aceitos pelo ERP.       |
   | `other`    | No reason line.                                              |

   The closing sentence is “Ajuste o item e envie de novo.” when at least one reason names an item found in the draft, otherwise “Ajuste o pedido e envie de novo.” When `product` or `quantity` has a null or unknown `productId`, the text uses “um dos itens” in place of the description, and the closing is “Ajuste o pedido e envie de novo.” A refusal with only `other` shows the sentence and the closing. The wording stays close to the prototype, which says the quantity “passa do máximo aceito por pedido”. The backend code does not carry that detail, so the web does not claim it.

6. **No ADR.** The change is local to the orders feature, reversible, and applies a contract already recorded in the backend change.

## Risks / Trade-offs

- The web and the backend change ship together. The web requires `reasons` and has no fallback for a refusal without them, because the backend never emits one.
- A reason for a product no longer in the draft cannot name it. The “um dos itens” fallback accepts a less specific message in exchange for never showing a blank.
- The chip duplicates information in the messages. This is accepted for scanning and for a single place that holds the status vocabulary.
