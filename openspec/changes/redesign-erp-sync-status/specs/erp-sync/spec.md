## ADDED Requirements

### Requirement: Run in progress message

When the status response has `running` equal to `true`, the web app SHALL show `Sincronizando com o ERP…` in the frame header and in the status line of the administrator screen, whatever `lastSuccessfulSyncAt` and `erpAvailable` hold, and MUST NOT claim at the same time that the data is synced or that the ERP is down.

#### Scenario: Run in progress after an earlier sync

- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": true, "erpAvailable": true }`
- **THEN** the header shows `Sincronizando com o ERP…` and no `ERP sincronizado em`

#### Scenario: Run ends while the page is open

- **GIVEN** the header shows `Sincronizando com o ERP…`
- **WHEN** 60 seconds pass and the next status has `running` equal to `false` and a new `lastSuccessfulSyncAt`
- **THEN** the header shows `ERP sincronizado em` with the new date and time

### Requirement: Sync state

The web app SHALL derive one state from what the backend reports, and MUST NOT present it as a check of the ERP made at that moment: `running` when a run is in progress; otherwise `failed` when `erpAvailable` is `false` or, on the administrator screen, when the newest run ended `FAILED` or `RATE_LIMITED`; otherwise `unknown` when there is no successful sync or no readable status; otherwise `synced`. Whenever the state is `failed`, the details SHALL add "O estado vem do resultado da última execução, não de uma verificação do ERP neste momento.".

#### Scenario: ERP reported down

- **WHEN** the status has `erpAvailable` equal to `false` and `running` equal to `false`
- **THEN** the state is `failed` and the note about the last execution is shown in the details

#### Scenario: Newest run failed on the administrator screen

- **GIVEN** the status has `erpAvailable` equal to `null` and a previous successful sync
- **WHEN** the newest run of the list, by start time, ended `RATE_LIMITED`
- **THEN** the administrator screen shows the `failed` state with the note, while the header keeps the synced message

#### Scenario: Status unavailable with a failed run

- **GIVEN** the sync status request failed and there is no last good status response
- **WHEN** the newest run of the list ended `FAILED` or `RATE_LIMITED`
- **THEN** the administrator screen shows the `failed` state with the note about the last execution, while the header reports that the sync status is unavailable

#### Scenario: No successful sync

- **WHEN** the status has `lastSuccessfulSyncAt` equal to `null` and `running` equal to `false`
- **THEN** the state is `unknown`

### Requirement: Sync details panel

The status in the frame header SHALL be a button that reports whether it is expanded and opens a panel named "Conexão com o ERP". The panel SHALL show a picture of the integration named by the state ("Sincronizado", "Sincronização em andamento", "Última sincronização falhou" or "Estado desconhecido"), in which only the `running` state moves, and not at all with reduced motion; "Última sincronização bem-sucedida" with `DD/MM/AAAA HH:mm` or "Nenhuma ainda"; and one sentence about the state:

- pending: "Verificando a sincronização…";
- unavailable: "Não foi possível consultar o estado da sincronização agora.";
- `running`: "Uma sincronização está em andamento. Os dados do portal vêm do ERP.";
- `failed`: "A última tentativa de sincronizar com o ERP falhou. O portal continua com os dados já sincronizados.";
- `synced` more than 24 hours after the last successful sync: "A última sincronização foi há mais de um dia.";
- `synced` otherwise: "Os dados do portal foram sincronizados a partir do ERP.";
- `unknown`: "Ainda não há sincronização concluída.".

Only a role whose menu has "Sincronização com o ERP" SHALL see a "Ver execuções" link to `/sincronizacao`, which closes the panel. The panel SHALL close with Escape, returning focus to the button, with a click outside it and when focus leaves it, and SHALL fit a 390 px screen.

#### Scenario: Administrator opens the details

- **GIVEN** an `ADMIN` is signed in and the ERP is synced
- **WHEN** they activate the status in the header
- **THEN** the button reports it is expanded, "Conexão com o ERP" shows the picture named "Sincronizado", the last successful sync, the synced sentence and "Ver execuções", which opens `/sincronizacao`

