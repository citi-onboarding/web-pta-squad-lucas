---
change_id: add-erp-sync-runs-admin
date: 2026-11-28
status: in-progress
owners: []
tags: [erp-sync, admin, runs]
related_adrs: [ADR-0004, ADR-0003]
openspec_change: openspec/changes/add-erp-sync-runs-admin/
---

# ERP sync runs screen for administrators

## Objective

When data looks stale, an administrator needs to see what the ERP sync actually
did: when each run started, what started it, whether it worked, and how much it
read and changed. This change adds the `Sincronização com o ERP` screen.

## Change made

- Route `/sincronizacao`, aligned with the F01 menu link, rendered inside the
  application shell from `add-erp-sync-status-badge`.
- `SyncRunsScreen` asks for a provisional administrator token. The token is
  held in React memory only (ADR-0004) and replaced by session login once F01 is
  merged.
- `getSyncRuns` calls `GET /api/v1/sync/runs` with `Authorization: Bearer`
  through an `ApiClient` built with `getAuthHeaders`. The response is validated
  with Zod at the endpoint boundary; unknown `kind` or `result` values fail
  validation.
- `SyncRunsTable` lists the runs with the columns Início, Tipo, Resultado, and
  Detalhe. Labels for `kind` and `result` live in `lib/sync-run-labels.ts`.
  `errorDetail` is rendered as plain text and truncated to 200 characters.
- Visual alignment with the F01 pages: `rounded-md` buttons (primary uses
  `bg-foreground text-background`), form fields `rounded-md border-zinc-500`,
  title `text-2xl font-semibold`, container `max-w-5xl px-4 py-10`.
- The table is built with `div` elements carrying `role="table"`, `rowgroup`,
  `row`, `columnheader`, and `cell`, as the F01 users page does. Below `md` each
  row is stacked and each value has its label above it; from `md` it is a
  four-column grid.
- The path was changed from `/admin/erp-sync` to `/sincronizacao` in the router,
  the tests, and the OpenSpec artifacts.
- The runs query uses `gcTime: 0`, so admin rows leave the cache when the screen
  is left. The query key still has no credential or session counter (see the
  known limitation in `design.md`).
- Focus: after a `401` it moves to the token field; after a token is submitted it
  moves to the loading status and then to the table (or the empty or error
  message that replaces it).
- `errorDetail` is truncated by characters (`Array.from`), so an emoji at the cut
  is never split.

