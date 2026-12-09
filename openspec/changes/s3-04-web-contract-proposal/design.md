## Context

See `proposal.md` for motivation and scope, and `specs/document-triage/spec.md` for the behavior.

Current state that shapes the approach:

- **Triage feature.** `src/features/document-triage` holds `types/triage.ts` (`triageResultSchema`, non-strict objects, a refine that a `confirmed` customer has a match), `api/triage-document.ts` (injected `ApiClient`, 70 s timeout), `queries/triage-mutation.ts` (`retry: false`, `gcTime: 0`, `networkMode: "always"`), `lib/failure-message.ts` (message chosen from the failure kind only), and `components/triage-screen.tsx` and `triage-proposal.tsx`. The screen keeps the file, the refusal flag, and the chosen customer in local state; the result lives in the mutation. `TriageRoute` passes the `ApiClient` and an `onUnauthorized` callback that refetches the identity query; it ignores the `user` that `RolePage` gives every feature page.
- **Contracts feature.** `src/features/contracts` reads `GET /api/v1/contracts` with the query key `["contracts"]` (`contractsQueryOptions`), validates each entry with `contractSchema`, and formats days with `lib/format-date.ts` (splits `YYYY-MM-DD`, no `Date`). The page is `MANAGER` only.
- **Customer search (S2-02).** It exists in this repository, merged in `src/features/customers` (the OpenSpec change `s2-02-web-customer-search` is not archived yet): `api/search-customers.ts` calls `GET /api/v1/customers?q=`, `queries/customer-search-query.ts` keys by reader and text, `lib/search-rules.ts` holds 2 characters minimum, 100 maximum, 20 results, and a 300 ms pause, and `components/search-field.tsx` is a `role="search"` form that navigates to the customer card. A feature must not import another feature (AGENTS.md).
- **Shared code.** `src/shared/lib/datetime.ts` (`parseWallClock` validates real calendar values), `format-cents.ts` (`R$` currency format), `get-failure-reason.ts`, `api/errors.ts` (`ApiError` keeps the parsed problem body), and `components/modal-dialog.tsx` (native `<dialog>`, labelled, Escape handling).
- **Router.** `createBrowserRouter` (a data router, React Router 7), so in-app navigation can be blocked. Every menu page remounts its `RequireIdentity` by key.
- **Design tokens.** `src/shared/styles/globals.css`: `--background`, `--foreground`, brand navy and amber, `muted`, `ink-soft`, `line`, `danger` and `danger-soft`, `radius-card`, Arial font stack.
- **Backend contract** (branch `S3-04-triage-contract-proposal` of the backend, change `s3-04-triage-contract-proposal`, read on 2026-12-06):
  - `POST /api/v1/triage` `200` gains `contractProposal`: `null` unless `classification` is `contract`; otherwise `{ asWritten, proposed, warnings }`. `asWritten` has eleven texts (`number`, `customerName`, `customerCnpj`, `signingDate`, `start`, `end`, `term`, `noticePeriod`, `paymentTerms`, `minMonthlyVolume`, `renewal`; each a string of at most 500 characters or `null`), `statesAutomaticRenewal` (boolean), and `amendments` (at most 10 of `{ signingDate, end, minMonthlyVolume }`). `proposed` has `number`, `customer` (`{ outcome, match, options }`, the triage customer shape), `startDate`, `endDate`, `noticeDeadline` (`YYYY-MM-DD` or `null`), `noticeDays` (integer ≥ 0 or `null`), `autoRenew`, `hasAmendment`, `paymentTerms` (text or `null`), `minVolumeCents` (integer ≥ 0 or `null`). `warnings` is a list of `{ code, field }` with seven codes and eight field values (`number`, `customer`, `startDate`, `endDate`, `noticeDays`, `paymentTerms`, `minVolumeCents`, `null`), in a stable order. Sellers and managers both receive it (backend D12); the customer is decided from the contracting party only (backend D7).
  - `POST /api/v1/contracts` (managers only): strict body `{ number (1–40 after trim), customerId (UUID), startDate, endDate (real days, end ≥ start), noticeDays (0–365), autoRenew, hasAmendment, paymentTerms (1–500 after trim), minVolumeCents (0–2147483647) }`. `201` is a contract list entry (`ContractListItem`: `id`, `number`, `customer { code, name }`, `endDate`, `noticeDays`, `noticeDeadline`, `autoRenew`, `hasAmendment`, `status { kind }`, `daysUntilDeadline`). `400` is Problem Details with `errors: [{ path, message }]` (path joined with dots, for example `endDate`); `401`; `403` (also before body validation); `404` "Customer not found."; `409` "A contract with this number already exists."; the number is compared exactly after trimming. Nothing is stored by the triage itself.
  - `GET /api/v1/customers?q=` returns at most 20 customers of the caller's portfolio with `id`, `erpId`, `name`, `cnpj`, `status`, and more.

