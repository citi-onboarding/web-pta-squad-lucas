---
change_id: redesign-order-builder
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, orders, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-order-builder/
---

# Order builder with credit projection and submission screen

## Objective

Let a seller see, while building an order, how much of the customer's limit it commits and why it cannot be sent yet, and make the send result unmistakable.

## Change made

`src/app/routes/order-builder-route.tsx` reads the customer card and passes name, code, limit, open and overdue amounts to `src/features/orders`, so the feature does not import `customers`; a failure of that read leaves the builder usable. The selector lists "Pedidos em montagem"; product suggestions come 200 ms after typing stops; the items are a table with "N de 50 itens"; the summary projects the commitment with a pure function and states the server's decision. The send action is always shown, marked unavailable with its reason. The first send takes the screen with a picture that follows the backend status; price changes are reviewed in a dialog. `credit-status` and `status-chip` were removed.

## Resulting behavior

- The drafts page shows "Ficha do cliente", the customer's name and code, "Novo pedido" and "Pedidos em montagem" with short ID, total and last update.
- Suggestions appear from 2 characters, 200 ms after typing stops; Enter or "Buscar" search at once; earlier suggestions stay while the next load.
- The summary shows total, limit, available credit, the projected commitment bar, the remaining credit and the server's decision in words.
- "Enviar ao ERP" stays visible and says why it is unavailable.
- The first send replaces the editor and its send action by the submission screen. It shows "Enviando ao ERP", "Consultando o ERP", "Pedido registrado com sucesso", "Envio não concluído" or "Resultado ainda não confirmado"; a `SENDING` status with `nextAction: retry-send` shows the failure and the recovery.
- Price changes open a dialog with "Produto", "Antes" and "Agora".
- At 390 px the items table scrolls inside its region and the page does not scroll sideways.

## Impact

- **API:** the builder also reads the customer by ID (composed in `src/app`); suggestions can send more search requests while typing.
- **Security:** raw ERP and server text are never shown; the projection does not reserve or decide credit.
- **Copy (breaking for tests):** link names, the send action and the submission texts changed.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 5, with customer search)

| Phase              | Where                         | Result                                                                                                                   |
| ------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Red                | base `.develop-web`, directed | the send recovery test passed on the base, so it does not prove a Red there                                              |
| Red                | preview                       | the recovery case failed on the preview before the cycle 5 fix; cycle 5 files: Vitest 24 failed, 176 passed              |
| Red (complement)   | base `.develop-web`           | 33 of the 35 new orders cases failed, including `credit-meter.test.ts` (no module on the base) and the submission screen |
| Green and Refactor | working tree                  | covered by the consolidation gates below                                                                                 |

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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-order-builder/proposal.md)
- Delta spec: [`specs/orders/spec.md`](../../openspec/changes/redesign-order-builder/specs/orders/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-order-builder/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-order-builder/tasks.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through the portal menu as before.

## Implementation notes

- ADR decision: not applicable. Local to the feature and reversible; the application-layer composition follows the existing rule of `AGENTS.md`.
- The scenario "Show progress while sending from the draft" said that the send action reads "Enviando…", which contradicted "First send takes the screen". João chose on 2026-12-07 to keep the approved behaviour; the delta spec now says that the editor and its send action give way to the submission screen. The titles "Envio não concluído" and "Resultado ainda não confirmado", already in the proposal, were added to the spec at the same time.
