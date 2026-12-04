---
change_id: s2-04-order-credit-block
date: 2026-12-03
status: in-progress
owners: [João]
tags: [orders, credit]
related_adrs: [ADR-0011]
openspec_change: openspec/changes/archive/2026-12-03-s2-04-order-credit-block/
---

# Show the credit decision on order drafts

## Objective

Explain to sellers and managers whether a saved draft passes the credit check
and why it is blocked.

## Change made

The orders response decoder validates `creditDecision`. The credit block
shows the saved total, the available credit and the server's decision
in a polite live region. It replaces the earlier warning that the browser
derived from the amounts.

## Resulting behavior

- An allowed draft shows "Crédito liberado".
- A non-active customer shows the status as the reason, without any excess.
- An amount block shows the excess in reais beside the total and the credit.
- The decision follows the last successful save or reload. Blocked drafts can
  still be edited and saved.
- A missing or malformed decision is handled as a failed load or save.
- Sellers and managers see the same presentation, whatever seller is recorded
  on the draft.
- The inactive-product flag and its save refusal message are preserved.

## Impact

- The editor now requires `creditDecision` from the orders API. Deploy the
  backend first. To roll back, restore the earlier web build before the
  backend.
- No route, environment or dependency change.
- The send action and the current ERP check were added by
  [s2-04-credit-check-on-send](s2-04-credit-check-on-send.md).
- ADR evaluation: Not applicable. The presentation is local to the orders
  feature and reversible, with no new boundary or dependency.

## Validations executed

Run after rebasing onto `develop` at `2f50447`:

- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → 555 tests passed in 65 files; OpenSpec
  `Totals: 10 passed, 0 failed (10 items)`; typecheck, lint and skills exited 0.
- `pnpm test:coverage` → 555 tests passed; the configured `src/shared/lib`
  thresholds passed. Global report: 73.21% statements, 87.05% branches, 84.21%
  functions, 73.43% lines.
- `pnpm build` → exited 0.
- `pnpm test:e2e` → 101 passed, with a simulated HTTP API.
- `pnpm exec openspec validate s2-04-order-credit-block --strict` →
  `Change 's2-04-order-credit-block' is valid`.
- Local Chromium run at 390 px against the real backend and disposable
  PostgreSQL, with fictional fixtures: release, amount block and status block
  for seller and manager, including a manager draft continued by the portfolio
  seller; no axe violations, no horizontal scrolling, no page errors.
  Its recording was replaced by the one of
  [s2-04-credit-check-on-send](s2-04-credit-check-on-send.md).

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-03-s2-04-order-credit-block/proposal.md)
- [Specification delta](../../openspec/changes/archive/2026-12-03-s2-04-order-credit-block/specs/orders/spec.md)
- [Design](../../openspec/changes/archive/2026-12-03-s2-04-order-credit-block/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-03-s2-04-order-credit-block/tasks.md)
- [Consolidated orders specification](../../openspec/specs/orders/spec.md)
- Backend ADR-0011, "Authorize submission only on a completed current ERP
  credit check", proposed, in `backend-pta-squad-lucas/docs/adr/`.
- Backend change summary, `backend-pta-squad-lucas/docs/changes/s2-04-order-credit-block.md`.

## Usage

Open or edit an order draft at `/pedidos/:id/editar`.

## Implementation notes

The displayed decision uses synchronized data. The ERP only exposes receivables
issued from 2026-10-01 onward, so older unpaid titles can be missing from the
available credit.
