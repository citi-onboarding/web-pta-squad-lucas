## Why

Finance (`Sérgio`) and commercial management (`Fernanda`) need an immediate view of which customers hold unpaid past-due receivables, ranked from the longest delay to the shortest, with portfolio filtering and individual overdue title breakdown so they know whom to contact first without manual spreadsheet totals.

## What Changes

- Replace the provisional `/painel` placeholder with the commercial dashboard view featuring the **"Clientes em atraso"** tab aligned with the approved DistriLux prototype.
- Display the three summary indicators (overdue customer count and portfolio count, total overdue amount formatted in BRL, and longest delay with customer name), a client-side customer name/code search input, and a seller portfolio selector (`Todas as carteiras` + individual sellers).
- Render the ranked overdue customers table (`Cliente` with code, `Vendedor`, `Valor vencido` in BRL, `Maior atraso` badge) ordered from longest delay to shortest.
- Allow clicking any customer row to expand and inspect their individual overdue receivables (`Título` with installment, `Vencimento`, `Atraso`, and `Valor` in BRL).

### In Scope

- `src/features/overdue-customers/` feature module (Zod boundary validation, API fetcher, TanStack Query options, BRL/date formatters, summary cards, search/seller filters, and expandable overdue table).
- Wiring `/painel` in `src/app/` while preserving existing `MANAGER` and `FINANCE` role access rules (`SELLER` and `ADMIN` remain blocked).
- Vitest + Testing Library + MSW unit/integration tests and Playwright + axe end-to-end accessibility verification.

### Out of Scope (Non-Goals)

- Implementing the `"Semana"` and `"Evolução mensal"` dashboard tabs (covered by separate Sprint 2 commercial dashboard tasks).
- Navigating to or implementing the full `"Clientes"` sheet (`F03` / separate customer directory task).
- Recording receivable payments or mutating ERP data from the browser.

## Capabilities

### New Capabilities

- `overdue-customers`: Commercial dashboard `"Clientes em atraso"` view with summary metrics, seller portfolio filter, customer search, ranked overdue table, and expandable per-customer overdue receivable details for managers and finance users.

### Modified Capabilities

<!-- None -->

## Impact

- **Business:** Surfaces overdue balances, portfolio concentration, and individual past-due titles directly in the portal for `MANAGER` and `FINANCE` users, ordered by urgency (`maxDaysLate`).
- **API Contract:** Consumes `GET /api/v1/overdue-customers` (and `?sellerId=<id>`) using relative paths and validates the JSON payload at the feature boundary with Zod.
- **Security:** Keeps `/painel` restricted to `MANAGER` and `FINANCE`; triggers session re-evaluation on `401` responses; stores no secrets or tokens in feature code.
- **Dependencies:** None — uses existing React 19, TanStack Query, Zod 4, Tailwind CSS 4, Vitest, MSW, and Playwright stack.
