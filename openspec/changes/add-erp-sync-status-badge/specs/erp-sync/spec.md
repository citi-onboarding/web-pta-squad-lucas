## Purpose

Tells every user of the web app how fresh the ERP data is and whether the ERP is
reachable, and gives administrators visibility into synchronization runs.

## ADDED Requirements

### Requirement: Sync status is shown on every screen

The web app SHALL show the ERP sync status in the top area of every screen
rendered inside the application shell, including the not-found screen. The
status SHALL be exposed to assistive technology as a polite live status region.

#### Scenario: Status appears on the home screen

- **WHEN** a user opens `/` and the status endpoint answers successfully
- **THEN** the top area of the screen shows the sync status message

#### Scenario: Status appears on the not-found screen

- **WHEN** a user opens a route that does not exist
- **THEN** the not-found screen also shows the sync status message in its top area

#### Scenario: Status stays above the route error page

- **WHEN** a route throws while it is rendered inside the application shell
- **THEN** the route error page is shown and the sync status message stays in the top area above it

#### Scenario: Shell failure shows the route error page

- **WHEN** the application shell itself throws
- **THEN** the route error page is shown

### Requirement: Status is read from the open status endpoint

The web app SHALL obtain the status from `GET /api/v1/sync/status`, relative to
the configured API base URL, and MUST NOT send an `Authorization` header or any
token with that request.

#### Scenario: Request carries no credentials

- **WHEN** the status is requested
- **THEN** the request goes to `api/v1/sync/status` under the API base URL without an `Authorization` header

### Requirement: Synced message when the ERP is not reported down

When the response has `erpAvailable` equal to `true` or `null` and a non-null
`lastSuccessfulSyncAt`, the web app SHALL show
`Sincronizado com o ERP em DD/MM/AAAA HH:mm`, with the date and time of
`lastSuccessfulSyncAt` in the user's local time zone, 24-hour clock.

#### Scenario: ERP availability unknown with a previous successful sync

- **GIVEN** the user's time zone is `America/Maceio`
- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": false, "erpAvailable": null }`
- **THEN** the screen shows `Sincronizado com o ERP em 27/11/2026 14:05`

#### Scenario: ERP available with a previous successful sync

- **GIVEN** the user's time zone is `America/Maceio`
- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": false, "erpAvailable": true }`
- **THEN** the screen shows `Sincronizado com o ERP em 27/11/2026 14:05`

### Requirement: Outage message when the ERP is down

When the response has `erpAvailable` equal to `false` and a non-null
`lastSuccessfulSyncAt`, the web app SHALL show `ERP fora do ar · dados de HH:mm`
when the last successful sync happened on the current local day, and
`ERP fora do ar · dados de DD/MM/AAAA HH:mm` otherwise.

#### Scenario: ERP down, data from today

- **GIVEN** the user's time zone is `America/Maceio` and the current time is `2026-11-27T18:00:00Z`
- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": false, "erpAvailable": false }`
- **THEN** the screen shows `ERP fora do ar · dados de 14:05`

#### Scenario: ERP down, data from an earlier day

- **GIVEN** the user's time zone is `America/Maceio` and the current time is `2026-11-28T12:00:00Z`
- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": false, "erpAvailable": false }`
- **THEN** the screen shows `ERP fora do ar · dados de 27/11/2026 14:05`

### Requirement: States without a successful sync

When `lastSuccessfulSyncAt` is `null`, the web app SHALL show
`ERP fora do ar · nenhum dado sincronizado ainda` if `erpAvailable` is `false`,
and `Aguardando a primeira sincronização com o ERP` otherwise (`erpAvailable`
`true` or `null`).

#### Scenario: No run has finished yet

- **WHEN** the status is `{ "lastSuccessfulSyncAt": null, "running": true, "erpAvailable": null }`
- **THEN** the screen shows `Aguardando a primeira sincronização com o ERP`

#### Scenario: ERP down before any successful sync

- **WHEN** the status is `{ "lastSuccessfulSyncAt": null, "running": false, "erpAvailable": false }`
- **THEN** the screen shows `ERP fora do ar · nenhum dado sincronizado ainda`

### Requirement: Status unavailable

When the status request fails (network error, timeout, or non-2xx response) or
the response does not match the contract — including a `lastSuccessfulSyncAt`
without `Z` or a numeric time-zone offset — the web app SHALL show
`Status da sincronização indisponível` and MUST NOT claim the data is synced or
that the ERP is down. The rest of the screen SHALL keep working.

#### Scenario: Status endpoint returns a server error

- **WHEN** `GET /api/v1/sync/status` answers `500`
- **THEN** the screen shows `Status da sincronização indisponível` and the page content still renders

#### Scenario: Response breaks the contract

- **WHEN** the status endpoint answers `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00", "running": false, "erpAvailable": true }`
- **THEN** the screen shows `Status da sincronização indisponível`

#### Scenario: No message while the first answer is pending

- **WHEN** the first status request has not answered yet
- **THEN** the status region shows `Verificando sincronização com o ERP…` and no synced or outage claim

### Requirement: Status refreshes while the app is open

The web app SHALL request the status again every 60 seconds while a screen is
open and SHALL update the message when the answer changes.

#### Scenario: ERP goes down while the user is on a screen

- **GIVEN** the screen shows `Sincronizado com o ERP em 27/11/2026 14:05`
- **WHEN** 60 seconds pass and the next status answer has `erpAvailable` equal to `false`
- **THEN** the screen shows the outage message without a page reload

### Requirement: Last message is kept when a refresh fails

When a refresh fails after a previous answer was shown, the web app SHALL keep
showing the message from the last good answer and MUST NOT replace it with
`Status da sincronização indisponível`.

#### Scenario: Refresh fails after a good answer

- **GIVEN** the screen shows `Sincronizado com o ERP em 27/11/2026 14:05`
- **WHEN** 60 seconds pass and the status endpoint answers `500`
- **THEN** the screen still shows `Sincronizado com o ERP em 27/11/2026 14:05`
