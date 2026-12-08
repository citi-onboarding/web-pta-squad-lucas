---
change_id: redesign-user-administration
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, user-administration, redesign]
related_adrs: []
openspec_change: openspec/changes/redesign-user-administration/
---

# User administration with search, filter, ordering and own validation

## Objective

Let the administrator find a user and see who has been away the longest without leaving `/usuarios`, with dialogs that validate their own fields.

## Change made

`src/features/user-administration` shows "Usuários cadastrados" with its count, the columns "Usuário", "Perfil de acesso", "Vendedor no ERP" and "Último acesso", and "(você)" on the administrator's own row (`currentUserId` from `src/app/routes/users-route.tsx`). Search, profile filter and ordering by last sign-in run over the list received. The registration dialog validates its own fields with messages beside them. The link dialogs read "Usuário cadastrado" or "Novo link gerado" with "Copiar link de acesso". `ModalDialog` in `src/shared/components` gained an icon, a footer and the focus return to the opener.

## Resulting behavior

- The list opens most recent access first; search ignores case and accents; the profile filter folds the other rows away; nothing is requested.
- At 390 px the table scrolls inside its region.
- "Cadastrar usuário" opens the dialog; name, email and profile are required with the messages of the spec, the focus goes to the first invalid field and nothing is sent.
- "Vendedor no ERP" appears only for sellers; while the names load, the field is disabled and "Cadastrar usuário" is marked unavailable (`aria-disabled`).
- "Copiar link de acesso" turns into "Link copiado"; closing a dialog returns the focus to its opener.

## Impact

- **Security:** the token is shown once and never stored; "(você)" uses the identity the session already holds; search and filter send nothing.
- **Copy (breaking for tests):** the columns, the "+" of the button and the "Papel" label (now "Perfil de acesso") changed.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 4, with the contracts page)

| Phase              | Where                         | Result                                                                                                                     |
| ------------------ | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Red                | base `.develop-web`, directed | "orders access from most recent by default and filters without a request" failed for the expected reason                   |
| Red                | preview                       | cycle 4 files (contracts and users): Vitest 19 failed, 26 passed, mixing regressions and old expectations of the interface |
| Red (complement)   | base `.develop-web`           | customers and users cases: 77 of 173 failed, including the focus return of `ModalDialog`                                   |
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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-user-administration/proposal.md)
- Delta spec: [`specs/user-administration/spec.md`](../../openspec/changes/redesign-user-administration/specs/user-administration/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-user-administration/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-user-administration/tasks.md)
- ADR: Not applicable (see Implementation notes)

## Usage

Not applicable: the change has no configuration or trigger; the screens are reached through the portal menu as before.

## Implementation notes

- ADR decision: not applicable. Local to the feature and the shared dialog, and reversible.
- The delta copies requirements of an unarchived base (design D4).
