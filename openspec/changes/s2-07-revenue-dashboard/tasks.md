## 1. SDD

- [x] 1.1 Create `proposal.md`, `specs/dashboard/spec.md`, `design.md`, and `tasks.md` for `s2-07-revenue-dashboard`
- [x] 1.2 Run `openspec validate s2-07-revenue-dashboard --strict` to verify specification completeness before writing code

## 2. Red

- [ ] 2.1 Write failing unit tests for the weekly revenue Zod schema, `getWeeklyRevenue` endpoint boundary, BRL/percentage/week-range formatters, and `weeklyRevenueQueryOptions` (`refetchInterval` and query keys)
- [ ] 2.2 Write failing component and integration tests (Vitest + Testing Library + MSW) for `RevenueCards`, `RevenueTables`, week selector updates, `refetchInterval` live refresh alongside `LastSyncBadge`, error retry, `401` handling, and `"Semana"` / `"Clientes em atraso"` tab switching on `DashboardPage`, and confirm tests fail (Red)

## 3. Green

- [ ] 3.1 Implement `src/features/dashboard/types/weekly-revenue.ts`, `src/features/dashboard/api/get-weekly-revenue.ts`, `src/features/dashboard/queries/weekly-revenue-query.ts`, and formatting/date helpers
- [ ] 3.2 Implement `src/features/dashboard/components/revenue-cards.tsx`, `src/features/dashboard/components/revenue-tables.tsx`, and `src/features/dashboard/components/weekly-revenue-view.tsx`
- [ ] 3.3 Implement `src/app/routes/dashboard-page.tsx`, wire `/painel` in `src/app/routes/role-page.tsx`, support embedded mode in `OverdueCustomersPage`, update `e2e/overdue-customers.spec.ts`, add `e2e/dashboard.spec.ts`, and confirm unit tests pass (Green)

## 4. Refactor

- [ ] 4.1 Refine component structure, responsive layout, dark-mode contrast, and accessibility semantics without changing behavior, keeping all tests green

## 5. Consolidation

- [ ] 5.1 Execute `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, and `openspec validate --strict`
- [ ] 5.2 Create `docs/changes/s2-07-revenue-dashboard.md` from `docs/templates/change.md`, update `docs/changes/README.md`, and complete code review and PR preparation
