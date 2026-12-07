## Context

`openspec/specs/document-triage` is consolidated. `src/features/document-triage` sends one PDF and renders the result; the file is shown from a blob URL created as `application/pdf`. The redesign is implemented in the working tree and was approved in the preview; it added `pdfjs-dist` to `package.json` with a caret range. The cycle 0 run shows 16 broken tests in this area, all copy or structure.

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec, the dependency pinned and hardened, and the same request, validation and failure rules.

**Non-Goals:** saving anything, a confirm button, exporting marks, any backend change.

## Decisions

### D1. PDF.js as the viewer (ADR planned)

`pdfjs-dist` draws the PDF inside the portal, so the look, the toolbar and the marks are the same in every browser, and the page no longer depends on `navigator.pdfViewerEnabled`. It is imported dynamically by `pdf-viewer.tsx`, together with its worker (`pdf.worker.min.mjs?url`) and its viewer CSS, so the cost is paid only on `/triagem`. The native viewer stays as a fallback when PDF.js fails, and the old message returns when the browser also lacks inline PDF display (a Green task: the preview leaves an empty frame in that double failure). João approved the dependency on 2026-12-06 by choosing marks with undo and redo. This introduces a significant runtime dependency running in the portal's origin, so an ADR is written in Consolidation (`citi-close-change`), expected number 0006, numbered against open PRs at that moment. Rejected: the native viewer only (no marks, different in every browser, empty in browsers without inline PDF); an iframe sandbox for PDF.js (the viewer needs the file's bytes and the text layer in the page).

Requirements that the ADR and the Green phase must keep:

- **Exact version:** `pdfjs-dist` is pinned to `6.5.438` in `package.json` (no `^` or `~`), with the lockfile updated; upgrades are deliberate changes.
- **No code evaluation:** every `getDocument` call passes `isEvalSupported: false`, so font programs and scripts of the file are never compiled with `eval`/`Function` in the portal; the worker is the bundled one from the same origin. A unit test asserts the option and an e2e loads a hostile fixture.
- **Bytes only from the device:** the viewer receives `data` read from the chosen `File`, never a URL to the server.
- **No persistence:** annotation editing stays in memory (`annotationEditorMode`); nothing is saved, exported or written to storage.
- **Worker served as JavaScript:** the build emits the worker as `assets/pdf.worker.min-<hash>.mjs`, and the browser refuses a module worker, or the fake-worker `import()` that PDF.js falls back to, unless it arrives with a JavaScript MIME type. The `nginx-unprivileged` image maps `.mjs` to `application/octet-stream`, which the preview server masked. `nginx.conf` therefore maps `.mjs` to `text/javascript` in a location nested under `/assets/`, keeping the immutable cache and the 404 for missing files. A `types` block at the server level was rejected because it replaces the whole inherited MIME map; renaming the worker to `.js` in the build was rejected because it hides a delivery rule in the bundler configuration. A unit test reads `nginx.conf`, and the built image is checked with `curl`.

### D2. Analysis picture and opening by View Transition (local)

While the request is pending, `TriageProcessing` replaces the form (kept mounted and hidden, so the file and the send state stay) and the document. When the answer arrives, the modules fill and, after `SETTLE_MS = 700`, the screen switches to the review inside `document.startViewTransition` with `flushSync`; the shared names `triage-doc` and `triage-info` carry the document and the modules into the review. Reduced motion or a browser without view transitions switches at once; a fallback timer of 600 ms switches even when the page cannot paint (hidden tab). The 700 ms is part of the spec; the 600 ms fallback is an implementation guard. Local to the feature and reversible: no ADR. Rejected: showing the review at once (the answer arrives unseen); a progress bar (the backend gives no progress).

### D3. Drag and drop beside the area

The native input still receives drops on the drawn area. A window listener takes drops of files outside the input, while no answer is pending, so the browser does not leave the portal to open the PDF. The drag notice is the only visual change.

### D4. Review workspace keeps the same elements

The form, the document and the proposal keep their places in both layouts (grid areas change), so neither the file control nor the viewer is mounted again when the review opens, and the viewer keeps its marks while the proposal changes.

### D5. Folded reason and steps

"Justificativa" and "Passo a passo" use native `details`, closed by default; the attention points are a plain list without the amber box (João, 2026-12-06). The banner "Esta é uma proposta…" stays.

## Risks / Trade-offs

- [PDF.js runs in the portal's origin] → exact version, `isEvalSupported: false`, bytes only from the device, ADR.
- [Bundle size of the worker] → loaded only on `/triagem`; the build output is recorded in the change document.
- [Annotation icons from `pdfjs-dist` images may be missing] → the toolbar uses its own icons; the e2e capture checks the editors.
- [States never seen in the preview: refused file, `4xx`/`5xx`, `contract` and `other`, confirmed customer, highlight, text, full screen, native fallback] → covered by e2e with mocked answers and captures, as João decided.

## Migration Plan

No data migration. Rollback is reverting the merge, which also removes the dependency.
