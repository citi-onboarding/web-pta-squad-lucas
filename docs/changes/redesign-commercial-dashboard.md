---
change_id: redesign-commercial-dashboard
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, dashboard, overdue-customers, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-commercial-dashboard/
---

# Commercial dashboard with weekly tab, notices and pending items

## Objective

Turn `/painel` into one page with tabs, a notices banner, a weekly revenue card with one protagonist figure, pending items that lead to where the work is, and a sortable overdue table, as approved by João in the revised preview of 2026-12-06.

## Change made

`src/app/routes/dashboard-page.tsx` composes the page: it takes the contract notices from `src/features/contracts` (`contract-notices`, `use-contract-notices`) and the overdue summary from `src/features/overdue-customers`, and passes both pending items to the weekly view, so that `dashboard` imports no other feature. `src/features/dashboard` gained `alerts-banner`, `weekly-comparison`, `churn-risk-card` and `pending-panel`; the comparison chart and the red overdue card were removed. `src/features/overdue-customers` computes its three indicators from the visible rows and orders the table in the browser. The metric skeleton is shared in `src/shared/components/metric-group-skeleton.tsx`.

## Resulting behavior

- The header greets "Olá, <first name>", follows the selected tab, and shows the notices banner only when contracts need a notice ("Ver contratos").
- "Semana" shows the current week as the main figure with the variation in percent and an arrow, the previous week and the difference in its semantic colour.
- "Clientes em risco" and "Pedidos no financeiro" show an explicit unavailable state: no endpoint offers them yet, and no figure is invented.
- "Pendências operacionais" opens the overdue tab or `/contratos`; the whole cell is the shortcut.
- Sellers have a column header and bars on the leader's scale (leader amber); states sit beside them.
- "Clientes em atraso" orders by largest or smallest delay or amount; at 390 px the table scrolls inside its region.
- `FINANCE` does not see the contracts notice or shortcut, because the contracts endpoint answers `403` to that role.

## Impact

- **API:** the dashboard also reads the contracts endpoint already used by `/contratos` (same query and cache). Backend contract `d394102` confirms `403` for `FINANCE`.
- **Backend dependencies:** customers at risk (F27/S2-05, `churn_risks` has no endpoint) and orders waiting for finance stay unavailable until the backend exposes them.
- **Copy and layout (breaking for tests):** the subtitle, the dashboard's own ERP status and the comparison chart are gone.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 3)

| Phase    | Where               | Result                                                                                                                                                                      |
| -------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Red      | base `.develop-web` | Vitest 36 failed, 16 passed; Playwright + axe 9 failed, 7 passed                                                                                                            |
| Red      | preview             | Vitest 52 of 52; Playwright + axe 2 failed after the animations settled: 163 px of horizontal page scroll at 390 px and a 4.47:1 contrast on the expanded instalment number |
| Green    | preview             | the overdue table scrolls inside its region and the instalment number uses the secondary text token; Vitest 52, Playwright + axe 16                                         |
| Refactor | working tree        | the metric skeleton extracted to `metric-group-skeleton.tsx` for both tabs; covered by the consolidation gates below                                                        |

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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-commercial-dashboard/proposal.md)
- Delta spec: [`specs/dashboard/spec.md`](../../openspec/changes/redesign-commercial-dashboard/specs/dashboard/spec.md)
- Delta spec: [`specs/overdue-customers/spec.md`](../../openspec/changes/redesign-commercial-dashboard/specs/overdue-customers/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-commercial-dashboard/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-commercial-dashboard/tasks.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through the portal menu as before.

## Implementation notes

- Neither capability has a consolidated spec; the archive order is in design D7.
- ADR decision: not applicable. The page is local and reversible, and the application-layer composition of the contracts summary follows the existing boundary rule of `AGENTS.md`.
- "Evolução mensal" stays "Em breve".
