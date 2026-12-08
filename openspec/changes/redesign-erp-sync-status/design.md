## Context

`src/features/erp-sync` owns the badge, the runs screen and their queries (ADR-0003). The badge now renders in the `status` slot of the frame header (`redesign-app-shell` D4) on every internal page. The backend exposes only `GET api/v1/sync/status` (`lastSuccessfulSyncAt`, `running`, `erpAvailable`) and `GET api/v1/sync/runs`; `erpAvailable` is deduced by the backend from the last run, there is no probe of the ERP, no next run and no per-entity state. The implementation exists in the working tree and was approved in the preview; this change formalizes it.

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec with no new request and no change to the polling of ADR-0003 and `add-erp-sync-status-badge`.

**Non-Goals:** the frame header, starting a run, any backend field.

## Decisions

### D1. One derived state, worded as the result of the last run

`lib/sync-state.ts` maps the status (and, on the administrator screen, the newest run) to `running | synced | failed | unknown`. Every text about `failed` says it comes from the last execution, because the backend does not check the ERP at that moment. Rejected: a fifth "ERP offline" state (the API cannot prove it); reading the runs in the header (needs the admin session and an extra request for every role).

### D2. Details in a popover, not a page

The header status is a disclosure button with a non-modal panel (`role="dialog"`), closed by Escape, outside click and focus loss. Only the application knows which role can open `/sincronizacao`, so `syncPage(user)` in `src/app/role-access.ts` passes the link to the badge; the feature does not read roles. Rejected: a tooltip (not reachable by touch or keyboard with a link inside); a modal dialog (blocks the page for a glance).

### D3. Header text from the shared message

`getSyncStatusMessage` keeps its texts for the administrator status line; the header replaces the synced prefix with "ERP sincronizado em" and shows "Sincronizando com o ERP…" while running. In Refactor the replacement by regular expression becomes an explicit variant of the message function, without changing the texts. The two prefixes differ because João approved "ERP sincronizado em" for the compact header (conversation of 2026-12-05) and the administrator panel kept the long text.

### D4. Summary from loaded data only

`lib/sync-metrics.ts` computes the newest run by `startedAt`, its duration, a short label and the count of problem runs from the list already fetched by the table's query, so the screen still makes one runs request and keeps the 10-second refresh while a run is in progress. Rejected: a summary endpoint (backend change).

### D5. Delta against unarchived bases

`openspec/specs/erp-sync` does not exist; the base requirements are ADDED by `add-erp-sync-status-badge` and `add-erp-sync-runs-admin`, both active. The MODIFIED blocks copy the full requirements with identical headers and keep every base scenario name, adding new ones (the mechanism of `redesign-auth-sign-in-experience` D13). `openspec validate --strict` does not check MODIFIED headers against a base, so the archive order is a hard dependency: `add-erp-sync-status-badge`, `add-erp-sync-runs-admin`, then this change, re-checked in a scratch copy of `openspec/` in Consolidation.

### D6. No ADR

The popover, the derived state and the summary are local to the feature and reversible. ADR-0003 (feature placement and API client) is unchanged.

## Risks / Trade-offs

- [Two prefixes for the same fact, "ERP sincronizado em" and "Sincronizado com o ERP em"] → recorded in the spec; unifying them is a copy decision for João, not a Refactor.
- ["1 execuções" when exactly one run had problems] → the plural is fixed in Green only if João asks; the spec examples avoid the singular.
- [The circuit animation is only seen in motion] → the state is tested by its accessible name; motion is covered by an e2e capture.

## Migration Plan

No migration. Rollback is reverting the merge.
