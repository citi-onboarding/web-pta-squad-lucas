## Why

A sales manager who receives a supply contract in PDF still has to find the number, the dates, the notice period, the payment terms, and the minimum volume in the document and type them in, and contracts have expired without anyone noticing (F20, task S3-04, US-020). The backend change `s3-04-triage-contract-proposal` now returns, for a document classified as a contract, a registration proposal computed by code (`contractProposal`) and accepts the manager's explicit save (`POST /api/v1/contracts`). The triage screen must show that proposal, let the manager correct it, and save it only when the manager asks (`RN-10`, `RN-19`).

## What Changes

- When the triage result classifies the document as a contract, the triage screen shows the **contract proposal**: contract number, customer, start, end, notice days, automatic renewal, amendment flag, payment terms, and minimum monthly volume, with dates as `dd/mm/aaaa` and the amount in reais.
- Beside each value, the screen shows the text of the document it came from, exactly as read, and lists the amendments found in the file. The warnings of the proposal (value missing or not converted, end date computed from a term, start taken from the signing date, amendment applied, uncertain amendment order, end before start) are shown next to the field they concern.
- For a contract, the customer shown is the proposal's customer (the contracting party), which replaces the result's customer section.
- A `MANAGER` gets a form already filled with the proposal and can correct every field, including choosing the customer among the proposal's options or through a customer search when the proposal has no match. A `SELLER` sees the same proposal read-only, with no form and no Save.
- Nothing is stored until the manager selects **Salvar contrato**, which sends one `POST /api/v1/contracts`. On success the screen confirms the registration, moves focus to the confirmation, and the contracts list shows the new contract, with the status computed by the server, the next time it is opened.
- Every registration failure keeps the form filled: `400` (the field the server refused, when it says which), `404` (unknown customer), `409` (number already registered), `401` and `403` (session checked again), other server failures, and no connection.
- A manager who changed the proposal and has not saved is asked before leaving the page, choosing another file, or sending the document again.
- The form is usable by keyboard and screen reader and fits 375 px and 1040 px without horizontal page scroll, with the existing design tokens.

No backend change. No change for `FINANCE` or `ADMIN`, who cannot open `/triagem`.

### In scope

- The contract proposal, the manager's form, the customer choice and search inside it, the registration request and every outcome, the unsaved-changes confirmation, and the refresh of the contracts list after a save.
- Zod validation of `contractProposal` in the triage answer, of the registration response, and of the problem body of a `400`.
- Unit and screen tests with Vitest, Testing Library, and MSW, and a Playwright and axe flow.

### Out of scope (non-goals)

- Any backend change, including a duplicate-number check before saving (backend open question Q7) and storing the PDF or the amendment history (backend Q1, Q3).
- Editing or deleting a saved contract, or a contract detail page.
- Changing the contracts page, its columns, its status texts, or its access rule.
- Changing the triage of orders and other documents, the file check, the upload, or the triage failure messages.
- Computing the notice deadline in the browser (design D8).
- Importing code from `src/features/customers` or `src/features/contracts` into `src/features/document-triage` (AGENTS.md); the customer search is the triage feature's own (design D4).
- A new font, color, or design-system change.

## Capabilities

### New Capabilities

None. The proposal, the form, and the registration happen on the triage screen, so they belong to the existing `document-triage` capability, matching `src/features/document-triage`.

### Modified Capabilities

- `document-triage`: adds the contract proposal, the manager's registration form and its outcomes, the customer choice for the contract, the unsaved-changes confirmation, and the layout and accessibility of the proposal; scopes "Customer outcome" and "Choosing among customer options" to results that are not contracts; adds the unsaved-changes rule to "Result belongs to the chosen file".

## Impact

- **Business:** a manager uploads a contract and gets the registration already filled, sees where each value came from and what to check, corrects it, and saves it in one step; the contract then appears in "Contratos e avisos" with its notice deadline and status. A wrong reading costs nothing because nothing is stored before Save (`RN-10`). A seller can read the proposal but cannot register it.
- **API contract:** consumes the `contractProposal` field of `POST /api/v1/triage` and the new `POST /api/v1/contracts` (`201` as a contract list entry; `400` Problem Details with `errors[].path`; `401`; `403`; `404`; `409`), as published in the backend `openapi.json` of branch `S3-04-triage-contract-proposal`. `GET /api/v1/customers?q=` is reused unchanged for the customer search. The web is deployed after the backend: a triage answer without `contractProposal` is treated as outside the contract.
- **Security:** the backend enforces the manager-only rule; the web only hides the Save from other roles. Every text of the proposal comes from an untrusted document and is shown as plain text, never as markup or links. Server text is never displayed, including the messages of a `400`. A `401` or `403` makes the application check the session again. The form values are not written to logs, browser storage, or the address.
- **Code:** `src/features/document-triage` (schemas, endpoints, mutation and query options, pure rules, components), one shared calendar-day helper in `src/shared/lib` used by the triage and the contracts features (design D5), `src/app/routes/triage-route.tsx` (role, reader, and list refresh wiring), MSW handlers and fixtures, a Playwright spec. No new dependency.
- **Documentation:** this change and, at closing, `docs/changes/s3-04-web-contract-proposal.md`. No ADR expected (design D17).
