---
change_id: s3-11-monthly-revenue
date: 2026-12-09
status: in-progress
owners: [Gabriel Stamford]
tags: [dashboard, revenue, monthly]
related_adrs: []
openspec_change: openspec/changes/s3-11-monthly-revenue/
---

# Monthly commercial revenue evolution tab

## Objective

Enable the `Evolução mensal` tab on the commercial dashboard (`/painel`) so managers and finance users can inspect month-by-month revenue since January 2025, compare comparable completed months with the prior year, and drill down into seller and product category breakdowns for any selected month (F15 / S3-11).

## Change made

- Unlocked the `Evolução mensal` tab in `src/app/routes/dashboard-page.tsx` for `MANAGER` and `FINANCE` roles while keeping `SELLER` and `ADMIN` blocked.
- Added API validation, types, React Query hooks, overview aggregation, formatting helpers, and responsive UI components under `src/features/dashboard/`:
  - `api/get-monthly-revenue.ts` and `queries/use-monthly-revenue.ts` consuming `GET /api/v1/dashboard/monthly-revenue` and `GET /api/v1/dashboard/monthly-revenue/:month`.
  - `lib/monthly-revenue-overview.ts` and `lib/monthly-revenue-format.ts` computing year summary cards, aggregate year-to-date comparison against comparable completed months of the previous year, and best-month highlight.
  - `components/monthly-revenue-view.tsx`, `components/monthly-revenue-chart.tsx`, `components/monthly-revenue-detail.tsx`, and `components/monthly-revenue-detail-page.tsx` rendering summary metrics inside the shared `MetricGroup` card, a chronological bar chart with a lighter blue tone (`bg-blue-500`) for dark-mode visibility and internal horizontal scroll on narrow screens, and a dedicated month-detail page (`/painel/evolucao/:month`) with a back link to `/painel?aba=evolucao`, seller breakdown, and product category breakdown with explicit source and coverage (`AVAILABLE`, `PARTIAL`, `UNAVAILABLE`) notices.
- Added unit/route coverage in `src/app/monthly-revenue.test.tsx`, updated existing dashboard tests (`src/app/weekly-revenue.test.tsx`, `src/app/overdue-customers-access.test.tsx`), and extended `e2e/dashboard.spec.ts`.

## Resulting behavior

- Managers and finance users can switch to the `Evolução mensal` tab on `/painel` to see summary cards (previous year total, current year-to-date total with comparable-period percentage delta, and best month) plus the monthly bar chart from January 2025 through the current month.
- Selecting any bar opens `/painel/evolucao/:month` with a back link to `/painel?aba=evolucao`, a top `MetricGroup` comparing the selected month against the same month of the previous year (value and YoY percentage delta, or clear fallback when no prior year exists), revenue by seller (matching the issued-title monthly total), and values by product category from stored order items, clearly stating the order-item basis and surfacing `PARTIAL` or `UNAVAILABLE` coverage notices when applicable.
- Sellers and administrators cannot access `/painel` or the monthly tab.
- Request failures surface an accessible error banner with retry; `401` responses trigger session expiration handling.

## Impact

The web application consumes the companion `GET /api/v1/dashboard/monthly-revenue` and `GET /api/v1/dashboard/monthly-revenue/:month` endpoints. Existing routing, authentication, and weekly/overdue tabs remain intact. No new dependencies or environment variables were introduced.

## Validations executed

- `tsc --noEmit`: passed with exit code `0`.
- `eslint .`: passed with exit code `0`.
- `prettier --check --end-of-line auto .`: `All matched files use Prettier code style!`.
- `openspec validate --all --strict`: `29 passed, 0 failed (29 items)`.
- `vitest run --pool=threads --maxWorkers=1`: `151 passed (151)` test files, `2,339 passed (2,339)` tests.
- `vite build`: succeeded (`533` modules transformed).
- Focused browser verification (`e2e/dashboard.spec.ts`): `13 passed`, confirming keyboard navigation and layout fit at `1280 px` and `390 px` without page overflow.
- Backend PostgreSQL reconciliation (documented in companion backend `docs/changes/s3-11-monthly-revenue.md`): `2026-09` (`BRL 2,212,542.06`) and `2026-10` (`BRL 1,414,501.01`) matched seller sums and clipped-week totals (`2026-09-28` week `BRL 435,148.64` = `BRL 297,467.87` Sep + `BRL 137,680.77` Oct).

## Related artifacts

- [Proposal](../../openspec/changes/s3-11-monthly-revenue/proposal.md)
- [Specification](../../openspec/changes/s3-11-monthly-revenue/specs/dashboard/spec.md)
- [Design](../../openspec/changes/s3-11-monthly-revenue/design.md)
- [Tasks](../../openspec/changes/s3-11-monthly-revenue/tasks.md)
- [Weekly revenue](s2-07-revenue-dashboard.md)
- ADR: Not applicable. This change reuses existing dashboard routing, React Query, and styling conventions without introducing new architectural decisions.

## Usage

Sign in as a `MANAGER` or `FINANCE` user, navigate to `/painel`, select the `Evolução mensal` tab, and click any month bar (for example, September 2026 or October 2026) to inspect seller revenue and order-item category coverage.