- **Integration with F01 (pull request #11 review, 2026-11-29):** the screen now uses the session of the signed-in administrator. The admin token form, `SyncRunsPage`, `AppLayout` and `ApiClientContext` were removed; `/sincronizacao` renders `SyncRunsRoute` inside `RolePage` for `ADMIN` only (like `/usuarios`), and a `401` checks the session again and leads to sign-in.

## Resulting behavior

- Without a token the screen shows only the token field; no request to the runs
  endpoint is made.
- With a token, runs are listed newest first, in the order received.
- Empty list: `Nenhuma execução registrada.`
- A run in progress refreshes the list every 10 seconds, only while one is
  running.
- `401` clears the token and the cached rows and shows the rejection message.
- Any other failure shows `Não foi possível carregar as execuções.` with a
  `Tentar novamente` button.
- A rate-limited run has a label that promises no retry time.
- Reloading the page asks for the token again.
- The page still renders when `GET /api/v1/sync/status` fails; the badge then
  shows its unavailable message and the runs still load.

## Impact

- **Routes:** adds `/sincronizacao`. The F01 branch lists the same path in its
  administrator menu and renders a placeholder there; when both merge, the
  placeholder has to give way to this screen and the route has to be reconciled
  with its `RolePage`. The screen is currently reachable by anyone; protection
  is the backend token check.
- **Security:** the administrator token is a privileged credential in the
  browser. It is typed by the administrator, kept only in memory, sent only to
  the runs endpoint, and discarded on `401`. Nothing secret is added to the
  repository or to `VITE_*`.
- **API:** consumes `GET /api/v1/sync/runs`; the backend PR `S1-03-erp-sync` was
  not merged when the contract was checked against its `openapi.json`.
- **Layout:** the badge is not yet integrated into the F01 `RolePage`; that is
  left for after the F01 merge.
- **Dependencies:** none added.

## Validations executed

All commands ran on branch `S1-03-erp-sync` on 2026-11-28.

| Command                                           | Result                                                                                                   |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                                       | exit 0, no findings                                                                                      |
| `pnpm test:coverage`                              | exit 0; Test Files 29 passed (29); Tests 145 passed (145)                                                |
| `pnpm test:coverage` (summary)                    | Statements 98.88% (267/270); Branches 96.05% (146/152); Functions 98.88% (89/90); Lines 98.85% (259/262) |
| `pnpm build` (`pnpm typecheck && vite build`)     | exit 0; 206 modules transformed; `dist/assets/index-B9DZPpjT.js` 444.77 kB, gzip 137.07 kB               |
| `pnpm test:datetime-timezones`                    | exit 0; Test Files 1 passed (1); Tests 4 passed (4) in each of the two time zones it runs                |
| `pnpm test:e2e`                                   | exit 0; 9 passed (9.1s), including the token flow, the runs list, and the wrong-token message            |
| `pnpm verify`                                     | exit 0 (typecheck, lint, 145 tests, spec validation, skills check)                                       |
| `pnpm spec:validate`, part of `verify`            | `change/add-erp-sync-runs-admin` passed; Totals: 2 passed, 0 failed (2 items)                            |
| `pnpm format:check`                               | **exit 1**: "Code style issues found in 52 files" (see Not verified)                                     |
| `pnpm exec prettier --check --end-of-line auto .` | "All matched files use Prettier code style!"                                                             |

Test counts are for the whole repository; they are not split per change.

- **Integration with F01 (2026-11-29):** see tasks 6.1 to 6.4. The manual observations below used the provisional token and predate the integration.

## Observed manually on 2026-11-28

From a manual test with the real backend (Postgres and the real ERP).
Screenshots are attached to the pull request description; none is stored in the
repository.

- At `/sincronizacao`, after typing the administrator token in the form, the
  table loaded from the real backend with the columns Início, Tipo, Resultado,
  and Detalhe.
- Labels seen in the rows: `OK`, `Falhou · vai tentar de novo`, `Automática`,
  and `Pedida por alguém`. Details seen: `665 lidos · 9 alterados` and the error
  text `ERP GET /v1/clientes failed without a response after 5 attempts`. That
  error came from a wrong `ERP_API_URL` in the local backend `.env`, not from a
  real ERP outage.
- This shows that the `Authorization` header and CORS work against the real
  backend.
- At 390 px width the table stacks each run vertically, with the label above the
  value, and stays readable.

Not verified:

- `pnpm format:check` passing as run by CI. Locally it fails on 52 files, all of
  which have `w/crlf` in `git ls-files --eol` (index `i/lf`), and `core.autocrlf`
  is `true` (system Git config). The same check passes with
  `--end-of-line auto`. It was not run on a clean LF checkout or in CI.
- The table at 390 px width: no automated test renders at that width.
- Whether the badge appears at the top of `/sincronizacao`: not checked, because
  the manual screenshots were scrolled.
- Dark mode: not checked.
- The behavior against the real backend and the real ERP has only the manual
  observations above and no recorded command output in this repository.
- Replacement of the token screen by session login: it depends on F01 being
  merged and has not been tried.
- Docker image and Nginx behavior: not run, because static delivery and Nginx
  were not changed.

## Related artifacts

- Proposal: `openspec/changes/add-erp-sync-runs-admin/proposal.md`
- Design: `openspec/changes/add-erp-sync-runs-admin/design.md`
- Spec: `openspec/changes/add-erp-sync-runs-admin/specs/erp-sync/spec.md`
- Tasks: `openspec/changes/add-erp-sync-runs-admin/tasks.md`
- ADRs: `docs/adr/0004-provisional-in-memory-admin-token.md`,
  `docs/adr/0003-erp-sync-feature-placement-and-api-client-provision.md`
- Companion change: `docs/changes/add-erp-sync-status-badge.md`

## Usage

Open `/sincronizacao`, type the administrator token, and choose
`Carregar execuções`. The token is requested again after every reload.

## Implementation notes

- The manual test used the real backend and the real ERP. The amber
  `ERP fora do ar` state seen during that test was caused by a wrong
  `ERP_API_URL` in the local backend `.env` (the value was cut off). It was not a
  real ERP outage.
- The provisional token is kept only in React memory and is replaced by session
  login once F01 is merged. Until then the token form stays by decision
  (ADR-0004).
- The two ADRs of this branch were renumbered to 0003 and 0004 so they do not
  collide with ADR-0001 and ADR-0002 of the F01 branch.
- Starting a run from the screen (`POST /api/v1/sync/run`) is out of scope.
- The change was left `in-progress`: it has not been archived, and archiving
  needs its own explicit confirmation.
