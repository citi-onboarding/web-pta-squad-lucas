## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-erp-sync-status --strict`

## 2. Red

- [x] 2.1 The developer writes `src/features/erp-sync/__tests__/sync-state.test.ts`: `running` first, `failed` from `erpAvailable: false` and from a newest `FAILED`/`RATE_LIMITED` run, `unknown` without a successful sync or a readable status, `synced` otherwise
- [x] 2.2 The developer writes `src/features/erp-sync/__tests__/sync-metrics.test.ts`: newest run by start time whatever the order, durations "45 s", "2 min", "1 min 15 s" and null while running, short labels, problem count
- [x] 2.3 The developer extends `last-sync-badge.test.tsx`: "ERP sincronizado em", "Sincronizando com o ERP…" with and without an earlier sync, the details panel (expanded state, name, picture name per state, last sync or "Nenhuma ainda", every state sentence, the over-a-day sentence, the failure note), "Ver execuções" only with a link given, closing by Escape with focus back, outside click and focus loss
- [x] 2.4 The developer extends `sync-runs-screen.test.tsx`: subtitle, "Integração com o ERP" status line, the four indicators of the spec scenarios, "—" without runs, one runs request, "Histórico de execuções"; indicators without a hover class
- [x] 2.5 The developer extends `src/app/erp-sync-pages.test.tsx`: status once in the frame header on `/clientes`, `/usuarios` and `/painel`; "Ver execuções" only for `ADMIN`
- [x] 2.6 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, erp-sync): `erp-sync-pages.test.tsx` (2), `last-sync-badge.test.tsx` (8: header prefix, visible text duplicated by the live region, running message), `sync-runs-screen.test.tsx` (2: "Parcial" and "Em andamento" also in the indicators)
- [x] 2.7 The developer updates Playwright + axe tests `e2e/erp-sync-status.spec.ts` and `e2e/erp-sync-runs.spec.ts`: header text, details panel opened by keyboard, "Ver execuções" for the administrator, panel at 390 px, summary, light and dark axe scans; states never seen in the preview (failed run, rate limit, first run in progress) covered only by e2e with mocked answers and a capture
- [x] 2.8 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web
- [x] 2.9 Reproduce the `FAILED` and `RATE_LIMITED` precedence when the status is unavailable through the state function and the administrator screen, and record the failing tests against the preview

## 3. Green

- [x] 3.1 `sync-state` and `sync-metrics`
- [x] 3.2 Badge with the header texts and the details panel; `syncPage` in `role-access.ts`
- [x] 3.3 Runs screen: subtitle, integration panel with the circuit, indicators, "Histórico de execuções" section
- [x] 3.4 `MetricGroup` without hover on its indicators
- [x] 3.5 Run the narrow tests, then `pnpm test` and `pnpm typecheck`

## 4. Refactor

- [x] 4.1 Replace the prefix replacement by an explicit message variant (design D3) and review with tests green

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`
- [x] 5.2 Write `docs/changes/redesign-erp-sync-status.md` with `citi-close-change` (ADR evaluation: not applicable, design D6)
- [ ] 5.3 Archive only after `add-erp-sync-status-badge` and `add-erp-sync-runs-admin` (design D5) and with explicit confirmation
