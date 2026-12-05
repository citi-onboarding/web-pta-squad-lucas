## Why

S2-06 shipped the send flow, but a review against the Docudata card found three gaps. The order screen has no visible status chip, an ERP refusal is shown without its reason, and a failed send does not say that retrying cannot duplicate the order. The backend is aligning its contract with the card, so the web must follow.

## What Changes

- Show a status chip on the order screen: “Enviando”, “Enviado ao ERP” and “Erro de envio”, always as text. “Enviado ao ERP” appears with the ERP number and final amount. “Erro de envio” covers every send error, including the uncertain result, which keeps “Não foi possível confirmar o envio ao ERP”.
- For an error where the order was not created, add the note that retrying uses the same send key and does not duplicate, next to “Tentar de novo”.
- When the ERP refuses the order, return the editor to the draft and explain each backend reason in Portuguese, naming the product when one is identified, with guidance to adjust and send again. The refusal survives a reload.
- Treat “Tentar de novo” after an uncertain result as possibly ending in a sent order, an ERP refusal or a price review, as well as another error.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders` — Status chip on the order screen, retry guidance for send errors, and reasoned ERP refusals.

## Impact

- **Business:** Sellers and managers see the same status vocabulary as the prototype and understand why the ERP refused an order and what to change. Retrying is safe by design and the screen says so.
- **Security:** The raw ERP message never reaches the web. Reasons are a closed set of codes, mapped locally to Portuguese text. No new credentials or storage.
- **API contract:** The web consumes the backend's fixed contract. `409` `urn:distrilux:problem:order-erp-refused` is now emitted for an ERP `422` and carries `reasons: [{ code, productId }]` with `code` one of `customer`, `product`, `quantity`, `items` or `other`, and `productId` a UUID or null. The list is nonempty and has no duplicates. The submission status `outcome` can be `{ code: "order-erp-refused", reasons }`. The draft returns to `DRAFT`. `order-send-unavailable` yields `SEND_ERROR` with `nextAction: "retry-send"` and `order-send-uncertain` yields `SEND_ERROR` with `nextAction: "reconcile"`. A retry after an uncertain result consults the ERP and, if the order is absent, rechecks and resends with the same key in the same request. Nothing else changes. The backend change is specified separately and the web depends on it.

**In scope:** the chip, the retry note, the refusal reasons, their persistence after reload, and the refreshed demo evidence for the card.

**Out of scope:** the order list and history display (S2-09), finance approval, changes to price review and credit blocks, automatic retries in the browser, and any new route.
