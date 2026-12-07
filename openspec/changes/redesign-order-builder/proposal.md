## Why

The order builder (drafts, items, credit and ERP submission) was delivered by the other squad in a plain look, with the send action appearing and disappearing and the result shown as small chips. In the web redesign approved by João on 2026-12-06 it became a two-column workspace with product suggestions while typing, an items table, an order summary with a projected credit bar, a send action that always says why it is unavailable, and a submission screen with a picture of the order reaching the ERP. This change specifies those differences.

## What Changes

- **Drafts:** "Ficha do cliente", the customer's name and code beside "Rascunhos do cliente" (read by the application from the customer card), "Novo pedido", a "Pedidos em montagem" table with short ID, total and last update (**BREAKING** for copy and link names).
- **Products:** suggestions 200 ms after typing stops, from 2 characters; Enter or "Buscar" at once; earlier suggestions kept while the next load.
- **Items:** a table with price, quantity, subtotal and a remove action; "N de 50 itens".
- **Summary:** total, limit, current available credit, projected commitment bar, remaining credit after the order, the server's decision in words, animated amounts with the size of the last change.
- **Send action (BREAKING):** always shown, marked unavailable with its reason instead of disappearing.
- **Submission (BREAKING for copy):** the first send takes the screen; texts "Enviando ao ERP", "Consultando o ERP", "Pedido registrado com sucesso", "Envio não concluído", "Resultado ainda não confirmado"; "Voltar" to the previous screen; uncertain results add that the order may or may not exist.
- **Price review:** a dialog with a table "Produto", "Antes", "Agora".

### In scope

`/pedidos/novo?clienteId=…` and `/pedidos/:id/editar` for `SELLER` and `MANAGER`: texts, states, timing of suggestions, the projection, the submission screen and its picture.

### Out of scope

- Texts for the `CREDIT_BLOCKED`, `AWAITING_FINANCE`, `APPROVED` and `REJECTED` statuses: they keep the generic message.
- "Meus pedidos" (S2-09), except the dark tokens of `redesign-app-shell`.
- Any credit rule in the browser: the projection draws shares, the server decides.
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: modifies "Choose or open a draft for a customer", "Find products and edit valid quantities", "Save changes and show the credit comparison", "Check the current credit before sending", "Review changed ERP prices before sending" and "Recover and display submission state"; adds the projected credit and the submission screen.

## Impact

- **Business:** a seller sees, while building, how much of the customer's limit the order commits and why it cannot be sent yet; the send result is unmistakable.
- **Security:** no change; raw ERP and server text are never shown, the actor rules and the cache separation between actors stay, the projection does not reserve or decide credit.
- **API contract:** unchanged. The builder also reads the customer card (`GET` customer by ID) to show the customer's name, code, limit, open and overdue amounts; that read is composed in `src/app` and its failure leaves the builder usable. Product suggestions can send more search requests while typing.
- **Code:** `src/app/routes/order-builder-route.tsx`, `src/features/orders` (selector, editor, line, search, summary, credit meter, circuit, submission status, price review, notices; `credit-status` and `status-chip` removed), order tests and e2e.
