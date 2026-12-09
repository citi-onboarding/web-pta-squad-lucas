## Why

The triage already tells a seller that a PDF is a purchase order and who the customer is (F18). With the backend change `s3-02-triage-order-draft`, the triage result now carries an order proposal: lines linked to the catalog by code, review statuses, grouped repeated products, and alerts. The seller needs a screen to review that proposal and a button that opens it as a draft in the order builder (F19, task S3-02), where the normal credit and send rules apply. The agent proposes and the person confirms (`RN-10`, `RN-19`).

## What Changes

- The triage result of an `order` shows a **draft review**: each written line with its PDF excerpt, the linked product with its unit and ERP price, the converted quantity, the printed price when it differs, and a status in Portuguese ("Ligado ao catálogo", "Escolha o produto", "Sem produto no catálogo", "Produto inativo", "Unidade diferente", "Quantidade não lida").
- The alerts are shown in Portuguese: customer not active, over the available credit, overdue receivables, inactive product, and printed price different from the ERP price. Customer alerts follow the confirmed customer or the customer the seller chooses.
- On a line with several candidates, the seller chooses the product. A candidate with a different unit keeps the line out of the draft, and an inactive candidate cannot be chosen.
- A product written on more than one line is shown once with its sum, and the seller must confirm the sum before opening the draft.
- **"Abrir na montagem"** creates the draft with the existing order endpoints (`POST /api/v1/orders`, then `PUT /api/v1/orders/{id}/items` with the reviewed items) and opens `/pedidos/{id}/editar`. Nothing goes to the ERP: the order is sent only through the builder's normal send. The button shows progress, blocks double clicks, and a retry reuses the same draft id.
- Lines left for review (no product, different unit, unread quantity, unchosen product) are listed with their excerpt and are carried to the order builder for that visit only, so the seller can add them with the existing product search.
- The triage result schema accepts and validates `orderProposal`.

### In Scope

- Changes to the `document-triage` capability: draft review, alerts, product choice, sum confirmation, opening the draft, and the pending lines shown in the builder.
- New endpoint functions in the document-triage feature for the two existing order endpoints, and the app route composition that shows the pending lines above the builder.

### Out of Scope (Non-Goals)

- Any backend change beyond `s3-02-triage-order-draft`, any new endpoint, and sending to the ERP.
- Editing quantities or searching products in the review screen (decision of 2026-12-07: the builder does that).
- Saving the pending lines: they live only in the browser navigation of that visit.
- Changes to the order builder's own behavior, the credit check, or the send.
- Contract proposals (S3-04) and the web redesign (`chore/app-shell-redesign`), which also touch this screen and are reconciled when merged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-triage`: the customer outcome may now be used to open an order draft; new requirements for the draft review, alerts, product choice, sum confirmation, opening the draft in the builder, and pending lines in the builder.

## Impact

- **Business:** The seller goes from PDF to a draft in the builder in a few clicks, seeing what needs attention before anything is created.
- **API contract:** Reads the new `orderProposal` field of `POST /api/v1/triage` (validated with Zod) and calls the existing `POST /api/v1/orders` and `PUT /api/v1/orders/{id}/items`. No new endpoint.
- **Security:** No new permission. The backend keeps every rule (role, portfolio, active customer and products, ERP price). The document stays untrusted text and is rendered as text only.
- **Dependencies:** None new.
- **Coordination:** The redesign branch and S3-04 change the same screen; whichever merges second reconciles.
