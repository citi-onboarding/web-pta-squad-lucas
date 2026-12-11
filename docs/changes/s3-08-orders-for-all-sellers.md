---
change_id: s3-08-orders-for-all-sellers
date: 2026-12-09
status: in-progress
owners: [Gabriel Stamford]
tags: [orders, rbac, rn-08, tracking]
related_adrs: []
openspec_change: openspec/changes/s3-08-orders-for-all-sellers/
---

# Orders list for manager and finance with seller column and filter (`S3-08`)

## Objective

Enable `/pedidos` and `/pedidos/:id` for `FINANCE` (read-only) and show all sellers' orders with a `"Vendedor"` column and `"Vendedor"` filter for `MANAGER` and `FINANCE`, while keeping `"Meus pedidos"` focused on the seller's own portfolio (`F10`, `RN-08`).

## Change made

- Updated `tracksOwnOrders` in `src/app/role-access.ts` to include `"FINANCE"` so `/pedidos` and `/pedidos/:id` render the real tracking screens instead of a placeholder, while keeping `/pedidos/novo` and `/pedidos/:id/editar` restricted to `SELLER` and `MANAGER` in `src/app/routes/order-builder-route.tsx`.
- Extended `src/features/orders/types/tracked-order.ts`, `api/tracked-order-endpoints.ts`, `lib/order-filters.ts`, `lib/customer-options.ts`, `lib/tracked-order-texts.ts`, and `queries/tracked-order-queries.ts` to parse `seller: { id, name } | null`, send/read `sellerId`, and build sorted `sellerOptions` via `loadedSellers`.
- Updated `components/my-orders-page.tsx`, `components/order-filters.tsx`, and `components/order-row.tsx` so `MANAGER` and `FINANCE` see heading `"Pedidos"`, the `"Vendedor"` column, and the `"Vendedor"` filter alongside customer and status, while `SELLER` keeps `"Meus pedidos"` without seller column or filter.

## Resulting behavior

- `MANAGER` and `FINANCE` see orders across all sellers at `/pedidos` with title `"Pedidos"`, column `"Vendedor"`, and filters for `"Cliente"`, `"Vendedor"` (`?sellerId=...`), and `"Status"`.
- `FINANCE` opens `/pedidos/:id` strictly in read-only mode (no create, edit, or send controls) and cannot open `/pedidos/novo` or `/pedidos/:id/editar`.
- `SELLER` keeps `"Meus pedidos"` without seller column or filter, showing all orders assigned to their portfolio (including drafts created by a manager).
- `ADMIN` remains blocked from `/pedidos` and `/pedidos/:id`.

## Impact

- **Routes & Access:** Replaces the placeholder at `/pedidos` for `FINANCE` and unlocks read-only `/pedidos/:id`.
- **API Contract:** Consumes the companion backend `S3-08` update (`sellerId` query parameter and `seller` response field on `GET /api/v1/orders/mine` and `/mine/:id`).

## Validations executed

- `vitest run src/app/my-orders.test.tsx src/app/my-order-detail.test.tsx src/app/role-access.test.tsx src/features/orders/__tests__`: 15/15 files, 235/235 tests passed.
- `tsc --noEmit`: passed.
- `eslint` & `prettier` on touched files: 0 errors, 0 warnings.
- `vite build`: succeeded.
- `openspec validate --all --strict --no-interactive`: 28/28 valid.
- `node scripts/check-agent-skills.mjs`: passed.

## Related artifacts

- Proposal: [proposal.md](../../openspec/changes/s3-08-orders-for-all-sellers/proposal.md)
- Specification: [spec.md](../../openspec/changes/s3-08-orders-for-all-sellers/specs/orders-tracking/spec.md)
- Design: [design.md](../../openspec/changes/s3-08-orders-for-all-sellers/design.md)
- Tasks: [tasks.md](../../openspec/changes/s3-08-orders-for-all-sellers/tasks.md)

## Usage

Sign in as `MANAGER` or `FINANCE` and open `/pedidos` to list orders from all sellers and filter by seller, customer, or status. Sign in as `SELLER` to see `"Meus pedidos"` scoped to the seller's portfolio.

## Implementation notes

No ADR was required because this change extends the existing `S2-09` order tracking feature without altering architecture boundaries.
