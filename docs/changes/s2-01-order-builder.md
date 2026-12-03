---
change_id: s2-01-order-builder
date: 2026-12-03
status: in-progress
owners: [João]
tags: [orders, catalog, credit, sellers]
related_adrs: [ADR-0009]
openspec_change: openspec/changes/archive/2026-12-03-s2-01-order-builder/
---

# Choose and edit an order draft

[The manager draft change](allow-manager-order-drafts.md) extends this
workflow to managers and accepts drafts with an empty seller assignment.

## Objective

Give sellers a place to create and resume a customer's order drafts, search
active ERP products, and compare the saved total with available credit.

## Change made

Added a seller-only selector and editor. The editor serializes full item
replacements, shows save progress and preserves pending edits after a
retryable failure while the editor remains open. API responses are validated
before display. Both routes use the portal's shared `AppShell`.

## Resulting behavior

- The selector shows saved drafts for one customer. An explicit creation
  opens a new draft and preserves the previous ones. A retry uses the same
  attempt UUID.
- Sellers can find active products by code or description, edit and remove
  lines, or add the same product again to increase its quantity. The editor
  explains invalid quantities and the 50-product limit.
- The editor displays the unit price, subtotal, total and available credit in
  reais. An accessible text warning identifies an order above available
  credit while saving remains available.
- Reloading the editor restores the stored items. A seller without access or
  an order outside `DRAFT` receives an explanation and cannot edit it.

## Impact

- The selector reads `clienteId` at `/pedidos/novo`. The canonical editor URL
  is `/pedidos/:id/editar`. S2-02 will link the selector from the customer
  record.
- The new routes consume the S2-01 order and catalog API with the existing
  web session and transport configuration.
- The editor reserves the action area for S2-04 and S2-06. Its identity and
  edit-to-send boundary follow backend ADR-0009.

## Validations executed

Initial consolidation before integrating the current `develop` branch:

- `pnpm format:check` → `All matched files use Prettier code style!`.
- `pnpm verify` → 339 tests passed in 46 files. Strict OpenSpec reported
  `Totals: 6 passed, 0 failed (6 items)`. Typecheck, lint and skills passed.
- `pnpm build` → `pnpm typecheck && vite build` exited 0.
- `pnpm test:coverage` → 339 tests passed. The report showed 97.09%
  statements, 91.74% branches, 97.77% functions and 97.02% lines. The configured
  shared-library thresholds passed.
- `pnpm test:e2e` → `46 passed (1.2m)`. The order scenario verifies editing,
  reload, layout and axe at 390 px with a simulated HTTP API.
- `pnpm exec openspec validate s2-01-order-builder --strict` →
  `Change 's2-01-order-builder' is valid`.
- A separate Chromium run at 390 px used the real backend and disposable
  PostgreSQL. It verified creation, catalog filtering, quantity validation,
  autosave, reopening, credit display and denial for a different seller. The
  task GIF captures that run with fictional data.

Publication validation on `develop` at `be82610` with the shared portal frame:

- `pnpm format:check` and `pnpm build` exited 0.
- `pnpm verify` passed 506 tests across 63 files and 9 strict OpenSpec validations.
- `pnpm test:coverage` passed the configured shared-library thresholds.
- `pnpm test:e2e` passed 96 Chromium scenarios, including the draft editor and
  its axe check at 390 px.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-03-s2-01-order-builder/proposal.md)
- [Orders specification](../../openspec/specs/orders/spec.md)
- [S2-01 specification delta](../../openspec/changes/archive/2026-12-03-s2-01-order-builder/specs/orders/spec.md)
- [Design and routing handoff](../../openspec/changes/archive/2026-12-03-s2-01-order-builder/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-03-s2-01-order-builder/tasks.md)
- Backend ADR-0009, “Draft order identity and edit-to-send boundary,” in
  `backend-pta-squad-lucas/docs/adr/0009-draft-order-identity-and-edit-to-send-boundary.md`.

## Usage

Open the selector with a customer ID linked to the signed-in seller. Open an
existing draft or create another one. Item edits are saved automatically.

## Implementation notes

The Playwright route suite simulates HTTP. The integrated capture used
the repository builds and explicit portfolio fixtures with the external ERP
disabled.
