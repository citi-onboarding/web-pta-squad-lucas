## Context

See `proposal.md` for motivation and `specs/dashboard/spec.md` for observable requirements.

Currently on `develop`:

- `src/app/routes/role-page.tsx` renders `OverdueCustomersRoute` when `path === "/painel"` (`MANAGER` and `FINANCE`).
- `src/features/overdue-customers/components/overdue-customers-page.tsx` renders a standalone header (`Olá, <firstName>`) and static section list where `"Semana · Em breve"` was a placeholder until `S2-07`.
- `src/features/erp-sync/components/last-sync-badge.tsx` already supports `variant="pill"` (`"ERP sincronizado em dd/MM/yyyy HH:mm"`) backed by `syncStatusQueryOptions` (`refetchInterval: 60_000`).

Per `AGENTS.md`, dependencies flow strictly from `src/app` → `src/features` → `src/shared`, features never import other features, API paths stay relative, external responses are validated with Zod at the feature boundary, and `ApiClient` is injected.

## Goals / Non-Goals

**Goals:**

- Compose `"Semana"` (`src/features/dashboard/`), `"Clientes em atraso"` (`src/features/overdue-customers/`), and `LastSyncBadge` (`src/features/erp-sync/`) inside `src/app/routes/dashboard-page.tsx` so zero cross-feature imports exist.
- Match the approved DistriLux commercial dashboard visual language (`Painel.dc.html`: `#0E1B3D` headings, `#F4A524` amber highlight bars, `#22336A` secondary seller bars, `#F8FAFC` table headers, gender-neutral `"Olá, <firstName>"` greeting) while maintaining zero WCAG 2.1 AA axe violations at desktop and `390 px` mobile viewports.

**Non-Goals:**

- Storing selected week or server totals in external client state stores (local React state / URL search params + TanStack Query keyed by `["dashboard", "weekly-revenue", weekStart]` handle caching cleanly).
- Rendering out-of-scope cards (`Clientes em risco`, `Contratos para avisar`, `Pedidos no financeiro`).

## Decisions

### 1. Composition in `src/app/routes/dashboard-page.tsx` Preserving Feature Isolation

- **Decision:** Replace `OverdueCustomersRoute` in `role-page.tsx` with `DashboardPage` (`src/app/routes/dashboard-page.tsx`). `DashboardPage` renders the shared greeting header (`Olá, <firstName>`), `LastSyncBadge` (`variant="pill"`), and interactive tab list (`Semana` active by default, `Clientes em atraso` button tab, `Evolução mensal · Em breve` disabled). Add an optional `embedded?: boolean` prop to `OverdueCustomersPage` so that when rendered inside `DashboardPage` it omits its duplicate standalone header/tab bar, while its standalone unit tests in `overdue-customers-page.test.tsx` remain 100% intact.
- **Alternatives considered:**
  - _Import `OverdueCustomersPage` or `LastSyncBadge` directly inside `src/features/dashboard`:_ Rejected because `AGENTS.md` strictly forbids one feature importing another feature.

### 2. Query Keying and Automatic Refresh (`refetchInterval`)

- **Decision:** Define `weeklyRevenueQueryOptions(client, weekStart, refreshMs = 60_000)` in `src/features/dashboard/queries/weekly-revenue-query.ts` with `queryKey: ["dashboard", "weekly-revenue", weekStart ?? "current"]`, `staleTime: refreshMs`, and `refetchInterval: refreshMs` (matching `syncStatusQueryOptions` in `erp-sync`). Accepting an optional `refreshMs` parameter lets unit tests verify automatic `refetchInterval` updates deterministically in milliseconds without flaky long timers.
- **Alternatives considered:**
  - _Manual polling with `setInterval` inside `useEffect`:_ Rejected in favor of TanStack Query's native `refetchInterval` as required by the task specification.

### 3. Week Selector UX (`Semana anterior`, `Próxima semana`, `<input type="date">`, `Semana atual`)

- **Decision:** Provide both one-click step buttons (`Semana anterior` / `Próxima semana`, shifting the current response's `weekStart` by `-7` / `+7` calendar days) and a labeled `<input type="date" aria-label="Semana de referência">` (plus a `"Semana atual"` reset button whenever a custom week is selected). Calendar arithmetic parses `YYYY-MM-DD` strings via UTC calendar parts (`YYYY-MM-DDT00:00:00` with `parseWallClock` from `@/shared/lib/datetime`) so local browser time zones never shift dates.
- **Alternatives considered:**
  - _Fixed dropdown of recent 4 weeks only:_ Rejected because users and reviewers must inspect September historical weeks and the week crossing `2026-10-01` (`2026-09-28` to `2026-10-04`) regardless of how far in the future "today" is.

### 4. ADR Evaluation

- **Decision:** No ADR is needed. All architectural patterns (`src/app` feature composition, `ApiClient` injection, Zod boundary validation, TanStack Query `refetchInterval`, and `parseWallClock` calendar handling) follow established repository conventions and are local to `/painel`.

## Risks / Trade-offs

- **[Risk] Existing `e2e/overdue-customers.spec.ts` assumed `/painel` opened directly on `"Clientes em atraso"`** → **Mitigation:** Update `e2e/overdue-customers.spec.ts` to click the `"Clientes em atraso"` tab after navigating to `/painel`, and add `e2e/dashboard.spec.ts` covering the default `"Semana"` view, week selection, tab switching, role denial, and axe WCAG 2.1 AA checks across viewports.
- **[Risk] Color contrast in dark and light modes (WCAG 2.1 AA)** → **Mitigation:** Use high-contrast text tokens (`#0E1B3D`, `#4A5672`, `#93520A`, `#B42318`, `#067647` with explicit `dark:` counterparts) and verify with `@axe-core/playwright` in both `internal-frame.spec.ts` (dark mode) and `dashboard.spec.ts`.

## Approved visual refinement

Keep the existing revenue calculations, API validation, week selection, and query keys. Restyle the revenue card with a decorative trend arrow, amber and pale-blue comparison bars, signed comparison wording, and the previous-week total. Use responsive desktop grids with blank reserved cells hidden from assistive technology.

Compose the overdue summary through the application route and pass it into the weekly layout as a React node. The overdue feature owns its summary and reuses its existing query and validated response. Sum item overdueCents and count items across all portfolios. Keep current debt independent of revenue week selection. Preserve the existing feature dependency direction and avoid additional endpoints or dependencies. This is a local composition following established patterns and requires no new ADR.
