## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-my-orders --strict --no-interactive` (valid)

## 2. Red

- [x] 2.1 Create a clean base worktree at `origin/develop` (`2655722`), without the preview code, to prove the failures (2026-12-09: worktree `.my-orders-base`, detached at `2655722`)
- [x] 2.2 The developer writes the list cases in `src/app/my-orders.test.tsx`: heading and subtitle unchanged, block "Pedidos" with "3 pedidos" after the last page and no number while more pages exist, table headers in order, row with "Pedido <short ID>", name, code without "Cliente", date, status, ERP number or "—" named "Sem número no ERP", total; row click outside the link opens the order; "Limpar filtros" absent without filters and offered with one; empty list with the second line; `400` with a filter offers "Limpar filtros"; selects named "Cliente" and "Status"; region "Tabela de pedidos" (written)
- [x] 2.3 The developer writes the detail cases in `src/app/my-order-detail.test.tsx`: heading with status, "<name> · <code>", "Criado em" with date and "às HH:mm", "Número no ERP" with number or "—" and "Sem número no ERP", "Total salvo no portal: R$ …" inside the total indicator and the sentence when totals differ, block "Itens" with the item count, total row labelled by the totals rule with the saved total (written)
- [x] 2.4 Update the existing S2-09 cases that assert the old presentation ("Cliente <code>", "Nº no ERP <number>", visible labels, always-present "Limpar filtros", stacked rows) to the delta spec, keeping every rule case (pages, retries, failures, session, address) unchanged (updated: row helpers read the table row; the draft link is found by its address, since both fixtures share the short ID)
- [x] 2.5 The developer updates `e2e/my-orders.spec.ts` (Playwright + axe): keyboard order of the list, 375 px without page scroll with both table regions focusable and named, axe with no violation for the list, the list with a failure, the detail and the unavailable screen in the light and the dark theme (updated: filtered list for the keyboard order, the orders table region at 375 px, both appearances through the "Modo escuro" switch)
- [x] 2.6 Run the new and updated tests in the base worktree and record the failures (Red evidence), then run them in the preview and record the result (Red evidence, base `.my-orders-base`: Vitest 17 failed and 64 passed of 81, every failure on an assertion; Playwright 5 failed and 12 passed of 17, including axe in the dark list failure. "offers the clear action as soon as a filter is chosen" passes on the base, where the button is always shown. Preview: Vitest 81 of 81, Playwright 17 of 17, full Vitest suite 2023 of 2023 in 133 files)

## 3. Green

- [x] 3.1 Fix in the preview only what the Red run in it shows failing, with the minimum code (2026-12-09: nothing failed in the preview, so the preview code is adopted unchanged)
- [x] 3.2 Run the narrow tests, then `pnpm test`, `pnpm typecheck` and `pnpm lint` (Green evidence: narrow Vitest 81 of 81; `pnpm test` 2023 of 2023 in 133 files; `pnpm typecheck` and `pnpm lint` exit 0)

## 4. Refactor

- [x] 4.1 Review and refactor with tests green: remove the classes of `components/styles.ts` that no screen uses any more, check that no rule moved into a component and no feature imports another (2026-12-09: removed `button`, `input`, `card`, `sectionTitle` and `failure`; the failure box and the compact outline action of the list and the detail became `failureBox` and `compactButton`; no import of another feature, and `lib`, `queries`, `api` and `types` only gained the column titles. Refactor evidence: narrow Vitest 81 of 81, `e2e/my-orders.spec.ts` 17 of 17, `pnpm typecheck` and `pnpm lint` exit 0)

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e` (2026-12-09: all passed; Vitest 2023 of 2023, OpenSpec 26 of 26, e2e 276 of 276; details in the change document)
- [x] 5.2 Check the screens by hand on the local backend (seller, filters, detail with equal and different totals, 390 px, dark theme) and save captures (eight captures, kept outside the repository)
- [x] 5.3 Write `docs/changes/redesign-my-orders.md` with `citi-close-change` (ADR evaluation: not applicable, local and reversible presentation change; index row added)
- [ ] 5.4 Archive with explicit confirmation, after `s2-09-web-my-orders`
