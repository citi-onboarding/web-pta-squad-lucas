---
change_id: s3-07-web-finance-queue
date: 2026-12-09
status: in-progress
owners: []
tags: [orders, finance-queue]
related_adrs: []
openspec_change: openspec/changes/s3-07-web-finance-queue/
---

# Finance queue and forward to finance

## Objective

Let the seller forward an order blocked for insufficient credit to finance, and let finance approve or reject it from the "Fila do financeiro" page (F08, RN-03, RN-12).

## Change made

- New feature `src/features/finance-queue` (types, endpoints, queries, texts, page) and the route `/financeiro/fila` in `src/app/routes/role-page.tsx`, replacing the placeholder.
- `ErpCircuit` moved from the orders feature to `src/shared/components`, so the finance queue can show the send without importing another feature.
- Orders feature: `forward-to-finance.tsx` and `use-forward-to-finance.ts`, shown in the builder summary only for an `insufficient-credit` refusal of the current revision; `forwardToFinance` endpoint; the order detail shows "Análise do financeiro" with the justification and the rejection reason; history texts for `finance-forwarded`, `finance-approved` and `finance-rejected`.
- `justification` and `rejectionReason` are read as null when the backend does not send them.
- PR review fixes (correcao-pr, 11/12, design D6): the forward waits as long as a send (30 s), carries the price confirmation and lists the new prices, keeps its dialog open while the request is open, re-reads the draft on any failure and opens the order detail when it is no longer a draft, and reports a refused session; the rejection dialog stays open while rejecting and its confirmation names the seller; `forwardedAt` is validated as an ISO date time with offset. `isNotForwardable` joins the order failure helpers.

## Resulting behavior

- Builder: when the order is above the limit (an ERP refusal of the current revision, or the synchronized credit that keeps the send disabled), "Encaminhar ao financeiro" opens a wide dialog that shows what finance will judge (customer and code, total, available credit and excess, from the refusal or else from the saved draft) and requires a justification (up to 500 characters); the dialog fades and slides in, and fades out on cancel, Escape and after a successful forward, before the detail opens (immediate with reduced motion); success opens `/pedidos/{id}` with "Aguardando financeiro". Not offered for an inactive customer. A refusal keeps the draft and explains it; an unavailable ERP credit check asks to try again.
- Finance queue: each order shows customer and code, seller or "Sem vendedor", total, available credit and excess at the block, justification, and who forwarded it and when (Recife time). "Aprovar" asks for confirmation in a dialog with the customer, total, available credit, excess and justification, then shows the same ERP send screen as the seller ("Enviando ao ERP", then the ERP number, the refusal or the unconfirmed result) with "Voltar à fila". "Recusar" shows the same summary and requires a reason. Both dialogs fade in and out. Every decision refreshes the queue; a conflict says the order was already decided.
- Only finance resends an approved order (Lucas, 11/12; design D7): the queue also lists the approved orders that did not reach the ERP. The entry shows "Erro de envio" (or "Enviando ao ERP" while the backend reports `wait`) and its detail says "Pedido aprovado, mas ainda não chegou ao ERP." and offers "Tentar de novo" (for `retry-send` or `reconcile`) instead of "Aprovar" and "Recusar", and no action while waiting. The retry sends the approval once, with no dialog, and shows the same ERP send screen, which also offers "Tentar de novo" while the answer is recoverable; a `409 order-not-awaiting-finance` says "Este pedido mudou. A fila foi atualizada." and refreshes the queue. The approval answer no longer sends finance to the seller. On the seller's send screen, an order approved by finance (`financeApproved`) shows "Pedido aprovado pelo financeiro. O financeiro vai tentar o envio de novo." with no "Tentar de novo"; a `409 order-finance-resend` from an outdated screen re-reads the send status and shows the same message. `status`, `nextAction` and `financeApproved` are read as `AWAITING_FINANCE`, `none` and false when the backend does not send them.
- My orders: the detail shows the justification and the rejection reason, and the history names the finance steps.

## Impact

- Consumes the backend change `s3-07-finance-approval` (ADR-0022 in the backend). No shared code changed; the finance-queue feature imports no other feature.
- The FINANCE menu entry now opens a working page.

## Validations executed

