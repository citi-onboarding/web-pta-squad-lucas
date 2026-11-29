---
change_id: add-erp-sync-status-badge
date: 2026-11-28
status: in-progress
owners: []
tags: [erp-sync, status, layout]
related_adrs: [ADR-0001]
openspec_change: openspec/changes/add-erp-sync-status-badge/
---

# ERP sync status badge on every screen

## Objective

Users act on data that the backend copies from the ERP, but the web app gave no
signal of how fresh that copy is or whether the ERP is reachable. This change
shows, at the top of every screen, when the last successful ERP sync happened
and says plainly when the ERP is down.

## Change made

- New feature `src/features/erp-sync/` with the status schema (Zod, validated at
  the endpoint boundary), `getSyncStatus` (receives an injected `ApiClient`),
  the TanStack Query options (key `["erp-sync", "status"]`, 60-second refresh),
  the message rules, and the `LastSyncBadge` component.
- An application shell (`src/app/routes/app-layout.tsx`) renders the badge above
  an `Outlet`, and the existing routes are nested under it so one top area is
  shared by all of them.
- One browser `ApiClient` is created in `src/app/providers.tsx` and provided
  through `src/shared/lib/api/api-client-context.ts` (see ADR-0001).
- The badge file lives in `src/features/erp-sync/components/last-sync-badge.tsx`
  instead of `src/shared/components`, because `architecture.md` forbids domain
  code in shared (see ADR-0001).
- The badge container and typography follow the sign-in and users pages of the
  F01 work (`max-w-5xl px-4`, `text-sm`). The outage state keeps its own amber
  band so it stays clearly visible.
- Playwright is pinned to `pt-BR` and `America/Maceio`, and `vite.config.ts` sets
  `TZ` for tests, so rendered dates are deterministic.

## Resulting behavior

- ERP available with a successful sync: `Sincronizado com o ERP em [data e hora]`
  on a green band.
- ERP down: `ERP fora do ar · dados de [hora]` on an amber band with a stronger
  border and semibold text; color only reinforces the message.
- Remaining contract states (no finished run yet, ERP down without any
  successful sync, status unavailable, pending) have their own messages, defined
  in the spec.
- The status is refreshed every 60 seconds; a failed refresh keeps the last good
  message.
- The badge appears on `/` and on the not-found route. The route error page
  replaces the shell and does not show it (out of scope in the proposal).
- The `running` field is validated but not displayed.

## Impact

- **Routes and layout:** all routes are now children of a layout route; the paths
  themselves did not change.
- **API:** consumes the open `GET /api/v1/sync/status`; no credentials, relative
  path, no `VITE_*` value added. The backend PR `S1-03-erp-sync` was not merged
  when the contract was checked against its `openapi.json`.
- **Composition:** `src/app/providers.tsx` now creates the first real
  `ApiClient`. If the F01 branch also provides a client (`getApiClient` with
  `credentials: "include"`), the two compositions must be reconciled after that
  branch merges.
- **Dependencies:** none added.
- **Risk:** a response that breaks the contract is shown as "status unavailable"
  instead of crashing the screen.

## Validations executed

All commands ran on branch `S1-03-erp-sync` on 2026-11-28.

| Command                                           | Result                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `pnpm lint`                                       | exit 0, no findings                                                                                     |
| `pnpm test:coverage`                              | exit 0; Test Files 29 passed (29); Tests 136 passed (136)                                               |
| `pnpm test:coverage` (summary)                    | Statements 98.82% (253/256); Branches 95.71% (134/140); Functions 98.8% (83/84); Lines 98.79% (245/248) |
| `pnpm build` (`pnpm typecheck && vite build`)     | exit 0; 206 modules transformed; `dist/assets/index-BXZt_5kZ.js` 444.27 kB, gzip 136.93 kB              |
| `pnpm test:datetime-timezones`                    | exit 0; Test Files 1 passed (1); Tests 4 passed (4) in each of the two time zones it runs               |
| `pnpm test:e2e`                                   | exit 0; 8 passed (9.7s), including the badge on `/`, on the not-found route, and the outage message     |
| `pnpm verify`                                     | exit 0 (typecheck, lint, 136 tests, spec validation, skills check)                                      |
| `pnpm spec:validate`, part of `verify`            | `change/add-erp-sync-status-badge` passed; Totals: 2 passed, 0 failed (2 items)                         |
| `pnpm format:check`                               | **exit 1**: "Code style issues found in 53 files" (see Not verified)                                    |
| `pnpm exec prettier --check --end-of-line auto .` | "All matched files use Prettier code style!"                                                            |

Test counts are for the whole repository; they are not split per change.

Observed manually on 2026-11-28 with the real backend (Postgres and the real
ERP); screenshots attached to the PR description:

- After a successful manual sync, the badge showed
  `Sincronizado com o ERP em 28/11/2026 20:42` on the home page, in the green
  tone.
- The amber badge `ERP fora do ar · dados de 18:00` was also seen. It was caused
  by a wrong `ERP_API_URL` in the local backend `.env`, not by a real ERP
  outage.

Not verified:

- `pnpm format:check` passing as run by CI. Locally it fails on 53 files, all of
  which have `w/crlf` in `git ls-files --eol` (index `i/lf`), and `core.autocrlf`
  is `true` (system Git config). The same check passes with
  `--end-of-line auto`. It was not run on a clean LF checkout or in CI.
- Automated coverage of the real backend and the real ERP: none. Only the manual
  observations below exist, and they have no recorded command output in this
  repository.
- Screenshots: attached to the pull request description; no image is stored in
  the repository. The amber screenshot was taken before the last layout
  alignment, so it may differ from the current layout.
- Docker image and Nginx behavior: not run, because static delivery and Nginx
  were not changed.
- The 390 px layout of the badge has no automated test.

## Related artifacts

- Proposal: `openspec/changes/add-erp-sync-status-badge/proposal.md`
- Design: `openspec/changes/add-erp-sync-status-badge/design.md`
- Spec: `openspec/changes/add-erp-sync-status-badge/specs/erp-sync/spec.md`
- Tasks: `openspec/changes/add-erp-sync-status-badge/tasks.md`
- ADR: `docs/adr/0001-erp-sync-feature-placement-and-api-client-provision.md`
- Companion change: `docs/changes/add-erp-sync-runs-admin.md`

## Usage

Nothing to configure. The badge needs `VITE_API_URL` to point at a backend that
serves `GET /api/v1/sync/status`.

## Implementation notes

- The manual test used the real backend and the real ERP. The amber
  `ERP fora do ar` state seen during that test was caused by a wrong
  `ERP_API_URL` in the local backend `.env` (the value was cut off). It was not a
  real ERP outage. The outage message is covered by the unit tests and by the
  e2e test with a stubbed `erpAvailable: false` response.
- The change was left `in-progress`: it has not been archived, and archiving
  needs its own explicit confirmation.
- The path of the administrator screen is not part of this change; see
  `add-erp-sync-runs-admin`.
