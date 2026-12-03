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

## 6. Pull request review fixes (2026-12-03)

The review found that `/painel` drops the frame's ERP status strip without a recorded exception (`add-internal-frame`), that the greeting guesses gender from the first name, and that "Semana" and "Evolução mensal" look like working tabs.

- [x] 6.1 SDD: add the dashboard header requirement (neutral greeting, ERP status in the header, unavailable sections) and record the `/painel` exception in `add-internal-frame`
- [x] 6.2 Red: tests for the greeting, the ERP status in the header (synchronized and unavailable) and the unavailable sections; run them and record the failures
- [x] 6.3 Green: neutral greeting and the dashboard sections as a list with the current one marked and the others unavailable ("Em breve")
- [x] 6.4 Refactor review: skipped; the change is one string and the section markup
- [x] 6.5 Run typecheck, lint, the tests, the end-to-end tests and strict OpenSpec validation, and update `docs/changes/s2-08-overdue-customers.md`
