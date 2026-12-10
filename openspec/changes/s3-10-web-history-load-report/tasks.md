Every phase ends with an explicit stop. Before each stop, explain the next phase in Portuguese and wait for the user's confirmation (AGENTS.md, TDD flow). Record the command and its output for each Red, Green, and Refactor step, for the pull request.

## 1. SDD — Specification

- [x] 1.1 Read AGENTS.md, `openspec/config.yaml`, the change `s3-05-web-agent-run-history`, `src/features/agent-run-log`, `src/app/role-access.ts`, `src/app/routes/role-page.tsx`, the shared components, the prototype's `pCarga`, and the back end change `s3-10-history-load-report` (design D5)
- [x] 1.2 Write `proposal.md`, `design.md`, `specs/historical-load/spec.md`, and this task list, and run `pnpm exec openspec validate --all --strict`
- [ ] 1.3 STOP: the user reviews the specification; the developer commits it; explain cycle 1 Red in Portuguese and wait for confirmation

## 2. Cycle 1 — Contract, labels and report screen

- [ ] 2.1 Red: the developer writes the tests before any production code, with MSW for HTTP only:
  - `src/features/historical-load/__tests__/load-report-schema.test.ts`: valid report, `run: null` with no files, negative count, unknown outcome, `run: null` with files rejected; valid issue with and without `row`
  - `.../load-labels.test.ts`: every code of the spec table, unknown code returned as is
  - `.../get-load-report.test.ts` and `.../load-report-query.test.ts`: relative path, no `Authorization`, one request, no refetch after 60 seconds
  - `.../load-report-screen.test.tsx`: run line in `America/Recife`, three cards in order, four numbers with thousands separator, "N com correção" and "Nenhuma com correção", corrections and problem groups with labels, tags and counts, group opening to "Linha N · key", empty lists, loading, no run, failure and retry, contract failure with no card, `401` and `403`
  - `src/app/historical-load-pages.test.tsx`: `ADMIN` opens `/carga` from the menu without "Em construção"; `MANAGER`, `SELLER`, `FINANCE` see the no-access page with no request; no session goes to sign-in
- [ ] 2.2 Run the new tests and record that each fails on its assertion, not on an import or setup error
- [ ] 2.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 2.4 Green: implement design D1 to D5 and D7, wire `/carga` in `featurePages`, adjust the existing tests per design D8; record that the cycle 1 tests and `pnpm test` pass
- [ ] 2.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 2.6 Refactor without changing behavior; rerun the feature tests, `pnpm typecheck` and lint
- [ ] 2.7 STOP: explain cycle 2 Red in Portuguese and wait for confirmation

## 3. Cycle 2 — Problem detail

- [ ] 3.1 Red: the developer writes `.../load-issue-dialog.test.tsx` and `.../get-load-issue.test.ts`: request only on opening, title, file, "Linha N", tag, every column with "—" for empty, no original row, `404` text, failure and retry, focus returned on closing and on Escape
- [ ] 3.2 Run the new tests and record that each fails on its assertion
- [ ] 3.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 3.4 Green: implement design D6; record that the cycle 2 tests pass
- [ ] 3.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 3.6 Refactor without changing behavior; rerun the feature tests

## 4. Consolidation

- [ ] 4.1 Write `e2e/historical-load.spec.ts`: report, open group, dialog, keyboard path and axe in light and dark themes; `MANAGER` on `/carga`; update `e2e/internal-frame.spec.ts` per design D8
- [ ] 4.2 Run `pnpm format:check`, `pnpm verify`, `pnpm test:coverage`, `pnpm build` and `pnpm test:e2e`; record the results
- [ ] 4.3 With the back end branch and a local database loaded twice, open `/carga` as `ADMIN` and as `MANAGER`; take the screenshot for the pull request and confirm the numbers match the terminal output of the load
- [ ] 4.4 Write `docs/changes/s3-10-web-history-load-report.md` from `docs/templates/change.md` and reevaluate design D9 (ADR)
- [ ] 4.5 STOP: obtain explicit confirmation immediately before archiving the change
