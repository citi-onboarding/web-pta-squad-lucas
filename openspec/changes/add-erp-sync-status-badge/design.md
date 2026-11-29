## Context

See proposal.md — Why. Current state of the repository that shapes the approach:

- `src/app/router.tsx` has two routes (`/` and `*`), each rendering its own
  `<main>`. There is no layout route, so "top of every screen" has no home yet.
- `src/shared/lib/api/create-client.ts` provides `createApiClient`
  (relative-path guard, timeout, `ApiError` / `ApiContractError`, optional
  `getAuthHeaders` / `onUnauthorized`); `client.ts` wraps it with
  `env.VITE_API_URL`. Nothing in `src/` creates a client instance yet, and
  `src/features/example` is never rendered with live data.
- `src/shared/lib/datetime.ts` offers `parseAbsolute` / `parseWallClock`; there
  is no formatting helper. `src/shared/components/` does not exist.
- The Query client defaults are `staleTime: 60_000`, `retry: 1`,
  `refetchOnWindowFocus: false`.
- ESLint boundaries enforce `app → features → shared`; `shared` must not import
  features.

## Goals / Non-Goals

**Goals:**

- One feature, `src/features/erp-sync`, owning the status schema, fetcher,
  query options, message rules, and the indicator.
- One shared shell in `src/app` that renders the indicator above every routed
  screen.
- A single, injectable browser `ApiClient` composed in `src/app`.

**Non-Goals:**

- A generic auth layer or token storage (slice 2 handles the admin token).
- A design system or shared component library.

## Decisions

### D1. Feature name `erp-sync`

Business capability, matches the OpenSpec capability path. Slice 2 lives in the
same feature, so the schema/format helpers are reused without cross-feature
imports.

### D2. Where the indicator lives — deviation from the task text

The task names `src/shared/components/last-sync-badge.tsx`. `docs/architecture.md`
says `src/shared` holds domain-independent code and must not import features;
the badge's meaning (ERP, sync) is domain-specific and needs the `erp-sync`
query. **Decision (approved):** the component lives at
`src/features/erp-sync/components/last-sync-badge.tsx`; `src/app` places it in
the shell. The file name from the task is kept; only the folder changes.
Recorded in ADR-0003.

- Rejected: `src/shared/components/last-sync-badge.tsx` as a presentational
  component fed by a feature-side container — puts ERP wording in `shared`
  and splits one small behavior across two layers.
- Rejected: a shared component that fetches the status — violates the boundary.

### D3. Application shell as a layout route

Add `src/app/routes/app-layout.tsx` (`<header>` with the indicator + `<Outlet />`)
and nest `/` and `*` under it in `router.tsx`. Existing pages keep their
`<main>`. The route `errorElement` sits on the child routes inside the shell, so a route that throws still shows the indicator above the error page; the layout route also has its own `errorElement` for a failure in the shell itself. Rejected: rendering
the indicator in `providers.tsx` above `RouterProvider` — it would sit outside
the router and outside any landmark structure the pages own.

### D4. Providing the `ApiClient` to features

Add `src/shared/lib/api/api-client-context.ts` (`ApiClientContext`,
`useApiClient`). `src/app/providers.tsx` creates one `createBrowserApiClient()`
and provides it; tests provide a client built with `createApiClient` pointing
at the MSW origin. Query options keep receiving the client as an argument, as
`gen:feature` scaffolds.

- Rejected: a module-level singleton imported by features — `docs/architecture.md`
  says features must not depend on a global transport singleton.
- Rejected: passing the client as a prop from each route — works for the shell
  but every future screen repeats it.
- This is the first cross-cutting composition of the transport; recorded in
  ADR-0003.
- The context lives in `api-client-context.ts` (context object and hook, no
  JSX) so the Vite refresh lint rule is respected; `src/app` renders
  `<ApiClientContext value={client}>` directly.

### D5. Contract validation and time parsing

`types/sync-status.ts`: Zod object with `lastSuccessfulSyncAt` as
`z.string().transform(parseAbsolute)` (nullable) so the value becomes a
timestamp, `running: z.boolean()`, `erpAvailable: z.boolean().nullable()`.
A string without `Z`/offset fails the schema → `ApiContractError` → "status
unavailable". Rejected: `parseWallClock` — the backend value is an instant, and
guessing a zone would silently shift the displayed time.

### D6. Message rules as a pure function

`lib/sync-status-message.ts` maps `(view, now)` to the exact strings in the
spec, where `view` is `pending`, `unavailable`, or a validated status.
Formatting uses `Intl.DateTimeFormat("pt-BR", …)` in the browser's local time
zone (approved); "same local day" compares local calendar dates. Pure inputs
(including `now`) keep every scenario unit-testable without rendering.
Tests pin the zone: under Vitest only, `vite.config.ts` sets `TZ` to
`America/Maceio` when the variable is not already set (the datetime-timezones script keeps
control of its own runs), and Playwright sets `timezoneId` and `locale`.

### D7. Refresh cadence

`syncStatusQueryOptions(client)`: key `["erp-sync", "status"]` (no inputs vary
the response), `refetchInterval: 60_000`, `staleTime: 60_000`. When a refetch
fails after a previous success TanStack Query keeps the last data, and the view
uses the error only when there is no data (approved: keep the last message).
Rejected: relying on window focus — disabled globally.

### D8. Accessibility

The indicator is `role="status"` (polite). Playwright + axe covers `/` and the
not-found route with the status endpoint stubbed through `page.route`.

## Risks / Trade-offs

- [Backend PR not merged; values are observed] → Schema is the single place to
  adjust; MSW fixtures mirror the observed shapes; contract mismatch degrades to
  "status unavailable" instead of breaking screens.
- [API on another origin (`VITE_API_URL`)] → The status GET is a CORS simple
  request; the backend must still send `Access-Control-Allow-Origin` for the web
  origin.
- [Local time zone differs between users] → Accepted; messages always reflect
  the viewer's clock. Tests pin `TZ`.
- [Polling every 60 s from every open tab] → One small GET per tab per minute;
  acceptable for an internal tool.

## Migration Plan

Not applicable — additive frontend change; rollback is reverting the change.

## Resolved decisions

All six open decisions were approved by the requester: D2 placement in the
feature; copy for the extra states as written in the spec; hour-only on the same
day and full date otherwise; browser time zone with a fixed zone in tests; keep
the last message when a refresh fails; 60-second refresh.
