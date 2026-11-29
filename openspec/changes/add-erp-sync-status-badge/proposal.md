## Why

Users act on data that the backend copies from the ERP, but the web app gives no
signal of how fresh that copy is or whether the ERP is reachable. Task 3 (F02
part 3) asks every screen to show when the last successful ERP sync happened
and to say plainly when the ERP is down. This is slice 1 of 2; the administrator
runs screen is `add-erp-sync-runs-admin`.

## What Changes

- Add a sync status indicator at the top of every screen, fed by the open
  endpoint `GET /api/v1/sync/status`.
- With the ERP available it reads `Sincronizado com o ERP em [data e hora]`;
  with the ERP down it reads `ERP fora do ar · dados de [hora]`.
- Define the remaining observable states the contract allows: no finished run
  yet, ERP down without any successful sync, and status unavailable (request
  failed or response broke the contract).
- Refresh the status every 60 seconds while the app is open, keeping the last
  good message if a refresh fails.
- Introduce an application shell so a single top area is shared by all routes
  (today each route renders its own `<main>` and there is no layout).
- Validate the status response at the feature boundary and parse
  `lastSuccessfulSyncAt` as an absolute timestamp.

### Out of scope

- The administrator runs screen, the admin token, and `POST /api/v1/sync/run`
  (slice 2).
- Showing that a run is in progress (`running`) — the field is validated but not
  displayed in this slice.
- Navigation menu, authentication (F01), internationalization, and any change to
  the backend contract.
- The path `src/shared/components/last-sync-badge.tsx` named in the task: the
  badge lives in the feature instead (see design.md D2 and ADR-0003).
- Changing the route error page itself: it stays as it is. The indicator is
  shown above it when a child route throws, because the error element sits on
  the child routes inside the shell.

## Capabilities

### New Capabilities

- `erp-sync`: what the web app shows about the backend's synchronization with the
  ERP — the status indicator on every screen (this change) and, later, the
  administrator runs screen.

### Modified Capabilities

None.

## Impact

- **Business:** users can tell whether the numbers they see are current, and an
  ERP outage stops looking like a bug in our app.
- **Security:** the status endpoint is open; requests carry no credentials. No
  `VITE_*` value is added. The request path stays relative to `VITE_API_URL`.
- **API contract:** consumes `GET /api/v1/sync/status` →
  `{ lastSuccessfulSyncAt: ISO | null, running: boolean, erpAvailable: boolean | null }`
  from backend PR `S1-03-erp-sync` (not merged yet; checked against its
  `openapi.json`: all three fields required, no extra properties). Values are
  observed, not frozen; a response that does not match is shown as "status unavailable", not
  as a crash.
- **Code:** new feature `src/features/erp-sync/`; new layout route in `src/app`;
  first real `ApiClient` instance composed in `src/app` and made available to
  features (none is created today). Unit tests with MSW; Playwright + axe test
  because the change is visible on every route.
- **Dependencies:** none added.