#### Scenario: Other roles

- **WHEN** a `SELLER`, `MANAGER` or `FINANCE` user opens the details
- **THEN** no "Ver execuções" link is shown

#### Scenario: Old sync

- **WHEN** the last successful sync happened more than 24 hours ago and no run is in progress
- **THEN** the details say "A última sincronização foi há mais de um dia."

#### Scenario: Closing

- **WHEN** the panel is open and the user presses Escape, clicks elsewhere or moves focus out of it
- **THEN** the panel closes, and after Escape the focus is on the status button

#### Scenario: Narrow screen

- **WHEN** the panel is opened at 390 px
- **THEN** it fits the screen with no horizontal page scroll and no accessibility violation

### Requirement: Administrator sync summary

Above the history, the administrator screen SHALL show a panel named "Integração com o ERP" with the integration picture and a status line, followed by four indicators computed only from the status and the runs already loaded, with no additional request:

- "Última sincronização": the last successful sync as `DD/MM/AAAA HH:mm` or "Nenhuma", detailed as "Bem-sucedida";
- "Estado da execução": the newest run by start time as "Em andamento", "Concluída", "Parcial", "Falhou" or "Limite atingido", detailed as its type and start; "—" and "Nenhuma execução registrada" without runs;
- "Duração": the duration of that run as "N s", "N min" or "N min N s", "Em andamento" while it runs, "—" without runs, detailed as "Da última execução";
- "Registros": "N lidos", detailed as "N alterados · M execuções com falha ou parciais no histórico", where M counts the loaded runs that ended `FAILED`, `PARTIAL` or `RATE_LIMITED`.

The indicators SHALL NOT be interactive and MUST NOT change their appearance when pointed at.

#### Scenario: Summary of a finished run

- **GIVEN** the newest run is `AUTOMATIC`, started at `2026-11-27T17:05:00Z`, finished 75 seconds later as `SUCCESS` with 120 read and 7 changed, and two older runs are `PARTIAL` and `FAILED`
- **WHEN** the administrator opens `/sincronizacao` in `America/Maceio`
- **THEN** the indicators show "Concluída" with "Automática · 27/11/2026 14:05", "1 min 15 s", "120 lidos" and "7 alterados · 2 execuções com falha ou parciais no histórico"

#### Scenario: No runs

- **WHEN** the runs endpoint answers `[]`
- **THEN** "Estado da execução" shows "—" and "Nenhuma execução registrada", and "Duração" and "Registros" show "—"

#### Scenario: One request for the screen

- **WHEN** the administrator opens `/sincronizacao`
- **THEN** `api/v1/sync/runs` is requested once for the summary and the table together

#### Scenario: Indicators are not interactive

- **WHEN** the pointer rests on an indicator
- **THEN** its background and text do not change

## MODIFIED Requirements

### Requirement: Sync status is shown on every screen

The web app SHALL show the ERP sync status in the header of the frame, at the top of the workspace of every screen of the signed-in area (every page reached through the role menu, the commercial dashboard included), as the only content of that header. The status SHALL be exposed to assistive technology as a polite live status region and SHALL be a control that opens its details. The sign-in and password creation screens do not show it.

#### Scenario: Status appears on a signed-in page

- **GIVEN** a `SELLER` is signed in and the status endpoint answers successfully
- **WHEN** they open `/clientes`
- **THEN** the frame header shows the sync status message

#### Scenario: Status appears on the administrator pages

- **GIVEN** an `ADMIN` is signed in
- **WHEN** they open `/usuarios`
- **THEN** the frame header shows the sync status message

#### Scenario: Status is not shown on the sign-in screen

- **WHEN** a visitor without a session opens `/entrar`
- **THEN** no sync status message is shown

#### Scenario: Status on the commercial dashboard

- **GIVEN** a `MANAGER` is signed in
- **WHEN** they open `/painel`
- **THEN** the sync status is shown once, in the frame header

### Requirement: Synced message when the ERP is not reported down

