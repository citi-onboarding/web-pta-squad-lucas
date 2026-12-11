## 1. SDD

- [x] 1.1 Specify the prototype chart and cards, month selection, source labels, and coverage states.
- [x] 1.2 Validate the change with strict OpenSpec checks.

## 2. Red

- [x] 2.1 Write failing dashboard tests using MSW for manager and finance access, summary and chart values, a selected month's detail, coverage states, and request failures.
- [x] 2.2 Add the keyboard and narrow-screen chart scenario, and update assertions that expect an inactive monthly tab.
- [x] 2.3 Run the focused component and route tests and record the expected failures before changing the UI.

## 3. Green

- [x] 3.1 Add API validation and queries for the series and selected-month detail.
- [x] 3.2 Enable the tab and render the summary cards, responsive chart, and seller and category breakdowns.
- [x] 3.3 Rerun the Red checks and record the passing results.

## 4. Refactor

- [x] 4.1 Review formatting reuse, query state, keyboard behavior, and responsive layout while keeping the tests green.

## 5. Consolidation

- [x] 5.1 Run applicable format, typecheck, lint, tests, build, and strict OpenSpec checks.
- [x] 5.2 Record the change summary, capture the tab for the pull request, and include the selected month reconciliation evidence.

## Red evidence

- `pnpm exec vitest run --pool=threads --maxWorkers=1 --testTimeout=30000 src/app/monthly-revenue.test.tsx src/app/weekly-revenue.test.tsx src/app/overdue-customers-access.test.tsx` reported `8 failed | 39 passed (47)`. The failures came from the disabled monthly placeholder and its `Em breve` label. The seller access regression passed.
- The focused Playwright test in Chrome at 390 px reached the monthly tab and reported `Expected: enabled` and `Received: disabled`. The local preview teardown separately timed out after the assertion.

## Green evidence

- `pnpm exec vitest run --pool=threads --maxWorkers=1 --testTimeout=30000 src/app/monthly-revenue.test.tsx src/app/weekly-revenue.test.tsx src/app/overdue-customers-access.test.tsx` reported `3 passed` files and `47 passed` tests.
- `pnpm typecheck` and `pnpm build` succeeded. The focused Playwright test passed in Chrome at 390 px using the built app with a local static server and a fixture API. It exercised keyboard selection and verified there was no page overflow.

## Refactor evidence

- The browser verification of `e2e/dashboard.spec.ts` against the built web app reported `13 passed`. Fixture screenshots confirmed the complete current chart fits at 1280 px and that scrolling stays inside the chart at 390 px.
- The broader browser run was stopped after failures in `e2e/agent-run-log-scrollbar.spec.ts`. The dashboard browser suite completed separately.

## Consolidation evidence

- `tsc --noEmit`: exited `0`.
- `eslint .`: exited `0`.
- `prettier --check --end-of-line auto .`: `All matched files use Prettier code style!`.
- `openspec validate --all --strict`: `29 passed, 0 failed (29 items)`.
- `vitest run --pool=threads --maxWorkers=1`: `151 passed (151)` files, `2,339 passed (2,339)` tests.
- `vite build`: succeeded (`533` modules transformed).
- Documented change summary in `docs/changes/s3-11-monthly-revenue.md` (indexed in `docs/changes/README.md`) including the September/October 2026 reconciliation evidence against the cutoff week (`2026-09-28`). Screenshot capture for the PR description is done manually by the author when opening the PR.