## Goals / Non-Goals

**Goals:**

- Keep the whole flow inside `document-triage`, with no import from another feature.
- No write before the manager's Save; one request per Save; no automatic retry of a write.
- No business rule duplicated in the browser beyond input checks that mirror the documented body rules (the notice deadline and the status stay server-computed).
- The form values only in component state, never in the query cache, storage, the address, or logs.

**Non-Goals:**

- Promoting the S2-02 customer search or the contract status texts to `src/shared` in this change.
- A generic form library, input masks, or a date picker.
- Changing what the backend proposes.

## Decisions

### D1: Placement

- **Choice:** new files in `src/features/document-triage`: `types/contract-proposal.ts` (Zod schema of `contractProposal`), `types/contract-registration.ts` (body, `201` response, and `400` problem-path schemas), `types/customer-search.ts`; `api/register-contract.ts` and `api/search-customers.ts`; `queries/register-contract-mutation.ts` and `queries/customer-search-query.ts`; `lib/` pure rules (form values from a proposal, form checks, body building, amount parse and format, warning texts, document-text labels, problem-path to field, changed-form comparison); components for the proposal (read-only), the form, the customer choice, the confirmation, and the unsaved-changes guard. `triageResultSchema` gains `contractProposal`. `src/app/routes/triage-route.tsx` passes the role, the reader, and the list refresh (D11).
- **Rationale:** the proposal arrives in the triage answer and is acted on in the triage screen; the capability is `document-triage` (config: specs follow the feature name).
- **Alternatives rejected:** putting the form in `src/features/contracts` (the triage would have to import it, or the app would have to pass the whole triage result across features); a new `contract-registration` feature (the same cross-feature problem, and two features for one screen).

### D2: Answer schemas

- **Choice:** `contractProposal` is required and nullable in `triageResultSchema`, with a refine that it is non-null exactly when `classification` is `contract`. Texts are `z.string().max(500).nullable()`; `amendments` `.max(10)`; dates `z.iso.date().nullable()` (calendar-checked); integers `z.int().min(0).nullable()`; `code` and `field` are `z.enum` of the published values; the proposal's customer reuses the existing customer decision schema (with its `confirmed` refine). Objects stay non-strict, as the existing schemas. The `201` body has its own schema in the triage feature with the fields the confirmation reads (`number`, `customer.name`, `noticeDeadline`) plus the rest of the list-entry shape, so a wrong `201` is detected.
- **Rationale:** validation at the feature boundary (AGENTS.md). A missing field, a proposal on the wrong classification, or an unknown warning code is contract drift and must be visible, not rendered half-way.
- **Alternatives rejected:** `contractProposal` optional for older backends (the web is deployed after the backend, and a contract result without its proposal would silently lose the feature); a catch-all warning code (hides drift and would show an unspecified text); importing `contractSchema` from the contracts feature (cross-feature import).

### D3: Role and read-only view

- **Choice:** `TriageRoute` receives `user` from `RolePage` and passes `canRegisterContracts = user.role === "MANAGER"` and the reader (`id`, `role`) to the screen. With `canRegisterContracts` false the proposal renders as a description list (`<dl>`) of formatted values and texts; with true it renders the form. The backend still enforces the role (`403`).
- **Rationale:** the screen needs the role for an explicit list (only `MANAGER`), as S2-02 does for seller columns.
- **Alternatives rejected:** disabled inputs for sellers (not focusable, low contrast, announced as "unavailable" rather than as values); hiding the proposal from sellers (it is a reading of their own upload and the backend sends it; open question Q1).

### D4: Customer without a match — the triage feature's own search