When the response has `running` equal to `false`, `erpAvailable` equal to `true` or `null` and a non-null `lastSuccessfulSyncAt`, the web app SHALL show `ERP sincronizado em DD/MM/AAAA HH:mm` in the frame header, and `Sincronizado com o ERP em DD/MM/AAAA HH:mm` in the status line of the administrator screen, with the date and time of `lastSuccessfulSyncAt` in the user's local time zone, 24-hour clock.

#### Scenario: ERP availability unknown with a previous successful sync

- **GIVEN** the user's time zone is `America/Maceio`
- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": false, "erpAvailable": null }`
- **THEN** the header shows `ERP sincronizado em 27/11/2026 14:05`

#### Scenario: ERP available with a previous successful sync

- **GIVEN** the user's time zone is `America/Maceio`
- **WHEN** the status is `{ "lastSuccessfulSyncAt": "2026-11-27T17:05:00Z", "running": false, "erpAvailable": true }`
- **THEN** the header shows `ERP sincronizado em 27/11/2026 14:05`

### Requirement: States without a successful sync

When `lastSuccessfulSyncAt` is `null` and no run is in progress, the web app SHALL show `ERP fora do ar · nenhum dado sincronizado ainda` if `erpAvailable` is `false`, and `Aguardando a primeira sincronização com o ERP` otherwise (`erpAvailable` `true` or `null`). While the first run is in progress it SHALL show the run in progress message.

#### Scenario: No run has finished yet

- **WHEN** the status is `{ "lastSuccessfulSyncAt": null, "running": false, "erpAvailable": null }`
- **THEN** the screen shows `Aguardando a primeira sincronização com o ERP`

#### Scenario: ERP down before any successful sync

- **WHEN** the status is `{ "lastSuccessfulSyncAt": null, "running": false, "erpAvailable": false }`
- **THEN** the screen shows `ERP fora do ar · nenhum dado sincronizado ainda`

#### Scenario: First run in progress

- **WHEN** the status is `{ "lastSuccessfulSyncAt": null, "running": true, "erpAvailable": null }`
- **THEN** the screen shows `Sincronizando com o ERP…`

### Requirement: Status refreshes while the app is open

The web app SHALL request the status again every 60 seconds while a screen is open and SHALL update the message when the answer changes.

#### Scenario: ERP goes down while the user is on a screen

- **GIVEN** the header shows `ERP sincronizado em 27/11/2026 14:05`
- **WHEN** 60 seconds pass and the next status answer has `erpAvailable` equal to `false`
- **THEN** the header shows the outage message without a page reload

### Requirement: Last message is kept when a refresh fails

When a refresh fails after a previous answer was shown, the web app SHALL keep showing the message from the last good answer and MUST NOT replace it with `Status da sincronização indisponível`.

#### Scenario: Refresh fails after a good answer

- **GIVEN** the header shows `ERP sincronizado em 27/11/2026 14:05`
- **WHEN** 60 seconds pass and the status endpoint answers `500`
- **THEN** the header still shows `ERP sincronizado em 27/11/2026 14:05`

### Requirement: Administrator sync screen

The web app SHALL provide a screen titled `Sincronização com o ERP` at `/sincronizacao`, with the subtitle "Acompanhe a cópia dos dados do ERP para o portal.", inside the signed-in area and listed in the administrator menu. Below the summary, the runs SHALL be in a section headed "Histórico de execuções". Only a signed-in `ADMIN` SHALL see it; any other role SHALL see `Você não tem acesso a esta página`, and a visitor without a session SHALL be taken to the sign-in screen.

#### Scenario: Administrator opens the screen

- **GIVEN** an `ADMIN` is signed in
- **WHEN** they open `/sincronizacao`
- **THEN** the screen shows a level-1 heading `Sincronização com o ERP`, the subtitle, the summary and the section "Histórico de execuções"

#### Scenario: Another role opens the screen

- **GIVEN** a `SELLER` is signed in
- **WHEN** they open `/sincronizacao`
- **THEN** the screen shows `Você não tem acesso a esta página` and no request to `api/v1/sync/runs` is made
