## Why

Commercial management (`Fernanda`) and finance (`Sérgio`) need to open `/painel` every Monday and immediately see the week's revenue compared against the prior week, broken down by seller and by state, with week selection and automatic ERP synchronization updates instead of assembling spreadsheets manually (`F13`).

## What Changes

- Deliver the **`"Semana"`** section as the default view on `/painel` (`src/app/routes/dashboard-page.tsx`) alongside interactive switching to the existing **`"Clientes em atraso"`** section (`S2-08`) and the **`LastSyncBadge`** synchronization pill.
- Add `src/features/dashboard/` (`api/get-weekly-revenue.ts`, Zod schemas, TanStack Query options with `refetchInterval`, `components/revenue-cards.tsx`, `components/revenue-tables.tsx`, and week-selection controls) aligned visually with the DistriLux commercial dashboard prototype.
- Display the weekly revenue card (formatted BRL total, percentage variation vs. previous week or zero-baseline notice, and current-vs-previous week comparison bars), the seller revenue breakdown, and the state revenue share table (`Estado`, `Faturamento da semana`, `Participação`).
- Enable choosing any week (including September historical weeks, weeks crossing `01/10/2026`, and October/November ERP weeks) and automatically refreshing revenue and ERP sync timestamp on a recurring interval.

### In Scope

- `src/features/dashboard/` feature module (API boundary validation with Zod, TanStack Query `refetchInterval` query options, BRL/percentage/date-range formatters, `revenue-cards.tsx`, `revenue-tables.tsx`, and week selector).
- `src/app/routes/dashboard-page.tsx` composing `"Semana"`, `"Clientes em atraso"`, and `LastSyncBadge` on `/painel` while keeping `MANAGER` and `FINANCE` role guards intact.
- Vitest + Testing Library + MSW unit/integration tests and Playwright + axe end-to-end accessibility tests (updating `e2e/overdue-customers.spec.ts` for the `"Clientes em atraso"` tab switch and adding `e2e/dashboard.spec.ts`).

### Out of Scope (Non-Goals)

- Cards and banners belonging to separate tasks or future sprints (`"Clientes em risco"` donut chart `F27`, `"Contratos para avisar"` summary card, `"Pedidos no financeiro"` summary card, and `"Evolução mensal"` tab).
- Backend aggregation and deduplication logic (tracked in the companion `s2-07-revenue-dashboard` change in `backend-pta-squad-lucas`).

## Capabilities

### New Capabilities

- `dashboard`: Commercial dashboard weekly revenue view (`"Semana"`) with week-over-week comparison, seller and state breakdowns, week selection, automatic ERP sync refresh, and tab navigation on `/painel` for managers and finance users.

### Modified Capabilities

<!-- None -->

## Impact

- **Business:** Gives `Fernanda` and `Sérgio` live weekly revenue totals, week-over-week comparison, seller rankings, and state shares directly on `/painel` in under 3 seconds.
- **API Contract:** Consumes `GET /api/v1/dashboard/weekly-revenue` (and optional `?weekStart=YYYY-MM-DD`) plus `GET /api/v1/sync/status` via relative paths, validating responses at the feature boundary.
- **Security:** Preserves `/painel` access strictly for `MANAGER` and `FINANCE` (`SELLER` and `ADMIN` see `"Você não tem acesso a esta página"`); triggers identity re-check on `401` responses; embeds no secrets or tokens.
- **Dependencies:** None — built with existing React 19, TanStack Query, Zod 4, Tailwind CSS 4, Vitest, MSW, and Playwright stack.

## Approved visual refinement

- Match the weekly revenue prototype with an upper-right trend arrow, compact comparison wording, date-range bars, and both weeks' totals. Reserve the right desktop half for the future risk card.
- Include the current overdue-customer summary below seller revenue, reusing the existing overdue endpoint. Reserve two blank desktop columns for future contract and finance-order summaries. State revenue follows this row.
- Existing role restrictions and API contracts apply. This refinement consumes the existing overdue endpoint across all portfolios.