- Red: `pnpm exec vitest run src/app/finance-queue.test.tsx src/app/order-finance-forward.test.tsx` 12 failed, 1 passed (inactive customer guard).
- Green: the same command, 13 passed.
- Synchronized block (design D1b, found while recording the demonstration): Red with 2 failures in `src/app/order-finance-forward.test.tsx`, Green with 8 passed there and 150 passed across the send and credit suites.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, 2170 tests, `openspec validate --all --strict`, `skills:check`): passed.
- `pnpm test:coverage`: 2170 passed (a first run had one timing failure in `user-administration-review.test.tsx`, unrelated; the rerun passed).
- `pnpm build`: passed.
- Dialog adjustment after the demo review: `src/app/order-finance-forward.test.tsx` red with 2 failing (the customer and the amounts were missing), then 10 passed; `pnpm exec playwright test e2e/order-send.spec.ts e2e/finance-queue.spec.ts`: 10 passed, including the forward dialog with axe WCAG 2.1 AA at 390 px; `pnpm verify` and `pnpm test:coverage`: 2172 passed.
- Dialog transitions: `src/shared/components/__tests__/modal-dialog.test.tsx` red with 4 failing (no animated exit), then 12 passed; `pnpm verify` and `pnpm test:coverage`: 2177 passed; the e2e specs that open dialogs (`review-fixes`, `user-administration`, `document-triage`, `order-send`, `finance-queue`, `contract-proposal`, `erp-sync-status`): passed. A `backdrop-filter` blur on the backdrop let Chromium close a non-dismissible dialog on Escape (`review-fixes`), so the backdrop is tinted without blur.
- Finance decisions: `src/app/finance-queue.test.tsx` red with 4 failing (no send screen, no summary), then 9 passed; `pnpm verify` and `pnpm test:coverage`: 2179 passed; `finance-queue`, `order-send`, `review-fixes`, `user-administration`, `document-triage` and `triage-order-draft` e2e specs: 39 passed and 1 intermittent axe contrast failure in `document-triage` (dark, scanned while the PDF was loading; 3 of 4 reruns passed).
- Dialog frame: no border, backdrop tinted and blurred (3 px). The blur widened a gap in `review-fixes`, which pressed Escape between the request and the pending render; the spec now waits for the disabled "Cancelar" first (15 of 15 with `--repeat-each=5`). `pnpm verify`: 2179 passed.
- Analysis workspace redesign: queue beside the detail of the selected order (stacked below 1024 px), a bar of the part within the limit and above it, and the next order selected after a decision. `src/app/finance-queue.test.tsx` red with 2 failing, then 10 passed; `finance-queue`, `internal-frame` and `auth` e2e: 89 passed; `pnpm verify` and `pnpm test:coverage`: 2180 passed.
- Compact decision dialogs: customer, code, seller, total and excess only; solid red rejection; one rejection request on a repeated click. `src/app/finance-queue.test.tsx` red with 4 failing, then 11 passed; `finance-queue` and `review-fixes` e2e, `pnpm verify` and `pnpm test:coverage` passed.
- Forward dialog in the same shape: customer, total and excess (no available credit), warning, justification and one request on a repeated click. `src/app/order-finance-forward.test.tsx` red with 8 failing, then 12 passed; the order builder and finance queue e2e specs: 26 passed; `pnpm verify` and `pnpm test:coverage`: 2182 passed.
- Finance analysis in the order detail, in the same look, with who forwarded and who decided from the status history: red with 2 failing, then 12 passed; after the rebase onto `develop`, the full `pnpm test:e2e` gave 309 passed, and `pnpm verify`, `pnpm test:coverage` and the `my-orders` and `finance-queue` specs passed with this change.
- `pnpm exec playwright test e2e/finance-queue.spec.ts`: 2 passed (1280 px and 390 px, axe WCAG 2.1 AA with no violations on the list and the rejection dialog).
- PR review fixes (11/12), after merging `develop`: Red in `src/app/order-finance-forward.test.tsx` (11 failing, the new ones) and `src/app/finance-queue.test.tsx` (6 failing; the rejection conflict, the `DRAFT` approval result, the repeated approval and the 401 on the queue already passed and now have tests); Green: 44 passed in both files, and the order, finance-queue and shared component suites passed. Refactor: the draft key comes from `draftQueryOptions` and `isNotForwardable` from the failure helpers. Gates: `pnpm format:check` passed; `pnpm verify` 2561 passed; `pnpm test:coverage` 2561 passed; `pnpm build` passed; `pnpm test:e2e` 345 passed and 2 failed in `e2e/my-orders.spec.ts` ("keeps the finance page at /pedidos without an order request" and "refuses an order detail to FINANCE without a request"), unchanged from `develop`, where S3-08 opened the orders page to FINANCE without updating them.
- `pnpm test:e2e`: 275 passed (13.7 min), and 275 passed again after the synchronized-block fix (14.2 min).
- Only finance resends an approved order (D7): Red in `src/app/finance-queue.test.tsx` and `src/app/order-send.test.tsx` (11 failing, the new ones), Green with 110 passed in both files, typecheck and eslint on the touched paths clean. Gates: `pnpm format:check` passed; `pnpm verify` 2575 passed (164 files, `openspec validate --all --strict` 34 of 34, `skills:check` passed); `pnpm test:coverage` 2575 passed; `pnpm build` passed; `pnpm test:e2e` 346 passed and 3 failed: the two known failures of `e2e/my-orders.spec.ts` ("keeps the finance page at /pedidos without an order request" and "refuses an order detail to FINANCE without a request"), unchanged from `develop`, and one intermittent axe contrast failure in `e2e/document-triage.spec.ts` ("has no accessibility violation with a failure at 1280 px, dark"), which passed on a rerun (4 of 4). The new finance retry spec passed at 1280 px and 390 px.

## Related artifacts

- Proposal: `openspec/changes/s3-07-web-finance-queue/proposal.md`
- Specifications: `openspec/changes/s3-07-web-finance-queue/specs/finance-queue/spec.md`, `openspec/changes/s3-07-web-finance-queue/specs/orders/spec.md`
- Design: `openspec/changes/s3-07-web-finance-queue/design.md`
- Tasks: `openspec/changes/s3-07-web-finance-queue/tasks.md`
- ADR: Not applicable in this repository; the state model is ADR-0022 of the backend.

## Usage

- Seller: open a draft, send it, and after "Envio bloqueado" by the limit choose "Encaminhar ao financeiro".
- Finance: open "Fila do financeiro" in the menu.

## Implementation notes

- ADR not created: the decisions are local to two features and reversible.
- The queue has no pagination, as the backend.
