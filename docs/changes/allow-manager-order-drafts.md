---
change_id: allow-manager-order-drafts
date: 2026-12-03
status: in-progress
owners: [João]
tags: [orders, drafts, managers, authorization]
related_adrs: [ADR-0001, ADR-0010]
openspec_change: openspec/changes/archive/2026-12-03-allow-manager-order-drafts/
---

# Allow managers to build order drafts

## Objective

Give managers the same draft selector and editor used by sellers and accept
drafts saved with an empty seller assignment.

## Change made

The protected orders routes admit managers. The draft decoder accepts
`sellerId: null` from the API. The draft list and editor caches use the
authenticated user ID and role, and the autosave queue checks that identity
before dispatching a waiting save.

## Resulting behavior

- A manager can create an unassigned draft and reopen and edit saved drafts,
  including drafts started by sellers.
- Existing editing, credit comparison, autosave, and retry work with a null
  seller assignment.
- When the application confirms that the authenticated actor changed, the
  editor discards unsent edits from the previous actor. A queued save remains
  eligible when the same actor revisits a draft.
- Admin and finance sessions receive the existing access refusal.

## Impact

The change uses the existing protected route paths, session and transport.
It requires an API that authorizes managers and returns the nullable seller
field. The customer detail entry link stays with S2-02. S2-04 will extend the
same draft response with its credit decision.

## Validations executed

- `pnpm format:check` reported `All matched files use Prettier code style!`.
- `pnpm verify` passed 517 tests in 64 files and 10 strict OpenSpec
  validations. Typecheck, lint, and skill checks also passed.
- `pnpm build` exited 0.
- `pnpm test:coverage` passed the configured shared-library thresholds. The
  overall report showed 73.04% statements, 86.83% branches, 84.08% functions
  and 73.25% lines.
- `pnpm test:e2e` passed 97 Chromium scenarios, including the seller and
  manager draft flows at 390 px with axe checks.
- `pnpm exec openspec validate allow-manager-order-drafts --strict --no-interactive`
  reported that the change was valid.
- With the real API and disposable PostgreSQL, a signed-in manager created
  an unassigned draft and reloaded its saved quantity of 3 and total of
  3750 cents. The editor showed the 3000-cent credit limit and the credit
  warning. The screen had zero axe violations and no page overflow at 390 px.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-03-allow-manager-order-drafts/proposal.md)
- [Order specification](../../openspec/specs/orders/spec.md)
- [Specification delta](../../openspec/changes/archive/2026-12-03-allow-manager-order-drafts/specs/orders/spec.md)
- [Design](../../openspec/changes/archive/2026-12-03-allow-manager-order-drafts/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-03-allow-manager-order-drafts/tasks.md)
- [ADR-0001 — Session identity and route protection](../adr/0001-web-session-identity-and-route-protection.md)
- Backend ADR-0010, “Separate draft authorship from seller assignment,” in
  `backend-pta-squad-lucas/docs/adr/0010-separate-draft-authorship-from-seller-assignment.md`.

## Usage

Deploy with a compatible orders API. Sign in with a manager account and open
the draft selector for an active customer.

## Implementation notes

The route uses the existing session identity boundary from ADR-0001. Draft
cache scopes and the dispatch check apply that decision within the order
feature. A save already dispatched completes in its original request context.
