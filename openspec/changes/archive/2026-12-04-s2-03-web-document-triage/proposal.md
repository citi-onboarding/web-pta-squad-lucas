## Why

Purchase orders and contracts arrive as PDF files that a person reads, classifies, and matches to a customer by hand (task S2-03, feature F18). The backend can already propose the document type and the customer, but `/triagem` still shows the "Em construção" placeholder.

## What Changes

- Replace the `/triagem` placeholder with a screen where a person chooses one PDF, sends it, and reads the result beside the document.
- Show the chosen PDF beside the result and the agent's steps (PRD §10.1, row "Triagem de documentos"), from the file the person selected.
- Let the person choose one of the options when the customer outcome is `needs_choice` (US-018). The choice stays on the screen only.
- Check the file before sending: PDF only, at most 10 MiB.
- Show the classification and its reason, the customer outcome (`confirmed`, `needs_choice` with its options, or `not_found`), the notes, and the agent's step by step.
- Show a failure message chosen from the HTTP status, never from server text.
- Let the shared API client send a multipart body, which it cannot do today.

### In Scope

- A `document-triage` feature, its route, and its tests (Vitest, MSW, Playwright and axe).
- The smallest shared transport change needed to send `FormData`.

### Out of Scope

- Recording the chosen customer, or confirming or saving anything: the API has no operation for it. Saving it belongs to F19.
- Order draft (F19), contract registration (F20), forwarding other documents (US-024), and price comparison (US-025).
- A PDF rendering library, drag and drop, camera capture, several files at once, and a triage history.
- Changing the role menu or any backend behavior.

## Capabilities

### New Capabilities

- `document-triage`: Upload one PDF for automatic triage see it beside the proposed classification, customer outcome, notes, steps, and failures, and choose a customer on screen when the proposal asks for it.

### Modified Capabilities

<!-- None -->

## Impact

- **Business:** Sellers and the sales manager get a proposed reading of a document to check against the document itself, and can pick the customer when there are several. Nothing is saved, including that pick; saving it is left for F19 (confirmed by the squad lead and owner of the spec in chat on 2026-12-04). Triage is for `SELLER` and `MANAGER`; `ADMIN` and `FINANCE` are refused (PRD §4.2 and §10.1, confirmed verbally by the squad lead). The backend in its PR #20 already works this way; that work was merged into the backend `develop` on 2026-12-04. The backend also limits a seller to the customers of their own portfolio (backend spec assumptions A1 to A10, which include the roles and this rule, confirmed by the squad lead and owner of the spec in chat on 2026-12-04).
- **Security:** The file is sent with the session cookie. The result holds customer names and CNPJs; it stays in memory only while the screen is open and is never stored or logged. The same holds for the shown document and the chosen customer. The chosen file is only ever displayed as a PDF, never as a web page. The server remains the authority on access.
- **API contract:** Consumes `POST api/v1/triage` (`multipart/form-data`, one file in `file`) as published in the backend `openapi.json`. No contract change is requested by this change; showing the document and choosing a customer make no request. Backend PR #25 changes the error `detail` texts to English; the web screen is not affected, because it maps errors by HTTP status and never shows server text.
- **Compatibility:** The transport change is additive; JSON requests behave as before.
- **Dependencies:** No new package.
