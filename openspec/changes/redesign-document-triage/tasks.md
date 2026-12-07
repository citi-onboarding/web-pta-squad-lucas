## 1. SDD

- [x] 1.1 Write proposal, delta spec, design and tasks
- [x] 1.2 Run `pnpm exec openspec validate redesign-document-triage --strict`

## 2. Red

- [x] 2.1 The developer writes the choice cases in `src/features/document-triage/__tests__/triage-file-picker.test.tsx`: empty area texts with the limit, drag notice, card with name, size and "Trocar", refused file name in the area, label "Arquivo PDF", drop beside the area chooses the file and nothing is chosen while pending
- [x] 2.2 The developer writes the analysis cases in `triage-screen.test.tsx`: "Análise do documento" with the file name and empty modules while pending, no file choice or send action, filled modules on the answer, review opened 700 ms later with fake timers and `document.startViewTransition` stubbed, at once with reduced motion or without support, failure back to the choice with the document
- [x] 2.3 The developer writes the review cases: state line words, bar with "Abrir em nova aba" (absent when the browser reports no inline PDF), "Trocar" and "Reanalisar" sending the same file again, proposal notice, type, "Justificativa" closed, customer states and footer texts, notes as a list, "Passo a passo" closed
- [x] 2.4 The developer writes `src/features/document-triage/__tests__/pdf-viewer.test.tsx` with `pdfjs-dist` replaced at the module boundary (an external library, not the system under test): `getDocument` receives `data` from the file and `isEvalSupported: false`; "Carregando documento…"; toolbar names; page field; search counts and Escape; tools report their state; the "nada foi salvo" notice; a failure falls back to the native frame and, without inline PDF support, to the message
- [x] 2.5 The developer writes the document region cases in `triage-document-viewer.test.tsx`: region "Documento original", hidden while pending, back after a failure, refused file not shown, blob created as `application/pdf` and released on replacement
- [x] 2.6 Update the existing tests broken by the redesign (`ciclo0-falhas.md`, triagem): `triage-customer-choice.test.tsx` (1: more buttons on screen), `triage-document-viewer.test.tsx` (8: region name, viewer instead of the native frame, pending state), `triage-file-picker.test.tsx` (1: empty area text), `triage-screen.test.tsx` (6: send button name, pending picture, link test against the folded reason); `src/app/triage-page.test.tsx` if it reads the old texts
- [x] 2.7 The developer writes a dependency check in `src/features/document-triage/__tests__/pdfjs-dependency.test.ts`: `package.json` pins `pdfjs-dist` to exactly `6.5.438`
- [ ] 2.8 The developer updates Playwright + axe tests in `e2e/document-triage.spec.ts`: choice by keyboard and by drop, analysis and review with a mocked answer, viewer toolbar by keyboard, a hostile PDF fixture whose script and font program would set a page flag (the flag stays unset), light and dark axe scans at 1280 and 390 px before sending, during the analysis, with each customer outcome and with a failure; states never seen in the preview covered only by e2e and captures — partial: light and dark axe scans and the narrow width run; the drop end to end and every customer outcome stay pending and are declared in the pull request
- [x] 2.10 The developer writes `tests/delivery/nginx-config.test.ts`: under `/assets/`, `.mjs` files are served as `text/javascript` with the immutable cache and a 404 for missing files, and no `types` block replaces the MIME map at the server level
- [x] 2.9 Run the new tests in the base worktree `.develop-web` (detached at `590e7bb`, without the redesign code) and record the failures: Red proven against base worktree .develop-web

## 3. Green

- [x] 3.1 Pin `pdfjs-dist` to `6.5.438` in `package.json` and update `pnpm-lock.yaml` with pnpm
- [x] 3.2 Pass `isEvalSupported: false` to `getDocument` in `pdf-viewer.tsx`
- [x] 3.3 Show the "Este navegador não consegue mostrar o PDF aqui…" message when the portal viewer fails and the browser reports no inline PDF display
- [x] 3.4 Picker, analysis picture with the 700 ms opening, review workspace, proposal, document region
- [x] 3.6 Map `.mjs` to `text/javascript` in a location nested under `/assets/` in `nginx.conf` (design D1, "Worker served as JavaScript")
- [x] 3.5 Run the narrow tests, then `pnpm test`, `pnpm typecheck` and `pnpm build` (record the triage chunk and worker sizes)

## 4. Refactor

- [ ] 4.1 Review and refactor with tests green (`pdf-viewer.tsx` toolbar split if it helps reading, no rule copied) — not run as a separate phase for this change; declared in the pull request

## 5. Consolidation

- [x] 5.1 Run `pnpm format:check`, `pnpm verify` (typecheck, lint, tests, `openspec validate --strict`), `pnpm test:coverage`, `pnpm build`, `pnpm test:e2e`, then build and run the Docker image and record the `Content-Type` of the worker with `curl`
- [x] 5.2 Write `docs/changes/redesign-document-triage.md` and the `pdfjs-dist` ADR of design D1 with `citi-close-change`
- [ ] 5.3 Archive with explicit confirmation
