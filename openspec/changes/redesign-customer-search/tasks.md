## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-customer-search --strict`

## 2. Red

- [x] 2.1 The developer writes the typing cases in `src/app/customers-search.test.tsx`: title, subtitle, placeholder, "Encontre um cliente" on an empty field, hint only for one character, one request 120 ms after the last keystroke (fake timers: none at 119 ms), Enter at once, erasing to one character clears the results with no request, "Limpar busca" empties and focuses the field
- [x] 2.2 The developer writes the results cases: column headers, code under the name named "Código", status text with the dot hidden from assistive technology, count in the section header and announced, row click opens the card and "Voltar à busca" returns to the same text
- [x] 2.3 The developer writes the state and failure cases: placeholder rows with the announced pending text, empty message and accent hint shown once, 20-result notice, retry in flight with the turning indicator, unavailable action and kept focus
- [x] 2.4 The developer writes the card cases in `src/app/customer-card.test.tsx`: header with name, code, segment and status; "Situação de crédito"; "Sem limite de crédito cadastrado." for a zero limit; CNPJ, city and seller below; overdue count "1 título"/"N títulos", total row with the received overdue amount, order as received; risk note
- [x] 2.5 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, clientes): `customers-search.test.tsx` (11: hint text, debounce, column order, count duplicated by header and live region), `customer-card.test.tsx` (7: heading "Crédito", body rows without the total row, risk text, ERP outage text duplicated), `customer-credit-usage.test.tsx` (1: heading)
- [ ] 2.6 The developer updates Playwright + axe tests in `e2e/customers.spec.ts`: keyboard search and card, "Novo pedido" or its reason, light and dark axe scans at 1280 and 390 px with no horizontal page scroll; failure states never seen in the preview covered only by e2e with mocked answers and a capture — partial: light and dark axe scans and the narrow width run; the search failure states end to end stay pending and are declared in the pull request
- [x] 2.7 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web

## 3. Green

- [x] 3.1 Search page, field with clear, results table, count, states; `SEARCH_RULES.debounceMs` 120 and immediate clearing
- [x] 3.2 Card header, credit section, identity block, overdue table with total, risk block; remove the unused card helpers
- [x] 3.3 Turning indicator in `RequestFailure`
- [x] 3.4 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [ ] 4.1 Review and refactor with tests green (texts kept in `lib/texts.ts`, empty-state icon shared inside the feature) — not run as a separate phase for this change; declared in the pull request

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-customer-search.md` with `citi-close-change` (ADR evaluation: not applicable, design D5)
- [ ] 5.3 Archive only after `s2-02-web-customer-search` (design D4) and with explicit confirmation
