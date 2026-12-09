---
change_id: s3-04-web-contract-proposal
date: 2026-12-07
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
- **Visual restyle (2026-12-07).** The proposal follows the layout of the prototype in `evidencias-s3-04/prototipo-final`, with the final look of design D21: a flat summary with the number, the chosen customer, the notices, and "Alterado N" once something changed; the warnings and four sections as cards with flat headers (navy over the sections in light); each value on a card, tinted when it needs a check, was changed (marked "Alterado"), or has a message; long document texts shortened with "ver completo"; a decorative term timeline; a sticky "Salvar contrato"; a flat confirmation card; one sans font; light and dark appearance; and a staggered entrance that does not move under reduced motion.
- **Application wiring.** `TriageRoute` passes the role and reader, refreshes the contracts list after a save, checks the session after a `401` or `403`, and blocks in-app navigation while there are unsaved changes.

### Decisions as built

D1 to D17 of the design, confirmed by the owner on 2026-12-06 with the proposed resolutions of K1 to K5 and the defaults of Q1 to Q12. D18 to D21 (visual restyle) were added on 2026-12-07 at the owner's request.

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
| D18 visual restyle    | Rules in `lib` (`proposal-marks`, `contract-timeline`, `long-texts`, `proposal-sections`, `field-notes`); the mark floated before the label; the manager's "Cliente" group names itself with its `legend`, which holds only text-level elements; no status in the timeline; layout by container queries.                                                                         |
| D19 tokens            | One additive block at the end of `globals.css`, `proposal-` names, existing tokens reused; animations only through `motion-safe:`; no font.                                                                                                                                                                                                                                      |
| D21 final look        | One sans font, flat surfaces, only "Alterado", dark theme on the theme tokens, flat saved card.                                                                                                                                                                                                                                                                                  |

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

### Visual restyle: decided outside the specification

- New texts: the section titles "Dados do contrato", "Cliente", "Vigência e prazos", "Pagamento e volume", "ver completo" and "ver menos", and the timeline labels "Início", "Aviso", "Fim" (hidden from assistive technology). Every earlier text is unchanged.
- Contract results only are reordered and restyled around the proposal; orders and other documents keep the earlier layout.
- "Esta é uma proposta para você conferir. Nada foi salvo." is kept under the reason of "Tipo de documento"; the notes keep the heading "Observações".
- A blank number reads "Não informado" in the summary; the seller's summary shows the confirmed customer only.
- A warning with no field (amendment order) tints no value.
- Long texts: more than 160 characters, labels included, across the document texts of one value (the amendments list is never shortened).
- "Salvando o contrato…" stays visible above the save button.
- The status under the timeline is read by assistive technology; the drawing and the labels stay hidden.
- The dialog is styled by a rule in the proposal block of `globals.css`, keyed to a mark in its content (`data-proposal-dialog`); the shared dialog component is unchanged.
- No web font is loaded.

### Visual adjustments (2026-12-07, design D21)

- One sans font with `tabular-nums`; no fixed-width digits.
- Summary and section headers flat: navy with white title and picture in light, `#202e46` with an amber picture in dark. The saved card shares the section style; the warnings card keeps a pale strip. Cards have a 14 px radius, raised in light.
- "Alterado" is the only mark; the summary counts it only when above 0.
- Secondary and muted texts use the theme tokens, close to but not equal to the values measured on the dashboard.
- The dot before "Confira os valores. Nada foi salvo." and the dot in the timeline status stay.
- The timeline dates stay on one line at 11 px, after they broke mid-number at 375 px.
- Screenshots: `evidencias-s3-04/ajustes-visuais`.

### Tokens of the proposal

Theme tokens of `globals.css` are used wherever they exist, so the dark appearance remaps them. The `proposal-` tokens in the block at the end of that file cover what the theme lacks (header strip, summary edge, inset and input surfaces, input border, link, text on amber, attention, changed, error, check and success colors, scrim, radii, shadows, easings, timings, and animations), each color with a light and a dark value there.

### Shared files touched

- `src/shared/styles/globals.css`: the proposal block only (tokens, their dark values, animations, the `animation-delay: revert-layer` rule, and the discard dialog rule). `src/shared/components/modal-dialog.tsx` was not touched.

### Merge with develop (teammate redesign, 2026-12-07)

`develop` (`8ea59b8`) brought the redesign of the internal frame, the light and dark appearance ("Aparência"), the triage review workspace, the file picker, the analysis picture, and the contracts page. Ownership followed one rule: the frame, the theme mechanism and its tokens, the triage layout, the picker, the analysis picture, and the contracts list are `develop`'s; the contract proposal area and the result's type block, notes box, and steps are this change's.

