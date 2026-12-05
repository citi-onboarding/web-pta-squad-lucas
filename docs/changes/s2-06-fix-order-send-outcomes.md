---
change_id: s2-06-fix-order-send-outcomes
date: 2026-12-04
status: in-progress
owners: [João]
tags: [orders, erp]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-04-s2-06-fix-order-send-outcomes/
---

# Keep order recovery visible after a reload

## Objective

Show progress when the order screen reloads while the backend is consulting
the ERP about a previous send.

## Change made

The order screen follows the server's wait action for polling and progress.
The send test suite clears each QueryClient after unmounting so suspended
requests from earlier tests cannot read through the next test's handlers.

## Resulting behavior

- A reload during a recovery shows “Enviando” and continues reading status.
- A completed recovery shows the ERP result or makes the retry action available.
  Reading status never sends another POST.
- The screen stops polling if the server reports loss of access.

## Impact

The existing status payload already supports the wait action. There are no
changes to routes, API payloads, dependencies, environment variables or the
S2-06 deployment order.

## Validations executed

- `pnpm format:check`: `All matched files use Prettier code style!`.
- `pnpm verify`: typecheck and lint exited 0. Vitest reported 809 tests
  passed. Strict OpenSpec reported 11 passed, 0 failed. Skills check exited 0.
- `pnpm build`: typecheck and Vite exited 0.
- `pnpm test:coverage`: 809 tests passed. Statements 75.4%, branches 88.18%,
  functions 85.5%, lines 75.7%.
- `CI=1 pnpm test:e2e --reporter=list --retries=0`: 121 passed in the
  worktree, including all six order submission scenarios. One document
  triage scenario timed out waiting for the file chooser.
- The same command in an isolated copy with the same production changes,
  specs and Playwright configuration reported `122 passed (6.8m)`. Every
  generated file in `dist/` had the same SHA-256 hash in both directories.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-04-s2-06-fix-order-send-outcomes/proposal.md)
- [Orders delta](../../openspec/changes/archive/2026-12-04-s2-06-fix-order-send-outcomes/specs/orders/spec.md)
- [Design](../../openspec/changes/archive/2026-12-04-s2-06-fix-order-send-outcomes/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-04-s2-06-fix-order-send-outcomes/tasks.md)
- Recovery screenshots at 390 px with a simulated API:
  [before](evidence/s2-06-fix-order-send-outcomes/before.png) and
  [after](evidence/s2-06-fix-order-send-outcomes/after.jpeg).

## Usage

During ERP recovery, reopen or reload the order screen to see its current
status.

## Implementation notes

ADR: Not applicable. This is a local change to the order screen that consumes
the existing backend contract. It does not change a system boundary, introduce
a dependency or establish a new security, privacy or compatibility guarantee.
