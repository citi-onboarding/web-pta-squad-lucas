## Context

See `proposal.md` for motivation. Today `/triagem` has no entry in `featurePages` (`src/app/routes/role-page.tsx`), so it renders the placeholder. Features receive an `ApiClient` from a route in `src/app/routes` that calls `getApiClient()` (session cookie, `credentials: "include"`) and passes `onUnauthorized`, as in `sync-runs-route.tsx`. The shared client always applies `JSON.stringify` to a body and defaults to `Content-Type: application/json`.

Contract consumed, from the backend `openapi.json` and its change `add-document-triage-agent`:

- `POST api/v1/triage`, `multipart/form-data`, exactly one file in `file`, at most 10 MiB.
- `200`: `{ classification: "order"|"contract"|"other", reason, customer: { outcome: "confirmed"|"needs_choice"|"not_found", match: Customer|null, options: Customer[] (max 10) }, notes: string[], steps: { kind: "read"|"query"|"conclusion", description }[] }`, with `Customer = { id, erpId, name, cnpj }`. All fields are required.
- Failures `400, 401, 403, 413, 422, 502, 503, 504` as Problem Details. The server ends a triage within 60 seconds.

The backend triage was seen on its branch `S2-03-model-adr`; it was not found on its `origin/develop` at the last fetch.

## Goals / Non-Goals

**Goals:** a `document-triage` feature with injected client; a transport that can send a file; failures that are safe and specific to this flow; the document visible beside the result without a new dependency; a customer choice held on screen.

**Non-Goals:** a general upload component, upload progress percentage, cancellation, general Problem Details parsing, recording the chosen customer, a custom PDF viewer, and any change to `role-access.ts`.

## Decisions

### D1. Feature and route

`src/features/document-triage/` with `types/` (Zod), `api/triage-document.ts`, `queries/triage-mutation.ts`, `lib/` (file check, failure message, CNPJ format) and `components/`. `src/app/routes/triage-route.tsx` calls `getApiClient()` and passes `apiClient` and `onUnauthorized` (refetch of the identity query); `role-page.tsx` maps `/triagem` to it. The capability name matches the backend's and the feature folder.

### D2. FormData in the shared transport

In `create-client.ts`, when `body instanceof FormData` it is passed to `fetch` unchanged and no default `Content-Type` is set, so the browser adds the multipart boundary. Every other body behaves as today. Rejected: a second upload client or a direct `fetch` in the feature (loses base URL, credentials, errors, and response validation); a serializer option (more surface for one caller). A caller that sets `Content-Type` by hand keeps it; triage sets none.

### D3. Per-call timeout

Only the triage call passes `timeoutMs: 70_000`, 10 seconds above the server limit so that the server's `504` arrives first. The 10 s default stays. The existing timer stops when the response headers arrive.

### D4. Mutation, not query

An upload is a user action. The mutation uses `gcTime: 0` (the result holds customer data), `networkMode: "always"` (being offline shows a failure instead of pausing), and no retry (each attempt costs a model run). `retry: false` is set explicitly, although it is the library default, so that a later default cannot change it. Like the other options objects, these settings are tested on `triageMutationOptions` itself. Choosing another file resets it.

### D5. Response validation

Zod at the feature boundary: required fields and enums as published, `options` at most 10, and `reason` and each step `description` at least 1 character. Unknown extra fields are ignored, not rejected. In addition, `confirmed` requires a `match`, as the backend specification states; the published schema alone would allow `null`.

### D6. Failure messages

A triage-specific map by `ApiError.status`, as listed in the specification. `getFailureReason` is not reused because its `400` text is about e-mail and password; its two general texts are repeated for the unlisted cases. `ApiError.message` and `body` are never rendered. Rejected: showing the Problem Details `detail`.

### D7. File check

Accept `application/pdf` or a `.pdf` name, and size up to `10 * 1024 * 1024`. An empty `.pdf` is sent, so the server can refuse it with `422` and record it as unread. The `accept` attribute is only a hint. No content sniffing in the browser. The name is compared without regard to letter case. The type is checked before the size, so a file failing both is told that it is not a PDF: reducing its size would not help.

### D8. Rendering

The CNPJ is formatted only when it is exactly 14 digits; any other value is returned unchanged instead of failing, because the published contract only says it is a string and a display detail must not hide the result.

Native file input and the light visual style of the internal frame. Text from the answer is rendered as React text. Step descriptions are shown as received (Portuguese, with technical tool names in query steps).

### D9. ADR

No ADR 0006. Per `docs/adr/README.md`: the transport change is additive, local, and reversible, adds no dependency or provider, and keeps every existing boundary; the privacy handling (D4) follows the pattern already recorded for invitations. The rationale goes in `docs/changes/s2-03-web-document-triage.md`. Revisit if the access question below leads to a web-side access decision.

### D10. Showing the PDF

