## 1. SDD

- [ ] 1.1 Check the contract against the back end `openapi.json` of S3-05 (`GET /api/v1/triage/runs`: fields, enums, nullability, integer types, `401` and `403` as Problem Details)
- [ ] 1.2 Run `pnpm spec:validate` and record that it passes
- [ ] 1.3 STOP: explain the Red phase in Portuguese and wait for confirmation

## 2. Red — the developer writes the failing tests first

- [x] 2.1 Write unit tests for the money rule with every example of the spec and of design D5, including `null`
- [x] 2.2 Write unit tests for the texts: duration, the two token lines and the one-line card form ("3.700 entrada · 450 saída"), the date and time lines, the count note (0, 1, 12, and 50 runs), the document types, and the seven result labels with their tones (`neutral`, `warning`, `danger`)
- [x] 2.3 Write unit tests for the completed count: some completed ("2 de 8"), none ("0 de 3"), all ("3 de 3"), empty ("0 de 0"), and 50 runs ("47 de 50")
- [x] 2.4 Write unit tests for the response schema: a valid response, `null` fields, and each refusal of the spec (unknown result, fractional cost, date without offset, refused name of 65 characters, missing field)
- [x] 2.5 Write unit tests for `getAgentRuns` with MSW: path `api/v1/triage/runs`, no query string, no `Authorization` header
- [x] 2.6 Write unit tests for the query options: key, no retry, no automatic refresh
- [x] 2.7 Write unit tests for the additive shared changes, leaving the existing tests of the three- and four-item layouts untouched: the two-item `MetricGroup` layout (two terms with their descriptions, no icon when none is given, the note not clamped), `MetricGroupSkeleton` with two cells, and the `SectionHeader` aside exposed as a status only when asked
- [x] 2.8 Write render tests for the indicators with MSW: cost, zero, `null`, empty, some, none, and all completed, 50 runs, and the two indicators independent of each other
- [x] 2.9 Write render tests for the history with MSW: the eight column headers in order, the two-line cells (date over time, input over output tokens), the `data-tone` of each result and no dot or icon in the result cell, the tool lists (one name per line, repeats kept, "Nenhuma"), "—" for an unknown document and a `null` cost, plain-text names (markup, address, empty name), the order received, and the card content in the order of the spec with each value next to its column name
- [x] 2.10 Write render tests for the states with MSW: loading (placeholders and "Carregando execuções…" as a status in the header, no value or count), `500` and retry (no indicators, no count, centered failure), `400` without retry, contract failure, `401`, `403` (the existing no-access text, no indicators, no history, no retry), the empty history (texts of the spec, "0 execuções registradas."), focus on the state, and the table semantics
- [x] 2.11 Write app tests: `ADMIN` menu order and destination, the entry absent for `SELLER`, `MANAGER`, and `FINANCE`, their existing no-access page without a request, and no session sent to sign-in without a request
- [x] 2.12 Write the Playwright tests for `/execucoes-do-agente` with a stubbed endpoint, in the light and the dark theme: axe with runs, empty history, and failure at 1280, 1024, and 390 px; no horizontal overflow (`scrollWidth <= clientWidth` for the document, the work area, and the history container) at the same widths, with a 64-character refused name without spaces; the table at 1280 px with the menu expanded and the cards at 1024 and 390 px; the two indicators stacked at 390 px; the contrast of every `[data-tone="warning"]` and `[data-tone="danger"]` label against its background computed at 4.5:1 or more; the "Tentar novamente" button at least 44 px high
- [x] 2.13 Write the Playwright test for a classic scrollbar in its own file, with `test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } })` (Playwright starts headless Chromium with that flag, which makes every scrollbar 0 px wide): at 1280 by 800 px with the menu expanded, add the style `.shell-content { overflow-y: scroll } .shell-content::-webkit-scrollbar { width: 17px }`, assert first that the work area's `offsetWidth - clientWidth` is 17, and then, in the light and the dark theme, that the table role is present, that the eight column headers are visible side by side on one line (the role is also present in the card layout), and that `scrollWidth <= clientWidth` for the document, the work area, and the history container
- [x] 2.14 Run the new tests and record that they fail for the expected reason (2026-12-08: the nine feature test files fail on the missing modules, and their 148 tests also fail one by one against throwaway empty stubs kept outside the repository; the application, shared, and Playwright tests fail on the missing route, menu entry, elements, or props; the guards of the unchanged shared layouts pass)
- [x] 2.15 STOP: explain the Green phase 3A in Portuguese and wait for confirmation

## 3A. Green — behavior without visuals

