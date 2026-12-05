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
- [x] 5.2 Create `docs/changes/s2-07-revenue-dashboard.md` from `docs/templates/change.md`, update `docs/changes/README.md`, and complete code review and PR preparation

## 6. Visual refinement SDD

- [x] 6.1 Specify the approved revenue card, blank desktop positions, and current overdue summary.
- [x] 6.2 Validate the revised specification strictly before production edits.

## 7. Visual refinement Red

- [x] 7.1 Write and run failing Vitest scenarios for comparison wording, overdue totals, empty results, and error retry.
- [x] 7.2 Extend Playwright and axe coverage for card order and desktop/mobile reserved layout and run the focused checks.

## 8. Visual refinement Green

- [x] 8.1 After confirmation, minimally restyle revenue and compose the existing overdue data below sellers with reserved desktop positions.
- [x] 8.2 Run the focused Vitest and Playwright tests and verify they pass.

## 9. Visual refinement Refactor

- [x] 9.1 After confirmation, review structure and reuse while preserving observable behavior and rerun focused tests.

## 10. Visual refinement Consolidation

- [ ] 10.1 Run formatting, verify, coverage, build, E2E, and strict specification validation.
- [x] 10.2 Update the change summary and review the final diff.

### Visual refinement Red evidence

- `node_modules/.bin/openspec.cmd validate s2-07-revenue-dashboard --strict --no-interactive` passed.
- `node_modules/.bin/vitest.cmd run src/app/weekly-revenue.test.tsx -t "weekly dashboard visual refinement"` produced 4 failed tests and 11 skipped tests. The failures assert the missing prototype comparison wording and the missing weekly overdue summary.
- `node_modules/.bin/playwright.cmd test e2e/dashboard.spec.ts --grep "reserves future card positions" --reporter=line` was retried with a temporary output directory and PLAYWRIGHT_BROWSERS_PATH pointing to the installed browser cache. Both viewport cases failed on the absent overdue summary, as expected in Red. The focused run reused a local Vite development server.

### Visual refinement Green evidence

- `node_modules/.bin/vitest.cmd run src/app/weekly-revenue.test.tsx src/features/overdue-customers/__tests__/overdue-customers-page.test.tsx` passed with 24 tests across 2 files. The overdue summary assertion now waits for the asynchronous count response.
- `node_modules/.bin/playwright.cmd test e2e/dashboard.spec.ts --reporter=line` passed all 6 Chromium cases, including desktop/mobile layout, axe accessibility, navigation, week selection, and role denial. The run used the installed browser cache and a temporary output directory against the local Vite server.
- `node_modules/.bin/tsc.cmd --noEmit` and focused ESLint checks passed.
- Prettier checks passed for the touched code files, and strict OpenSpec validation passed for this change.
- Revenue values retain cent precision. Negative comparison text follows the prototype wording, while positive comparisons preserve the existing positive sign and green styling. The overdue summary shows current debt across all portfolios and refreshes every 60 seconds.

### Visual refinement Refactor evidence

- Extracted the overdue summary query and unauthorized-session notification into `src/features/overdue-customers/queries/use-overdue-summary.ts`. The card renders the query state and totals. The hook reuses the existing validated API boundary, query key, and 60-second refresh.
- `node_modules/.bin/vitest.cmd run src/app/weekly-revenue.test.tsx src/features/overdue-customers/__tests__/overdue-customers-page.test.tsx` passed. Output: `Test Files 2 passed (2)` and `Tests 24 passed (24)`.
- `node_modules/.bin/playwright.cmd test e2e/dashboard.spec.ts e2e/overdue-customers.spec.ts --reporter=line` passed. Output: `9 passed (36.2s)`. The run used the installed browser cache and a temporary output directory against the local Vite server. Coverage includes desktop/mobile placement, reserved card space, section navigation, portfolio filtering, expanded receivables, role denial, and axe checks.
- `node_modules/.bin/tsc.cmd --noEmit` and focused ESLint checks passed.
- Prettier checks for the refactored files, `git diff --check`, and strict OpenSpec validation passed.
- Full repository gates and the final change summary remain in Consolidation.

### Final consolidation evidence

- `pnpm verify`: 595 tests passed in 67 files, 10 strict OpenSpec validations passed, and the skill check passed.
- `pnpm build`: production build succeeded with a bundle-size warning.
- `pnpm test:coverage --coverage.reportsDirectory=test-results/s2-07-final-coverage`: 595 tests passed, with 73.95% line coverage.
- `pnpm test:e2e --reporter=line --output test-results/s2-07-final-e2e`: dashboard and overdue-customer scenarios passed. The overall run reported two sign-in timeouts and an invitation-dialog failure. It reached test 111/111 but did not emit a final summary before it was stopped.
- The authenticated dashboard displayed local data in 1.88 s and matched the independent SQL cutoff total of BRL 435,148.64. Browser screenshots are supplied separately for the pull request. Automatic refresh is covered with simulated API responses. Live ERP synchronization remains unverified.

## 11. Review fixes SDD

- [x] 11.1 Specify cent-precision seller revenue with its share, the Monday request for a chosen date, and the limit at the current week.
- [x] 11.2 Validate the revised specification strictly before production edits.

## 12. Review fixes Red

- [x] 12.1 Write the tests before production code in `src/app/weekly-revenue.test.tsx`: seller cents and share, a chosen date requested as its Monday, and no week after the current week. Extend `e2e/dashboard.spec.ts` with the unavailable next-week action.
- [x] 12.2 Run the focused tests and capture the failures.

## 13. Review fixes Green

- [x] 13.1 Implement the minimal changes in the dashboard components and week helpers, and rerun the focused tests.

## 14. Review fixes Refactor

- [x] 14.1 Remove the unused standalone variant of the overdue customers page and its tests, and rerun the focused tests.

## 15. Review fixes Consolidation

- [x] 15.1 Run formatting, verify, coverage, build, the dashboard and overdue E2E scenarios, and strict specification validation, and update the change summary.
