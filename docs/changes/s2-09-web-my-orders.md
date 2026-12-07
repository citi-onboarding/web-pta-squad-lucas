---
change_id: s2-09-web-my-orders
date: 2026-12-05
status: in-progress
owners: [Benja]
tags: [orders, tracking, erp]
related_adrs: []
openspec_change: openspec/changes/s2-09-web-my-orders/
---

# My orders screens

## Objective

Let sellers and the commercial manager follow the orders they created: their status, ERP number and total, and what happened to each one and who did it (F09, RN-08, RN-12).

## Change made

`/pedidos` replaces its placeholder with the list of the user's own orders, and the new route `/pedidos/:id` shows one order with its items and status history. Both screens live in `src/features/orders` and read `GET /api/v1/orders/mine` and `GET /api/v1/orders/mine/{id}`, validated with Zod. No dependency, environment variable or existing builder screen changes.

In the review of the pull request, `develop` was merged (web PR #22) and the failure block and the kept-failure rule copied from S2-02 moved to `src/shared` (`components/request-failure.tsx`, `lib/use-kept-failure.ts`); the customers and orders screens use them, each with its own `400` text and look, so neither screen changes (design D7).

Decisions of 2026-12-05, recorded in the design:

- **DEC1.** The eight statuses are always shown as text: Rascunho, Enviando, Enviado ao ERP, Erro de envio, Crédito bloqueado, Aguardando financeiro, Aprovado, Recusado.
- **DEC2.** Cursor pagination with "Carregar mais", 20 per page, pages appended, the cursor opaque.
- **DEC3.** The customer filter offers the customers of the orders already loaded. It is temporary until the S2-02 customer search, uses no S2-02 code and is not kept across a reload.
- **DEC4.** The status filter takes one status or "Todos os status".
- **DEC5.** The filters are in the address; the cursor is not.
- **DEC6.** The displayed total is the backend's `totalCents`. "Total salvo no portal" appears only in the detail, and only when it differs.
- **DEC7.** Fluid pages that work at phone width, real links and buttons, labelled selects, `status` and `alert` roles.
- **DEC8.** The visual language of the approved order screens, with existing tokens and components.
- **D12.** The list and detail repeat a transient failure once (connection, timeout, contract, `408`, `429`, `500` and above) and no other. They run in an offline browser too, so the screen reports the failure instead of staying on the loading text. The rule is the one of the other order queries, shared.
- **D13.** Reading a shown order again removes it only on `401`, `403` or `404`. Any other failure keeps the order on screen without a notice.

Two earlier tests changed on purpose, because `/pedidos` is no longer a placeholder for the manager:

- `src/app/role-access.test.tsx` now expects the heading "Meus pedidos" for `MANAGER` at `/pedidos`.
- `src/app/internal-frame.test.tsx` now takes `FINANCE`, not `MANAGER`, as its provisional page at `/pedidos`.

## Resulting behavior

- `SELLER` and `MANAGER` see "Meus pedidos" at `/pedidos`: their own orders, newest first, each with customer, status, creation date and time in `America/Sao_Paulo`, ERP number and total.
- `FINANCE` keeps the placeholder at `/pedidos`. Other roles without the screen see "Você não tem acesso a esta página". None of them causes a tracking request.
- The customer and status filters live in the address, so a reload or the browser's back button keeps them.
- "Carregar mais" appends the next page. A failed next page keeps the loaded orders and offers a retry.
- The list shows distinct states for loading, no orders, no match for the filters, and load failure.
- A row opens the detail: summary, items and status history with date, time and the name of who made each change. A draft opens the same detail, not the order builder.
- A missing order, an order of another user and a malformed ID show the same unavailable screen. A malformed ID sends no request.
- At 375 px the pages do not scroll sideways. The items table scrolls inside a focusable region named "Itens do pedido".
- `/pedidos/novo` and `/pedidos/:id/editar` keep opening the order builder.

## Impact

- **API:** the web consumes the two endpoints of the backend change `s2-09-my-orders` (backend PR #30), so it is deployed after the backend. Rolling the web back restores the placeholder. The backend limits a seller to the orders they created for customers of their current portfolio (backend ADR-0015): after a portfolio move, those orders leave the list and their detail shows the unavailable screen.
- **Security:** scope and roles are enforced by the backend; the web only hides the screens. The query part of the list address holds a customer UUID and a status, and the detail path holds the order ID. The cursor stays in memory. Server text is not displayed, and the new code writes no log and stores nothing in the browser. Sign-out removes the cached queries.
- **Memory:** the list queries are not garbage collected while the page is open.
- **Compatibility:** no change to the endpoints, routes or screens of the order builder, and no database or environment change.

## Validations executed

### After the correction review

Run on 2026-12-06, Windows, on branch `S2-09-review-fixes` (merge `0e8e0f1` of `develop` with web PR #22, plus the move of the failure block to `src/shared`).

| Command                                                       | Result                                                                                                                                                                                                                        |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prettier --check --end-of-line auto .`                       | passed                                                                                                                                                                                                                        |
| `pnpm typecheck`, `pnpm lint`                                 | passed                                                                                                                                                                                                                        |
| `vitest run --maxWorkers=2`, after the merge                  | passed: 1092 of 1092 in 97 files                                                                                                                                                                                              |
| Customers and orders tests, after the refactor                | passed: 283 of 283 in 18 files                                                                                                                                                                                                |
| `pnpm test:coverage --maxWorkers=2`                           | **failed** on 10 tests of `triage-screen.test.tsx`: the first timed out at 15 s with the machine under load and the others failed after it. Run alone, the file passed 41 of 41; this change does not touch `document-triage` |
| `pnpm spec:validate`                                          | 13 of 13                                                                                                                                                                                                                      |
| `pnpm skills:check`, `pnpm build`                             | passed                                                                                                                                                                                                                        |
| `playwright test e2e/my-orders.spec.ts e2e/customers.spec.ts` | 19 of 19                                                                                                                                                                                                                      |

The refactor changes no behavior, so it has no Red or Green: the customers and orders screen tests cover both former copies.

### Before the correction review

Run on 2026-12-05 on Node 24.22.1 (the repository asks for Node 22).

| Command                                                                     | Result                                                                                       |
| --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `pnpm format:check --end-of-line auto`                                      | passed                                                                                       |
| `pnpm verify`                                                               | passed: typecheck, lint, 987 of 987 tests in 92 files, 12 of 12 OpenSpec items, skills check |
| `pnpm test:coverage`                                                        | passed: 987 of 987; statements 76.94%, branches 89.36%, functions 87.17%, lines 77.25%       |
| `pnpm build`                                                                | passed, with the Vite chunk-size warning                                                     |
| `pnpm test:e2e`                                                             | 141 of 142; the one failure is described below                                               |
| `pnpm test:datetime-timezones`                                              | passed                                                                                       |
| `pnpm exec openspec validate s2-09-web-my-orders --strict --no-interactive` | valid                                                                                        |

The failing browser test is `review-fixes.spec.ts:114`, "Escape does not close the dialog while a new invitation is pending". It is intermittent and also fails on `develop`: repeated alone, 5 of 40 runs failed on an export of `develop` and 1 of 10 on this branch, on the same assertion. This change does not touch it or the screen it covers.

Without `--end-of-line auto`, a Windows checkout with `core.autocrlf=true` reports line-ending differences.

The Red, Green and Refactor evidence of each cycle is in the [task list](../../openspec/changes/s2-09-web-my-orders/tasks.md).

Manual verification on 2026-12-05, with Playwright, against the real back end (branch `S2-09-my-orders`), its PostgreSQL in Docker and the web app, signed in as seller and manager:

- 142 of 142 checks comparing screen and database passed: order of the list, "Carregar mais", status and customer filters, detail items, totals and history with two responsible people, the unavailable screen for another user's and a nonexistent order, and the manager limited to their own orders.
- The web schemas accepted 4 list pages and 41 details with no issue. No contract error or page exception appeared.

Two caveats:

- The ERP was a local stand-in, so the behavior of the real ERP was not checked.
- No endpoint produces Crédito bloqueado, Aguardando financeiro, Aprovado or Recusado, so those four statuses were written by SQL.

## Related artifacts

- [Proposal](../../openspec/changes/s2-09-web-my-orders/proposal.md)
- [Specification](../../openspec/changes/s2-09-web-my-orders/specs/orders/spec.md)
- [Design](../../openspec/changes/s2-09-web-my-orders/design.md)
- [Tasks](../../openspec/changes/s2-09-web-my-orders/tasks.md)
- ADR: Not applicable. The change is local and reversible: two screens in one feature, no dependency and no change to a boundary (design D11).

## Usage

Sign in as a seller or manager and open "Meus pedidos" (`/pedidos`). Filter by customer or status, and select a row to open the order.

## Implementation notes

Known limits:

- The customer menu is built from loaded orders only. After a reload it empties: with a customer filter in the address it offers "Cliente selecionado" until a loaded list names that customer, and then only the customers loaded since.
- A `400` shows the failure title without a reason text, because the shared text for `400` is about signing in, and offers no retry.
- The list queries have no five-minute cache expiry (`gcTime: Infinity`), so that a customer option does not disappear. Memory grows with the filter combinations visited until a reload or sign-out.
- "Voltar aos pedidos" opens the list without filters. The browser's back button keeps them.
- The manual check used a local stand-in for the ERP, and the four finance statuses were written by SQL (see Validations executed).

Follow-up: replace the customer menu with the customer search (design D5). The failure block and the kept-failure rule were moved to `src/shared` in the review (design D7).
