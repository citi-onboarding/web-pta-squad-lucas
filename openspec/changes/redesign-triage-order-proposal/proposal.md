## Why

On `/triagem`, the contract proposal (S3-04) was restyled into a summary banner, a document type block, a warnings card, section cards and value cards, while the order draft review (S3-02) kept the plain layout of the first triage redesign: a notice strip, ruled sections with small titles, status dots and a closing customer line. The two panels sit in the same place and read as two products. The owner approved, on 2026-12-10, a prototype that brings the order panel to the contract panel's look; this change specifies its observable differences.

## What Changes

- **Summary (BREAKING for layout):** an order result with a draft proposal opens with a banner headed "Rascunho do pedido" that shows the customer once it is known (confirmed or chosen), "Cliente a escolher" or "Cliente não encontrado" otherwise, "Confira os valores. Nada foi salvo." and, with the customer known, "N de M linhas ligadas ao catálogo".
- **Type (BREAKING for layout):** "Tipo de documento" shows "Pedido" and the reason shortened to two lines with "ver completo", followed by "Esta é uma proposta para você conferir. Nada foi salvo.", as for a contract. The notice strip and "Justificativa" are no longer shown for this result.
- **Alerts:** the alerts and their notices sit in a card titled "Avisos para conferir", right after the type, instead of after the draft items.
- **Customer (BREAKING for layout):** the customer outcome sits in a "Cliente" section; its state is in words, with no marker dot.
- **Lines and items:** "Linhas do documento" and "Itens do rascunho" are section titles; each line shows its state in words at the right, with no marker dot; each draft item is labelled "Item N".
- **Notes (BREAKING for copy):** the notes are listed under "Observações" in a card and the steps under "Passo a passo", folded, as for a contract; "Pontos de atenção" is not shown for this result.
- **Closing line removed (BREAKING for copy):** the closing line "Cliente: … Nada foi salvo." is not shown for an order result with a draft proposal; the banner already says nothing was saved.
- **Open action:** "Abrir na montagem" comes last, after the steps, with the first missing condition above it; while it is unavailable it looks unavailable.

### In scope

The result panel of `/triagem` for a document classified as `order` with an order proposal, for `SELLER` and `MANAGER`, in the light and dark appearance and at phone width.

### Out of scope

- Every rule of the draft review: line states, product and customer choices, sums, alerts, the first missing condition, the opening of the draft, its failures and the session handling stay as specified by `s3-02-web-triage-order-draft`.
- The contract result (`s3-04-web-contract-proposal`), whose presentation must not change.
- An order without an order proposal and a document classified as `other`: they keep the current layout, notice strip, "Justificativa", "Pontos de atenção" and closing customer line.
- The analysis picture, the triage failure, the document viewer and the order builder's "Itens do PDF para incluir".
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-triage`: modifies "Classification result", "Customer outcome" and "Notes and step by step" (last written by `s3-04-web-contract-proposal`), and adds "Order draft summary" and "Order draft layout".

## Impact

- **Business:** a manager or seller checks an order proposal with the same reading order as a contract proposal: who the customer is and how many lines reached the catalog first, then what needs a check, then the lines. No rule changes.
- **Security:** no change. Document text is still shown as plain text; nothing is stored or sent until "Abrir na montagem".
- **API contract:** unchanged.
- **Dependencies:** this change modifies requirements written by `s3-02-web-triage-order-draft` and `s3-04-web-contract-proposal`; it must be archived after both.
- **Code:** `src/features/document-triage/components` (the order branch of the result panel and the draft review pieces; shared proposal pieces extracted from the contract panel without changing its output), `src/features/document-triage/lib/order-review-labels.ts`, and the tests of the order review.
