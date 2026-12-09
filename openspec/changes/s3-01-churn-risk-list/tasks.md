## 1. SDD

- [x] 1.1 Create `proposal.md`, `specs/churn-risk/spec.md`, `design.md`, and `tasks.md` for `s3-01-churn-risk-list`
- [x] 1.2 Run `openspec validate s3-01-churn-risk-list --strict` to verify specification completeness before writing code

## 2. Red

- [x] 2.1 Write route behavior tests in `src/app/churn-risk.test.tsx` for sidebar navigation, dashboard tabs, summary counts and revenue, filters, seller and administrator access, contact registration and undo, retry, session expiry, and keyboard navigation to the customer card.
- [x] 2.2 Add customer-card tests in `src/app/customer-card.test.tsx` for the three risk bands, reason, calculation date, and uncalculated state. The two focused Vitest files produced 12 expected failures with 38 baseline and regression tests passing.
- [x] 2.3 Write Playwright + axe scenarios in `e2e/churn-risk.spec.ts` for keyboard operation of the contact workflow and WCAG 2.1 AA at desktop and `390 px`.
- [x] 2.4 Capture browser Red in Playwright against the local Vite server. Both Chromium scenarios reached the page and failed on the missing risk table at desktop and `390 px`.

## 3. Green

- [x] 3.1 Implement the churn risk schema, API client calls, queries, and page with the prototype's summary cards, filters, and contact actions.
- [x] 3.2 Wire `/clientes-em-risco` through the sidebar and keep the commercial dashboard at three tabs. The two regression scenarios failed with four tabs before the correction. After the correction, 88 focused tests passed.
- [x] 3.3 Render calculated risk on the customer card (`US-004`). Green: 71 focused Vitest tests and 1104 tests in the complete Vitest run passed. The 2 Playwright + axe scenarios passed at desktop width and `390 px`.

## 4. Refactor

- [x] 4.1 Refine shared formatting, responsive layout, dark-mode contrast, and accessibility semantics without changing behavior, keeping all tests green

## 5. Consolidation

- [x] 5.1 Execute `typecheck`, `lint`, `build`, `openspec validate --strict`, `skills:check`, and focused Vitest suites (`5 passed`, `151 passed`) after reconciling with `origin/develop`
- [x] 5.2 Create `docs/changes/s3-01-churn-risk-list.md` from `docs/templates/change.md`, update `docs/changes/README.md`, and complete code review and PR preparation

## 6. Risk table and customer card navigation

- [x] Supersede the original Red scenarios for a dedicated risk detail with navigation to the existing customer card.
- [x] Align the risk table and toolbar with the overdue list, and use a clickable row with a keyboard-accessible customer link.
- [x] Record in the `dashboard` delta spec and in the design that the seller and state revenue rows, which open nothing, have no hover highlight (review finding).
