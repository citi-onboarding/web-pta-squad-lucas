# Change Proposal: s3-08-orders-for-all-sellers

## Why

In the DistriLux web portal (`F10`), `/pedidos` currently renders a placeholder screen for `FINANCE` users (`tracksOwnOrders` excludes `FINANCE`) and displays the same "Meus pedidos" view without seller information or seller filtering for `MANAGER`. Managers and finance users need to view and filter orders across all sellers, while finance remains strictly read-only and sellers continue seeing "Meus pedidos" for their own portfolio (`RN-08`).

## What Changes

- Enable `/pedidos` and `/pedidos/:id` for `SELLER`, `MANAGER`, and `FINANCE` in `src/app/role-access.ts`, `src/app/routes/role-page.tsx`, and `src/app/routes/my-order-route.tsx`, while keeping order creation/editing routes (`/pedidos/novo`, `/pedidos/:id/editar`) blocked for `FINANCE`.
- Update `src/features/orders/` to:
  - Parse `seller: { id, name } | null` on tracked order responses (`types/tracked-order.ts`) and send optional `sellerId` query param (`api/tracked-order-endpoints.ts`, `lib/order-filters.ts`, `queries/tracked-order-queries.ts`).
  - Show heading **"Pedidos"** (instead of **"Meus pedidos"**), a **Vendedor** column in the orders table, and a **Vendedor** filter dropdown when the user is `MANAGER` or `FINANCE`.
  - Keep heading **"Meus pedidos"** without seller column or seller filter when the user is `SELLER`.
  - Keep `/pedidos/:id` strictly read-only for `FINANCE` (no create, edit, or send actions).

## Scope

### In Scope

- Route access update for `/pedidos` and `/pedidos/:id` (`FINANCE` enabled read-only).
- Seller column, seller filter (`sellerId` URL param), role-aware page title, and seller display in order tracking.
- Automated Vitest + Testing Library + MSW tests covering `SELLER`, `MANAGER`, and `FINANCE` behaviors.

### Out of Scope

- Creating orders from `/pedidos` or editing drafts from `/pedidos/:id`.
- Finance approval/rejection queue (`/financeiro/fila`).

## Impact

- **User Experience:** Removes the empty placeholder on `/pedidos` for `FINANCE` and gives `MANAGER`/`FINANCE` full visibility and seller filtering across all orders.
- **Security:** `FINANCE` remains blocked from `/pedidos/novo` and `/pedidos/:id/editar` and has no mutation controls on `/pedidos` or `/pedidos/:id` (enforced server-side as well).
- **API Contract:** Consumes the updated `GET /api/v1/orders/mine` (`sellerId` query param and `seller` field on each order).
- **Documentation:** Creates `docs/changes/s3-08-orders-for-all-sellers.md` and updates `docs/changes/README.md`.
