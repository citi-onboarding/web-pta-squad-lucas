---
change_id: redesign-app-shell
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, auth, layout, theme, routing, redesign]
related_adrs: [ADR-0007, ADR-0008]
openspec_change: openspec/changes/redesign-app-shell/
---

# Redesigned internal frame, dark appearance and page transitions

## Objective

Give every internal page the frame of the web redesign approved by João on 2026-12-06: a workspace set into the navy frame, a collapsible menu, the ERP status as the only header content, an optional dark appearance and page moves that never show a blank screen.

## Change made

`src/app/layout` draws the workspace, the collapsible menu (232/64 px, remembered in `localStorage`, own tooltips) and a header that holds only the `status` slot. Colours became semantic tokens in `src/shared/styles/globals.css`, redefined for the dark appearance only under `:root[data-theme="dark"] .shell`; a synchronous script in `index.html` applies the stored choice before the first paint (ADR-0007). `router.tsx` wraps `router.navigate` so that a move between two frame pages runs inside a view transition that waits for the next frame to mount, for at most 1.5 s (ADR-0008). The first frame after a sign-in is energized once through the connection transition controller of ADR-0005. The session check failure became a whole-page screen with a fixed text. `Tabs` with a sliding indicator and `MetricGroup` moved to `src/shared/components`.

The pointer highlight is one token, `--color-surface-hover` (`#fffaee` light, `#2e3445` dark), and `MetricGroup` has no hover (design D5a). "Meus pedidos" (S2-09) received only the token replacements needed to pass the dark contrast scan.

## Resulting behavior

- Internal pages render on a rounded workspace that scrolls on its own; the window does not scroll.
- The menu collapses and expands, remembers the choice, shows tooltips when collapsed and marks the current entry with a lighter fill and an amber icon.
- The header of every internal page, the commercial dashboard included, shows only the ERP status.
- "Modo escuro" turns the frame and its pages dark, survives a reload without a light flash, and leaves sign-in, password creation and the session failure screen light.
- A move between two frame pages keeps the previous page and cross-fades; the browser history, same-path moves, `replace` and moves to or from `/`, `/entrar` and `/criar-senha` switch at once. Reduced motion switches at once.
- The first frame after a sign-in is energized once and leaves no trace.
- When the identity check fails for a reason other than `401`, the whole page reads "Não foi possível conectar" with a fixed text; the new attempt keeps the screen and shows that it is checking, and the session is never ended by it.
- Section tabs move their indicator to the selected tab and work by keyboard.

## Impact

- **Routing:** every internal navigation goes through the wrapped `router.navigate`; the identity guard of ADR-0001 still runs for every page.
- **Shared code:** `globals.css` tokens, `StatePage`, `Tabs`, `MetricGroup`, `SectionHeader`, `LineIcon` and `ModalDialog` are used by every sibling change.
- **Browser storage:** only the menu state and the appearance choice (`distrilux.theme`), never a credential or personal data.
- **Copy (breaking for tests):** the status strip above the menu and the dashboard's own status are gone; the session failure no longer names its technical reason.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 1)

| Phase    | Where               | Result                                                                                                                                                                                                                            |
| -------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Red      | base `.develop-web` | Vitest 35 failed, 94 passed; Playwright + axe 66 failed, 1 passed                                                                                                                                                                 |
| Red      | preview             | Vitest 1 failed, 128 passed (the browser history still triggered the page transition); Playwright + axe 11 failed after a focused rerun (contrast in Triagem and Meus pedidos, focus of the sync table moving the menu at 390 px) |
| Green    | preview             | Vitest 129 of 129 for the frame; Playwright + axe 67 of 67 for the frame and 16 of 16 for Meus pedidos and the sync status                                                                                                        |
| Refactor | preview             | the same 129 Vitest and 67 Playwright + axe tests green                                                                                                                                                                           |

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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-app-shell/proposal.md)
- Delta spec: [`specs/auth/spec.md`](../../openspec/changes/redesign-app-shell/specs/auth/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-app-shell/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-app-shell/tasks.md)
- [ADR-0007](../adr/0007-dark-appearance-scoped-to-the-internal-frame.md)
- [ADR-0008](../adr/0008-page-transitions-by-wrapping-router-navigate.md)

## Usage

"Modo escuro" is the lamp switch at the bottom of the menu. The choice is stored in `localStorage` under `distrilux.theme`; removing that key returns to the light appearance.

## Implementation notes

- The delta copies requirements of unarchived bases (`add-internal-frame`, `s1-04-web-authentication`); the archive order in design D9 is a hard dependency.
- ADR decision: two triggers fired (a cross-cutting look and pre-paint script, and a change to global navigation), recorded in ADR-0007 and ADR-0008, which reference ADR-0001 and ADR-0005 without editing them.
- Scrollable table regions are `relative`, so a visually hidden header cell (absolute) stays inside the region and the page does not grow sideways at 390 px.