- **Choice:** the form's customer is chosen by radio buttons: the proposal's match or options first, then, as a group of their own (so that Tab reaches them after a choice was made), the results of a search field inside the triage feature that calls `GET /api/v1/customers?q=` through its own endpoint and schema (only `id`, `erpId`, `name`, `cnpj`, `status`, non-strict). The rules repeat S2-02's documented values (2 to 100 characters, 300 ms pause or Enter at once, at most 20 results in the order received, status words) and its search texts. The search input sits inside the contract form, so its Enter is intercepted to search at once and never submits the form. Query key `["document-triage", "customer-search", reader.id, reader.role, text]`, `networkMode: "always"`, no automatic retry, "Tentar novamente" refetches. Choosing announces "Cliente escolhido" in a status region. The chosen customer is kept by id with its displayed data, so a new search does not remove it.
- **Rationale:** S2-02 exists but is page-shaped (its search field is a `role="search"` form that navigates to the card) and features cannot import each other. The request is a read of an existing endpoint, so the copy is small: an endpoint function, a five-field schema, and four constants.
- **Follow-up:** when a second feature needs a customer picker, promote one picker to `src/shared` (or a dedicated feature composed by `src/app`) and remove the copy.
- **Alternatives rejected:** importing `src/features/customers` (forbidden); a customer picker passed by `src/app` as a render prop from the customers feature (customers would need a new component outside its scope, and the form's checks and focus would depend on another feature's markup); promoting the S2-02 search to `src/shared` in this change (touches S2-02 code whose change is not archived, and widens this change); free text for the customer (the body needs a `customerId`).

### D5: Dates typed as `dd/mm/aaaa` and sent as `YYYY-MM-DD`

- **Choice:** text inputs with `inputMode="numeric"`, `autoComplete="off"`, and the visible hint "dd/mm/aaaa". A new shared helper `src/shared/lib/calendar-day.ts` holds `formatCalendarDay("2026-12-09") → "09/12/2026"` (string split, as today in contracts) and `parseTypedCalendarDay("9/12/2026")`, which trims, matches `^(\d{1,2})/(\d{1,2})/(\d{4})$`, builds `YYYY-MM-DD` with zero padding, and checks the day with `parseWallClock(\`${iso}T00:00:00\`)`. It returns a result that tells "format" from "nonexistent day", so the form shows the right message. Comparing start and end compares the `YYYY-MM-DD`strings. No`Date`is built from a string anywhere. In the Refactor phase of cycle 1,`src/features/contracts`uses`formatCalendarDay`and its`lib/format-date.ts` is removed, with its test cases moved to the shared helper unchanged.
- **Rationale:** the requirement is `dd/mm/aaaa` on screen; native date inputs show the browser's locale format and differ between browsers. Strings avoid the UTC-midnight shift (AGENTS.md, ADR 0007 of the backend). Two features need the same formatter, so it is promoted rather than copied (AGENTS.md).
- **Alternatives rejected:** `<input type="date">` (locale-dependent display, inconsistent keyboard behavior, and value in another format than the one specified); an input mask (interferes with screen readers and paste); a date-picker dependency; a copy of `formatDate` in the triage feature.

### D6: Minimum monthly volume in cents

- **Choice:** the field shows `minVolumeCents` formatted with `Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })` (`3500000 → "35.000,00"`), with "(R$)" in the label and `inputMode="decimal"`. Parsing is string-only: trim, optional leading "R$" and spaces, then either digits or digits grouped by `.` in threes, optionally `,` and one or two decimals; cents = integer part × 100 + decimals padded to two digits, computed on digit strings (no floating point). Values above 2147483647 cents are refused with their own message. Read-only views use the shared `formatCents`.
- **Rationale:** the API takes integer cents; floats would turn "0,29" into 28 cents. Accepting "35000" and "35.000" covers how people type; refusing "35,000.00" avoids a silent factor-of-100 error.
- **Alternatives rejected:** `<input type="number">` (browser-locale decimal separator, spinner, scroll changes, exponent input); storing reais as a float; masks (as D5).

### D7: Form state and checks

- **Choice:** one `useState` of form values per result, created from the proposal by a pure function, and reset by keying the form on the result. Checks are one pure function returning field errors in form order, mirroring the documented body rules (D5, D6, the table of the spec). On Save with errors, focus goes to the first invalid field (for the customer, the first radio or the search field); each input gets `aria-invalid` and `aria-describedby` pointing at its hint, document texts, warnings, and error. A field's error is removed when it changes.
- **Rationale:** form values are user input, not server state, so local state does not duplicate query results (AGENTS.md). Pure functions are unit-tested without rendering.
- **Alternatives rejected:** a form library (new dependency for one form); native constraint validation popups (browser texts, not the specified pt-BR messages); checking on every keystroke (announces errors while typing).

