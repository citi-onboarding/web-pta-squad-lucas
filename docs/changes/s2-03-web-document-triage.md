---
change_id: s2-03-web-document-triage
date: 2026-12-04
status: in-progress
owners: []
tags: [document-triage, triagem, f18, s2-03]
related_adrs: []
openspec_change: openspec/changes/s2-03-web-document-triage/
---

# Document triage screen on /triagem

> **Draft.** Items marked **pending** still need the run against the backend or
> the manual browser check. All current evidence uses a simulated API.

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
  backend in its PR #20 already works this way; on 2026-12-04 that work was not
  yet in its `develop`.
- Seller portfolio: the backend limits a seller to the customers of their own
  portfolio and answers "not found" for anyone else's. The screen only shows
  what the backend returns. Implemented in the backend, waiting for the squad
  lead to confirm.
- Recording the choice: it lives only on screen and nothing is saved; saving
  belongs to US-019 and US-020. Decision taken by the author, waiting for the
  squad lead to confirm.
- Real use by `SELLER` and `MANAGER` against a running backend: **pending**.
- Cookies, CORS, and the real multipart handling: **pending**.

## Validations executed

Run on 2026-12-04, Windows, Node 24.22.1 (the repository asks for Node 22; not
checked there).

| Command                                                     | Result                                                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm verify` (typecheck, lint, tests, specs, skills check) | Passed. 633 tests in 74 files; 9 OpenSpec items passed                                             |
| `pnpm test`                                                 | Passed. 633 tests in 74 files                                                                      |
| `vitest run document-triage triage-page create-client`      | Passed. 160 tests in 13 files (includes earlier shared client tests)                               |
| `pnpm test:coverage`                                        | Passed on 3 of 4 runs (see below). 633 tests; 72.06% statements, 87.38% branches, 83.35% functions |
| `pnpm build`                                                | Passed                                                                                             |
| `openspec validate s2-03-web-document-triage --strict`      | Passed                                                                                             |
| `playwright test document-triage.spec.ts`                   | Passed. 13 tests                                                                                   |
| `pnpm test:e2e`                                             | **Failed.** 107 passed, 1 failed (see below)                                                       |
| `pnpm format:check`                                         | **Failed** on 309 files                                                                            |
| `prettier --check . --end-of-line auto`                     | Passed, so the differences above are line endings only                                             |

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
- Dropping a file on the file choice and the full name on hover, by hand:
  **pending**.
- Run against a running backend: **pending** (task 8.2).
- Manual desktop browser check that the PDF is drawn and that keyboard focus
  leaves the viewer: **pending** (task 8.3). Browser used: **pending**.

## Related artifacts

- [Proposal](../../openspec/changes/s2-03-web-document-triage/proposal.md)
- [Specification](../../openspec/changes/s2-03-web-document-triage/specs/document-triage/spec.md)
- [Design](../../openspec/changes/s2-03-web-document-triage/design.md)
- [Tasks](../../openspec/changes/s2-03-web-document-triage/tasks.md)
- ADR: Not applicable (design D9).

## Usage

Sign in as `SELLER` or `MANAGER`, open `/triagem`, choose a PDF of at most
10 MiB, and select "Enviar para triagem". Usage against a running backend:
**pending**.

## Implementation notes

- Nothing is saved, including the chosen customer.
- Tests use a simulated API and fake documents.
- jsdom tests do not prove that a PDF is drawn.
- Mobile browsers may not show PDFs inline, or only the first page, without
  reporting it (not verified).
- Leaving the page does not stop the server run.
- A `429` answer gets the general server message.
- A future Content Security Policy would need `frame-src blob:`.
- Still open in `design.md`: a notice that the PDF goes to the model provider,
  and reading the PDF on phones. Recording the choice is not closed, and the
  seller portfolio rule waits for confirmation. Task 1.2 is not ticked.
