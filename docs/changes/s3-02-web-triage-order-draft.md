---
change_id: s3-02-web-triage-order-draft
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, document-triage, orders, order-draft]
related_adrs: []
openspec_change: openspec/changes/s3-02-web-triage-order-draft/
---

# Order draft review from the document triage

## Objective

Let a seller review the order proposal of a triaged purchase order PDF and open it as a draft in the order builder (F19, task S3-02), where the normal credit and send rules still apply. The agent proposes and the person confirms (`RN-10`, `RN-19`).

## Change made

- `types/triage.ts` validates `orderProposal` (backend design D6) with Zod; a missing field is read as `null`, and every customer the user may pick must have a check in the proposal.
- `lib/order-review.ts` is a pure review model: items from linked lines, chosen candidates, grouping of repeated products with the sum text and its confirmation, lines left out, alerts for the confirmed or chosen customer, and the first condition that blocks opening. `lib/order-review-labels.ts` holds the Portuguese labels.
- The review ("Rascunho do pedido") renders inside the redesigned triage panel with `order-review`, `review-line`, `product-choice`, `draft-items`, `review-alerts`, and `open-draft-button`. Product choices and sum confirmations live in the screen state only, and nothing is requested while choosing.
- `api/order-draft.ts` calls `POST /api/v1/orders` and `PUT /api/v1/orders/{id}/items` through the injected `ApiClient`; `queries/use-open-draft.ts` keeps one draft id per review and customer, guards double clicks, holds "Abrindo…" for at least 500 ms (not with reduced motion), and maps `409`, `400`, and other failures to the texts of the spec (`401` is only reported to the application).
- `TriageScreen` reports the draft through `onDraftOpened(id, pendingLines)`. `src/app/routes/triage-route.tsx` navigates to `/pedidos/{id}/editar` with the pending lines in the location state, and `order-builder-route.tsx` validates that state with the triage schema, keeps it for the visit, clears it from the history entry, and shows "Itens do PDF para incluir" (`pending-lines.tsx`).
- The file choice and "Reanalisar" stay disabled while the draft opens.

## Resulting behavior

- An `order` with a proposal shows each line with its excerpt as text, its status ("Ligado ao catálogo", "Escolha o produto", "Sem produto no catálogo", "Produto inativo", "Unidade diferente", "Quantidade não lida"), and, for linked lines, product, unit, ERP price, and quantity. Contracts, other documents, and orders without proposal show no review.
- Alerts follow the confirmed or chosen customer; with the choice pending the review asks for it and never says "Nenhum alerta.". The over-credit alert is computed by the review from the draft total (linked and chosen items at the ERP price), and a chosen candidate whose ERP price differs from the printed one raises the price alert; line alerts are in line order.
- On a line with candidates the seller chooses by keyboard; inactive candidates are disabled, a candidate with another unit or a line without a read quantity stays out of the draft.
- A product on several lines appears once with "Linhas 3 e 5: 60 + 40 = 100" and a "Confirmo a soma" checkbox, which unchecking or changing a choice clears. With no item, "Nenhum item ligado ao catálogo." is shown.
- "Abrir na montagem" is available only for an active customer with every sum confirmed and at most 50 products (the builder limit); otherwise only the first missing condition is shown. It creates the draft, sends the reviewed items when there are any, and opens the builder. Nothing goes to the ERP.
- A failure keeps the review with one message; a retry reuses the draft id for the same customer and uses a new one for another customer.
- The builder shows the pending lines only when it is reached from the review; they are gone after a reload.

- Merged with S3-04: the result carries `contractProposal` and `orderProposal`.
- Opening failures name the request that failed: `POST` 409 and 404, `PUT` 400
  ("created without the items") and 409 ("no longer editable"); a new analysis
  after the items were refused reuses the same draft.
- The proposal alerts `catalog_incomplete` and `too_many_items` are shown first.
- The review animations move only when motion is allowed.

## Impact

- API: reads the new `orderProposal` field of `POST /api/v1/triage` and uses the existing order endpoints. No new endpoint and no backend change beyond `s3-02-triage-order-draft`.
- Navigation: `/triagem` now navigates to `/pedidos/{id}/editar`, carrying only the pending lines (document text) in the in-memory location state; no query parameter or storage is used.
- Security: no new permission; the backend keeps role, portfolio, active customer and product, and ERP price rules. The document stays untrusted text and is rendered as text.
- Dependencies: none added.
- Compatibility: coexists with the web redesign (#25); the new components follow its tokens. The contract proposal of S3-04 touches the same screen and whichever merges second reconciles.
- Risk: a draft created whose items are then refused (`400`, for example a product deactivated after the triage) stays empty in the builder's list of drafts for that customer; the review says "Não foi possível salvar os itens do rascunho.".

## Validations executed

On the rebase onto `0df6d9d` plus the review fixes (W1 to W5), in CI order, 2026-12-07:

- `pnpm format:check` → "All matched files use Prettier code style!".
- `pnpm verify` → typecheck and lint clean; 118 test files and 1440 tests passed; `openspec validate --all --strict` 22 passed and 0 failed (includes `s3-02-web-triage-order-draft`); `skills:check` ok.
- `pnpm test:coverage` → 118 files and 1440 tests passed; all files 82.30% statements and 92.25% branches; document-triage `lib` 99.17% statements and 91.58% branches, `queries` 96.42% and 92.85%. A first run had one failure in `src/app/user-administration-review.test.tsx` ("reads Gerando…"), outside this change; it passed on the rerun.
- `pnpm build` → built, with the existing chunk-size warning.
- `pnpm test:e2e` (full suite) → 238 passed in 10.7 min, including `e2e/triage-order-draft.spec.ts` (PDF, review, builder, axe, reload clears the pending lines, no send).
- `pnpm exec openspec validate s3-02-web-triage-order-draft --strict --no-interactive` → valid.
- The Red, Green, and Refactor commands of each cycle are in `tasks.md`.

End-to-end evidence with the real backend flow (the table of the 12 orders and the GIFs of PDF, review, and builder) was generated with a simulated model, never with a provider key, and goes in the pull request, not here.

## Related artifacts

- Proposal: `openspec/changes/s3-02-web-triage-order-draft/proposal.md`
- Specification: `openspec/changes/s3-02-web-triage-order-draft/specs/document-triage/spec.md`
- Design: `openspec/changes/s3-02-web-triage-order-draft/design.md`
- Tasks: `openspec/changes/s3-02-web-triage-order-draft/tasks.md`
- Backend change: `s3-02-triage-order-draft` (design D6, shape of `orderProposal`)
- ADR: Not applicable (see Implementation notes)

## Usage

Open `/triagem`, send an order PDF, review the lines, alerts, and choices, confirm the sums, and activate "Abrir na montagem". The builder opens at `/pedidos/{id}/editar` with the lines left out listed above the draft; the order is sent to the ERP only from the builder.

## Implementation notes

- ADR decision: Not applicable. Against `docs/adr/README.md`: no durable system boundary or data contract is created (the web only validates the backend's `orderProposal` and calls existing endpoints); no significant dependency or provider is added; no security, privacy, or compatibility invariant is established; and no recurring disagreement is resolved. D1 (endpoint functions local to the feature, because a feature cannot import another) applies the existing rule of `AGENTS.md`, and D4 (pending lines through the navigation state, cleared after reading) is local and reversible, with the rejected alternatives recorded in the design. The pattern "the triage proposes and the owning module saves" is evaluated in the backend change.
- The review of the triage result is delayed by the redesign's 700 ms settle before it appears; tests wait for the result text.
- Location state survives a reload in browsers, so the builder clears it from the history entry after reading.