### D8: Notice deadline shown, never computed

- **Choice:** "Data limite de aviso" shows the proposal's `noticeDeadline` while the form's end date and notice days equal the proposed ones, otherwise "Calculada ao salvar."; the confirmation shows the deadline of the `201`.
- **Rationale:** `RN-11` already exists in two places of the backend, which promoted it to one shared rule; a browser copy would be a third.
- **Alternatives rejected:** computing end − notice in the browser (rule duplication, time-zone risk); hiding the deadline (US-020 shows it before saving).

### D9: Save request

- **Choice:** `registerContract(client, body)` posts JSON to `api/v1/contracts` with the response schema of D2; the body is built by a pure function from checked values (trimmed texts, `YYYY-MM-DD`, integers). Mutation options: `retry: false`, `networkMode: "always"`, `gcTime: 0`. While pending, "Salvar contrato" stays focusable with `aria-disabled="true"` and its activation is ignored, and the inputs are read-only. A `201` outside the contract shows its own message and still triggers the list refresh (D11), because the contract may be stored.
- **Rationale:** a write is never repeated on its own (a lost answer plus a retry would answer `409` and confuse the manager); keeping focus on the button follows the retry rule of S2-02 and S2-09.
- **Alternatives rejected:** `disabled` while pending (drops the focus); optimistic update of the list (status and order are server-computed).

### D10: Reading a `400`

- **Choice:** the `ApiError` body is parsed with a Zod schema `{ errors: [{ path: string }] }` (non-strict, optional `errors`); each `path` whose first segment is a body field maps to a form field (`customerId` → "Cliente"); unknown paths are ignored; when none maps, the general message is shown. `message` and `detail` are never read for display.
- **Rationale:** the backend publishes `errors[].path`; the form can then mark the right field without showing server text (spec, AGENTS.md).
- **Alternatives rejected:** showing `errors[].message` (English server text); always the general message (loses which field, against the task).

### D11: Refreshing the contracts list

