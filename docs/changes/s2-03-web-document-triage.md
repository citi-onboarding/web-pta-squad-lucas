---
change_id: s2-03-web-document-triage
date: 2026-12-04
status: in-progress
owners: [Benjamim Bahia]
tags: [document-triage, triagem, f18, s2-03]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-04-s2-03-web-document-triage/
---

# Document triage screen on /triagem

> **In progress.** Automated tests use a simulated API. A manual run against a local
> backend is recorded below.

## Objective

Replace the `/triagem` placeholder so that a person can send one PDF for
automatic triage and check the proposal beside the document.

## Change made

- New `document-triage` feature and `triage-route.tsx`, mapped to `/triagem`.
- The shared API client passes a `FormData` body to `fetch` unchanged, with no
  default `Content-Type`. Other bodies behave as before.
- Only the triage call uses a 70 s timeout. It is not retried automatically.
- Decisions (see `design.md`):
  - The customer choice is held on screen only. It is not saved or sent.
  - The browser's own PDF viewer shows the selected file beside the result. No
    PDF library was added.
  - `role-access.ts` is unchanged: the page stays with `SELLER` and `MANAGER`.
- The file choice is restyled (visual only): a dashed area or a file card with
  name, size and "Trocar", drawn under the transparent native file input
  (design D14). The hint says "10 MB"; the refusal message says "10 MiB".
- ADR evaluation: no ADR (design D9).

## Resulting behavior

- A non-PDF file, or one over 10 MiB, is refused without a request.
- While the answer is pending, the screen says the document is being analyzed.
- A result shows the type and reason, the customer outcome, the notes, and the
  steps, and states that it is a proposal and nothing was saved.
- With `needs_choice`, the person picks one option. A notice says that the
  choice applies only on this screen and was not saved.
- The document is beside the result on a wide window and below it on a narrow
  one. A browser that reports no inline PDF viewer gets a message instead.
- A failure shows a message chosen by the client, never server text.
- Choosing another file removes the result, failure, and choice. Sending again
  does the same and keeps the document shown.

## Impact

- Consumes `POST api/v1/triage`. No new dependency. The transport change is
  additive.
- Roles: triage is for `SELLER` and `MANAGER`; `ADMIN` and `FINANCE` are
  refused (PRD §4.2 and §10.1, confirmed verbally by the squad lead). The
  backend in its PR #20 already works this way; that work was merged into the
  backend `develop` on 2026-12-04.
- Seller portfolio: the backend limits a seller to the customers of their own
  portfolio and answers "not found" for anyone else's. The screen only shows
  what the backend returns.
- Backend spec assumptions A1 to A10, which include the roles and the seller
  portfolio rule: confirmed by the squad lead and owner of the spec in chat on 2026-12-04.
- Recording the choice: it lives only on screen; saving it is left for F19.
  Confirmed by the squad lead and owner of the spec in chat on 2026-12-04.
- Backend PR #25 changes the error `detail` texts to English; the web screen is
  not affected, because it maps errors by HTTP status and never shows server
  text.
- Manual run against a local backend: see "Manual check" below.
- Cookies, CORS, and the real multipart handling: not recorded separately.

## Validations executed

Run on 2026-12-04, Windows, Node 24.22.1 (the repository asks for Node 22; not
checked there).

| Command                                                     | Result                                                                                                      |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm verify` (typecheck, lint, tests, specs, skills check) | Passed after merging `origin/develop`. 731 tests in 78 files; `spec:validate` 10 of 10; skills check passed |
| `pnpm test`                                                 | Passed. 633 tests in 74 files                                                                               |
| `vitest run document-triage triage-page create-client`      | Passed. 160 tests in 13 files (includes earlier shared client tests)                                        |
| `pnpm test:coverage`                                        | Passed on 3 of 4 runs (see below). 633 tests; 72.06% statements, 87.38% branches, 83.35% functions          |
| `pnpm build`                                                | Passed                                                                                                      |
| `openspec validate s2-03-web-document-triage --strict`      | Passed                                                                                                      |
| `playwright test document-triage.spec.ts`                   | Passed. 13 tests                                                                                            |
| `pnpm test:e2e`                                             | **Failed.** 107 passed, 1 failed (see below)                                                                |
| `pnpm format:check`                                         | **Failed** on 309 files                                                                                     |
| `prettier --check . --end-of-line auto`                     | Passed, so the differences above are line endings only                                                      |

- The `pnpm verify` row is the run after merging `origin/develop`. The other rows
  are from the runs before that merge.
- The e2e failure is "Escape does not close the dialog while a registration is
  pending" (`e2e/review-fixes.spec.ts`), on a user administration dialog and
  outside this change. `tasks.md` records an Escape test of that file as intermittent.
  Not checked on `develop`.
- In the first coverage run, "shows an answer that arrives after 60 seconds"
  (`triage-screen.test.tsx`) timed out at 15 s and 31 later tests of that file
  failed. The next 3 coverage runs passed. Cause not investigated.
- The two layout e2e tests check every part of the result column. With the
  steps list deliberately displaced, both failed; the earlier versions passed.
  With the code restored, they pass.
- Screenshots at 390 px and 1280 px showed the file choice, its focus ring and
  the shortened name.

### Manual check

Against a local backend (branch with the roles and portfolio, database reset,
ERP sync done: 701 records read, 696 changed, result `SUCCESS`). Fictitious
sample data only: the 18 sample PDFs of the challenge. Browser: Chrome
158.0.8127.108 (64-bit, Stable).

- Users: manager `fernanda@distrilux.com.br`; sellers `patricia@`, `juliana@`,
  and `marcos@`.
- "Pedido 2211 - Elétrica Suape.pdf": the manager and seller Patrícia got the
  customer confirmed (Elétrica Suape ME). Sellers Juliana and Marcos got
  "Cliente não encontrado" and no customer data (the customer is not in their
  portfolio).
- "PC-2026-1187.pdf" (no CNPJ): one option to choose. The choice shows "Cliente
  escolhido" on screen only and is lost on reload.
- A scanned photo and a contract PDF were classified and shown.
- A non-PDF file shows the current error.
- The layout was checked at 390 px.
- Dropping a file on the picker works. The full file name on hover works.
- The PDF was drawn, and keyboard focus could leave the viewer.
- GIF of the flow, outside the repository:
  `C:\PTA-Tech\evidencias-s2-03\triagem-carteira.gif`.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-04-s2-03-web-document-triage/proposal.md)
- [Specification](../../openspec/changes/archive/2026-12-04-s2-03-web-document-triage/specs/document-triage/spec.md)
- [Design](../../openspec/changes/archive/2026-12-04-s2-03-web-document-triage/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-04-s2-03-web-document-triage/tasks.md)
- ADR: Not applicable (design D9).

## Usage

Sign in as `SELLER` or `MANAGER`, open `/triagem`, choose a PDF of at most
10 MiB, and select "Enviar para triagem".

## Implementation notes

- Nothing is saved, including the chosen customer.
- Automated tests use a simulated API and fake documents.
- jsdom tests do not prove that a PDF is drawn.
- Mobile browsers may not show PDFs inline, or only the first page, without
  reporting it (not verified).
- Leaving the page does not stop the server run.
- A `429` answer gets the general server message.
- A future Content Security Policy would need `frame-src blob:`.
- `design.md` questions 4 and 5 are answered by the current default on
  2026-12-04, to be confirmed by the squad lead and owner of the spec when he
  reviews web PR #18: no notice about the model provider, and the browser's own
  PDF viewer with no PDF library.
