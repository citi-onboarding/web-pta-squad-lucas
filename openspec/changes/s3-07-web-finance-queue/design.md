## Context

See proposal.md. The builder already derives the refusal of the current revision (`order-credit-blocked` with the credit decision). My orders already labels every order status in Portuguese. The finance page is a placeholder in the role menu.

## Decisions

- **D1 · Forward lives in the orders feature**, next to the credit block in the summary, because only the builder knows the reviewed revision. After success it opens `/pedidos/{id}`, whose detail shows "Aguardando financeiro"; the builder would only report that the order is no longer editable.
- **D1b · Also offered for the synchronized block.** The builder disables the send while the synchronized credit is insufficient, so the ERP never refuses that draft; the backend forward then checks the current ERP credit itself (backend design D1b).
- **D2 · New feature `finance-queue`** with its own endpoint module, schema and page. It does not import `orders`; money uses `src/shared/lib/format-cents.ts` and dates use the shared Recife formatting.
- **D3 · Approval asks for confirmation** in a dialog, because it sends the order to the ERP and cannot be undone. Rejection uses the same dialog with the reason field.
- **D4 · Tolerant contract.** `justification` and `rejectionReason` are read as null when absent, so the web can ship before or after the backend.
- **D5 · The queue refreshes after every decision** instead of editing the cache, so a decision by another finance user also shows up.

- **D6 · PR review fixes (correcao-pr, 11/12).** The forward uses the send timeout (30 s) because the backend may check the ERP credit (backend D1b). The forward and rejection dialogs cannot close while their request is open. The forward carries the price confirmation when the draft waits for one, because the builder hides the price review while the synchronized credit is insufficient (backend D10). A refused or unknown forward re-reads the order and opens the detail when it is no longer a draft. The rejection message names the seller, who reads the reason, not the customer. `forwardedAt` is validated as an ISO date time with offset.

- **D7 · Only finance resends an approved order (Lucas, 11/12; backend D13 to D15).** The queue entry gains `status` and `nextAction`, read as `AWAITING_FINANCE` and `none` when absent, and the send result gains `financeApproved`, read as false when absent, so the web still works with the previous backend. An approved entry shows "Erro de envio" (or "Enviando ao ERP" while the backend reports `wait`) and, instead of "Aprovar" and "Recusar", offers "Tentar de novo" when the next action is `retry-send` or `reconcile`. The retry calls the same approval endpoint, without a confirmation dialog because finance already decided, and opens the same ERP send screen, which also offers "Tentar de novo" when the answer is still recoverable. The seller send screen hides its recovery for an approved order and says finance resends it; a `409 order-finance-resend` from an outdated screen re-reads the send status. Rejected alternative: a separate page for approved orders with send errors. Finance already works from the queue, and a second page would split the same few orders.

Rejected: listing the queue inside My orders (it lists only the user's own orders); a toast library (the shared `Notice` pattern is enough).

## Risks / Trade-offs

- [The queue values are the snapshot of the block] → labelled "no bloqueio" on the page.