- [x] 3A.1 Add `src/features/agent-run-log` types, api, and query (design D3, D4)
- [x] 3A.2 Add the `lib` functions: money (D5), duration, date and time lines, token texts, count note, completed count, document type and result labels, and result tones (D13)
- [x] 3A.3 Add the route component, the `ADMIN` menu entry, the feature page, and the menu icon in `src/app` (D2), with a minimal `AgentRunsScreen` that shows only the page title, so that the route has a component (replaced in 3B.2)
- [x] 3A.4 Run the narrowest tests (2.1 to 2.6 and the menu and access tests of 2.11) until green (2026-12-08: 2.1 to 2.6 pass, 95 of 95; `role-access.test.tsx` 48 of 48; `agent-run-log-pages.test.tsx` 5 of 8, the other three needing the screen of 3B. `pnpm test` went from 1332 of 1350 passing to 1437 of 1498, the 61 failures being those three, the 53 screen tests, and 5 of the two-item shared tests. `pnpm lint` passes; `pnpm typecheck` fails only on `two-item-additions.test.tsx`, which uses the props of 3B.1. Playwright: `auth.spec.ts` 20 of 20, and the agent run log files 1 of 29, the `SELLER` check)
- [x] 3A.5 STOP: explain the Green phase 3B in Portuguese and wait for confirmation

## 3B. Green — components, styles, and states

- [x] 3B.1 Add the shared, additive pieces: the two-item `MetricGroup` layout with the optional icon (D8, D12), the `MetricGroupSkeleton` item count, the `SectionHeader` status aside (D14), and the `list` and `circleAlert` line icons (also the optional labels of the two-cell skeleton, print 4, and the `danger` tone of `LineIcon` for the failure tile; the two-item classes live in `metric-group-layout.ts`, shared by the group and its skeleton)
- [x] 3B.2 Replace the minimal screen of 3A.3: add the screen, the indicators, and the history with one DOM, the container query of D11, the geometry of D12, the tones of D13, and the tokens of D16, following the rules of D15
- [x] 3B.3 Add the states of D9: loading, failure through `RequestFailure` without changing it, empty, and the `403` no-access text
- [x] 3B.4 Run the narrowest tests, then `pnpm test` and `pnpm test:e2e`, until green (2026-12-08: `pnpm test` 1498 of 1498, `pnpm typecheck` and `pnpm lint` pass, the agent run log Playwright files 29 of 29 and `auth.spec.ts` 20 of 20. The whole `pnpm test:e2e` run had 259 of 266 passing: the 7 failures are axe contrast findings on faded entrance animations of the dashboard, sync, my orders, and triage screens, and the same files fail the same way on the build of commit 51930e8, before this part, so they are not caused by it. Screenshots compared with the prints are in `C:\PTA-Tech\evidencias-s3-05\web-compare\`, outside the repository)
- [ ] 3B.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation

## 4. Refactor

- [x] 4.1 Improve structure without changing behavior, keeping every test green (2026-12-09: the table split into shell, row, tool list, column list, and layout constants; the two-item layout split into its own helpers and a shared label class; the failure look named; the state of the screen chosen by one function. The markup of 33 states, widths, and themes, and of the sync screen's group, is identical before and after)
- [x] 4.2 Run `pnpm test` and `pnpm typecheck` (2026-12-09: 1498 of 1498 before and after, 0 type errors, lint clean, the agent run log and `auth.spec.ts` Playwright files 49 of 49)

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, strict OpenSpec validation, skills check), `pnpm test:coverage`, `pnpm build`, and `pnpm test:e2e`, and record the results (2026-12-09: `pnpm format:check` fails only on Windows line endings and passes with `--end-of-line auto`; `pnpm verify` 1498 of 1498 tests, 23 of 23 OpenSpec items; coverage 1498 of 1498, 82.2% statements; build passed; `pnpm test:e2e` 256 passed and 10 failed, all 10 in other screens and failing the same way on the commit where the branch started; details in the change document)
- [x] 5.2 Take screenshots of the running screen (1280 px light and dark with runs, 390 px with runs, loading, failure, empty, and both indicator variants with both count notes) and compare them with the prototype prints, listing every difference and whether it is intended (design D12, D14, D16) or a defect
- [x] 5.3 Update the `ADMIN` entries of the `auth` requirement "Role menu and page access" in `s1-04-web-authentication` (or in the main `auth` spec, if it was archived first) to include "Execuções do agente" (2026-12-09: the `ADMIN` entry of `s1-04-web-authentication` now ends with "Execuções do agente")
- [x] 5.4 Write `docs/changes/s3-05-web-agent-run-history.md` from `docs/templates/change.md` and record the ADR evaluation (design D10) (2026-12-09: written; ADR evaluation recorded as Not applicable with its reasons)
- [ ] 5.5 STOP: ask for explicit confirmation immediately before archiving the change
