---
change_id: redesign-contracts-page
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, contracts, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-contracts-page/
---

# Contracts page with indicators, search, status filter and legend

## Objective

Give "Contratos e avisos" the identity of the dashboard: indicators counted from the statuses the API computes, a framed table with its count, a search, a status filter and a legend on demand.

## Change made

`src/features/contracts/components/contracts-page.tsx` adds the four indicators (`MetricGroup`), the "Contratos de fornecimento" section with its count, the search (customer name, customer code or contract number) and the status filter, and the legend "Entenda as situações dos contratos". Search and filter only hide rows of the list received.

## Resulting behavior

- The header reads "Contratos e avisos" with the new subtitle.
- "Contratos vencidos", "Avisos vencidos", "Próximos avisos" and "Em dia" count every contract received, whatever the search or filter.
- The section shows "N contratos", or "N de M contratos" while filtering, keeping the API order.
- Search and status filter combine, ignore case and send no request.
- The legend opens on demand with the four meanings and the deadline formula.
- At 390 px the table scrolls inside its region and the page does not scroll sideways.

## Impact

- **Security:** manager-only access and the `401` session check are unchanged; the search text is not sent anywhere.
- **Copy (breaking for tests):** the explanation moved into the legend.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 4, with user administration)

| Phase              | Where                         | Result                                                                                                                     |
| ------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Red                | base `.develop-web`, directed | "combines contract search and situation without changing the indicator totals" failed for the expected reason              |
| Red                | preview                       | cycle 4 files (contracts and users): Vitest 19 failed, 26 passed, mixing regressions and old expectations of the interface |
| Red (complement)   | base `.develop-web`           | contracts and triage cases: 66 of 150 failed; `contracts-page.test.tsx` 24 of 44                                           |
| Green and Refactor | working tree                  | covered by the consolidation gates below                                                                                   |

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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-contracts-page/proposal.md)
- Delta spec: [`specs/contracts/spec.md`](../../openspec/changes/redesign-contracts-page/specs/contracts/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-contracts-page/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-contracts-page/tasks.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through the portal menu as before.

## Implementation notes

- ADR decision: not applicable. The page is local and reversible; statuses still come from the API and no boundary or dependency changed.
