# Tasks: s3-08-orders-for-all-sellers

## Phase 1: SDD

- [x] 1.1 Create OpenSpec change `s3-08-orders-for-all-sellers` with `proposal.md`, `specs/orders-tracking/spec.md`, `design.md`, and `tasks.md`.
- [x] 1.2 Validate the OpenSpec change with `openspec validate s3-08-orders-for-all-sellers --strict`.

## Phase 2: Red (Failing Tests)

- [x] 2.1 Write failing tests in `src/app/my-orders.test.tsx`, `src/app/my-order-detail.test.tsx`, `src/app/role-access.test.tsx`, and `src/features/orders/__tests__/` covering `MANAGER` and `FINANCE` seeing `"Pedidos"`, the `"Vendedor"` column, `"Vendedor"` filter (`sellerId` query param), read-only detail for `FINANCE`, and `SELLER` keeping `"Meus pedidos"` without seller column/filter.
- [x] 2.2 Run Vitest to confirm the new tests fail for the expected missing-implementation reasons.

## Phase 3: Green (Minimal Implementation)

- [x] 3.1 Enable `/pedidos` and `/pedidos/:id` for `FINANCE` in `src/app/role-access.ts` (keeping `/pedidos/novo` and `/pedidos/:id/editar` blocked for `FINANCE`).
- [x] 3.2 Extend `types/tracked-order.ts`, `api/tracked-order-endpoints.ts`, `lib/order-filters.ts`, `lib/customer-options.ts`, `lib/tracked-order-texts.ts`, `queries/tracked-order-queries.ts`, `components/order-filters.tsx`, `components/order-row.tsx`, and `components/my-orders-page.tsx` with `seller`, `sellerId`, role-aware title, and `"Vendedor"` column/filter.
- [x] 3.3 Run Vitest across all order and role-access test suites until all pass.

## Phase 4: Refactor

- [x] 4.1 Review component clarity, accessibility labels, formatting, and strict TypeScript/ESLint compliance while keeping all tests green.

## Phase 5: Consolidation & Verification

- [x] 5.1 Run verification: `typecheck`, `lint`, `prettier`, `test`, `build`, `spec:validate`, and `skills:check`.
- [x] 5.2 Create `docs/changes/s3-08-orders-for-all-sellers.md` and update `docs/changes/README.md`.
