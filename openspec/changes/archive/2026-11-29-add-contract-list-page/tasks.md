## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Developer reviews the artifacts and confirms the first Red
- [x] 1.3 Record the answers to any pending decision and update the spec before the work that depends on them

## 2. Cycle A: contract data and display rules

Each Red, Green and Refactor transition in cycles A to F needs explicit confirmation. A test that already passes is recorded as regression coverage, not as Red.

- [x] 2.1 Red: write tests for the list schema (valid six-contract payload, unknown status code, malformed or impossible date, missing field), the `DD/MM/AAAA` formatting under negative and positive `TZ` values, and the status text for the four codes ("Contract table columns", "Date display", "Status text")
  - Red confirmed by João: `contract-schema`, `format-date`, `status-text` tests under `src/features/contracts/__tests__`; 13 of 14 fail on assertions, the valid-payload test passes against the placeholder (regression coverage).
- [x] 2.2 Green: minimal schema, date formatter and status text
  - Green approved by João. Evidence: contracts feature tests and route test pass (32 of 32).
- [x] 2.3 Refactor review
  - Skipped with João's approval: small files, no new duplication; extracting a row component would be cosmetic only; the copied failure messages are handled by 6.1a.

## 3. Cycle B: request and query

- [x] 3.1 Red: write MSW tests that the injected client requests `api/v1/contracts`, returns the validated list in API order, and rejects a response that does not match the contract ("API order is preserved", "Unexpected response shape")
  - Red confirmed by João: `get-contracts` and `contracts-query` tests; 3 of 3 fail on assertions.
- [x] 3.2 Green: minimal endpoint function and query options with a stable key and `networkMode: "always"`
  - Green approved by João. Evidence: same run.
- [x] 3.3 Refactor review
  - Skipped with João's approval: small files, no new duplication; extracting a row component would be cosmetic only; the copied failure messages are handled by 6.1a.

## 4. Cycle C: contracts page

- [x] 4.1 Red: write Testing Library + MSW tests for the table row content, the badges (both, one, none), the legend with a list and without one, the loading state, the empty state, the server error, the connection failure, the offline browser, an unexpected response shape and the retry that succeeds
  - Red confirmed by João: `contracts-page.test.tsx` (14) and `src/app/contracts-route.test.tsx` (1); all failed on assertions (nothing rendered, no `/contratos` route).
- [x] 4.2 Green: minimal page, table, legend, states and the `/contratos` route in `src/app`
  - Green approved by João. Evidence: same run; scroll wrapper is a focusable named region (axe).
- [x] 4.3 Refactor review
  - Skipped with João's approval: small files, no new duplication; extracting a row component would be cosmetic only; the copied failure messages are handled by 6.1a.
- [x] 4.4 Subtitle test (\"Page explanation\")
  - Written after the code, by João's decision during review: the subtitle already existed and the scenario was added to the spec afterwards.

## 5. Cycle D: end to end and accessibility

- [x] 5.1 Red: write Playwright + axe tests for the page with the API route mocked, at desktop width and 390 px, covering the six seeded contracts, the error state and the empty state
  - Red confirmed by João: `e2e/contracts.spec.ts` (3 tests at desktop and 390 px); 6 of 6 fail because the page does not exist.
- [x] 5.2 Green: adjust layout until the tests pass without horizontal page scroll
  - Green approved by João. Evidence: `playwright test e2e/contracts.spec.ts` 6 of 6; `pnpm verify` passed (90 tests in 25 files).
- [x] 5.3 Refactor review
  - Skipped with João's approval: small files, no new duplication; extracting a row component would be cosmetic only; the copied failure messages are handled by 6.1a.

## 6. Manager-only access

F01 and the ERP sync change are on `develop`. Reuse the F01 harness and role pages; the `/contratos` entry for the manager role already exists there as a placeholder page.

- [x] 6.1 Rebase on `origin/develop` and re-run the full suite
  - Conflict only in `router.tsx`; resolved by taking the develop router (the generic guarded `/contratos` route). The unguarded `ContractsRoute` registration and `src/app/contracts-route.test.tsx` were dropped from the rebased commit because they contradict the F01 role tests; `contracts-route.tsx` stays unused until 6.3. `pnpm verify`: 308 tests in 44 files.
- [x] 6.1a Replace the local failure messages of the `contracts` feature with `src/shared/lib/get-failure-reason.ts` (provided by F01) and delete the local copy; the error state tests must stay green
- [x] 6.1b Reassess the "Server refuses the role" scenario against the F01 handling of 401 and 403 and update the spec before the Red of this group
  - F01 only maps `401` on `me` to anonymous; a `403` on a business request is an `ApiError` like any other, so the scenario now expects the server error alert with the shared reason. A `401` on a business request (identity recheck, ADR 0001) is not covered by this change; see the open question in the hand-off.
- [x] 6.2 Red: write tests for "Manager-only access": the manager sees the menu item and the page with the list; seller, finance and administrator do not see the item and are blocked on the route, with no contracts request answered into the page; a 403 from the API shows no contract data
- [x] 6.2a Red: write the test for the "Session ended while the page is open" scenario (401 on the list triggers the identity check and ends on sign-in); confirm it fails before 6.3
  - Red confirmed: failed with `Unable to find role="heading" and name "Entrar no portal"` (the provisional page was shown).
- [x] 6.3 Green: replace the unguarded route with the F01 guarded route for the manager role
- [x] 6.4 Refactor review
  - Inlined the one-use `unauthorized` variable in `contracts-page.tsx`. Not extracted: the 401 report effect duplicates `use-report-unauthorized` of `user-administration` and the sync runs table, but sharing it means editing other features and is outside this change; worth a follow-up to promote it to `src/shared`.

## 7. Consolidation

- [x] 7.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`
- [x] 7.2 Run `openspec validate add-contract-list-page --strict`
- [x] 7.3 Capture the evidence of the card: screenshot of the list and the test results
  - Test results recorded in `docs/changes/add-contract-list-page.md`. No screenshot file was captured; the Playwright suite with axe covers the rendered list.
- [x] 7.4 Write `docs/changes/add-contract-list-page.md` from `docs/templates/change.md`; record that no ADR is needed
- [x] 7.5 Get explicit confirmation immediately before archiving
