---
change_id: s2-07-revenue-dashboard
date: 2026-12-04
status: in-progress
owners: [Gabriel Stamford]
tags: [dashboard, revenue, erp]
related_adrs: []
openspec_change: openspec/changes/s2-07-revenue-dashboard/
---

# Weekly commercial revenue dashboard

## Objective

Give managers and finance users weekly revenue and a comparison with the previous week in the commercial portal (F13 / S2-07).

## Change made

Added the weekly view to `/painel`, with a date selector, previous-week comparison, seller cards, state breakdown, and current overdue customer summary. The view reuses the existing ERP status and overdue-customer endpoints.

## Resulting behavior

- Managers and finance users open the weekly view by default and can select another Monday–Sunday reporting period. Sellers and administrators are denied access.
- The revenue card shows both weekly totals, date ranges, and comparison bars. The state breakdown and seller cards follow the selected period.
- The open weekly view rechecks revenue, ERP sync status, and overdue totals every 60 seconds while active. Overdue totals reflect current balances across all portfolios.
- The overdue card appears below seller revenue. The desktop layout reserves space for future risk, contract, and finance-order cards.
- Seller cards show revenue with cents, in the same `R$ 1.234,56` format as the totals, and each seller's share of the weekly total.
- A date chosen in the selector requests the Monday of its week. The next-week action is unavailable on the current week, and the selector offers no day after today in `America/Recife`.

## Impact

The web app consumes the companion weekly revenue API. Existing session and ERP-sync behavior applies. There are no database migrations, environment changes, or new dependencies.

## Validations executed

- `pnpm verify` passed with 595 tests in 67 files and 10 strict OpenSpec validations.
- `pnpm build` completed with a Vite chunk-size warning.
- `pnpm test:coverage --coverage.reportsDirectory=test-results/s2-07-final-coverage` passed with 595 tests and 73.95% line coverage.
- The focused Playwright dashboard and overdue suites passed nine tests, including desktop and mobile Axe checks. See the [task checklist](../../openspec/changes/s2-07-revenue-dashboard/tasks.md) for browser regression results and TDD evidence.
- The automatic update test changes the revenue and ERP status API responses and advances the clock by 60 seconds. A fresh synchronization with the live ERP is pending.

- Review fixes: `vitest run src/app/weekly-revenue.test.tsx` failed 3 tests on assertions (seller cents and share, Monday request, current-week limit) and the dashboard Playwright scenario failed at 1280 and 390 px before the change. After the change, 834 tests passed (`vitest run --coverage --maxWorkers=2`, 75.76% statements), the dashboard and overdue Playwright scenarios passed nine tests, and format, typecheck, lint, strict OpenSpec validation of 11 items, `skills:check` and `pnpm build` passed.

- An authenticated Chromium smoke check against the local backend displayed dashboard data in 1.88 s. The cutoff week displayed BRL 435,148.64, matching the independent SQL total.

## Related artifacts

- [Proposal](../../openspec/changes/s2-07-revenue-dashboard/proposal.md)
- [Specification](../../openspec/changes/s2-07-revenue-dashboard/specs/dashboard/spec.md)
- [Design](../../openspec/changes/s2-07-revenue-dashboard/design.md)
- [Tasks](../../openspec/changes/s2-07-revenue-dashboard/tasks.md)
- ADR: Not applicable. This change uses existing routing, query, and session patterns with local, reversible UI composition.

## Usage

Open `/painel` as a manager or finance user. Select the week starting on 28 September 2026 to inspect the ERP cutoff period.

## Implementation notes

Screenshots for the pull request are supplied separately by the author.

The overdue customers page renders only the tab content. Its unused standalone variant was removed, and the greeting test moved to the dashboard.
