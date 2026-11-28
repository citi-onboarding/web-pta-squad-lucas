## Why

When data looks stale, an administrator needs to see what the ERP sync actually
did: when each run started, who or what started it, whether it worked, and how
much it read and changed. Task 3 (F02 part 3) asks for a "Sincronização com o
ERP" screen for this. Slice 2 of 2; it builds on `add-erp-sync-status-badge`.

## What Changes

- Add the administrator screen `Sincronização com o ERP` at `/admin/erp-sync`.
- Ask for the provisional admin token on that screen and keep it in memory only
  — never in `localStorage`, `sessionStorage`, cookies, the URL, the bundle, or
  logs. It is gone after a reload or when the tab closes.
- List runs from `GET /api/v1/sync/runs` (Bearer token), newest first, with the
  columns Início, Tipo, Resultado, and Detalhe.
- Map `kind` and `result` to user-facing labels; the "limite atingido" label
  does not promise any retry time.
- Show `errorDetail` as plain text, truncated to 200 characters.
- Handle empty list, run in progress (refresh every 10 s only while one is
  running), rejected token (`401`), and other failures.

### Out of scope

- Starting a run from the screen (`POST /api/v1/sync/run`, `202` / `409`) — kept
  for a later slice unless the requester includes it (see design.md).
- Pagination or a `limit` selector; the backend default of 50 is used.
- Login, roles, or a real session (F01). The token prompt is provisional and is
  removed when F01 lands.
- A navigation menu or link to the screen.
- Any backend change.

## Capabilities

### New Capabilities

- `erp-sync`: adds the administrator runs screen to the capability introduced by
  `add-erp-sync-status-badge`. If that change is archived first, this delta
  becomes a modification of the existing `erp-sync` spec (ADDED requirements,
  no Purpose section).

### Modified Capabilities

None (see note above).

## Impact

- **Business:** administrators can diagnose sync problems without backend access.
- **Security:** the admin token is a privileged credential handled in the browser.
  It is typed by the administrator, held only in memory, sent only as
  `Authorization: Bearer` to the sync runs endpoint, and discarded on `401`.
  Nothing secret is added to the repository or to `VITE_*`. The screen is
  reachable by anyone; protection is the backend's token check. Requests stay
  relative to `VITE_API_URL`.
- **API contract:** consumes `GET /api/v1/sync/runs` →
  `Array<{ id, kind: "AUTOMATIC" | "MANUAL", startedAt, finishedAt | null,
result: "SUCCESS" | "PARTIAL" | "FAILED" | "RATE_LIMITED" | null, recordsRead,
recordsChanged, errorDetail | null }>` from backend PR `S1-03-erp-sync`
  (not merged; checked against its `openapi.json`: all fields required, no extra
  properties, `401` for missing credentials). Unknown enum values fail
  validation. The backend retries failed runs every 30 minutes (confirmed by
  the requester); the UI does not state that interval.
- **Code:** new route in `src/app`, new screen, schema, fetcher, and query in
  `src/features/erp-sync`, an in-memory admin token holder composed in
  `src/app` (ADR-0002). Unit tests with MSW; Playwright + axe for the new route. ADR for
  the provisional token handling.
- **Dependencies:** none added.
