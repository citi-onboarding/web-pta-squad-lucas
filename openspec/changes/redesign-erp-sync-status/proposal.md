## Why

With the redesigned frame (`redesign-app-shell`) the ERP status moved from a strip above the menu to the frame header, and João approved a richer reading of the integration: the status says when a run is in progress, opens a small panel that explains the state, and the administrator screen summarizes the last run before the history. This change specifies that part of the web redesign approved on 2026-12-06.

## What Changes

- **Status in the frame header (BREAKING for copy and tests):** the synced message reads "ERP sincronizado em DD/MM/AAAA HH:mm"; a run in progress reads "Sincronizando com o ERP…" instead of the last sync time or "Aguardando a primeira sincronização com o ERP".
- **Details panel:** the status is a button that opens "Conexão com o ERP": a picture of the integration, the last successful sync, one sentence about the state and, for administrators only, "Ver execuções".
- **Administrator screen:** a subtitle, an integration panel with the same picture and status line, four indicators of the last run (last successful sync, run state, duration, records) and the history in a "Histórico de execuções" section. The table columns, labels, refresh and states are unchanged.
- **Indicators are not interactive:** no hover change on them.

### In scope

The status texts and the details panel on every internal page, the administrator screen summary, and the state derived from what the backend reports (status and runs).

### Out of scope

- Probing the ERP on its own, a next-run time, a per-entity state or starting a run: the API does not offer them.
- The frame header itself (`redesign-app-shell`).
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `erp-sync`: modifies "Sync status is shown on every screen", "Synced message when the ERP is not reported down", "States without a successful sync", "Status refreshes while the app is open", "Last message is kept when a refresh fails" (`add-erp-sync-status-badge`) and "Administrator sync screen" (`add-erp-sync-runs-admin`); adds the run-in-progress message, the details panel and the administrator summary. `erp-sync` has no consolidated spec yet; see design D5.

## Impact

- **Business:** users see at once when the data is being refreshed and why it may be stale; administrators reach the runs from any page.
- **Security:** no new data; the link to the runs is offered only to the role that can open them, and the server still refuses the runs to other roles. Server error details stay plain text.
- **API contract:** unchanged. Consumes `GET api/v1/sync/status` and `GET api/v1/sync/runs` as before; the screen reuses the runs query of the table (one request).
- **Code:** `src/features/erp-sync` (badge, popover, circuit, runs screen, `sync-state`, `sync-metrics`), `src/app/role-access.ts` (`syncPage`), `src/shared/components/metric-group.tsx`, tests and e2e of the status and the runs.
