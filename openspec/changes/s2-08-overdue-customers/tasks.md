## 1. SDD — Specification and Planning

- [x] 1.1 Create OpenSpec artifacts (`proposal.md`, `specs/overdue-customers/spec.md`, `design.md`, and `tasks.md`) for `s2-08-overdue-customers` and validate with `openspec validate --strict`.

## 2. Red — Failing Automated Tests

- [x] 2.1 Write failing unit and component tests under `src/features/overdue-customers/__tests__/` and `src/app/` covering Zod response validation, BRL/date formatting, ranked overdue customer rendering, summary KPI cards, seller portfolio filtering (`?sellerId=`), customer search, inline row expansion/collapse showing overdue receivables (`Título`, `Vencimento`, `Atraso`, `Valor`), empty/error retry states, and `MANAGER`/`FINANCE` vs. `SELLER` role access on `/painel`; run Vitest and record Red evidence.

## 3. Green — Minimal Implementation

- [x] 3.1 Implement `src/features/overdue-customers/` (`types/overdue-customer.ts`, `api/get-overdue-customers.ts`, `queries/overdue-customers-query.ts`, `lib/format-cents.ts`, `lib/format-due-date.ts`, and `components/overdue-customers-page.tsx`), wire `/painel` in `src/app/routes/overdue-customers-route.tsx` and `src/app/routes/role-page.tsx`, add the default MSW handler, and confirm all Vitest tests pass; record Green evidence.
- [x] 3.2 Add Playwright + axe end-to-end tests in `e2e/overdue-customers.spec.ts` verifying list ordering, seller filter, customer title expansion, seller role denial, and zero accessibility violations; run Playwright and record Green evidence.

## 4. Refactor

- [x] 4.1 Polish visual alignment with the DistriLux prototype (badges, responsive `390px` layout, keyboard/screen-reader semantics) without changing behavior, keeping Vitest and Playwright green; record Refactor evidence.

## 5. Consolidation and Verification

- [x] 5.1 Run full web verification gates (`pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, `openspec validate --all --strict --no-interactive`, and `pnpm build`).
- [x] 5.2 Create `docs/changes/s2-08-overdue-customers.md` from `docs/templates/change.md`, update `docs/changes/README.md`, and prepare PR evidence.
