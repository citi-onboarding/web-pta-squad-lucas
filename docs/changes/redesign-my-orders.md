---
change_id: redesign-my-orders
date: 2026-12-09
status: in-progress
owners: [João]
tags: [web, orders, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-my-orders/
---

# "Meus pedidos" list and detail in the redesigned look

## Objective

Bring the order tracking screens of S2-09, left out of the web redesign, to the look of the redesigned pages, without changing any rule of the list, its filters, pages, failures or access.

## Change made

Both routes now use the tinted page surface. The list is one block opened by the navy `SectionHeader` "Pedidos", with the customer and status selects in its toolbar and the orders as a table (`Pedido`, `Cliente`, `Criado em`, `Status`, `Nº no ERP`, `Total`); each row holds a "Pedido <short ID>" link and a click anywhere on the row opens the order. The detail uses `BackLink`, a heading with the status beside it, a `MetricGroup` with three indicators, and the "Itens" and "Histórico de status" blocks side by side on wide screens. The status chip became a dot before the label, as in Contratos e avisos. The queries, query keys, address parameters, schemas and failure handling of S2-09 are unchanged; the feature only gained the column titles. The old plain classes of `components/styles.ts` were removed, and the failure box and the compact outline action are shared by the list and the detail.

## Resulting behavior

- The list shows "Meus pedidos" on the page background and a "Pedidos" block; once the last page is loaded the block shows "1 pedido" or "N pedidos".
- Each order is a table row: "Pedido <short ID>", customer name with the code below it, `DD/MM/AAAA HH:mm` in São Paulo time, the status with its dot, the ERP number or "—" read as "Sem número no ERP", and the total.
- "Cliente" and "Status" are named for assistive technology; "Limpar filtros" is offered only while a filter is active, also beside a refused (`400`) list.
- With no order at all the list shows "Você ainda não criou nenhum pedido." and "Os pedidos montados na ficha do cliente aparecem aqui.".
- The detail shows "Pedido <short ID>" with the status, "<customer name> · <customer code>", and the indicators "Criado em" (date, "às HH:mm"), "Número no ERP" (number, or "—" with "Sem número no ERP") and "Total do pedido" ("Total salvo no portal: R$ …" below it when the ERP accepted another total, plus the explanatory sentence).
- The items block shows the item count and ends with a total row: "Total do pedido" when both totals are equal, "Total salvo no portal" with the portal total when they differ.
- The history keeps its content and order (oldest first) as a timeline.
- At 375 px the page does not scroll sideways: the orders table and the items table scroll inside their own focusable regions, "Tabela de pedidos" and "Itens do pedido".
- Both screens pass axe in the light and the dark appearance.

## Impact

- **Routes and navigation:** `/pedidos` and `/pedidos/:id` keep their paths, guards and address parameters; the row click is an extra way to open an order.
- **Copy (breaking for tests):** "Cliente <code>" and "Nº no ERP <number>" are no longer written; the row link is named "Pedido <short ID>"; the filter labels are not visible.
- **Phone width:** the list no longer stacks each order; it keeps the table with its own sideways scroll (decision of João, 2026-12-09).
- **API contract:** unchanged. No backend, database or environment variable change.
- **Security:** unchanged; only the specified texts are shown and server text never is.
- **Archive order:** this change modifies requirements added by `s2-09-web-my-orders` and must be archived after it.

## Validations executed

### TDD evidence

The screens were first built as a visual preview that João approved on 2026-12-09, before the specs existed. The Red phase was proven by running the new tests on a clean base worktree `.my-orders-base` (detached at `2655722`, without the preview code), and then on the preview.

| Phase    | Where                      | Command                                                                            | Result                                                                                                                                  |
| -------- | -------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Red      | base `.my-orders-base`     | `pnpm exec vitest run src/app/my-orders.test.tsx src/app/my-order-detail.test.tsx` | 17 failed, 64 passed of 81, every failure on an assertion                                                                               |
| Red      | base `.my-orders-base`     | `VITE_API_URL=http://127.0.0.1:1/ pnpm exec playwright test e2e/my-orders.spec.ts` | 5 failed, 12 passed of 17 (keyboard order, Enter on the new link, filters by row, table region at 375 px, axe on the dark list failure) |
| Red      | preview                    | same two commands, then `pnpm exec vitest run`                                     | 81 of 81; 17 of 17; full Vitest 2023 of 2023 in 133 files                                                                               |
| Green    | `chore/redesign-my-orders` | narrow Vitest, `pnpm test`, `pnpm typecheck`, `pnpm lint`                          | preview adopted unchanged: 81 of 81; 2023 of 2023; both exit 0                                                                          |
| Refactor | `chore/redesign-my-orders` | narrow Vitest, `e2e/my-orders.spec.ts`, `pnpm typecheck`, `pnpm lint`              | 81 of 81; 17 of 17; both exit 0                                                                                                         |

The new case "offers the clear action as soon as a filter is chosen" passes on the base, where the button is always shown; its pair "offers no clear action without a filter" fails there and proves the rule.

### Consolidation gates

Run on 2026-12-09, Linux, on `chore/redesign-my-orders` (base `2655722`), changes not committed.

| Command                                                                                       | Result                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm format:check`                                                                           | `All matched files use Prettier code style!`                                                                                                                                                                       |
| `pnpm verify`                                                                                 | `tsc --noEmit` and `eslint .` clean; Vitest 2023 of 2023 in 133 files; `openspec validate --all --strict` 26 passed, 0 failed; `skills:check` 7 `citi-*` skills mirrored and 6 `openspec-*` skills in both targets |
| `pnpm test:coverage`                                                                          | 2023 of 2023; all files 83.72 % statements, 92.97 % branches, 90.05 % functions, 84.12 % lines                                                                                                                     |
| `VITE_API_URL=http://127.0.0.1:1/ pnpm build`                                                 | built; Vite warns about chunks above 500 kB (`index` 747.23 kB, 218.58 kB gzip), as before this change                                                                                                             |
| `pnpm test:datetime-timezones`                                                                | exit 0                                                                                                                                                                                                             |
| `VITE_API_URL=http://127.0.0.1:1/ pnpm test:e2e`, every API response intercepted by the tests | 276 of 276 in 14.0 min, including `e2e/my-orders.spec.ts` with axe in the light and the dark appearance                                                                                                            |

### Manual check

On 2026-12-09 the screens were checked on the local stack (web on port 5173, backend on 3001, local PostgreSQL with invented orders in every status), signed in as a seller, with Playwright and reduced motion: the list, the list filtered by "Enviado ao ERP", a detail with equal totals and one whose ERP total differs, the list and a detail at 390 px (the page does not scroll sideways) and both screens in the dark appearance. The captures are kept outside the repository with the other evidence of the change. The ERP was not called.

## Related artifacts

- Proposal: [`proposal.md`](../../openspec/changes/redesign-my-orders/proposal.md)
- Delta spec: [`specs/orders/spec.md`](../../openspec/changes/redesign-my-orders/specs/orders/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-my-orders/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-my-orders/tasks.md)
- Modified requirements come from [`s2-09-web-my-orders`](../../openspec/changes/s2-09-web-my-orders/specs/orders/spec.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through "Meus pedidos" in the portal menu as before.

## Implementation notes

- **ADR evaluation:** not applicable. The change only alters the presentation of two screens of one feature: it reuses components and classes the redesign already established, changes no boundary, data contract, dependency, provider or security invariant, and is reverted by reverting its commit. None of the triggers of `docs/adr/README.md` applies.
- **Phone layout trade-off (design D5):** a table with its own scroll was preferred to a stacked card per order, for consistency with Contratos and Clientes em atraso; sellers mostly use the mobile app on a phone.
- **Hidden filter labels (design D4):** the accessible names stay; the first options carry the visible meaning.
- **Known behavior kept:** changing a filter rewrites the address, so the page transition of the application shell plays; it is not part of this change.
- **Load more:** keeps the `disabled` button of S2-09 while the next page loads (design D8).
