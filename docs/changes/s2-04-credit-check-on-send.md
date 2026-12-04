---
change_id: s2-04-credit-check-on-send
date: 2026-12-03
status: in-progress
owners: [João]
tags: [orders, credit, erp]
related_adrs: [ADR-0011]
openspec_change: openspec/changes/archive/2026-12-03-s2-04-credit-check-on-send/
---

# Check the credit before sending a draft

## Objective

Show on the order builder either the send action or why sending is blocked, with
current ERP data at the moment of sending.

## Change made

`credit-status.tsx` replaces `credit-summary.tsx`. It offers "Enviar ao ERP" and
calls the backend credit check with `source=erp`, validating the response. The
order itself is not sent.

## Resulting behavior

- The action appears for a saved draft with items and an allowed decision.
- A confirmed check says that sending is not yet available.
- A limit block shows the available limit, total and excess; a status block
  shows the customer status. Either replaces the release and the action.
- A limit block also hides the synchronized available credit until the draft
  changes. A status block keeps it.
- An unavailable, failed or invalid check confirms nothing and offers a retry.
- A draft that is gone or no longer editable is explained as for a save.
- A result is dropped when the draft changes, and repeated activation makes one
  check.

## Impact

- Requires the backend `credit-check` endpoint; deploy the backend first.
- No route, environment or dependency change.
- ADR evaluation: Not applicable on the web side. The block is local to the
  orders feature and reversible; the contract decision is in backend ADR-0011.

## Validations executed

- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → 580 tests passed in 66 files; OpenSpec
  `Totals: 10 passed, 0 failed (10 items)`; exit 0.
- `pnpm test:coverage` → 580 tests passed; 73.47% statements, 87.65% branches,
  84.33% functions, 73.71% lines in the global report.
- `pnpm build` → exited 0.
- `pnpm test:e2e` → 105 passed, with a simulated HTTP API.
- `pnpm exec openspec validate --all --strict` →
  `Totals: 10 passed, 0 failed (10 items)`.
- Local Chromium run at 390 px against the real backend, disposable PostgreSQL
  and a simulated ERP: confirmed, limit block, status block, unavailability and
  retry, saved block; no axe violations, horizontal scrolling or page errors.
  [Recording](evidence/s2-04-order-credit-block/integrated-demo.gif).

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-03-s2-04-credit-check-on-send/proposal.md)
- [Specification delta](../../openspec/changes/archive/2026-12-03-s2-04-credit-check-on-send/specs/orders/spec.md)
- [Design](../../openspec/changes/archive/2026-12-03-s2-04-credit-check-on-send/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-03-s2-04-credit-check-on-send/tasks.md)
- Backend ADR-0011 and change summary `s2-04-credit-check-on-send.md`, in
  `backend-pta-squad-lucas/docs/`.

## Usage

Open `/pedidos/:id/editar` and activate "Enviar ao ERP".

## Implementation notes

During a status block the available credit shown comes from synchronized data.
Submission belongs to S2-06.
