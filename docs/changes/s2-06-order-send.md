---
change_id: s2-06-order-send
date: 2026-12-04
status: in-progress
owners: [João]
tags: [orders, erp, submission]
related_adrs: [ADR-0013]
openspec_change: openspec/changes/archive/2026-12-04-s2-06-order-send/
---

# Send order drafts to the ERP

## Objective

Let sellers and managers submit a saved order, review current prices when they
change, and confirm what the ERP accepted.

## Change made

The order editor coordinates draft saves with submission and validates the send
status and its history at the API boundary. The price confirmation carries the
revision and confirmation ID returned by the backend. A status query resumes
the flow after a reload or a request timeout.

## Resulting behavior

- The editor saves pending changes before sending. A price change opens a
  review with the old and new unit prices before the actor can confirm.
- A credit block or invalid item leaves the draft available for correction.
- A submitted order shows the ERP number and final amount. On a discrepancy,
  it also shows the reviewed total and the signed difference.
- After an uncertain result, “Tentar de novo” asks the backend to consult the
  ERP listing. While an in-progress attempt can still finish, the page reads
  its status.

## Impact

- The editor depends on `GET` and `POST /api/v1/orders/{id}/send` and the draft
  revision from the orders API. Deploy the backend first and restore the prior
  web version first on rollback.
- The existing order editor route hosts the send and recovery states. The price
  review uses the dialog shared with invitation and registration flows.
- The durable decision about ERP identity, recovery and accepted values is
  recorded in backend ADR-0013. The web follows that contract in the orders
  feature, so it needs no separate ADR.

## Validations executed

Run from the worktree based on `origin/develop` at `53fe9d6`.

- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → `Test Files 68 passed (68)`, `Tests 633 passed (633)`,
  `Totals: 10 passed, 0 failed (10 items)`. Typecheck, lint and the skills
  check exited 0.
- `pnpm build` → Vite built the production bundle and typecheck exited 0.
- `pnpm test:coverage` → 633 tests passed. Global coverage was 74.38%
  statements, 87.44% branches, 84.65% functions and 74.66% lines. The configured
  thresholds passed.
- `CI=1 pnpm test:e2e --reporter=list --retries=0` → `106 passed (6.1m)`.
- Integrated demonstration with the actual backend, disposable PostgreSQL and
  a simulated ERP → three accepted orders, one ERP POST per order. The retry
  for the lost response performed a single ERP listing GET. Price review
  occurred before any POST for that draft. The seven stable states at 390 px
  had zero axe violations.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-04-s2-06-order-send/proposal.md)
- [Orders specification delta](../../openspec/changes/archive/2026-12-04-s2-06-order-send/specs/orders/spec.md)
- [Design](../../openspec/changes/archive/2026-12-04-s2-06-order-send/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-04-s2-06-order-send/tasks.md)
- [Integrated demonstration](evidence/s2-06-order-send/integrated-demo.gif)
- Backend ADR-0013, `backend-pta-squad-lucas/docs/adr/0013-reconcile-uncertain-erp-order-submissions.md`.

## Usage

Open a draft at `/pedidos/:id/editar` and choose “Enviar ao ERP”. Confirm the
reviewed prices if prompted. If the response is uncertain, choose “Tentar de
novo” to check the ERP listing through the portal.

## Implementation notes

The send request allows up to 30 seconds in the browser. During an in-progress
state, reads poll every two seconds and stop when the backend exposes the result
or a recovery action.