- `docs/changes/README.md`: every row of both sides, newest first, this change on top.
- `src/shared/styles/globals.css`: `develop`'s file whole, then this change's proposal block. No token name collides. The block also gives each proposal animation back the delay of its utility (`animation-delay: revert-layer`), because the frame's page entrance (`app-shell.css`) sets `animation-delay` on every nth child of the page and replaced the proposal's sequence.
- `triage-screen.tsx`: `develop`'s file, with this change's wiring added again: the props `canRegisterContracts`, `reader`, `onContractRegistered`, `onUnsavedChange`; the unsaved-changes guard on choosing a file ("Trocar") and on sending again ("Reanalisar"); `registration` and `key={submittedAt}` on the proposal; the discard dialog. One class changed: the review grid is `overflow-clip` instead of `overflow-hidden` (same clipping), so that "Salvar contrato" stays at the bottom of the window on a narrow screen. The analysis picture and the picker are unchanged.
- `triage-file-picker.tsx`: `develop`'s file with `onChoose` answering whether the choice was taken, and the input emptied when it was not.
- `triage-proposal.tsx`: `develop`'s panel ("Proposta de triagem") and its content for orders and other documents; a contract result shows this change's area inside the same panel, with 16 px inside it, as in the prototype at 460 and 540 px: the summary first, "Tipo de documento" under it, then warnings, sections, "Observações", and "Passo a passo". The panel's notice bar, "Justificativa", and closing "Cliente: … Nada foi salvo." line are not shown for a contract, because the notice may stop being true after a save and the customer is the proposal's. That panel scrolls on its own only from 1024 px. `classificationLabels` now comes from `develop`'s `lib/classification-labels.ts`. In `develop`'s part, three motion classes were written in their equivalent `motion-safe:` form (`motion-safe:animate-results-in`, `motion-safe:transition-transform`, `motion-safe:transition-colors` instead of the class plus `motion-reduce:*-none`), so that the motion guard of the proposal still holds for the file.
- `contracts-page.tsx`: `develop`'s file. This change's diff there (`formatDate` replaced by `formatCalendarDay`) is not needed for the list refresh after a save, which lives in `src/app/routes/triage-route.tsx` (query key `["contracts"]`, unchanged). It was kept only as the import swap, because this change removed `lib/format-date.ts` (design D5) and `develop`'s page and its new `lib/contract-notices.ts` still imported it.
- `form-field.tsx`: the checkbox row is as wide as its text (`w-max max-w-full`), so that in the narrower panel it moves under the mark instead of breaking beside it.
- Specification: the MODIFIED "Classification result" and "Customer outcome" now start from `develop`'s text ("Justificativa", the closing customer line) with the contract exception; "Notes and step by step" is MODIFIED with the same exception ("Observações" in a box); the keyboard requirement places the proposal below the document at 375 px, as `develop`'s "Review workspace" does.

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
- `contract-proposal.test.tsx` (restyle): the seller case expects no heading "Cliente" **of level 2** (the triage's own customer part), because "Cliente" is now the title of a proposal section.
- `e2e/contract-proposal.spec.ts` (restyle): `expectAccessible` waits for the entrance animations to end before axe.
- `contract-proposal-presentation.test.tsx` (second round): the sections test expects no number "01"; the timeline test finds `aria-hidden` on the drawing, not on the whole timeline, because the status under it is read; the entrance test expects the order summary 0, sections 3 to 6.
- `e2e/contract-proposal.spec.ts` (second round): the entrance test expects nine delays, 0 to 560 ms, for the summary, the type, the warnings, the four sections, the notes, and the steps.
- Merge with `develop`, because of its new layout (every behavior assertion kept):
  - `src/app/triage-unsaved-changes.test.tsx`: the contracts page heading is now "Contratos e avisos"; with a result on screen the send action reads "Reanalisar"; the empty picker reads "Arraste seu documento até aqui".
  - `contract-proposal.test.tsx`: the read-only and plain-text checks are scoped to the panel "Proposta de triagem", because the workspace around it now has its own text field (the viewer's page number) and links ("Abrir em nova aba"); the plain-text test also checks the whole page for the injected link and for any image or script.
  - `proposal-motion-guard.test.ts`: `pdf-viewer.tsx`, `develop`'s document viewer, is outside the proposal, like `triage-document.tsx`.
  - `e2e/contract-proposal.spec.ts`: `waitForViewer` waits for the portal viewer's canvas instead of the browser's viewer frame; the layout test reads the regions "Documento original" and "Proposta de triagem" with the document first; the dialog is opened with "Reanalisar"; the one-column test sets the window so that the panel is exactly 375, 460, 540, or 700 px wide.
  - New: `contract-proposal-presentation.test.tsx`, "shows no Justificativa, no closing customer line, and the notes under Observações" (written after the merge code; shown to fail with a closing customer line added to the contract panel).

- Visual adjustments (design D21):
  - `contract-proposal-presentation.test.tsx`: the summary and mark tests expect only "Alterado".
  - `proposal-marks.test.ts`: the tests of the removed helpers were deleted.
  - `contract-registration.test.tsx`: the saved card is found by `data-proposal-confirmation`.
  - `e2e/contract-proposal.spec.ts`: the mark test expects the word "Alterado" alone; the focus outline is the theme's; two tests added (one sans font; dark theme with axe).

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

### After the visual restyle

Run on 2026-12-07 on the restyled code:

| Command                                                                             | Result                                                                                                      |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm format:check --end-of-line auto`                                              | passed                                                                                                      |
| `pnpm verify`                                                                       | passed: 1727 tests in 116 files; 14 specs and changes valid                                                 |
| `pnpm test:coverage`                                                                | 1727 passed when run alone; statements 80.63 %, branches 91.96 %, functions 89.64 %, lines 81 % (see below) |
| `pnpm build`                                                                        | passed                                                                                                      |
| `pnpm exec vitest run tests/architecture`                                           | 4 of 4                                                                                                      |
| `pnpm test:datetime-timezones`                                                      | 88 of 88 in `UTC` and in `America/Maceio`                                                                   |
| `pnpm exec vitest run` in `America/Recife`                                          | 1727 of 1727                                                                                                |
| `pnpm exec vitest run` in `UTC`                                                     | 23 failed, 1704 passed; the same 23 fail on `develop`                                                       |
| `pnpm exec vitest run` in `Asia/Tokyo`                                              | 24 failed, 1703 passed; the same 24 fail on `develop`                                                       |
| `pnpm test:e2e`                                                                     | 160 of 160 (the intermittent user-dialog tests passed this time)                                            |
| `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive` | valid                                                                                                       |

- **Coverage in the full sequence:** its first run failed: the fake-timer test "shows an answer that arrives after 60 seconds" of `triage-screen.test.tsx` timed out at 15 s on a busy machine and the 31 later tests of that file failed after it. The same test passed in `verify` and in every zone run, and `pnpm test:coverage` run alone passed.
- **Red evidence of the browser tests** was taken on a copy of the commit before the restyle (`08601b4`), and the reduced-motion checks were shown to fail by removing `motion-safe:` for one run (tasks 8.4).

### After the second visual round

Run on 2026-12-07 on the final code of the second round:

| Command                                                                             | Result                                                                                                 |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `pnpm format:check --end-of-line auto`                                              | passed                                                                                                 |
| `pnpm verify`                                                                       | passed: 1748 tests in 116 files; 14 specs and changes valid                                            |
| `pnpm test:coverage`                                                                | 1748 passed                                                                                            |
| `pnpm build`                                                                        | passed                                                                                                 |
| `pnpm exec vitest run tests/architecture`                                           | 4 of 4                                                                                                 |
| `pnpm test:datetime-timezones`                                                      | 88 of 88 in `UTC` and in `America/Maceio`                                                              |
| `pnpm exec vitest run` in `America/Recife`                                          | 1748 of 1748                                                                                           |
| `pnpm exec vitest run` in `UTC`                                                     | 23 failed, 1725 passed; the same 23 tests as on `develop` (lists compared)                             |
| `pnpm exec vitest run` in `Asia/Tokyo`                                              | 24 failed, 1724 passed; the same 24 tests as on `develop` (lists compared)                             |
| `pnpm test:e2e`, twice                                                              | **166 passed, 1 failed** both times: `review-fixes.spec.ts`, Escape on the pending registration dialog |
| `e2e/contract-proposal.spec.ts`                                                     | 19 of 19 within the runs above                                                                         |
| `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive` | valid                                                                                                  |

- **The failing browser test** is the intermittent user-administration test already recorded above, outside this change. Run alone with its sister test, ten times each, 10 of the 20 runs failed; round one measured 14 of 20 failing on `develop`.

### After the merge with develop

Run on 2026-12-07 on the merged working tree (`develop` at `8ea59b8`), time zones run from PowerShell:

| Command                                                                             | Result                                                                                                                            |
| ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check --end-of-line auto`                                              | passed                                                                                                                            |
| `pnpm verify`                                                                       | passed: 1986 tests in 132 files; 23 specs and changes valid; skills check passed                                                  |
| `pnpm test:coverage`                                                                | 1986 passed; statements 83.52 %, branches 92.91 %, functions 90.05 %, lines 83.92 %                                               |
| `pnpm exec vitest run tests/architecture`                                           | 4 of 4                                                                                                                            |
| `pnpm exec vitest run` in `America/Recife`                                          | 1986 of 1986                                                                                                                      |
| `pnpm exec vitest run` in `UTC`                                                     | 36 failed, 1950 passed; all 36 also fail on a copy of `develop` (lists compared)                                                  |
| `pnpm exec vitest run` in `Asia/Tokyo`                                              | 37 failed, 1949 passed; all 37 also fail on a copy of `develop` (lists compared)                                                  |
| `e2e/contract-proposal.spec.ts`                                                     | 19 of 19                                                                                                                          |
| `pnpm test:e2e` (includes `pnpm build`)                                             | **238 passed, 18 failed**: 17 axe `color-contrast` failures on pages outside this change and the intermittent Escape test (below) |
| `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive` | valid                                                                                                                             |

- **Zone failures:** internal frame, ERP sync badge, message, runs screen and pages, one user-administration review test, and in `Asia/Tokyo` the weekly revenue page. The copy of `develop` fails two more tests (the skills mirror checks), because it is not a git checkout.
- **Browser failures outside this change:** `dashboard.spec.ts` (3), `erp-sync-runs.spec.ts` (2), `erp-sync-status.spec.ts` (3), `internal-frame.spec.ts` (6, `/usuarios` and `/sincronizacao`), `my-orders.spec.ts` (3), all axe `color-contrast`. The same five specs on a build of `develop`: 15 of these fail; the other two ("ERP panel at 390 px in dark mode", "my orders, the unavailable screen") are intermittent there too (4 of 6 repeated runs failed on `develop`, 3 of 6 on this branch).
- **Intermittent Escape test:** `review-fixes.spec.ts`, "Escape does not close the dialog while a new invitation is pending", failed 5 of 5 repeated runs on this branch and 5 of 5 on `develop`; its sister test for a pending registration passed 5 of 5 on both.

### After the visual adjustments

Run on 2026-12-07; the other gates above were not run again.

| Command                                                                             | Result     |
| ----------------------------------------------------------------------------------- | ---------- |
| `pnpm typecheck`, `pnpm lint`                                                       | passed     |
| `pnpm exec vitest run src/features/document-triage src/app/triage`                  | 755 of 755 |
| `pnpm exec playwright test e2e/contract-proposal.spec.ts`                           | 23 of 23   |
| `pnpm exec openspec validate s3-04-web-contract-proposal --strict --no-interactive` | valid      |

### Review fixes (2026-12-09)

- **Merge of `develop`.** It brings S3-01 (#29) and the homologation panel (#33). The conflict in `docs/changes/README.md` kept both rows.
- **The contracts list after a `409` or no answer.** The contracts list is now requested again after a `409` and after a save with no connection or no answer in time, because the contract may already be stored. A new `refreshesList` flag drives a new `onContractsMayHaveChanged` callback; `mayBeSaved`, which hides the nothing-saved notices, stays for a `201` outside the contract only, so a `409` or a connection failure keeps both notices.
- **Customer ids.** The customer `id` of the triage decision and of the customer search is validated with `z.uuid()`. The synthetic triage fixtures (`customer-N`, and two ids in `e2e/document-triage.spec.ts`) became UUIDs, as the backend sends; no assertion changed.
- **Leaving the page.** The `beforeunload` handler also sets `returnValue = ""`.
- **Dark theme coverage.** The accessibility and overflow checks of the manager's form and of the seller's proposal run at 1040 and 375 px in both themes; the separate dark-theme test was folded into that matrix.
- **Evidence.**
  - Red: 9 unit tests failed. The theme matrix passed from the start, because it adds coverage.
  - Green: `src/features/document-triage` plus the triage app tests 771 of 771; `e2e/contract-proposal.spec.ts` plus `e2e/document-triage.spec.ts` 47 of 47.
  - `pnpm verify` on this machine had 58 failures under memory pressure, in seven files. Each file passes on its own: `triage-screen` 57 of 57, `customers-search` 58, `order-drafts` 46, `order-credit-check` 26, `internal-frame` 13, `triage-contract-registration` 7, `contracts-access` 6. CI is the confirmation.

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