The browser's own viewer in an `<iframe>` with a `title`, pointed at an object URL created from the selected `File`. The URL is made from `file.slice(0, file.size, "application/pdf")`, not from the file as is: the file check accepts a `.pdf` name with any declared type, and a `blob:` URL runs in the portal's origin, so a file declaring `text/html` would otherwise run script there. The URL is created when an accepted file is chosen and revoked when the file is replaced or the screen unmounts. No `sandbox` attribute: Chromium is understood to block its PDF viewer in a sandboxed frame (not verified here). Rejected: `<object>`/`<embed>` (fallback behavior differs between browsers); `data:` URL (copies up to 10 MiB into a string); a rendering library (see open question 5).

### D11. Detecting that the PDF cannot be shown

`navigator.pdfViewerEnabled === false` selects the fallback message and no frame is rendered. A frame's `load` and `error` events do not tell reliably whether a PDF was drawn. When the property is absent, the frame is rendered. No "open" or "download" link: the person already has the file, and a download would leave another copy on the device.

### D12. Layout

Result and steps first, document second, both in DOM and visual order: two columns when there is room, one column below that. Keyboard users then reach the result and the choice before the viewer's own controls.

### D13. Customer choice

Local screen state holding the chosen option's `id`, cleared together with the mutation. Native radio buttons in a `fieldset` with a `legend` give the keyboard behavior without custom code; a `status` region present before any choice announces it. Selecting with an arrow key chooses at once, which is acceptable because the choice is reversible and sends nothing. Rejected: a button per option (no single-selection semantics); a `select` (name, code, and CNPJ are hard to compare); a separate "confirm" button (suggests the choice is recorded).

## Risks / Trade-offs

- [jsdom cannot render PDFs and has no object URLs] → Tests stub `URL.createObjectURL`, `URL.revokeObjectURL`, and `navigator.pdfViewerEnabled`, and check the blob's type and size, the frame's `src` and `title`, and revocation. They do not prove that anything is drawn.
- [Headless Chromium may report no inline PDF viewer (not verified)] → Playwright sets the property for each of the two states; real rendering is checked by hand in a desktop browser.
- [Mobile browsers may not show PDFs inline, or show only the first page, without reporting it (not verified)] → Fallback when reported; otherwise open question 5.
- [The browser's viewer takes focus and may have accessibility problems of its own] → It comes last in order; axe excludes the frame's content; check by keyboard by hand that focus can leave it.
- [The person may think the choice was recorded] → Fixed notice beside the chosen customer.
- [A future Content Security Policy would need `frame-src blob:`] → None is set in `nginx.conf` today.
- [Backend allows only `ADMIN`] → `SELLER` and `MANAGER` get the `403` message; no end-to-end use until resolved.
- [In jsdom tests, jsdom's `FormData` and `File` do not survive Node's `fetch`: MSW receives a multipart part named `blob` with no content] → Observed on Node 24 in the Red phase of the transport. The wire test runs in the Vitest `node` environment, where name, type, and content arrive. Screen tests (jsdom) assert the `FormData` handed to an injected `fetch`, not what MSW parses; Playwright covers the browser's real request. Not checked on Node 22.
- [Simulated API only] → MSW and Playwright cannot prove cookies, CORS, or the real multipart handling; label such evidence as simulated until checked against a running backend.
- [Leaving the page does not stop the server run] → Accepted; nothing is saved by it.
- [The API rate limit answers `429`, not listed in the contract of this operation] → General server message.
- [`add-internal-frame` requires the placeholder only for pages with no feature] → No spec change; check that no existing test expects the placeholder on `/triagem`.

## Migration Plan

Deploy after the backend triage is published. Rollback is reverting the change; there is no stored data.

## Open Questions

Decided since the first version: the person chooses among the options, on screen only (former question 3), and the PDF is shown beside the result (former question 4). The numbers below were reassigned.

1. **Who may use triage?** The PRD (§4.2, US-018) and the prototype give it to the seller and the sales manager; the backend specification allows only `ADMIN`. Under discussion with the squad lead. This change keeps `SELLER` and `MANAGER` and does not edit `role-access.ts`. If the answer is `ADMIN` only, the role requirement of this change and the `auth` menu must be revised before release.
2. **Seller portfolio.** For the squad lead. If sellers are allowed, may a result, including its options, show customers of other sellers? The PRD says a seller does not see them; the answer is a backend rule.
3. **Recording the choice.** For the squad lead. Must the chosen customer be recorded in the backend? There is no route for it; this change assumes recording belongs to US-019 and US-020.
4. **Real documents.** The backend records that the PDF is sent to the model provider and that this is not yet assessed. Should the screen carry a notice?
5. **PDF library.** Must the document be readable inside the page on phones? The browser's viewer needs no dependency but may be unavailable or partial there. Meeting that requirement would likely need a library such as PDF.js (added bundle weight, a worker, upkeep of a parser for untrusted files). Not chosen.

Questions 1, 4, and 5 may change the specification; they should be answered before the Red phase of the screen. The transport and the feature rules do not depend on them.
