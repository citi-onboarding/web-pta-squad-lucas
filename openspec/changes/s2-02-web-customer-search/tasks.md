Each Red, Green and Refactor step stops for explicit confirmation before the next phase, preceded by an explanation in Portuguese (`AGENTS.md`). The developer commits each Red, Green and Refactor step separately, so that the three stay visible in the history; record the command and its output under each task.

Note: after the plan, the phases were confirmed in advance and the work followed each explanation without waiting, so the STOP of the tasks of the cycles was not done as described here.

## 1. SDD — Specification and Planning

- [x] 1.1 Create `proposal.md`, `specs/customers/spec.md`, `design.md` and `tasks.md`, and run `openspec validate s2-02-web-customer-search --strict`
- [x] 1.2 Approve or change the UI decisions U1 to U12 of `design.md` and update the artifacts (all approved as proposed, with the local copies of the formatters and the message at exactly 20 results)
- [x] 1.3 STOP: explain cycle 1 Red in Portuguese and wait for confirmation

## 2. Cycle 1 — Search

- [x] 2.1 Red: the developer writes `src/app/customers-search.test.tsx` (real routes, MSW) for the requirements of access by role and of the search, so that the tests fail on assertions and not on missing imports; in `internal-frame.test.tsx`, move the placeholder case of `/clientes` to a page still under construction; run and record the failures. Commit, then STOP
  - Red (Node 24, Windows): `pnpm exec vitest run src/app/customers-search.test.tsx src/app/internal-frame.test.tsx` → 27 failed (26 search, 1 internal frame), 13 passed. All 27 fail with `Unable to find role="searchbox"`. The `ADMIN` refusal already passes: it is a guard, not Red evidence. Committed as `ee51420`
- [x] 2.2 Green: the `customers` feature (types, api, query, search page), `customers-route.tsx` and the `featurePages` entry; run the tests. Commit, then STOP
  - Before the code, one test and one scenario were added for a search answer outside the contract; it failed with the same missing search field.
  - Green (Node 24, Windows): the two files → 41 passed; `pnpm test` → 760 passed in 79 files; typecheck, lint, build and strict validation pass; `playwright test internal-frame erp-sync-status auth` → 41 passed. Committed as `e5d1ced`
- [x] 2.3 Refactor with the tests green; `pnpm typecheck` and `pnpm lint`. Commit, then STOP
  - Refactor (Node 24, Windows): the page was split (search field, failure, count, `?q=` hook) and the search limits and Portuguese texts moved to one place each. The two files → 41 passed before and after; `pnpm test` → 760 passed; typecheck, lint (after removing an unused function it reported), build, strict validation and the three e2e specs pass. Committed as `9cc3908`

## 3. Cycle 2 — Customer card

- [x] 3.1 Red: the developer writes `src/app/customer-card.test.tsx` for the card requirements and `e2e/customers.spec.ts` (seller flow, manager flow, finance, keyboard, not found, 390 px with axe), with the API stubbed; run and record the failures. Commit, then STOP
  - Red (Node 24, Windows): `vitest run src/app/customer-card.test.tsx` → 29 failed, 0 passed, in `America/Los_Angeles` (offset 480) and in `Pacific/Kiritimati` (offset -840), set from PowerShell and read inside the test worker; `playwright test customers.spec` → 6 failed. Every failure is a missing card element or the missing sign-in redirect of the card. Committed as `f6e3e3c`
- [x] 3.2 Green: detail page, query, `customer-detail-route.tsx` and the `/clientes/:id` route; run the tests. Commit, then STOP
  - Before the code, one test and one requirement were added for loading the card on every opening (D2); it failed for the missing card. After the code, removing `refetchOnMount` or the pending guard makes it fail.
  - Green (Node 24, Windows): `customer-card.test.tsx` → 30 passed in `America/Los_Angeles` and in `Pacific/Kiritimati`; `pnpm test` → 790 passed in 80 files; `playwright test e2e/customers.spec.ts` → 6 passed; `pnpm test:e2e` → 124 passed; typecheck, lint, build and strict validation pass. Committed as `c22cde4`
- [x] 3.3 Refactor with the tests green; `pnpm typecheck` and `pnpm lint`. Commit, then STOP
  - Before the changes, one characterization test and a documented fallback were added for `customer-not-active` on an `ACTIVE` customer; it passed at once and is not Red evidence.
  - Refactor (Node 24, Windows): `SearchFailure` became `RequestFailure`; the card and tables were split into named pieces; the refused-session handling is shared by both pages. Card tests 30 before and 31 after in both time zones, search 28, `customers.spec.ts` 6, `pnpm test` 791; typecheck, lint, build and strict validation pass. Committed as `b84b8c4`

