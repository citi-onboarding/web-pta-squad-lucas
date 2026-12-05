## Why

A seller or the commercial manager has no screen to follow the orders they created: which ones are still drafts, which were sent and with which ERP number, and what happened to each one and who did it (F09, RN-08, RN-12). The menu entry "Meus pedidos" (`/pedidos`) opens a placeholder today. The backend now serves the user's own orders and their history (backend change `s2-09-my-orders`, `GET /api/v1/orders/mine` and `GET /api/v1/orders/mine/{id}`), so the screens can be built.

## What Changes

- Replace the placeholder at `/pedidos` with the order list for `SELLER` and `MANAGER`: the orders the user created, newest first, each with customer, status, creation date and time, ERP number and total, linking to its detail.
- Filter the list by customer and by status. Both filters live in the address, so a reload or the browser's back button keeps them. The customer menu is built from the customers of the orders already loaded (temporary, see design D5).
- Load more orders with a "Carregar mais" button, 20 at a time, appending each page to the ones already shown.
- Add the order detail at `/pedidos/:id`: summary, items and status history with the date, time and name of who made each change. A draft opens this detail, not the order builder.
- Show every state explicitly: loading, no orders, filters without results, load failure with retry, next-page failure that keeps the loaded orders, and an unavailable order (`404`) that looks the same for a missing order and an order of another user.
- Show each order status as pt-BR text, with color only as reinforcement.

No existing screen changes behavior. `/pedidos/novo` and `/pedidos/:id/editar` keep opening the order builder.

### In scope

- The list and detail screens, their routes and role access, the filters in the address, pagination, every loading, empty, failure and unavailable state, keyboard and screen reader behavior, and layouts at phone width.
- Zod validation of both backend responses at the feature boundary.
- Unit and screen tests with Vitest, Testing Library and MSW, and a Playwright and axe flow.

### Out of scope (non-goals)

- Any change to the backend repository or its contract.
- Editing, sending, cancelling or reassigning orders from these screens, including a link from a draft's detail to the order builder.
- A customer search in the filter. It replaces the temporary menu in a follow-up after the S2-02 customer search is merged; this change does not use any S2-02 code.
- Several statuses in one filter, a date range or a text search.
- Orders of other users, including a manager's view of the team's orders.
- The finance queue and what `FINANCE` sees at `/pedidos` (design D2).
- A new font, color palette or design system change (design D9).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `orders`: adds the requirements for following the orders the user created, with filters, pagination, the order detail and its status history. The existing builder requirements are unchanged.

## Impact

- **Business:** sellers and managers follow their own orders and see when each change happened and who made it, without opening the order builder. A user never sees an order created by someone else (RN-08), and the history names who made each change (RN-12).
- **API contract:** consumes `GET /api/v1/orders/mine` (`customerId`, `status`, `cursor`) and `GET /api/v1/orders/mine/{id}` as documented in the backend `openapi.json`. No new endpoint, no change to the endpoints the builder uses. The web is deployed after the backend.
- **Security:** the screens rely on the backend for scope and roles; the web only hides the screens from other roles. Responses are validated with Zod and unknown data is never rendered. Server text is never displayed. The address holds a customer UUID and a status, not personal data; the cursor stays in memory. A `401` or `403` makes the application check the session again.
- **Code:** `src/features/orders` (endpoints, schemas, queries, components and labels), `src/app` (routes and page wiring), MSW handlers and fixtures, a Playwright spec. No new dependency.
- **Documentation:** this change; at closing, `docs/changes/s2-09-web-my-orders.md`. No ADR expected (design D11).
