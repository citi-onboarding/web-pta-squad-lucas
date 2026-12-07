## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-order-builder --strict`

## 2. Red

- [x] 2.1 The developer writes `src/features/orders/__tests__/credit-meter.test.ts`: shares of the limit, 60% example, over 100% with the bar capped, base on the available credit without a limit, no base, negative remaining credit
- [x] 2.2 The developer writes the selector cases in `src/app/order-drafts.test.tsx`: "Ficha do cliente", name and code beside the title, list usable when the card fails, "Pedidos em montagem" with the count, "Pedido" + short ID link, total and update in their own cells, row click, empty texts, "Novo pedido" and "Criando novo rascunho…"
- [x] 2.3 The developer writes the product cases: one request 200 ms after "cab" (none at 199 ms), one character keeps the suggestions with no request, Enter searches at once, empty field clears and shows the hint, previous suggestions marked busy while loading, empty and failure texts
- [x] 2.4 The developer writes the items and summary cases in `src/app/order-credit.test.tsx`: "Itens do pedido" with "N de 50 itens", table headers, remove action name, empty texts, save status in the header, summary amounts, "indisponível agora", the three verdicts with their texts, bar and remaining credit hidden on a status block
- [x] 2.5 The developer writes the send action cases in `src/app/order-credit-check.test.tsx`: action present and `aria-disabled` with each of the five reasons, activating it sends nothing, the ERP amount block shows the ERP available credit and the excess
- [x] 2.6 The developer writes the submission cases in `src/app/order-send.test.tsx`: first send replaces the editor and announces "Enviando ao ERP"; "Consultando o ERP" for a wait action; "Pedido registrado com sucesso", "Número no ERP", "Total final no ERP"; "Envio não concluído" and "Resultado ainda não confirmado" with the uncertain note; `SENDING` + `retry-send` without any progress text (design D4); "Voltar" by history and to `/clientes` when opened directly; price review dialog with its table, closing as "Voltar ao pedido"
- [x] 2.7 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, pedidos): `order-credit-check.test.tsx` (10: action present but unavailable), `order-credit.test.tsx` (25: heading "Itens do pedido", excess text found twice), `order-drafts.test.tsx` (14: link name without the total), `order-send.test.tsx` (10: new status texts; keep the regression case of design D4 failing until Green), `my-orders.test.tsx` (1: the builder heading)
- [ ] 2.8 The developer updates Playwright + axe tests `e2e/order-drafts.spec.ts`, `e2e/order-credit.spec.ts`, `e2e/order-credit-check.spec.ts` and `e2e/order-send.spec.ts`: suggestions by keyboard, summary and unavailable reasons, first send, light and dark axe scans at 1280 and 390 px; the states never seen in the preview (sent with an ERP number, ERP refusal, changed prices, current credit block, reduced motion) covered only by e2e with mocked answers and a capture — partial: light and dark axe scans and the narrow width run; suggestions by keyboard, the unavailable reasons end to end and reduced motion stay pending and are declared in the pull request
- [x] 2.9 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web

## 3. Green

- [x] 3.1 Application composition of the customer name, code and credit breakdown in `order-builder-route.tsx`
- [x] 3.2 Selector, product search, items table and line
- [x] 3.3 Summary with the credit meter, animated amounts and the send action with reasons
- [x] 3.4 Submission screen, circuit, "Voltar" and the fix of `sceneOf` for an available recovery (design D4)
- [x] 3.5 Price review dialog; remove `credit-status.tsx` and `status-chip.tsx`
- [x] 3.6 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [ ] 4.1 Review and refactor with tests green (`draft-editor.tsx` split where it helps reading, no rule copied, no feature-to-feature import) — not run as a separate phase for this change; declared in the pull request

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-order-builder.md` with `citi-close-change` (ADR evaluation: not applicable, design D7)
- [ ] 5.3 Archive with explicit confirmation
