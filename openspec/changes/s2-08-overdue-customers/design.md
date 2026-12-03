## Context

See `proposal.md` for business context. In `web-pta-squad-lucas`, `src/app/role-access.ts` already maps `/painel` (`"Painel do comercial"`) exclusively to `MANAGER` and `FINANCE`, and existing role-access and Playwright authentication suites verify that `/painel` renders an accessible heading named `"Painel do comercial"`. Features live under `src/features/<feature>/`, receive `ApiClient` by dependency injection, validate responses with Zod, and never import other features.

## Goals / Non-Goals

**Goals:**

- Implement `src/features/overdue-customers/` adhering to single-responsibility boundaries (`types/`, `api/`, `queries/`, `lib/`, `components/`).
- Reproduce the client-approved DistriLux prototype for the `"Clientes em atraso"` tab (summary KPI cards, search box, `"Todas as carteiras"` portfolio selector, ranked table, and inline expandable per-title sub-table with `Título`, `Vencimento`, `Atraso`, and `Valor`).
- Preserve the `Painel do comercial` `<h1>` heading so existing routing and authentication tests remain green without modification.

**Non-Goals:**

- Building the `"Semana"` or `"Evolução mensal"` charts/metrics (placeholder tab state is shown if switched, while `"Clientes em atraso"` is the default active tab for this change).
- Caching query data in external client state stores outside TanStack Query.

## Decisions

### D1: Query key parameterized by `sellerId` plus instant client-side text search

- **Choice:** Use TanStack Query key `["overdue-customers", { sellerId: sellerId ?? null }]` calling `GET /api/v1/overdue-customers` (with `?sellerId=` when selected), while filtering the returned `items` in memory for the `"Buscar cliente"` search input.
- **Rationale:** Matches the backend API contract (`?sellerId=`) and satisfies the code review rule requiring query keys to include every input that changes the HTTP response, while giving instant zero-latency search across the ~10–30 overdue rows.
- **Alternatives rejected:** Omitting `sellerId` from the query key (violates query-key stability rules and serves stale unfiltered data); triggering a network request on every keystroke for a small list.

### D2: Accessible inline row expansion (`aria-expanded`) for overdue receivable details

- **Choice:** Render each customer row with an accessible toggle button (`aria-expanded`) that reveals an immediately following detail `<tr>` containing the 4-column sub-table (`Título`, `Vencimento`, `Atraso`, `Valor`), matching the updated client-approved prototype.
- **Rationale:** Matches the manager's updated prototype screenshot pixel-for-pixel, works cleanly at mobile (`390px`) and desktop widths, and passes axe accessibility checks.
- **Alternatives rejected:** Modal dialog or separate route (diverges from the updated prototype).

### D3: Shared-free BRL formatting and `parseWallClock` date formatting

- **Choice:** Format integer cents with `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` in `src/features/overdue-customers/lib/format-cents.ts` and parse `YYYY-MM-DD` due dates via `parseWallClock` from `@/shared/lib/datetime` per `AGENTS.md`.
- **Rationale:** Prevents timezone off-by-one shifts when formatting `dueDate` in browsers across timezones and respects feature isolation.
- **Alternatives rejected:** `new Date("YYYY-MM-DD")` (shifts to previous day in `America/Recife` `-03:00`!).

### D4: No new ADR required

- **Choice:** Document decisions locally in this change without creating an ADR.
- **Rationale:** Local UI feature following established `contracts` and `erp-sync` patterns with no cross-cutting architectural or dependency changes.

## Risks / Trade-offs

- **[Existing `/painel` tests in `role-access.test.tsx` and `e2e/auth.spec.ts`]** → Mitigation: Keep `<h1>Painel do comercial</h1>` rendered unconditionally at the top of `/painel` and register a default empty `GET /api/v1/overdue-customers` MSW handler in `src/shared/testing/msw/handlers.ts` so generic route tests never hit unhandled MSW requests.
