Every phase ends with an explicit stop. Before each stop, explain the next phase in Portuguese and wait for the user's confirmation (AGENTS.md, TDD flow). The developer writes the tests of each Red phase before any production code, derived from the scenarios of `specs/document-triage/spec.md`; MSW simulates HTTP only, and the component or hook under test is never mocked. Record the command and its output for each Red, Green, and Refactor step, for the pull request. Unit and screen tests run with `pnpm exec vitest run <files>`; the browser flow with `pnpm exec playwright test e2e/contract-proposal.spec.ts`. Prettier runs with `--end-of-line auto`.

## 1. SDD — Specification

- [x] 1.1 Read AGENTS.md, `openspec/config.yaml`, the `document-triage` and `contracts` specs and features, the customer search of `src/features/customers`, the router, `role-access.ts`, the shared date, amount, failure, and dialog helpers, the reference change `s2-09-web-my-orders`, and the backend change `s3-04-triage-contract-proposal` with its `openapi.json` (`contractProposal` of `POST /api/v1/triage`, `POST /api/v1/contracts`, the `Problem` schema, `GET /api/v1/customers`)
- [x] 1.2 Write `proposal.md`, `design.md`, `specs/document-triage/spec.md`, and this task list from `openspec instructions`, and run `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive`
- [ ] 1.3 Put decisions D1 to D17, conflicts K1 to K5, and open questions Q1 to Q12 of `design.md` to the user and record the answers; any change goes into the artifacts first (`openspec-update-change`). No test or production code is written before this review
- [ ] 1.4 STOP: the developer commits the specification; explain cycle 1 Red in Portuguese and wait for confirmation

## 2. Cycle 1 — Data layer and pure rules (specs: contract proposal in the triage answer, form checked before saving, nothing saved before Save — body, registration failures — reading a `400`; design D2, D4, D5, D6, D7, D9, D10, D12)

- [ ] 2.1 Red: the developer writes the tests before any production code:
  - `src/shared/lib/calendar-day.test.ts`: `formatCalendarDay` and `parseTypedCalendarDay` (padding, `1/3/2026`, `30/02/2027` as a nonexistent day, `29/02/2028` and `29/02/2027`, two-digit year, `-` and `.` separators refused, blank), the same results under `TZ=UTC`, `America/Recife`, and `Asia/Tokyo`
  - `src/features/document-triage/__tests__/`: the proposal schema (valid Ipojuca, Surubim, and Palmares answers; each nullable field; a text of 501 characters; 11 amendments; an unknown warning code and field; `contractProposal` missing, null for a contract, present for an order); the `201`, `400` problem-path, and customer search schemas; `registerContract` and the triage's customer search with MSW (method, path, JSON body, `q`); query keys that differ by reader, role, and text; amount parse and format (every spec example, the maximum, `35,000.00`, `35.000,001`); form values from a proposal (nulls as empty fields, confirmed customer chosen); the checks with every message of the spec table and their order; the body built from checked values; warning texts and document-text labels; problem path to field (`customerId` to the customer, unknown paths ignored, unreadable body); the changed-form comparison
  - the fixtures: a proposal for each of the six sample contracts with the backend answer key, and the existing `triageResult` fixture with `contractProposal: null`
- [ ] 2.2 Run the new tests and record that each fails on its assertion or on a missing module of this change, not on a typo or the test setup; record any test that already passes as a guard, not as Red evidence
- [ ] 2.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 2.4 Green: add `src/shared/lib/calendar-day.ts`, the schemas, the two endpoints, the mutation and query options, and the pure rules of design D2, D4 to D7, D9, D10, and D12 with the minimum code; run the cycle 1 tests and the existing `document-triage` and `contracts` tests and record that they pass with the Red tests unchanged; `pnpm typecheck` and `pnpm lint`
- [ ] 2.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 2.6 Refactor without changing behavior: `src/features/contracts` uses `formatCalendarDay` and its `lib/format-date.ts` is removed, with its test cases moved to `calendar-day.test.ts` unchanged (design D5); rerun the cycle 1, `document-triage`, and `contracts` tests, `pnpm test:datetime-timezones`, `pnpm typecheck`, `pnpm lint`, and the architecture lint, and record that they stay green
- [ ] 2.7 STOP: explain cycle 2 Red in Portuguese and wait for confirmation

## 3. Cycle 2 — Proposal shown to everyone and read-only for a seller (specs: contract proposal values, document text behind each value, proposal warnings, customer of a contract, read-only proposal for a seller, modified customer outcome and choosing among customer options; design D3, D13, D14)

- [ ] 3.1 Red: the developer writes the screen tests in `src/features/document-triage/__tests__/contract-proposal.test.tsx` (through `TriageScreen`, MSW for the triage answer) with one test per scenario of those requirements: the Ipojuca values, dates under three browser zones, "Não informado", the Sobral and Ipojuca document texts, the Surubim amendment list and "Nenhum termo aditivo encontrado no documento.", markup and an instruction shown as text with no request, every warning placement and the list at the top, "Nenhum aviso para conferir.", the proposal customer replacing the result customer, `not_found`, the seller's read-only proposal with no field or save and no request, and the order and other results unchanged; the existing tests that send a `contract` classification without a proposal are updated to the new contract (list them for the pull request)
- [ ] 3.2 Run the new tests and record that they fail for the expected reasons; record guards
- [ ] 3.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 3.4 Green: the read-only proposal, the document texts, the amendments, the warnings, and the contract customer, with the role passed by `TriageRoute` (design D3); run cycles 1 and 2 and the existing `document-triage` tests and record that they pass with the Red tests unchanged; `pnpm typecheck` and `pnpm lint`
- [ ] 3.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 3.6 Refactor without changing behavior; rerun cycles 1 and 2, the `document-triage` tests, `pnpm typecheck`, and `pnpm lint`
- [ ] 3.7 STOP: explain cycle 3 Red in Portuguese and wait for confirmation

