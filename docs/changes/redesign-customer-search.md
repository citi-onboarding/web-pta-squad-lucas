---
change_id: redesign-customer-search
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, customers, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-customer-search/
---

# Customer search and card with the credit situation

## Objective

Make customer results follow the typing more closely and read the customer card as one credit situation, as approved in the web redesign of 2026-12-06.

## Change made

`src/features/customers` shortens the search pause from 300 to 120 ms, lists the reader's customers on open, searches from a single character (no minimum, no length hint), shows the code under the name, a status dot and a whole clickable row, and counts the results in the section header. The card has a navy header with "Novo pedido" and its reason, a "Situação de crédito" section, the overdue titles with their count and a "Total vencido" row taken from the credit answer, and the risk section. `card-section`, `card-surface`, `labeled-value` and `scrollable-table` were removed; the shared `RequestFailure` keeps its turning retry indicator.

## Resulting behavior

- The screen opens with the list of customers (at most 100); typing any text, even one character, searches after 120 ms and shows placeholder rows while the answer is pending; spaces only list the customers at once; erasing returns to the list.
- Choosing the menu entry clears the search.
- Placeholder rows appear while searching; the retry indicator turns until the answer.
- The card shows "Sem limite de crédito cadastrado." when there is no limit, and the overdue total from the credit, not a sum in the browser.
- A missing risk evaluation is stated as not being a low risk.

## Impact

- **API:** the shorter pause can send more search requests while typing; the previous request is still cancelled.
- **Security:** the seller information stays limited to `MANAGER` and `FINANCE`; refused answers still clear earlier data.
- **Copy and layout (breaking for tests):** headings and columns changed.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 5, with the order builder)

| Phase              | Where                         | Result                                                                                                                       |
| ------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Red                | base `.develop-web`, directed | "clears the search when the menu entry is chosen" failed for the expected reason                                             |
| Red                | preview                       | cycle 5 files (customers and orders): Vitest 24 failed, 176 passed, mixing regressions and old expectations of the interface |
| Red (complement)   | base `.develop-web`           | customers and users cases: 77 of 173 failed                                                                                  |
| Green and Refactor | working tree                  | covered by the consolidation gates below                                                                                     |

### Search from one character (2026-12-09)

Follow-up of the backend prefix search (the backend now accepts `q` of 1 character). No minimum length remains in the page; the hint "Digite pelo menos 2 caracteres." is gone. The triage customer search keeps its own minimum.

- **Red:** `pnpm exec vitest run src/app/customers-search.test.tsx` gave `8 failed | 55 passed` (63): a single letter, `5`, `%`, `_` and `\` made no request, the hint stayed for a one-character `?q=`, and the answer to one character never replaced the list.
- **Green:** `SEARCH_RULES.minLength` from 2 to 1 only; the same file gave `63 passed`.
- **Refactor:** removed `minLength`, `isRequested`, the `enabled` option, the hint and its text, and the state that kept earlier results (unreachable with no minimum). Three characterization tests, written first, pin what is on screen while a new text loads (placeholder rows, no earlier rows); with the query changed to keep the previous data they failed (9 failures), and they pass with the real code. The file gave `66 passed`.
- **Playwright:** `e2e/customers.spec.ts` has a case that a single character is sent to the search with no hint.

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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-customer-search/proposal.md)
- Delta spec: [`specs/customers/spec.md`](../../openspec/changes/redesign-customer-search/specs/customers/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-customer-search/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-customer-search/tasks.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through the portal menu as before.

## Implementation notes

- ADR decision: not applicable. The search timing and the card layout are local to the feature and reversible.
- The delta copies requirements of an unarchived base (design D4).
