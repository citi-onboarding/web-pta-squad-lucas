## Why

The historical load (S1-07) cleans the old spreadsheets and records every pending row, discard and ERP divergence, but the administrator sees none of it: "Carga do histórico" is in the `ADMIN` menu and still opens the "under construction" page. The back end now records a summary per file and run and serves the report of the latest run and the detail of each problem (back end change `s3-10-history-load-report`, F12, RN-16, RN-09). This change gives the screen, following the prototype's "Carga do histórico".

## What Changes

- Replace the placeholder of `/carga` ("Carga do histórico", `ADMIN` only) with the report screen. The menu entry, its position and the no-access page for other roles do not change.
- Request `GET api/v1/historical-load/report` once when the screen opens, with the session cookie only.
- Show the latest run's recording time, then one card per spreadsheet with four numbers: "Lidas", "Carregadas" (with "N com correção" under it), "Descartadas" and "Pendentes".
- In each card, list the corrections by type and the problems by type (pending rows, discards and ERP divergences), each with its count and a Portuguese label; an unknown code is shown as the code itself.
- Open a problem to see its row number, its reason and the original spreadsheet row (column and value), fetched from `GET api/v1/historical-load/issues/{id}`.
- Handle loading, failure with retry, no run recorded yet, `401`, `403`, `404` of a problem, and a response outside the contract.

### In scope

- The screen, its states, the problem detail, the Portuguese labels, and their tests (unit tests with MSW, Playwright with axe in the light and dark themes).
- Adjusting existing tests that assumed `/carga` is a placeholder.

### Out of scope

- Any back end change.
- Running the load from the screen (the prototype's "Rodar a carga de novo" button) and who ran it ("por Lucas Moura"): the back end records neither.
- History of earlier runs, comparing runs, filters, search, sorting, pagination or export.
- Resolving, editing or hiding a problem.
- Automatic refresh.
- Any change to the menu, other screens, or the no-access page.

## Capabilities

### New Capabilities

- `historical-load`: the administrator report of the latest historical load run: numbers per spreadsheet, corrections and problems by type, and the original row and reason of each problem. The name matches the feature folder `src/features/historical-load`.

### Modified Capabilities

None. The `ADMIN` menu already lists "Carga do histórico" (change `s1-04-web-authentication`, not archived); only what the page shows changes.

## Impact

- **API contract:** consumes `GET /api/v1/historical-load/report` and `GET /api/v1/historical-load/issues/{id}` (back end change `s3-10-history-load-report`, design D5), validated with Zod at the feature boundary. A response outside the contract is a failure, never partly shown.
- **Security and privacy:** the original rows hold customer names, CNPJs and amounts; the screen exists only for `ADMIN`, sends no request for other roles, and logs nothing from the responses.
- **Business:** the administrator checks what the load read, corrected, discarded and left pending, and why, without the terminal output.
- **Operations:** until production runs the load again after the back end deploy, the screen shows "Nenhuma carga registrada".
- **Documentation:** `docs/changes/s3-10-web-history-load-report.md` before archiving. No ADR expected (local, reversible screen).
