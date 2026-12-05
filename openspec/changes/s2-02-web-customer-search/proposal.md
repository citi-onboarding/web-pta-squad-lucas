## Why

Sellers, the sales manager and finance need to find a customer quickly and see whether that customer can receive a new order and what it owes (task S2-02, F04). `/clientes` still shows the "Em construção" placeholder, and the order builder already sends people there to choose a customer.

## What Changes

- Replace the `/clientes` placeholder with a customer search and its result list.
- Add the customer card at `/clientes/:id`: identity, status, credit amounts, overdue receivables and a "Novo pedido" action that opens `/pedidos/novo?clienteId=<id>`.
- Show the action as unavailable, with a visible reason, when the server says a new order cannot be started.
- Reserve a space on the card for the churn risk band (F27, sprint 3).
- Keep the search text in the address (`?q=`) so that going back returns to the same search.

### In Scope

- A `customers` feature, its two routes and their tests (Vitest, MSW, Playwright and axe).
- Updating the existing tests that expect the placeholder on `/clientes`.
- A recording (GIF) of a seller search and a manager search for the pull request.

### Out of Scope

- The risk band and its reason (F27).
- Pagination, filters, sorting controls and accent-insensitive search.
- Paid receivables, order history and contracts on the card.
- Any change to the order builder, to the role menu (`role-access.ts`) or to the backend.
- Moving the money, CNPJ and date formatters of other features to `src/shared`.

## Capabilities

### New Capabilities

- `customers`: Search customers within what the server allows the caller to see, and read one customer's card with its credit situation and new order availability.

### Modified Capabilities

<!-- None -->

## Impact

- **Business:** the person finds a customer and knows, before building an order, whether it is possible and what is overdue.
- **Security:** session cookie; the server is the authority on roles and portfolio. Cached answers are keyed by user and role. A customer outside the portfolio and a missing one look the same. The search text, which can be a company name or a CNPJ, appears in the address bar and in the browser history, and can reach the web server access log when such an address is loaded directly.
- **API contract:** consumes `GET api/v1/customers?q=` and `GET api/v1/customers/{id}` as published in the backend `openapi.json` (backend branch `S2-02-customer-search`, not merged yet). No contract change is requested.
- **Compatibility:** additive; the only changed behavior is what `/clientes` shows.
- **Dependencies:** no new package.
