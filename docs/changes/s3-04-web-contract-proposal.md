---
change_id: s3-04-web-contract-proposal
date: 2026-12-06
status: in-progress
owners: [Benja]
tags: [document-triage, contracts, triage-agent]
related_adrs: []
openspec_change: openspec/changes/s3-04-web-contract-proposal/
---

# Contract proposal and registration on the triage screen

## Objective

Let the sales manager register a supply contract from its PDF: the triage screen shows the registration proposal computed by the backend, the manager corrects it, and nothing is stored until the manager saves it (F20, US-020, `RN-10`, `RN-19`).

## Change made

- **Answer validation.** `triageResultSchema` requires `contractProposal`: an object for a contract and `null` otherwise. Anything else is an answer outside the contract.
- **Proposal.** For a contract, `/triagem` shows "Proposta de cadastro do contrato" with the proposed values, the document text behind each one, the amendments, and the warnings. The proposal's customer replaces the result's customer section.
- **Registration.** A `MANAGER` gets a filled form, a customer choice with the triage feature's own search, and "Salvar contrato", which sends one `POST /api/v1/contracts`. A `SELLER` sees the proposal read-only.
- **Unsaved changes.** A confirmation dialog protects a changed form.
- **Shared code.** `src/shared/lib/calendar-day.ts` formats and parses calendar days; `src/features/contracts` now uses it and its own `lib/format-date.ts` was removed.
- **Application wiring.** `TriageRoute` passes the role and reader, refreshes the contracts list after a save, checks the session after a `401` or `403`, and blocks in-app navigation while there are unsaved changes.

### Decisions as built

D1 to D17 of the design, confirmed by the owner on 2026-12-06 with the proposed resolutions of K1 to K5 and the defaults of Q1 to Q12.

| Decision              | As built                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 placement          | Everything is in `src/features/document-triage`. Also added: `types/customer-decision.ts` (customer schemas moved out of `types/triage.ts` to avoid an import cycle), `lib/registration-failure.ts`, `lib/use-unsaved-guard.ts`.                                                                                                                                                 |
| D2 schemas            | As designed.                                                                                                                                                                                                                                                                                                                                                                     |
| D3 role               | `TriageRoute` passes `canRegisterContracts` (`MANAGER` only); the screen's default is `false`. The seller view is a description list.                                                                                                                                                                                                                                            |
| D4 customer           | The triage feature's own search of `GET /api/v1/customers?q=`. The proposal's match or options and the search results are **two separate radio groups**, so that Tab reaches the results after a customer is chosen (found by the keyboard test of cycle 5; the design was updated). The browser shows every customer the server returns and does not cut the list at 20 itself. |
| D5 dates              | As designed, with the shared `calendar-day` helper; no `Date` is built from a string.                                                                                                                                                                                                                                                                                            |
| D6 amount             | As designed: string parsing to integer cents.                                                                                                                                                                                                                                                                                                                                    |
| D7 checks             | As designed. With no customer chosen, focus goes to the search field even when options exist.                                                                                                                                                                                                                                                                                    |
| D8 deadline           | Never computed in the browser; "Calculada ao salvar." after an edit.                                                                                                                                                                                                                                                                                                             |
| D9 save               | As designed: no automatic retry, one request per Save, the button stays focusable while pending.                                                                                                                                                                                                                                                                                 |
| D10 `400`             | Only the paths of the problem body are read; server text is never shown.                                                                                                                                                                                                                                                                                                         |
| D11 list refresh      | `TriageRoute` invalidates the contracts query after a `201`, valid or not.                                                                                                                                                                                                                                                                                                       |
| D12 unsaved changes   | Dialog for in-app navigation, another file, a dismissed file selection, and sending again; browser confirmation for reload and close. Sign-out and an ended session are never blocked.                                                                                                                                                                                           |
| D13 document texts    | Plain text; amendments in the order received.                                                                                                                                                                                                                                                                                                                                    |
| D14 contract customer | The result's "Cliente" section is not rendered for a contract.                                                                                                                                                                                                                                                                                                                   |
| D15 focus             | As designed.                                                                                                                                                                                                                                                                                                                                                                     |
| D16 visual language   | Existing tokens; 2 px focus outline on the proposal's controls and the dialog buttons.                                                                                                                                                                                                                                                                                           |
| D17 ADR               | No ADR (see "Related artifacts").                                                                                                                                                                                                                                                                                                                                                |

