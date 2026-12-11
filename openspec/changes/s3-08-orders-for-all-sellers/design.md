# Technical Design: s3-08-orders-for-all-sellers

## Overview

Reuse the existing `src/features/orders/` tracking list (`MyOrdersPage`, `OrderFilters`, `OrderRow`, `OrderDetailPage`) and extend it cleanly for multi-seller visibility (`MANAGER` and `FINANCE`) while keeping `SELLER` focused on `"Meus pedidos"`.

## Component & State Design

- **Role Access (`src/app/role-access.ts`, `role-page.tsx`, `my-order-route.tsx`):**
  - Update `tracksOwnOrders(role)` (or replace with `canTrackOrders(role)`) to include `"FINANCE"` alongside `"SELLER"` and `"MANAGER"`.
  - Keep `OrderBuilderRoute` (`/pedidos/novo` and `/pedidos/:id/editar`) restricted to `"SELLER"` and `"MANAGER"` so `FINANCE` cannot access draft-creation or editing routes.
- **Data & Query Layer (`src/features/orders/`):**
  - `types/tracked-order.ts`: add `seller: z.object({ id: z.uuid(), name: z.string() }).nullable()` to `trackedSummarySchema` (automatically inherited by `trackedOrderSchema`) and `sellerId?: string` to `TrackedOrderFilters`.
  - `api/tracked-order-endpoints.ts`: pass `sellerId` in `params`.
  - `lib/order-filters.ts`: validate `sellerId` with `z.uuid()`, read/write `sellerId` in `URLSearchParams`.
  - `queries/tracked-order-queries.ts`: include `filters.sellerId ?? null` in the TanStack Query `queryKey`, and add `loadedSellers(queryClient, actor)` (mirroring `loadedCustomers`) to derive sorted, deduplicated seller options from loaded order pages.
- **UI Presentation (`my-orders-page.tsx`, `order-filters.tsx`, `order-row.tsx`):**
  - `const showAllSellers = actor.role === "MANAGER" || actor.role === "FINANCE"`.
  - Page `<h1>` and table caption use `"Pedidos"` when `showAllSellers`, and `"Meus pedidos"` when `actor.role === "SELLER"`.
  - When `showAllSellers` is true:
    - `OrderFilters` renders a `"Vendedor"` `<select>` before/alongside `"Cliente"` and `"Status"`.
    - Table header includes `"Vendedor"` and `OrderRow` renders `order.seller?.name` (or `"—"` when `null`).
  - `OrderDetail` is already read-only (no edit/send controls), satisfying the finance read-only requirement with zero mutation UI.

## Decisions & Trade-offs

- **Deriving seller filter options via `loadedSellers` (same pattern as `loadedCustomers`):** Reuses the exact `S2-09` design with zero extra endpoints and keeps `gcTime: Infinity` consistent so selecting a seller doesn't lose the other sellers in the dropdown.
- **No ADR needed:** Small, reversible UI and query extension on top of `S2-09`.
