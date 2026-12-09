## Why

"Meus pedidos" (S2-09) was left out of the web redesign on purpose (`redesign-order-builder` lists it as out of scope), so the list and the detail still use the plain look delivered with the feature: a navy banner as heading, loose native selects, stacked bordered cards and a detail without blocks. Next to the redesigned pages they read as another product. João approved, on 2026-12-09, a preview that brings both screens to the pattern of Contratos e avisos and Clientes em risco; this change specifies its observable differences.

## What Changes

- **List heading:** "Meus pedidos" and its subtitle sit on the page background, without the dark banner.
- **List block:** the orders sit in one block opened by a "Pedidos" band that shows the count once the last page is loaded ("1 pedido" / "N pedidos").
- **Filters (BREAKING for layout):** "Cliente" and "Status" sit in the block's toolbar, named for assistive technology instead of by visible labels; their first options ("Todos os clientes", "Todos os status") stay visible. "Limpar filtros" is offered only while a filter is active.
- **Rows (BREAKING for copy):** a table with the columns "Pedido", "Cliente", "Criado em", "Status", "Nº no ERP" and "Total". Each row has the link "Pedido <short ID>"; the customer code is shown under the name without the word "Cliente"; an order without ERP number shows "—", read as "Sem número no ERP"; the whole row opens the detail.
- **Status:** a dot in the status color before the label; the label stays the information.
- **Empty list:** "Você ainda não criou nenhum pedido." is followed by "Os pedidos montados na ficha do cliente aparecem aqui.".
- **Phone width (BREAKING):** the list keeps its table at any width, scrolling sideways inside its own named region, instead of stacking each row.
- **Detail heading (BREAKING for copy):** "Pedido <short ID>" with the status beside it and "<customer name> · <customer code>" below.
- **Detail summary:** three indicators: "Criado em" with the date and "às HH:mm" below, "Número no ERP" with the number or "—" and "Sem número no ERP" below, "Total do pedido" with "Total salvo no portal: R$ …" below when the totals differ; the explanatory sentence stays.
- **Items:** a block "Itens" with the item count, amounts aligned to the right and a footer row with "Total do pedido" (or "Total salvo no portal" when the ERP accepted another total) and the saved portal total.
- **History:** a block "Histórico de status" beside the items on wide screens, as a timeline; content and order (oldest first) unchanged.

### In scope

`/pedidos` and `/pedidos/:id` for `SELLER` and `MANAGER`: layout, texts listed above, the status mark, the empty state, phone width and dark theme.

### Out of scope

- Any rule of the list, its filters, pages, retries, failures or access: the requests, the address parameters, the customer options, the cache and the session handling stay as specified by `s2-09-web-my-orders`.
- The order builder (`/pedidos/novo`, `/pedidos/:id/editar`), already covered by `redesign-order-builder`.
- The page fade when a filter changes the address (navigation behavior of the application shell).
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: modifies "Order list content", "Order list filters in the address", "Order list states", "Order detail content" and "Order tracking accessibility and layout", added by `s2-09-web-my-orders`.

## Impact

- **Business:** a seller and a manager find their orders in a table that reads like the rest of the portal; status, ERP number and total are scanned by column. No rule changes.
- **Security:** no change. Only the specified texts are shown, server text never is, and the address still holds only `customerId` and `status`.
- **API contract:** unchanged. The detail's footer uses the saved portal total already returned as `reviewedTotalCents`.
- **Dependencies:** this change modifies requirements that `s2-09-web-my-orders` adds; it must be archived after that change.
- **Code:** `src/app/routes/my-orders-route.tsx`, `src/app/routes/my-order-route.tsx`, `src/features/orders` (list page, filters, row, status mark, detail, summary, items, history, return link, tracking texts), `src/app/my-orders.test.tsx`, `src/app/my-order-detail.test.tsx` and `e2e/my-orders.spec.ts`.