## 4. Cycle 3 — Manager's form, customer choice, and Save (specs: manager's contract form, choosing the contract customer, nothing saved before Save, form checked before saving, notice deadline in the form, successful registration, registration failures; design D4 to D11, D15)

- [ ] 4.1 Red: the developer writes the screen tests in `src/features/document-triage/__tests__/contract-registration.test.tsx` and `contract-customer-choice.test.tsx`, and the application test `src/app/triage-contract-registration.test.tsx` (through the router as `MANAGER`), one per scenario: the filled Palmares form, every field corrected without a request, the confirmed customer chosen, choosing among options, the search after 300 ms, the short text, Enter in the search without a save, the search failure and retry, changing the chosen customer, no request before Save, the exact body of the save, no second request while pending, every check message with focus on the first invalid field, one-digit date parts, the amount formats, the notice deadline before and after an edit, the `201` confirmation with focus, the contracts list requested again and showing "Avisar até 24/11/2026", the `201` outside the contract, `400` with and without a field, `404`, `409`, `401` and `403` with the session check, no connection without a repeat, and saving again after a failure
- [ ] 4.2 Run the new tests and record that they fail for the expected reasons; record guards
- [ ] 4.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 4.4 Green: the form, the customer choice and search, the Save with its pending state, the confirmation, the failure display and focus, and `onContractRegistered` wired in `TriageRoute` (design D11); run cycles 1 to 3 and the existing `document-triage`, `contracts`, and router tests and record that they pass with the Red tests unchanged; `pnpm typecheck`, `pnpm lint`, and no import between features
- [ ] 4.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 4.6 Refactor without changing behavior; rerun cycles 1 to 3, `pnpm typecheck`, and `pnpm lint`
- [ ] 4.7 STOP: explain cycle 4 Red in Portuguese and wait for confirmation

## 5. Cycle 4 — Unsaved changes (specs: unsaved changes, modified result belongs to the chosen file; design D12)

- [ ] 5.1 Red: the developer writes `src/app/triage-unsaved-changes.test.tsx` (through the router) with one test per scenario: leaving by the menu with changes, continuing and discarding, Escape continuing, another file and sending again with changes, leaving without changes, the `beforeunload` event prevented only with changes, no confirmation after a save, for a seller, or on the session check, and the form not kept after returning (address and browser storage empty)
- [ ] 5.2 Run the new tests and record that they fail for the expected reasons; record guards
- [ ] 5.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 5.4 Green: the navigation blocker, the guarded file choice and resend, the `beforeunload` listener, and the dialog; run cycles 1 to 4, the router and `document-triage` tests, and record that they pass with the Red tests unchanged; `pnpm typecheck` and `pnpm lint`
- [ ] 5.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 5.6 Refactor without changing behavior; rerun cycles 1 to 4, `pnpm typecheck`, and `pnpm lint`
- [ ] 5.7 STOP: explain cycle 5 Red in Portuguese and wait for confirmation

## 6. Cycle 5 — Keyboard, screen sizes, and accessibility check (spec: contract proposal usable by keyboard, screen readers, and small screens; design D15, D16)

- [ ] 6.1 Red: the developer writes `e2e/contract-proposal.spec.ts` with Playwright and axe and a simulated API: the keyboard-only flow from the triage to "Contrato cadastrado" with the customer searched, a reload asking for confirmation with changes, no horizontal page scroll at 375 px and at 1040 px with a long proposal, the proposal beside the document at 1040 px and above it at 375 px, and axe on the manager's form, the seller's proposal, the form with errors, the confirmation, and the dialog
- [ ] 6.2 Run it and record which checks fail for the expected reasons and which already pass as guards
- [ ] 6.3 STOP: explain the Green phase in Portuguese and wait for confirmation
- [ ] 6.4 Green: the smallest layout and markup changes that make the flow pass; rerun the flow and every unit and screen test of the change and record that they pass with the Red tests unchanged
- [ ] 6.5 STOP: explain the Refactor phase in Portuguese and wait for confirmation
- [ ] 6.6 Refactor without changing behavior; rerun the flow, the feature tests, `pnpm typecheck`, and `pnpm lint`
- [ ] 6.7 STOP: explain the Consolidation phase in Portuguese and wait for confirmation

## 7. Consolidation and verification

- [ ] 7.1 Run `pnpm format:check` (with `--end-of-line auto` on Windows), `pnpm verify` (typecheck, lint, tests, `spec:validate`, skills check), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, `pnpm test:datetime-timezones`, and `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive`; record the output
- [ ] 7.2 Check the screen by hand against the backend branch `S3-04-triage-contract-proposal` (manager and seller, a sample contract with a number not seeded, the six samples' proposals, `404`, `409`, the list after a save), without printing any credential or `.env` value; record caveats (simulated model or real provider)
- [ ] 7.3 Confirm that no proposal text, form value, or server text is logged, stored in the browser, or put in the address, that no feature imports another, and that no `VITE_` variable was added
- [ ] 7.4 Complete `docs/changes/s3-04-web-contract-proposal.md` from `docs/templates/change.md` with the real validation output, update `docs/changes/README.md`, list the earlier tests changed on purpose, and record the ADR evaluation (expected `Not applicable`, design D17) and the follow-up of design D4
- [ ] 7.5 Prepare the pull request with DEC1 to DEC7, the answers to K1 to K5 and Q1 to Q12, the follow-up of D4, and the evidence of each cycle
- [ ] 7.6 Ask the user for explicit confirmation immediately before archiving the change