## 3a. Customer card style, usage bar and visible percentage

- [x] 3a.1 Restyle the card (U13), no behavior change. Committed as `9ddbf35`
- [x] 3a.2 Share of the limit, TDD: Red `credit-usage.test.ts` 9 failed on the stub (`831499f`); Green 9 passed (`cb08739`)
- [x] 3a.3 Usage bar (U14), TDD: Red `customer-credit-usage.test.tsx` 5 failed, 1 guard passed (`28581b7`); Green with the card and search files 65 passed (`757c8dc`); Refactor 65 before and after (`9e25a1d`)
- [x] 3a.4 Keep the credit amounts on one line, style only: 65 passed (`4b4ebc3`)
- [x] 3a.5 Visible percentage (U15), TDD: Red 3 failed, 7 passed, one of them a guard (`059cee7`); Green with the card and search files 69 passed; no Refactor needed
- [x] 3a.6 Commit the visible percentage Green
- [x] 3a.7 `pnpm test` 810 in 82 files, typecheck, lint, Prettier with `--end-of-line auto`, strict validation and `e2e/customers.spec.ts` 6 passed

## 3b. Review fixes (D7, D8)

- [x] 3b.1 Red: 8 failed, 70 passed in the card, search and `sees-sellers` test files (4 roles outside the list, 4 retry in flight); reproduced on 2026-12-05 from the commit. The other new tests passed and are characterization or guards. Committed as `e472114`
- [x] 3b.2 Green: allowlist and kept failure; customers files 101 passed, `pnpm test` 833; typecheck, lint, Prettier and strict validation pass. Committed as `b8fb1bc`
  - Mutation checks: the search test of a second activation still passed without the guard; the card test added for it fails without the guard (3 requests instead of 1); the automatic refetch test fails without `kept.retrying`
  - Four characterization tests were added in this commit; they are not Red evidence
- [x] 3b.3 Refactor: skipped, no clear gain (the two `isTransient` copies differ)
- [x] 3b.4 Record the known limits (finding E) in the change document
- [x] 3b.5 Check the e2e failure `review-fixes.spec.ts:114` (dialog closed by Escape while pending): not caused by this branch, cause not found, not fixed here. Measured by the developer (Windows, Node 24), run alone with `--repeat-each=5` together with the other Escape test: `develop` failed 9 of 10, this branch 10 of 10

## 4. Consolidation

- [ ] 4.1 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm test:e2e`, `pnpm build` and `openspec validate s2-02-web-customer-search --strict`
  - Run (Node 24, Windows), left open: typecheck, lint, `pnpm test` 791, verify, coverage, build and strict validation pass. `format:check` fails by CRLF only. `pnpm test:e2e` 123 passed, 1 failed (intermittent triage keyboard test, outside this change)
  - Run again at `b8fb1bc` (Node 24, Windows), still open: `pnpm test` 833, typecheck, lint, verify, coverage, build, Prettier with `--end-of-line auto` and strict validation pass. `pnpm test:e2e` 123 passed, 1 failed (`review-fixes.spec.ts:114`, not rerun). `pnpm format:check` not run again
- [ ] 4.2 Check by hand against a running backend with a seller, a manager and a finance user, including how fast the search feels, or record that the evidence is simulated only
- [ ] 4.3 Record the GIF of a seller search and a manager search, outside the repository, using fictitious data
- [x] 4.4 Write `docs/changes/s2-02-web-customer-search.md` from the template, with the ADR evaluation (none, D6), and add its row to `docs/changes/README.md`
- [ ] 4.5 Prepare the pull request, with the GIF and the open questions
- [ ] 4.6 Obtain explicit confirmation immediately before archiving

## 5. Correction review fixes

- [x] 5.1 SDD: cancel the request of a superseded text, round the committed percent down below the limit, record D9 (retry rule differs from orders) and update D5 and the proposal after the merges of #20 and #27
- [x] 5.2 Red: in `src/app/customers-search.test.tsx`, assert that the request for the previous text is aborted when the text changes; in `src/features/customers/lib/credit-usage.test.ts`, assert 99% for 99.6% of the limit. Add a characterization test that the card shows the ERP synchronization badge. Run them and record the failures
- [x] 5.3 Green: pass the query `signal` to the API calls and round the committed percent down; rerun the focused tests
- [x] 5.4 Refactor: use `formatCents` from `src/shared` and delete the local copy; rerun the focused tests
- [x] 5.5 Consolidation: run format, verify, coverage, build, the customers end-to-end scenarios and strict validation, and update `docs/changes/s2-02-web-customer-search.md`