### Decided during implementation, beyond the design

- Only "Salvar contrato" saves: Enter in a field, a checkbox, or a radio does not submit the form.
- A new triage result starts a new form.
- Selecting the menu entry of the current page asks nothing. "Continuar editando" returns focus to where it was.
- Dismissing the file selection with a changed form asks for confirmation, as choosing another file does (now in the specification).
- The file input is cleared when a choice is held, so that the same file can be chosen again.
- The form reports a change within the person's own action, so the confirmation is already in force for their next one. The Consolidation run of the browser suite found that it was not: leaving a few milliseconds after the first change discarded it without asking (task 5.9).
- A failed customer search is announced in a status region.
- Texts not fixed by the specification: the list label "Avisos para conferir" and the amendment items "Assinatura:", "Fim:", "Volume mínimo:".
- Given by the owner (now in the specification): after a successful save the two "Nada foi salvo" notices are replaced by the confirmation; after a `201` with a body outside the contract neither notice is shown, and the message that the contract may have been saved takes their place. A later save of the same result that fails does not bring them back.

## Resulting behavior

- A contract result shows the proposal with dates as `dd/mm/aaaa`, the amount in reais, the document texts, the amendments, and the warnings.
- A seller reads it and is told that only the sales manager can register it.
- A manager corrects any field, chooses the customer, and saves. Invalid fields are marked and focused and nothing is sent.
- On success the screen shows "Contrato cadastrado" with number, customer, and notice deadline, and "Contratos e avisos" is requested again.
- `400`, `404`, `409`, `401`, `403`, server failures, and no connection keep the form filled and show a message chosen from the kind of failure.
- Orders and other documents behave as before.

## Impact

- **API:** consumes `contractProposal` of `POST /api/v1/triage` and the new `POST /api/v1/contracts` of the backend change `s3-04-triage-contract-proposal`, and reuses `GET /api/v1/customers?q=`. The web must be deployed after the backend: an older backend's triage answer is treated as outside the contract, for every document type.
- **Security:** document texts are shown as plain text; server text is never shown; the backend enforces the manager-only rule. No proposal or form value is logged, stored in the browser, or put in the address.
- **Compatibility:** no new dependency or environment variable. A warning code the web does not know makes the contract result fail validation (design D2).
- **Rollback:** restore the previous web build; contracts can then no longer be registered from the web. Registered contracts are ordinary rows.

### Earlier tests changed on purpose

- `__tests__/fixtures.ts` and `e2e/document-triage.spec.ts`: the triage fixtures carry `contractProposal: null`.
- `triage-result-schema.test.ts` and `triage-screen.test.tsx`: the `contract` cases carry a proposal, because a contract without one is now outside the contract.
- `src/features/contracts/__tests__/format-date.test.ts`: removed; its cases moved unchanged to `src/shared/lib/calendar-day.test.ts`.
- `src/app/triage-page.test.tsx`: gained a block for the role wiring.
- `contract-proposal.test.tsx`: its render helper passes `reader` (cycle 3, wiring only).
- `contract-registration.test.tsx`: the case that kept both notices after a `201` outside the contract was replaced, following the owner's decision.
- `scripts/test-datetime-timezones.mjs`: also runs the calendar-day tests.

## Validations executed

Run on 2026-12-06 on the final code, on a Windows checkout:

