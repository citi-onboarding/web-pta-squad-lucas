---
change_id: redesign-erp-sync-status
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, erp-sync, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-erp-sync-status/
---

# ERP status in the frame header and run summary for administrators

## Objective

Show the ERP status in the redesigned frame header with a run-in-progress message and a details panel, and summarize the last run on the administrator screen, as approved by João on 2026-12-06.

## Change made

`src/features/erp-sync` derives one state from `GET api/v1/sync/status` and `GET api/v1/sync/runs` (`sync-state`), worded as the result of the last run. The badge became a button that opens the "Conexão com o ERP" popover with the integration picture, the last successful sync, a sentence about the state and, for `ADMIN` only, "Ver execuções". The administrator screen adds a subtitle, the integration panel and four indicators of the last run (`sync-metrics`) above "Histórico de execuções", reusing the runs query of the table. Message variants for the header and the administrator screen come from one generator.

## Resulting behavior

- The header reads "ERP sincronizado em DD/MM/AAAA HH:mm", or "Sincronizando com o ERP…" while a run is in progress.
- A failed or rate-limited last run prevails over an unavailable status answer; a run in progress prevails over both.
- The status opens the details panel by pointer or keyboard; only administrators see "Ver execuções".
- The administrator screen shows the last successful sync, the run state, its duration and its records before the unchanged history table.
- The indicators do not react to the pointer.

## Impact

- **Polling:** unchanged (ADR-0003, `add-erp-sync-status-badge`); the administrator summary adds no request.
- **Security:** the link to the runs is offered only to `ADMIN`; the server still refuses the runs to other roles.
- **Copy (breaking for tests):** the synced message and the waiting message changed.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 2)

| Phase              | Where               | Result                                                                                                         |
| ------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------- |
| Red                | base `.develop-web` | Vitest 43 failed, 19 passed; Playwright + axe 8 failed, 5 passed                                               |
| Red                | preview             | Vitest 62 of 62; Playwright + axe 13 of 13                                                                     |
| Green              | preview             | Vitest 111; Playwright + axe 13; a direct reproduction showed that an unavailable status hid a failed last run |
| Red (complement)   | preview             | the precedence scenario added to the spec: 4 Vitest and 1 Playwright failures for the expected reason          |
| Green (complement) | preview             | Vitest 115; Playwright + axe 14                                                                                |
| Refactor           | preview             | message variants made explicit; the same 115 Vitest and 14 Playwright + axe tests green                        |

### Consolidation gates

Run on 2026-12-07, Linux, Node 22, on `chore/app-shell-redesign` (base `590e7bb`), with the eight sibling `redesign-*` changes together in the working tree.

| Command                                                                                       | Result                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm format:check`                                                                           | `All matched files use Prettier code style!`                                                                                                                                                                       |
| `pnpm verify`                                                                                 | `tsc --noEmit` and `eslint .` clean; Vitest 1324 of 1324 in 112 files; `openspec validate --all --strict` 21 passed, 0 failed; `skills:check` 7 `citi-*` skills mirrored and 6 `openspec-*` skills in both targets |
| `pnpm test:coverage`                                                                          | 1324 of 1324; all files 81.48 % statements, 92.16 % branches, 88.72 % functions, 81.84 % lines                                                                                                                     |
| `pnpm build`                                                                                  | built; Vite warns about chunks above 500 kB (`index` 687.65 kB, 202.16 kB gzip)                                                                                                                                    |
| `VITE_API_URL=http://127.0.0.1:1/ pnpm test:e2e`, every API response intercepted by the tests | 237 of 237 in 10.3 min, with the axe scans of the internal pages in the light and in the stored dark appearance                                                                                                    |
| `docker build` and `docker run` of the image, then `curl -sI`                                 | `/health.json` 200 `application/json`; the PDF.js worker `.mjs` 200 `text/javascript` with the immutable cache; a missing `.mjs` 404; `/triagem` 200 `text/html`                                                   |

**TDD deviation, declared.** The redesign was first built as a visual preview that João approved on 2026-12-06, before its specs existed. The Red phase was therefore proven by running the new tests against the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code), and against the preview where noted. The commits keep specs, tests and code apart for each cycle.

**Coverage complement, 2026-12-07.** A scenario by scenario audit of cycles 4 to 6 found scenarios with partial or no test. The missing Vitest cases were written afterwards and run against the base worktree: contracts and triage 66 of 150 failed on the base and 150 of 150 pass here; customers and users 77 of 173 failed on the base and 173 of 173 pass here; orders 33 of the 35 new cases failed on the base (the 2 that passed check texts the base already had) and all pass here. The whole cycle 4 to 6 Vitest set failed 89 times and passed 282 times on the base. The dark e2e scans of users were found to follow the system preference, which the portal ignores (ADR-0007); they now store the dark choice before loading and assert `data-theme="dark"`.

**Still declared, not automated:** keyboard-only paths end to end (searches, filters, the legend, the suggestions), the drop and every customer outcome of the triage end to end, and reduced motion end to end. Vitest covers their behaviour; jsdom does not open a `<summary>` by Enter.

## Related artifacts

- Proposal: [`proposal.md`](../../openspec/changes/redesign-erp-sync-status/proposal.md)
- Delta spec: [`specs/erp-sync/spec.md`](../../openspec/changes/redesign-erp-sync-status/specs/erp-sync/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-erp-sync-status/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-erp-sync-status/tasks.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through the portal menu as before.

## Implementation notes

- The delta copies requirements of the unarchived bases `add-erp-sync-status-badge` and `add-erp-sync-runs-admin` (design D5).
- ADR decision: not applicable. The popover, the derived state and the summary are local to the feature and reversible; no boundary, dependency or invariant changed, and ADR-0003 still holds.
- The singular "1 execuções" stays as recorded in the design, pending a request from João.
