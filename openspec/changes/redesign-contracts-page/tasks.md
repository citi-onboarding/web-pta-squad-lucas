## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-contracts-page --strict`

## 2. Red

- [x] 2.1 The developer writes the indicator cases in `src/features/contracts/__tests__/contracts-page.test.tsx`: counts by status, counts unchanged by search and filter, absent while loading, on failure and on an empty list, no hover class and not focusable
- [x] 2.2 The developer writes the section cases: "Contratos de fornecimento" with "1 contrato", "N contratos" and "N de M contratos"
- [x] 2.3 The developer writes the search and filter cases: by contract number in another case, by customer code, by customer name, by each status, both together, API order kept, "Nenhum contrato encontrado." announced, no request made
- [x] 2.4 The developer writes the header and legend cases: heading "Contratos e avisos", the new subtitle, "Entenda as situações dos contratos" closed by default and opened by keyboard, the four meanings and the formula line, no disclosure without a list
- [x] 2.5 Update the existing tests broken by the redesign (`ciclo0-falhas.md`): `contracts-page.test.tsx` (1: subtitle), `src/app/role-access.test.tsx` (the `/contratos` heading), `src/app/internal-frame.test.tsx` (the `/contratos` heading) and `src/app/contracts-access.test.tsx` if it reads the heading
- [ ] 2.6 The developer updates Playwright + axe tests in `e2e/contracts.spec.ts`: search and filter by keyboard, legend opened, light and dark axe scans at 1280 and 390 px with no horizontal page scroll — partial: light and dark axe scans and the narrow width run; search and filter by keyboard and the opened legend stay pending and are declared in the pull request
- [x] 2.7 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web

## 3. Green

- [x] 3.1 Header, indicators, section with count, search, filter and legend in `contracts-page.tsx`
- [x] 3.2 Confirm `MetricGroup` has no hover (done in `redesign-commercial-dashboard` 3.4 if that cycle ran first)
- [x] 3.3 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [ ] 4.1 Review and refactor with tests green (filter logic in a pure function under `lib/` if it helps the tests) — not run as a separate phase for this change; declared in the pull request

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-contracts-page.md` with `citi-close-change` (ADR evaluation: not applicable, design D5)
- [ ] 5.3 Archive with explicit confirmation
