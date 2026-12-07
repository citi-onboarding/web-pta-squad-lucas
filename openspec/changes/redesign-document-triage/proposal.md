## Why

The document triage page showed the PDF in the browser's native viewer beside a long result, with the reason, notes and steps always open. In the web redesign approved by João on 2026-12-05 and 2026-12-06 it became a two-stage page: a "Nova triagem" card with drag and drop, an animated analysis that turns into a review workspace, a proposal panel with the reason and the steps folded, and a viewer of the portal (PDF.js) with page, zoom, search and on-screen marks. This change specifies that page.

## What Changes

- **Choice (BREAKING for copy):** "Nova triagem" card, dashed area with "Arraste seu documento até aqui", a drag notice "Solte o PDF para adicionar", drops beside the area captured by the page, state line in words.
- **Analysis:** the form and the document give way to an "Análise do documento" picture whose modules fill with the answer; the review opens by itself 700 ms later, with a view transition.
- **Review workspace:** navy bar with the file, its state, "Abrir em nova aba", "Trocar" and "Reanalisar"; document and proposal side by side with independent scroll.
- **Proposal (BREAKING for layout):** "Proposta de triagem" with the type, "Justificativa" folded, customer states with their names, "Pontos de atenção" as a plain list, "Passo a passo" folded and a footer that repeats the customer state and that nothing was saved.
- **Viewer (new dependency):** `pdfjs-dist` draws the PDF in the portal, in any browser, with navigation, zoom, search, highlight, drawing, text, undo and redo, and full screen; marks exist only on screen. The native viewer is the fallback, and the existing message returns when neither can display the file.
- **Region name (BREAKING for tests):** "Documento enviado" becomes "Documento original".

### In scope

`/triagem` for `SELLER` and `MANAGER`: choice, analysis, review, viewer, states and texts.

### Out of scope

- Saving the proposal, the chosen customer or the marks; a confirm button (João chose none).
- Exporting or printing the marked PDF.
- Backend, AI provider and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `document-triage`: modifies "Triage screen", "Sending one document", "Classification result", "Customer outcome", "Document shown beside the result", "Browser that cannot display the PDF", "Notes and step by step", "Usable on small screens and with assistive technology" and "File choice states and accessibility"; adds the analysis and opening of the review, the review workspace and the viewer tools.

## Impact

- **Business:** a manager or seller checks the proposal against the document in one screen and can mark the PDF while reading, without the impression that anything was saved.
- **Security:** the PDF is still read only from the device and never sent except by the triage request. PDF.js runs in the portal's origin, so it is configured not to evaluate code from the file (`isEvalSupported: false`) and its version is pinned; marks are never stored. The blob address is still created as `application/pdf` and released on replacement.
- **API contract:** unchanged. Consumes the triage endpoint as before.
- **Performance:** `pdfjs-dist` is loaded only on `/triagem`: about 134 + 52 KB gzip of JavaScript plus a worker of about 1.2 MB, to be measured in the build.
- **Dependencies:** `pdfjs-dist@6.5.438` (Apache-2.0), exact version.
- **Code:** `src/features/document-triage` (screen, picker, document, viewer, processing, proposal, labels), `package.json` and `pnpm-lock.yaml`, triage tests and `e2e/document-triage.spec.ts`. An ADR is planned (design D1).