- **Choice:** the triage screen accepts `onContractRegistered`. `TriageRoute`, which may import both features, passes a callback that calls `queryClient.invalidateQueries({ queryKey: contractsQueryOptions(apiClient).queryKey })`. The callback runs after a `201`, valid or not (D9). An inactive list is then refetched when "Contratos e avisos" is opened; an active one at once.
- **Rationale:** same composition as `onUnauthorized` (session in `src/app`, ADR 0001); the triage feature does not know the contracts query key, and the list order and status stay the server's.
- **Alternatives rejected:** invalidating a literal `["contracts"]` in the triage feature (hidden coupling to another feature's key); `setQueryData` with the `201` entry (re-implements the list order by deadline and skips the server status); a shared query-key module (premature for one key).

### D12: Unsaved changes

- **Choice:** a pure function compares the current form values and chosen customer with those made from the proposal. While changed and not saved, and only for a manager: React Router's `useBlocker` blocks in-app navigation; the screen asks before applying another file (chosen or dropped) or sending again; a `beforeunload` listener with `preventDefault()` asks on reload or close. The dialog uses the shared `ModalDialog`, focuses "Continuar editando" first, and treats Escape as continuing. Sign-out and the session check are not blocked: the blocker lets navigation to `/entrar` through.
- **Rationale:** the task asks for a decision; a corrected form takes minutes and a new proposal costs a model run, while an unchanged proposal can be produced again by sending.
- **Alternatives rejected:** no protection (silent loss of corrections); asking for every unsaved proposal, even unchanged (nags for nothing; open question Q5); keeping the form in `sessionStorage` (stores document-derived data in the browser, against the existing requirement).

### D13: Document texts and amendments

- **Choice:** each field shows the `asWritten` texts of the spec table as plain text nodes, and the amendments are listed in the order received. The screen does not work out which amendment supplied a value; the `amendment_applied` warning says that it came from the most recent one, and the list shows them all.
- **Rationale:** deciding the most recent amendment is the backend's rule (backend D5); repeating it in the browser could disagree with it.
- **Alternatives rejected:** highlighting "the" amendment of each field (duplicates backend D5).

### D14: Customer section for contracts

- **Choice:** for a contract the result's "Cliente" section is not rendered; the proposal's customer is shown in the proposal (read-only for a seller, a choice for a manager). The existing order and other flows are unchanged.
- **Rationale:** backend D7: the top-level customer can be `needs_choice` (another valid CNPJ in the document) while the contracting party is `confirmed`; two customer sections that disagree would mislead.
- **Alternatives rejected:** showing both (contradictory); showing the result's customer in the form (it may be DistriLux or another party, not the contracting one).

### D15: Focus and announcements

- **Choice:** after a successful save, focus moves to the "Contrato cadastrado" heading (`tabIndex={-1}`); after a check or a field failure (`400` with a field, `404`, `409`), to the first field concerned; other failures are announced in a `role="alert"` region above "Salvar contrato" and focus stays on the button. "Salvando o contrato…" and "Cliente escolhido" use `role="status"`. The proposal section is not focused when the triage result arrives (unchanged triage behavior).
- **Rationale:** WCAG 2.4.3 and 3.3.1; the person's position is kept when nothing on the page needs their attention elsewhere.

### D16: Visual language and layout

- **Choice:** the existing triage page grid (`lg:grid-cols-2`, document beside at 1024 px and above, below on narrow screens: at 1040 px the proposal is beside the document, at 375 px above it). Fields in one column inside the result column, full width, `min-w-0` and `break-words` for long texts. Existing tokens only: inputs with `border-zinc-500 bg-white` (as S2-02), errors in `text-danger` with `bg-danger-soft`, warnings in an amber-bordered box with dark text (`border-brand-amber`, `text-foreground`), document texts in `text-muted` or `text-ink-soft` (AA on white and on the page background), the primary action as the existing "Enviar para triagem" button (`bg-foreground text-background`), secondary actions with a border. Focus outline of 2 px in the foreground color, and in amber on navy surfaces (the confirmation, design D18), where the foreground color would not be seen.
- **Rationale:** the task asks for the existing design; no new color or font.

### D17: No ADR

- **Choice:** none expected; re-evaluated at closure. The change adds a form to one feature, promotes one small formatter used by two features to `src/shared` (the existing rule of AGENTS.md, local and reversible), and wires a cross-feature cache refresh through `src/app` with the existing callback pattern.

### D18: Visual restyle of the proposal from the final prototype (2026-12-07)

- **Choice:** the proposal area follows the final prototype (`evidencias-s3-04/prototipo-final`, read as a visual reference only; no markup, runtime, or font of it is copied): a summary with the number, the customer, and the notices; the warnings; four sections; field cards with their states; a term timeline; a sticky "Salvar contrato"; a confirmation card. D21 gives the final look. Behavior, props, field names, texts, roles, focus handling, and the unsaved-changes guard are unchanged; the new visible texts are only the section titles, "Alterado", and "ver completo"/"ver menos".
- **Pure rules:** the attention of each value, the changed values, the timeline points, and the long-text rule are pure functions in `lib/`, tested without rendering; the notice tone of a registration failure is part of `registrationFailure`.
- **Mark outside the field:** the read-only value keeps `dt` followed by `dd` (the existing tests and assistive technology read them so). "Alterado" sits before the label of a form field, floated to the right of the card's first line, and is never part of a label or a description. The manager's customer group keeps its `fieldset`: its `legend` holds only text-level elements, shown as the section title, and the card follows inside the group.
- **Long texts:** shortened with a two-line clamp in CSS, so that the whole text stays in the page and in the description; one "ver completo" control per value, outside the element the description points to, so that its name is not read as part of the description. The rule is a character count (160), because the panel width changes and a test cannot measure layout.
- **Timeline:** decorative and hidden from assistive technology, because every date in it is a field read just below. It shows no contract status: the prototype's status chip computes the status from today in the browser, which is the server's rule (Goals; the contracts list shows it).
- **Panel width:** the proposal is a size container; type sizes and the timeline adapt to its width (container queries), from 375 px to a 540 px panel.
- **Out of scope:** the prototype's sidebar, header bar, PDF placeholder, prototype controls, and its restyle of the parts every triage result shares (type of document, notes, steps), which stay as they are and keep their place before and after the proposal.
- **Alternatives rejected:** copying the prototype's markup (design-tool runtime, a `div` inside a `legend`, marks inside the `dl` between `dt` and `dd`); measuring overflow to show "ver completo" (untestable in jsdom and unstable while the panel resizes); a status chip on the timeline (rule duplication).

### D19: Tokens, motion, and the shared stylesheet

- **Choice:** every color, shadow, radius, texture, easing, and timing of the proposal is a token in one additive block at the end of `src/shared/styles/globals.css`. Existing tokens are reused when the value is the same (`brand-navy`, `brand-navy-raised`, `brand-amber`, `on-navy-muted`, `muted`, `ink-soft`, `line`, `highlight`, `highlight-line`, `danger`, `danger-soft`, `radius-card`, `foreground`, `background`, Tailwind's `white`); new ones are prefixed `proposal-` so that they cannot collide with tokens of other branches; the prototype's `--radius-card` (10 px) collides with the existing `--radius-card` (14 px) and becomes `--radius-proposal-card`. Animations are Tailwind `--animate-proposal-*` tokens with their keyframes, used only through the `motion-safe:` variant, so that nothing moves under `prefers-reduced-motion: reduce`. No font is added: the portal's `font-sans` and `font-mono` stand for the prototype's Inter and JetBrains Mono. Dark mode is not implemented; the prototype's dark values are recorded in the change document only.
- **Rationale:** AGENTS.md keeps work inside the feature; tokens must be global for Tailwind utilities, so the shared change is one block that only adds names.
- **Alternatives rejected:** a CSS file inside the feature (Tailwind builds utilities only from the stylesheet that imports it); raw values in components; an animation library.

### D20: Second visual round, the prototype copied (2026-12-07)

The first round read the prototype as a reference and did not look like it. The owner asked for the prototype to be copied: `Painel-1280-standalone.html` rendered in its states, `prototipo-css-referencia.css` (its computed CSS), and `refs/*.png` are the acceptance images.

- **Values from the prototype's CSS.** Every size, color, radius, shadow, gradient, and timing comes from `prototipo-css-referencia.css`, mapped to an existing token when the value is the same and to a `proposal-` token otherwise. The prototype's fonts (Inter, JetBrains Mono) are not added: the portal's sans and mono stacks stay, so glyph widths differ slightly.
- **Contract result order.** For a contract with a proposal, `TriageProposal` renders the summary first, then "Tipo de documento" (label, "Contrato", reason clamped with the 160-character rule), the proposal, "Observações" in a box, and "Passo a passo" in a native `details` element (closed), whose `summary` holds the existing level-2 heading. The summary is rendered by the proposal view as before; `TriageProposal` passes the "Tipo de documento" block to it so that it stands right after the summary. Results of other types keep their layout. The notice "Esta é uma proposta para você conferir. Nada foi salvo." keeps its text and rule and moves under the reason.
- **Timeline status.** A pure function gives the status from today's calendar day in the browser (built from the local year, month, and day, no time) and the proposal's end and deadline, with the prototype's rule. It is presentation only, shown only while the timeline shows the proposal's deadline. The 30-day window is the prototype's.
- **One column.** Inside the panel every value takes the section's width at every panel width; container queries are kept only for the summary's type size.
- **No numbers.** The sections lose "01" to "04" and the amber tile. The customer group keeps its `legend`, shown as the title.
- **Dialog.** `ModalDialog` is shared and not changed. Its frame (amber top line, radius, white surface, overlay shadow) and the amber picture before the title come from one rule in the `proposal-` block of `globals.css`, scoped with `dialog:has([data-proposal-dialog])`, using tokens only.
- **Confirmation.** Each of the three values stands in its own box with the label above the value; a space keeps the text "Número do contrato: CF-2025-019" whole for assistive technology and the existing tests.

- **Mark beside labels.** "Alterado" floats at the top right of its card; a label that does not fit beside it moves under it whole (`width: max-content`, `max-width: 100%`, its own formatting context).
- **Status read.** The timeline drawing and labels stay hidden from assistive technology; the status chip under them is read, since nothing else shows it.
- **Kept texts with no place in the prototype.** "Esta é uma proposta para você conferir. Nada foi salvo." stands under the reason; "Salvando o contrato…" stays visible above the save button; the notes keep the heading "Observações".

Rejected: adding the prototype's fonts (the task forbids fonts); changing `ModalDialog` (shared); a status from the contracts feature (modules do not import each other, and the list's rule is the server's).

### D21: Final visual decisions (2026-12-07)

Given by the owner after the merge with `develop`; where they differ from D16 and D18 to D20, these apply.

- **One sans font** in the whole proposal, inputs and timeline dates included; digits use `tabular-nums`. No fixed-width font.
- **Flat surfaces.** The summary is one solid color of the institutional surface with a 1 px border, with no stripes, texture, gradient, glow, or inner highlight. The headers of the sections and of the saved card are flat: portal navy with white title and picture in the light theme, a `#202e46` strip with a bottom border and an amber picture in the dark one. Cards and the summary keep the 14 px radius, with the soft raised shadow in light and the border alone in dark.
- **Warnings.** "Avisos para conferir" is a card of the same shape: a pale header strip (`#eef2f9` light, `#202e46` dark) with a 20 px amber picture, body on the card surface, no amber fill or border.
- **Marks.** Only "Alterado", as a colored word with no dot. The summary shows "Alterado N" only when N is above 0. Values with warnings keep a subtle tint and their warning texts.
- **Dark theme** on `develop`'s theme tokens, which it already remaps. `proposal-` tokens remain only where the theme has no equivalent, each with a light and a dark value; the earlier dark block copied from the prototype's tokens is gone.
- **Saved card** flat, in the same style as the sections, with its check in the header: white in light, amber in dark.
- **Buttons.** "Salvar contrato" stays amber with navy text in both themes; "Continuar editando" uses the theme's action color.

## Decisions given by the user (2026-12-06)

From the task brief:

- **DEC1.** Fields: contract number, customer, start, end, notice days, automatic renewal, payment terms, minimum monthly volume; dates as `dd/mm/aaaa`.
- **DEC2.** Warnings shown: amendment applied with the most recent values, end calculated from months, values missing or not converted; the original text of each value shown.
- **DEC3.** The manager corrects every field; only the manager sees Save; sellers see the proposal read-only.
- **DEC4.** Nothing is saved until the manager clicks Save (`RN-10`, `RN-19`).
- **DEC5.** On success the contracts list is refreshed and shows the contract with the server status.
- **DEC6.** Failures: `400` with the field, `404` unknown customer, `409` duplicate number with the form kept, `401` and `403` session, network.
- **DEC7.** Labels, errors tied to fields, keyboard, focus after save; 1040 px and 375 px; existing tokens.

## Conflicts between the task text and the code

To be confirmed in task 1.3.

- **K1.** The task asks to use the S2-02 customer search "if it exists in this repo". It exists (`src/features/customers`), but a feature must not import another feature. **Proposed resolution:** the triage feature's own minimal search against the same endpoint and rules (D4), with a follow-up to promote one picker.
- **K2.** The current spec says the result's customer outcome "MUST NOT offer to save or confirm a customer" and that choosing "MUST NOT send any request". The contract's customer is saved. **Proposed resolution:** both requirements are scoped to results that are not contracts; the contract's customer has its own requirements (D14).
- **K3.** The current spec checks the page at 390 px; the task asks 375 px and 1040 px. **Proposed resolution:** the new requirement checks the proposal at 375 px and 1040 px; the 390 px requirement stays as it is.
- **K4.** The task lists eight fields; the registration body also requires `hasAmendment`. **Proposed resolution:** shown and editable as "Contrato com termo aditivo", filled from the proposal (Q9).
- **K5.** The task says "amendment applied with the most recent values". The backend marks `amendment_applied` per field but does not say which amendment supplied it. **Proposed resolution:** the warning text says it is the most recent amendment's value and every amendment is listed as written (D13).

## Risks / Trade-offs

- [Animated entrance] Text is briefly transparent while the sections appear, so an automatic contrast check run mid-animation can fail. → The browser tests wait for the animations to end; reduced motion shows everything at once.
- [Floated mark] On a narrow card, a long label may not fit beside "Alterado". → The label moves under it; nothing overflows at 375 px (browser test).

- [Customer search copied from S2-02] Two implementations of the same search rules. → D4 follow-up; the rules are constants with a comment pointing at S2-02.
- [`401` while editing] The session check sends the person to sign-in and the corrections are lost. → Accepted: a session that ended cannot save; the message says to sign in again. Not blocked by the unsaved-changes guard (D12).
- [Lost `201` answer] A timeout after the server stored the contract; saving again answers `409`. → The `409` text points to the contracts list; the list is refreshed after any `201` (D9, D11).
- [Seeded sample contracts] Saving one of the six samples in a seeded database answers `409`. → Demos and the manual check use a number that is not seeded or a database without it.
- [`beforeunload` text] Browsers show their own text and may skip the prompt without a prior user gesture. → The in-app guard covers menu, links, and history; reload and close are best effort.
- [Strict warning enum] A new backend warning code breaks the contract result until the web is updated. → Intended (D2); the backend and web changes ship together.

## Migration Plan

No data migration. Deploy after the backend change `s3-04-triage-contract-proposal`: an older backend answers the triage without `contractProposal`, which this web treats as outside the contract. Rollback restores the previous build; the triage then ignores the proposal and no contract can be registered from the web.

## Test plan

- **Unit:** the proposal schema (each nullable field, limits, enums, the classification refine, `contractProposal` missing); the `201` and `400` schemas; `registerContract` and the customer search endpoint with MSW (path, method, JSON body, query text); query keys per reader and text; `formatCalendarDay` and `parseTypedCalendarDay` (padding, one-digit parts, `30/02`, `29/02` in leap and common years, two-digit year, other separators) under several `TZ` values (`pnpm test:datetime-timezones`); amount parse and format (every spec example, maximum, floats refused); form values from a proposal; checks and their order; body building; warning texts and document-text labels; problem path to field; changed-form comparison.
- **Screens (Vitest, Testing Library, MSW):** one test per spec scenario through `TriageScreen`, and through the router (`src/app`) for role wiring, the contracts list refresh, the navigation guard, and the session check.
- **Playwright and axe:** keyboard-only flow to "Contrato cadastrado", 375 px and 1040 px without horizontal scroll, axe on the manager's form, the seller's proposal, the form with errors, the confirmation, and the dialog.

## Open Questions

Each has a proposed default that the spec already follows; the owner confirms or changes it in task 1.3, and any change goes into the artifacts first.

- **Q1. Does a seller see the contract proposal?** Default: yes, read-only, with "Somente o gerente comercial pode cadastrar este contrato." (backend D12 sends it to sellers). Alternative: hide it from sellers and show only the classification.
- **Q2. Which customers can the manager choose in the search?** Default: any customer the search returns, with its status shown ("Ativo", "Bloqueado", "Inativo", "Prospecto"); the backend registers a contract for any existing customer (backend Q9). Alternative: only active customers.
- **Q3. Which typed date forms are accepted?** Default: `d/m/aaaa` or `dd/mm/aaaa` with `/` only; the typed text is not reformatted. Alternative: also `-` and `.`, or only exactly two digits.
- **Q4. Which typed amounts are accepted?** Default: "35000", "35.000", "35.000,5", "35.000,00", optionally with "R$"; "35,000.00" and more than two decimals refused. Alternative: exactly two decimals required.
- **Q5. When is the unsaved-changes confirmation asked?** Default: only after the manager changed a value or the customer (D12). Alternative: for every unsaved contract proposal, changed or not.
- **Q6. Does the confirmation show the contract status?** Default: no; it shows number, customer, and notice deadline, and links to the list, which shows the status. Alternative: also the status text, which would copy the four texts of the contracts feature or promote them to `src/shared`.
- **Q7. Do warnings stay after the manager corrects the field?** Default: yes; they describe the reading of the document. Alternative: hide a field's warning once its value changes.
- **Q8. How is the notice deadline shown after an edit?** Default: "Calculada ao salvar." (D8). Alternative: compute it in the browser.
- **Q9. Is "Contrato com termo aditivo" editable?** Default: yes, a checkbox filled from the proposal. Alternative: read-only from the proposal.
- **Q10. Does a `403` on save also check the session?** Default: yes, as `401` (the role may have changed), as in S2-09. Alternative: only the message.
- **Q11. Where does the manager go after saving?** Default: stays on the triage page with the confirmation and the link "Ver em Contratos e avisos". Alternative: navigate to `/contratos` at once.
- **Q12. Which payment-terms text fills the form?** Default: the proposal's `paymentTerms`, the clause as written ("boleto bancário em 28 dias, contados da emissão da nota fiscal"); the manager may shorten it (backend Q2). Alternative: empty field for the manager to type.

## Review fixes (2026-12-09)

- **The contracts list after a `409` or no answer.** A save that timed out may have been stored, and a `409` says that a contract with that number exists. Both now request the list again the next time it is shown, like a `201` outside the contract, so "Confira a lista de contratos" points to a list that holds the contract.
- **Customer ids.** The customer `id` of the triage decision and of the customer search is validated as a UUID at the feature boundary, because it becomes the `customerId` of the registration.
- **Leaving the page.** The `beforeunload` handler also sets `returnValue`, which some browsers and WebViews still require to ask before a reload or a close.
- **Dark theme coverage.** The accessibility and overflow checks of the manager's form (with errors, the dialog and the confirmation) and of the seller's proposal run at 1040 and 375 px in both themes.
