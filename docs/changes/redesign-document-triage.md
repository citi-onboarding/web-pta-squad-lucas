---
change_id: redesign-document-triage
date: 2026-12-07
status: in-progress
owners: [João]
tags: [web, document-triage, pdf, dependencies, redesign]
related_adrs: [ADR-0006]
openspec_change: openspec/changes/redesign-document-triage/
---

# Document triage with analysis picture, review workspace and PDF.js viewer

## Objective

Let a manager or seller check the triage proposal against the document in one screen, and mark the PDF while reading without the impression that anything was saved.

## Change made

`src/features/document-triage` replaces the form with the "Análise do documento" picture while the request is pending and opens the review 700 ms after the answer inside a view transition. The review workspace has a navy bar with the file, "Abrir em nova aba", "Trocar" and "Reanalisar", and the document and the proposal side by side with independent scroll. `pdf-viewer.tsx` loads `pdfjs-dist@6.5.438` dynamically with its worker and viewer CSS, passes `isEvalSupported: false` and the bytes of the chosen file, and falls back to the native viewer or to the existing message (ADR-0006). `nginx.conf` serves `.mjs` files under `/assets/` as `text/javascript`, because the base image maps them to `application/octet-stream` and browsers refuse the worker that way.

## Resulting behavior

- The choice area accepts a click, the keyboard or a drop beside it, with "Solte o PDF para adicionar" while dragging.
- While pending, the analysis picture fills its modules with the answer; the review opens by itself 700 ms later, at once with reduced motion or without view transitions.
- The proposal shows the type, "Justificativa" folded, the customer states, "Pontos de atenção" and "Passo a passo" folded, and a footer saying that nothing was saved.
- The viewer offers navigation, zoom, search, highlight, drawing, text, undo, redo and full screen; marks exist only on screen.
- When PDF.js fails, the native viewer is used; without inline PDF support, the page tells the user to open the file on the device.
- The region is named "Documento original"; at 390 px it sits above the proposal, a long file name is truncated and the page does not scroll sideways.

## Impact

- **Dependency:** `pdfjs-dist@6.5.438` (Apache-2.0), exact version.
- **Performance:** loaded only on `/triagem`: `pdf` 444.23 kB (133.64 kB gzip), `pdf_viewer` 170.42 kB (51.88 kB gzip) and CSS 230.49 kB (42.09 kB gzip), plus the worker `pdf.worker.min-*.mjs` of 1,271.91 kB.
- **Delivery:** `nginx.conf` gains a `.mjs` location nested under `/assets/`; the rest of the MIME map is unchanged.
- **Security:** see ADR-0006; the PDF is still read only from the device and the blob address is still released on replacement.
- **Copy (breaking for tests):** the region name and the choice texts changed.
- **API contract:** unchanged. No backend, database or environment variable change.

## Validations executed

### TDD evidence (cycle 6)

| Phase                   | Where                                   | Result                                                                                                                                           |
| ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Red                     | base `.develop-web`, directed           | "pins the reviewed PDF.js version" failed for the expected reason                                                                                |
| Red                     | preview                                 | cycle 6 files: Vitest 6 failed, 136 passed                                                                                                       |
| Red (complement)        | base `.develop-web`                     | contracts and triage cases: 66 of 150 failed; triage files 42 of 106, `pdf-viewer.test.tsx` cannot import its module on the base                 |
| Red (search)            | working tree                            | `pdf-viewer.test.tsx` counted two moves per click on "Próximo resultado" (a click handler plus the form submit); the handler was removed         |
| Red (worker delivery)   | working tree, `nginx.conf` of `590e7bb` | `tests/delivery/nginx-config.test.ts`: 2 failed (no `.mjs` location under `/assets/`), 1 passed (the guard against a server-level `types` block) |
| Green (worker delivery) | working tree                            | 3 of 3; the built image serves the worker as `text/javascript`                                                                                   |
| Green and Refactor      | working tree                            | covered by the consolidation gates below                                                                                                         |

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

- Proposal: [`proposal.md`](../../openspec/changes/redesign-document-triage/proposal.md)
- Delta spec: [`specs/document-triage/spec.md`](../../openspec/changes/redesign-document-triage/specs/document-triage/spec.md)
- Design: [`design.md`](../../openspec/changes/redesign-document-triage/design.md)
- Tasks: [`tasks.md`](../../openspec/changes/redesign-document-triage/tasks.md)
- [ADR-0006](../adr/0006-render-documents-with-pinned-pdfjs.md)

## Usage

Not applicable: `/triagem` is reached through the menu as before. Deployments that serve the build without the bundled `nginx.conf` must serve `.mjs` as JavaScript.

## Implementation notes

- `isEvalSupported: false` is passed as the design requires, but `6.5.438` no longer reads that option: its built files have no `eval` or `new Function` path. ADR-0006 records this, and an e2e opens a hostile PDF (OpenAction script and a CVE-2024-4367 font matrix) and checks that neither ran.
- The manual customer choice keeps "Cliente escolhido · seleção manual" and "A escolha vale apenas nesta tela e não foi salva." beside the footer, as in the approved preview; the delta spec was corrected on 2026-12-07 to say so.
- The Playwright preview server serves `.mjs` correctly, which is why only the Docker check found the MIME type.
