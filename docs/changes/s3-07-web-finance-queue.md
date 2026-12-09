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
- Orders feature: `forward-to-finance.tsx` and `use-forward-to-finance.ts`, shown in the builder summary only for an `insufficient-credit` refusal of the current revision; `forwardToFinance` endpoint; the order detail shows "Análise do financeiro" with the justification and the rejection reason; history texts for `finance-forwarded`, `finance-approved` and `finance-rejected`.
- `justification` and `rejectionReason` are read as null when the backend does not send them.

## Resulting behavior

- Builder: when the order is above the limit (an ERP refusal of the current revision, or the synchronized credit that keeps the send disabled), "Encaminhar ao financeiro" opens a dialog that requires a justification (up to 500 characters); success opens `/pedidos/{id}` with "Aguardando financeiro". Not offered for an inactive customer. A refusal keeps the draft and explains it; an unavailable ERP credit check asks to try again.
- Finance queue: each order shows customer and code, seller or "Sem vendedor", total, available credit and excess at the block, justification, and who forwarded it and when (Recife time). "Aprovar" asks for confirmation and reports the ERP number, or that the ERP has not received it yet. "Recusar" requires a reason. Every decision refreshes the queue; a conflict says the order was already decided.
- My orders: the detail shows the justification and the rejection reason, and the history names the finance steps.

## Impact

- Consumes the backend change `s3-07-finance-approval` (ADR-0018 in the backend). No shared code changed; the finance-queue feature imports no other feature.
- The FINANCE menu entry now opens a working page.

## Validations executed

- Red: `pnpm exec vitest run src/app/finance-queue.test.tsx src/app/order-finance-forward.test.tsx` 12 failed, 1 passed (inactive customer guard).
- Green: the same command, 13 passed.
- Synchronized block (design D1b, found while recording the demonstration): Red with 2 failures in `src/app/order-finance-forward.test.tsx`, Green with 8 passed there and 150 passed across the send and credit suites.
- `pnpm format:check`: passed.
- `pnpm verify` (typecheck, lint, 2170 tests, `openspec validate --all --strict`, `skills:check`): passed.
- `pnpm test:coverage`: 2170 passed (a first run had one timing failure in `user-administration-review.test.tsx`, unrelated; the rerun passed).
- `pnpm build`: passed.
- `pnpm exec playwright test e2e/finance-queue.spec.ts`: 2 passed (1280 px and 390 px, axe WCAG 2.1 AA with no violations on the list and the rejection dialog).
- `pnpm test:e2e`: 275 passed (13.7 min), and 275 passed again after the synchronized-block fix (14.2 min).

## Related artifacts

- Proposal: `openspec/changes/s3-07-web-finance-queue/proposal.md`
- Specifications: `openspec/changes/s3-07-web-finance-queue/specs/finance-queue/spec.md`, `openspec/changes/s3-07-web-finance-queue/specs/orders/spec.md`
- Design: `openspec/changes/s3-07-web-finance-queue/design.md`
- Tasks: `openspec/changes/s3-07-web-finance-queue/tasks.md`
- ADR: Not applicable in this repository; the state model is ADR-0018 of the backend.

## Usage

- Seller: open a draft, send it, and after "Envio bloqueado" by the limit choose "Encaminhar ao financeiro".
- Finance: open "Fila do financeiro" in the menu.

## Implementation notes

- ADR not created: the decisions are local to two features and reversible.
- The queue has no pagination, as the backend.
