## 1. SDD

- [x] 1.1 Create `proposal.md`, `specs/dashboard/spec.md`, `design.md`, and `tasks.md` for `s2-07-revenue-dashboard`
- [x] 1.2 Run `openspec validate s2-07-revenue-dashboard --strict` to verify specification completeness before writing code

## 2. Red

- [x] 2.1 Cover the weekly revenue endpoint contract, invalid response rejection, BRL/percentage/week-range formatting, week-specific cache behavior, and automatic refetches through the existing route and simulated HTTP responses
- [x] 2.2 Write failing component and integration tests (Vitest + Testing Library + MSW) for `RevenueCards` (both BRL totals, percentage variation, and zero previous-week revenue), `RevenueTables`, week selector updates, `refetchInterval` live refresh alongside `LastSyncBadge`, error retry, `401` handling, and `"Semana"` / `"Clientes em atraso"` tab switching on `DashboardPage`, and confirm tests fail (Red)
- [x] 2.3 Add failing Playwright tests in `e2e/dashboard.spec.ts` for the default weekly view, both BRL totals, week selection across the cutoff, tab switching, role denial, and axe WCAG 2.1 AA checks at desktop and 390 px. Update `e2e/overdue-customers.spec.ts` for the new default tab and verify the focused E2E run fails on the missing behavior.

## 3. Green

- [x] 3.1 Implement `src/features/dashboard/types/weekly-revenue.ts`, `src/features/dashboard/api/get-weekly-revenue.ts`, `src/features/dashboard/queries/weekly-revenue-query.ts`, and formatting/date helpers
- [x] 3.2 Implement `src/features/dashboard/components/revenue-cards.tsx`, `src/features/dashboard/components/revenue-tables.tsx`, and `src/features/dashboard/components/weekly-revenue-view.tsx`
- [x] 3.3 Implement `src/app/routes/dashboard-page.tsx`, wire `/painel` in `src/app/routes/role-page.tsx`, support embedded mode in `OverdueCustomersPage`, and confirm the focused Vitest and Playwright checks from phase Red pass (Green)

## 4. Refactor

- [x] 4.1 Share BRL formatting between dashboard sections and remove the unused standalone overdue route. Confirm the focused Vitest and Playwright checks stay green, including responsive layout and accessibility.

## 5. Consolidation

- [ ] 5.1 Execute `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and `openspec validate --strict`
  - Formatting passed with `--end-of-line auto` on the Windows checkout. Verify, build, and coverage passed (591 Vitest tests, 73.83% line coverage).
  - The full Chromium run stopped after 70 passes and one failure in `e2e/review-fixes.spec.ts`, with 38 tests remaining. The dashboard and overdue-customer scenarios passed. The related pending-invitation dialog failure was reproduced against both this branch and `develop`.
- [ ] 5.2 Create `docs/changes/s2-07-revenue-dashboard.md` from `docs/templates/change.md`, update `docs/changes/README.md`, and complete code review and PR preparation