| Command                                                                             | Result                                                                                    |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `pnpm format:check --end-of-line auto`                                              | passed                                                                                    |
| `pnpm verify` (typecheck, lint, tests, `spec:validate`, skills check)               | passed: 1482 tests in 99 files; 13 specs and changes valid                                |
| `pnpm test:coverage`                                                                | 1482 passed; statements 79.19 %, branches 90.93 %, functions 88.68 %, lines 79.56 %       |
| `pnpm build`                                                                        | passed                                                                                    |
| `pnpm exec vitest run tests/architecture`                                           | 4 of 4                                                                                    |
| `pnpm test:datetime-timezones`                                                      | 88 of 88 in `UTC` and in `America/Maceio`                                                 |
| `pnpm exec vitest run` in `America/Recife`                                          | 1482 of 1482                                                                              |
| `pnpm exec vitest run` in `UTC`                                                     | 23 failed, 1459 passed; the same 23 fail on `develop`                                     |
| `pnpm exec vitest run` in `Asia/Tokyo`                                              | 24 failed, 1458 passed; the same 24 fail on `develop`                                     |
| `pnpm test:e2e`                                                                     | **142 passed, 1 failed**: a user-administration test that also fails on `develop` (below) |
| `e2e/contract-proposal.spec.ts`, unsaved-changes dialog repeated 120 times          | 119 passed; 1 timed out while closing the browser, none failed an assertion               |
| `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive` | valid                                                                                     |

- **The failing browser test** is `e2e/review-fixes.spec.ts`, "Escape does not close the dialog while a registration is pending". It is intermittent: it passed in an earlier full run of the same day. Repeated ten times with its sister test for a new invitation, they failed 13 of 20 runs on this branch and 14 of 20 on a build of `develop` (`30f31f1`). This change does not touch the user screen or the shared dialog.
- **Zone failures:** ERP sync pages and badge, the internal frame, and, in `Asia/Tokyo` only, the weekly revenue page expect `America/Maceio`.
- **Load:** one run of `pnpm verify` and one in `America/Recife` on the final code had test workers fail to start and tests time out on a busy machine; the reruns above passed.

## Related artifacts

- [Proposal](../../openspec/changes/s3-04-web-contract-proposal/proposal.md)
- [Specification](../../openspec/changes/s3-04-web-contract-proposal/specs/document-triage/spec.md)
- [Design](../../openspec/changes/s3-04-web-contract-proposal/design.md)
- [Tasks](../../openspec/changes/s3-04-web-contract-proposal/tasks.md), with the Red, Green, and Refactor output of each cycle
- Backend change: `s3-04-triage-contract-proposal` (repository `backend-pta-squad-lucas`, branch `S3-04-triage-contract-proposal`).
- ADR: Not applicable (design D17). The change adds a form to one feature, promotes one small formatter used by two features to `src/shared`, and refreshes another feature's list through `src/app` with the existing callback pattern: each is local and reversible.

## Usage

1. Run the backend branch with a database, the seed, and the triage provider variables (`ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL`; without both the triage answers `503`).
2. Run the web with `pnpm dev`.
3. Sign in as a sales manager, open "Triagem de documentos", and send a contract PDF.
4. Check and correct the proposal, then select "Salvar contrato".

## Implementation notes

- **Not checked by hand against the real backend** (task 7.2). Every screen and browser test uses a simulated API.
- The six sample contracts are in the backend seed, so saving one of them in a seeded database answers `409`; use a number that is not seeded.
- After no connection, a timeout, or a `500` the contract might have been stored, yet the screen still says that nothing was saved; saving again then answers `409`, whose message points to the contracts list.
- A `401` while editing sends the person to sign in and the corrections are lost.
- Browsers show their own text on reload and close, and may skip the question when the person has not interacted with the page.
- The dismissed file selection is tested by sending a `change` event with no file; the browser's own picker was not driven, and a browser that keeps the earlier file on dismissal sends no event, so nothing changes.
- The browser's PDF viewer can take the keyboard focus while it loads (behavior of the triage screen before this change).
- **Follow-up (design D4):** when a second feature needs a customer picker, promote one picker and remove the triage feature's copy of the search.
- Existing tests unrelated to this change fail when the whole suite runs in `UTC` or `Asia/Tokyo`, and two browser tests of the user dialog are intermittent, on `develop` as well (see "Validations executed").
