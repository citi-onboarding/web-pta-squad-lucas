---
title: ADR-0006
status: proposed
date: 2026-12-07
owners: [João]
tags: [web, document-triage, pdf, dependencies, security, redesign]
supersedes: null
superseded_by: null
---

# 0006: Render triage documents in the portal with a pinned `pdfjs-dist`

## Context

The triage page shows the PDF a seller or manager chose beside the proposal, so the person can check one against the other. Before the redesign it used the browser's own PDF display in a frame. That display looks different in every browser, is empty in browsers without inline PDF support, and offers no marks. The redesign approved by João on 2026-12-06 asks for one viewer with navigation, zoom, search and marks (highlight, drawing, text, undo and redo) that exist only on screen.

Drawing the PDF inside the portal means running a large third-party parser on content that comes from outside, in the portal's own origin, where the session cookie and the internal pages live. PDF files can carry scripts and font programs, and older PDF.js versions compiled font data with `new Function` (CVE-2024-4367). The decision therefore brings a significant dependency and a security invariant that future changes must keep.

## Decision

**Scope of approval.** João approved the dependency on 2026-12-06 by choosing marks with undo and redo, for the change `redesign-document-triage` (design D1). The squad has not reviewed it, so this ADR stays `proposed` until accepted under `docs/adr/README.md`.

- `pdfjs-dist` is pinned to the exact version `6.5.438` (no `^` or `~`), with the lockfile updated. An upgrade is a deliberate change with its own review. A unit test fails if the version in `package.json` moves.
- The library, its viewer, its CSS and its worker are loaded dynamically only on `/triagem`. The worker is the bundled one, served from the portal's own origin.
- The viewer receives only the bytes read from the file chosen on the device (`data`), never a URL to the server.
- No PDF script runs: the viewer is created without a `scriptingManager`.
- No code is evaluated from the file. Every `getDocument` call passes `isEvalSupported: false`. In `6.5.438` this option is no longer read by the library: its built files contain no `eval` or `new Function` path at all, which removes the class of CVE-2024-4367. The option stays as a guard for a future upgrade and is asserted by a unit test.
- Marks stay in memory (`annotationEditorMode`). Nothing is saved, exported or written to storage, and the viewer says so whenever a mark exists.
- When PDF.js cannot open the file, the browser's own display is used. Without inline PDF support, the existing message asks the person to open the file on the device.
- The delivery must serve the worker `assets/pdf.worker.min-<hash>.mjs` with a JavaScript MIME type. The `nginx-unprivileged` image maps `.mjs` to `application/octet-stream`, so `nginx.conf` maps `.mjs` to `text/javascript` in a location nested under `/assets/`.

## Consequences

### Positive

- The same viewer and tools in every browser, including those without inline PDF display.
- The security properties are explicit and tested: a unit test asserts the options passed to the library and the absence of PDF scripting, and an e2e opens a hostile PDF (an OpenAction script and a font matrix in the shape of CVE-2024-4367) and checks that nothing in it ran.
- The cost is paid only on `/triagem`.

### Negative

- About 134 kB gzip of library, 52 kB gzip of viewer, 42 kB gzip of CSS and a 1.27 MB worker are loaded on `/triagem`.
- A parser of external content runs in the portal's origin. Its security now depends on keeping the version current. Each upgrade must re-check the options of this ADR, the hostile PDF e2e and the delivery of the worker.
- Any other static host for the build must also serve `.mjs` as JavaScript, or the viewer silently falls back to the browser's display.
- The viewer integrates with a private field of the library (`_layerProperties.annotationEditorUIManager`) for undo and redo, which an upgrade can break.

## Alternatives considered

### Keep only the browser's own PDF display

Rejected: no marks, a different look in every browser, and an empty frame where inline PDF is not supported.

### Run PDF.js in a sandboxed iframe

Rejected: the viewer needs the file's bytes and its text layer in the page for search and marks, and a sandbox of another origin would not remove the need for the same configuration of the library.

## References

- OpenSpec change `redesign-document-triage` (design D1; requirement "Document viewer tools", scenario "Hostile PDF content")
- `docs/changes/redesign-document-triage.md`
- `src/features/document-triage/__tests__/pdf-viewer.test.tsx`, `src/features/document-triage/__tests__/pdfjs-dependency.test.ts`, `e2e/document-triage.spec.ts`, `tests/delivery/nginx-config.test.ts`
- CVE-2024-4367 (arbitrary JavaScript execution through font handling in PDF.js before 4.2.67)
