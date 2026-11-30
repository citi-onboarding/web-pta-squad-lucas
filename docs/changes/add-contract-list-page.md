---
change_id: add-contract-list-page
date: 2026-11-29
status: shipped
owners: []
tags: [contracts, manager, notice-deadline]
related_adrs: []
openspec_change: openspec/changes/archive/2026-11-29-add-contract-list-page/
---

# Contracts list page for the manager

## Objective

Let the commercial manager see which supply contracts need a notice to the customer and by when (card S1-06, RN-11), on a page restricted to the manager role.

## Change made

- New `contracts` feature that reads `GET /api/v1/contracts`, validates the response with Zod at the endpoint boundary and renders the table, the status legend and the loading, error and empty states. Dates are shown as DD/MM/AAAA through the wall-clock parser, and the status text is built in the web from the status code.
- `/contratos` now renders the real page through the F01 guarded `RolePage` for the manager only. The menu entry and the role table of F01 are unchanged; the provisional placeholder is no longer used for this path.
- Error reasons come from the shared `getFailureReason`; the local copy was deleted.
- A `401` on the list triggers a new identity check (`onUnauthorized`), as ADR 0001 requires, so an ended session ends on the sign-in screen.

## Resulting behavior

- Manager: sees "Contratos e avisos" in the menu and the list, ordered as the API returns it.
- Seller, finance and administrator: no menu item; the route shows the access blocked message and the list is never requested.
- `403` from the API: server error alert with the shared reason, no table or legend and no server text.
- `401` from the API: identity is checked again and the user goes to sign-in.
- Loading, error with retry, offline and empty states as in the spec.

## Impact

- No API change; consumes the backend contract as is. Route protection is a user experience boundary only; the server remains the authority.
- No ADR needed: the change follows ADR 0001 and introduces no cross-cutting or hard-to-reverse decision.
- The legend keeps a fixed 30-day limit for the "notify by" status.

## Validations executed

- `pnpm format:check`: passed.
- `pnpm verify`: 315 tests in 45 files, lint, typecheck and `openspec validate --all --strict` (5 of 5) passed.
- `pnpm test:coverage`: 315 tests passed; all files 98.49% statements, 95.17% branches, 98.71% functions, 98.45% lines.
- `pnpm build`: passed.
- `pnpm test:e2e`: 45 of 45 passed, including `e2e/contracts.spec.ts` (7 tests at desktop and 390 px with axe).
- `openspec validate add-contract-list-page --strict`: valid.
- `TZ=UTC pnpm exec vitest run` for the contracts, access and role tests: passed. In UTC the whole suite also fails 16 tests in erp-sync (`erp-sync-pages`, `last-sync-badge`, `sync-runs-screen`, `sync-status-message`), which come from change #11 and are outside this change.

## Related artifacts

- Proposal, design, spec and tasks under `openspec/changes/archive/2026-11-29-add-contract-list-page/`; the `contracts` capability is now in `openspec/specs/contracts/spec.md`.
- ADR 0001 (session identity and route protection).

## Usage

Sign in as a manager and open "Contratos e avisos" in the menu (`/contratos`).

## Implementation notes

- Follow-up: the report of a `401` duplicates `use-report-unauthorized` of `user-administration` and the sync runs table; promote the hook to `src/shared` in a separate change.
- Follow-up: the shared `getFailureReason` words a `400` as a sign-in problem (e-mail and password); accepted for now because the list request has no `400` path.
- Follow-up: UTC failures in erp-sync tests (see above).
