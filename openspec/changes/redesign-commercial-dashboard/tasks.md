## 1. SDD

- [x] 1.1 Write proposal, delta specs, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-commercial-dashboard --strict`
- [x] 1.3 Confirm with João the behaviour for `FINANCE` when the contracts list is refused or allowed (design, risks)

## 2. Red

- [x] 2.1 The developer writes `src/features/contracts/__tests__/contract-notices.test.ts`: `summarizeContractNotices` counts only `NOTIFY_BY` and `NOTICE_OVERDUE` and picks the nearest `NOTIFY_BY` deadline; `describeContractNotices` gives "2 até 15/12 e 1 com prazo vencido", each part alone, and "Nenhum aviso pendente"
- [x] 2.2 The developer writes the banner cases in `src/app/weekly-revenue.test.tsx`: "3 avisos pedem ação · 3 contratos para avisar" and "1 aviso pede ação · 1 contrato para avisar", "Ver contratos" opens `/contratos` with no filter, banner hidden with nothing pending, while loading and on a contracts failure, banner above the tabs on both tabs
- [x] 2.3 The developer writes the weekly card cases: "Semana atual · interval", main figure, "+Y%"/"−Y%" with "em relação à semana anterior" and the rise or fall colour, "Sem variação em relação à semana anterior", "Semana anterior sem faturamento", "Sem faturamento nas duas semanas", no percentage when the API answers `null`, previous week and "Diferença" with sign, no in-progress notice
- [x] 2.4 The developer writes the risk card case: "Clientes em risco" shows "—", "Classificação indisponível no momento" and no number, band or action
- [x] 2.5 The developer writes the pending panel cases: values and details of the three cells, clicking the overdue cell selects the "Clientes em atraso" tab, "Ver contratos" opens `/contratos`, "Pedidos no financeiro" unavailable with no shortcut, "Carregando…" and "Indisponível no momento" per cell, hover class only on cells with a shortcut, overdue figure unchanged by another week
- [x] 2.6 The developer writes the breakdown cases: seller column header, count, descending order, bars from zero on the leader's scale with the leader amber and the others navy, state name with code and unknown code as received, both empty messages
- [x] 2.7 The developer writes the week selection cases: "Escolher a semana" names the week, a chosen Wednesday requests its Monday, "Próxima semana" unavailable on the current week, "Voltar à semana atual" appears and returns
- [x] 2.8 The developer writes `src/features/dashboard/__tests__/revenue-format.test.ts` for `weekRangeLong`, `weekRangeShort` and `stateName`
- [x] 2.9 The developer writes the header cases in `src/app/overdue-customers-access.test.tsx`: sr-only heading "Painel do comercial", greeting, sentence per tab, "Semana" current, "Evolução mensal" unavailable, ERP status once in the frame header
- [x] 2.10 The developer writes the overdue cases in `src/features/overdue-customers/__tests__/overdue-customers-page.test.tsx`: indicators from visible rows ("em 1 carteira", "0 dias", "Sem títulos vencidos"), "Sem carteira", the four orderings with stable ties, ordering with a search, no request on ordering, error text and retry, indicators without hover
- [x] 2.11 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, dashboard/atrasados): `overdue-customers-access.test.tsx` (4), `weekly-revenue.test.tsx` (19: new wording, the old regions "Faturamento da semana" and "Clientes em atraso" replaced by "Faturamento semanal" and "Pendências operacionais", the contracts endpoint mocked with MSW, greeting, retry cases investigated first), `overdue-customers-page.test.tsx` (1: subtitle)
- [x] 2.12 The developer updates Playwright + axe tests `e2e/dashboard.spec.ts` and `e2e/overdue-customers.spec.ts`: order of the blocks at 1280 px and stacked at 390 px with no horizontal scroll, banner shown and hidden, "Ver contratos" from the banner and the panel, overdue cell opening the tab by pointer and by keyboard, unavailable risk and finance states, week selection, ordering, light and dark axe scans
- [x] 2.13 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web

## 3. Green

- [x] 3.1 `contract-notices.ts` and `use-contract-notices.ts` in `src/features/contracts`, banner and header in `dashboard-page.tsx`
- [x] 3.2 Weekly view: selector, `WeeklyComparison`, `ChurnRiskCard`, `PendingPanel`, sellers and states; remove `revenue-cards.tsx` and `overdue-summary-card.tsx`
- [x] 3.3 Overdue page: indicators, section, ordering
- [x] 3.4 `MetricGroup` without hover
- [x] 3.5 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [x] 4.1 Review and refactor with tests green (remove the duplicated comment in `weekly-revenue-view.tsx`, skeletons shared where they repeat, no feature-to-feature import: the overdue pending item and the contract notices are composed in `dashboard-page.tsx`, and the notice summary lives in `src/features/contracts`)

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-commercial-dashboard.md` with `citi-close-change` (ADR evaluation: not applicable, design D8)
- [ ] 5.3 Archive only after `s2-07-revenue-dashboard` and `s2-08-overdue-customers` (design D7) and with explicit confirmation
