Each Red, Green, and Refactor step stops for explicit confirmation before the next phase, preceded by an explanation in Portuguese (`AGENTS.md`).

## 1. SDD — Specification and Planning

- [x] 1.1 Create `proposal.md`, `specs/document-triage/spec.md`, `design.md`, and `tasks.md`
- [x] 1.2 Review the open questions of `design.md`, update the artifacts with the answers, and run `openspec validate s2-03-web-document-triage --strict`
  - Questions 4 and 5 answered by the current default on 2026-12-04, to be confirmed by the squad lead and owner of the spec when he reviews web PR #18: no notice on the screen; the browser's own PDF viewer with the fallback message, and no PDF library in this change.

## 2. Transport: multipart body

- [x] 2.1 Red: in `create-client.test.ts`, with an injected `fetch`, write tests that a `FormData` body is passed as the same object with no `Content-Type`, and that a JSON body still is stringified with `application/json`; run them and record the failure
  - Red (Node 24): `vitest run` on `create-client.test.ts` and `create-client-multipart.test.ts` → 3 failed, 9 passed. The body arrived as the string `{}` with `Content-Type: application/json`. The JSON half is covered by the existing test "serializes JSON request bodies", which passes. The wire test is in a sibling file because it needs the `node` environment (design, Risks).
- [x] 2.2 Green: pass `FormData` through in `create-client.ts`; run the shared tests
- [x] 2.3 Refactor: review, keeping the tests green

## 3. Feature: contract, upload, and rules

- [x] 3.1 Red: write Vitest tests for the response schema (including `confirmed` without `match`), the file check (type, name, 10 485 760 and 10 485 761 bytes, empty file), the failure message map, the CNPJ format, the call (path, field `file`, 70 s timeout), and the mutation options (no retry, nothing cached, runs offline)
  - Red (Node 24): `vitest run src/features/document-triage` → 6 files failed on unresolved imports of the missing modules; no case ran.
- [x] 3.2 Green: implement `types/`, `lib/`, `api/triage-document.ts`, and `queries/triage-mutation.ts`
- [x] 3.3 Refactor with the tests green

## 4. Screen and route

- [x] 4.1 Red: write Testing Library and MSW tests, one or more per scenario of the specification: roles, file refusals without a request, pending state and single request, slow answer and timeout, the three classifications and outcomes, notes and steps, markup as text, every failure message with server text hidden, `401`, retry, and result removal (document viewer and customer choice are covered by sections 5 and 6); assert the uploaded `FormData` at an injected `fetch` (design, Risks)
  - Red (Node 24): the screen test file failed on the unresolved import of the component; of 7 route tests, 5 failed and 2 (refused roles) passed.
- [x] 4.2 Green: implement the components, `src/app/routes/triage-route.tsx`, and the `/triagem` entry in `role-page.tsx`, without editing `role-access.ts`
- [x] 4.3 Refactor with the tests green

## 5. Document beside the result

- [x] 5.1 Red: write tests, with object URLs and `navigator.pdfViewerEnabled` stubbed, for: the blob passed to create the URL (type `application/pdf` also for a `text/html` `.pdf`, same size), the frame `src` and `title`, the region name and file name, presence before sending, while pending, with a result and after a failure, no frame for a refused file, the fallback message, release on replacement and on leaving, and no extra request
  - Red (Node 24): `vitest run` on `triage-document-viewer.test.tsx` → 14 failed, 3 passed (cases that expect no viewer).
- [x] 5.2 Green: implement the document region and the two-column layout (design D10 to D12)
- [x] 5.3 Refactor with the tests green

## 6. Customer choice

- [x] 6.1 Red: write tests for: nothing chosen in advance (also with one option), choosing and changing, the notice, no "confirmed" wording, no request, no choice for the other outcomes, the group and control names (including equal customer names), keyboard use, the announcement, and removal on another file, sending again, and remounting
  - Red (Node 24): `vitest run` on `triage-customer-choice.test.tsx` → 13 failed (no group "Escolha o cliente"), 2 passed (cases that expect no choice).
- [x] 6.2 Green: implement the choice (design D13)
- [x] 6.3 Refactor with the tests green

## 7. End-to-end

- [x] 7.1 Red: write `e2e/document-triage.spec.ts` (API stubbed) for a successful triage, a failure, keyboard use including the choice and leaving the viewer, side by side and 390 px layouts, both viewer states, reload after a choice, and axe (frame content excluded)
  - Red (Node 24): did not fail. The screen already existed, and the 13 tests passed on the first run.
- [x] 7.2 Green: adjust the screen until it passes
  - Nothing to build. The tests were checked by breaking the screen on purpose in temporary copies of the spec, and each break made its test fail: (1) a placeholder page instead of `/triagem`; (2) one column on a wide window; (3) two columns at 390 px; (4) no word wrapping; (5) no focus outline; (6) a nearly invisible heading; (7) no viewer title; (8) the headless browser without PDF support.
- [x] 7.3 Refactor with all tests green
  - Open (Node 24): the spec was reviewed (renames only). The full suite is not green: an Escape test of `e2e/review-fixes.spec.ts` (invitation dialogs, user administration) fails intermittently, also without `document-triage.spec.ts`. Not checked on `develop`.

  - Closed on 2026-12-04 at archive time (Chromium, Windows): `e2e/document-triage.spec.ts` passed 13 of 13 twice on `develop`. The Escape test of `e2e/review-fixes.spec.ts` (line 114, invitation dialogs) failed in both runs on `develop`; it belongs to user administration, not to this change.

## 8. Consolidation

- [x] 8.1 Run `pnpm format:check`, `pnpm verify` (includes typecheck, lint, tests, and strict OpenSpec validation), `pnpm test:coverage`, `pnpm test:e2e`, and `pnpm build`
  - Run (Node 24, Windows): `verify` (626 tests), `test:coverage`, and `build` pass. `format:check` fails on 310 files only for line endings; `prettier --check . --end-of-line auto` passes. `test:e2e` 107 passed, 1 failed: the intermittent Escape test of `e2e/review-fixes.spec.ts` (line 87), not part of this change; not checked on `develop`.
  - After merging `origin/develop` (S2-01 and S2-04): `pnpm verify` passed with 731 tests in 78 files, `spec:validate` 10 of 10 and the skills check passed; CI is green on web PR #18.
- [x] 8.2 Check once against a running backend, or record that the evidence is simulated only
  - Checked by hand against a local backend (branch with the roles and portfolio, database reset, ERP sync: 701 read, 696 changed, `SUCCESS`), with the 18 fictitious sample PDFs of the challenge, as manager `fernanda@distrilux.com.br` and sellers `patricia@`, `juliana@`, `marcos@`. "Pedido 2211 - Elétrica Suape.pdf": customer confirmed (Elétrica Suape ME) for the manager and Patrícia; "Cliente não encontrado" and no customer data for Juliana and Marcos (not in their portfolio). "PC-2026-1187.pdf" (no CNPJ): one option; the choice stays on screen only and is lost on reload. A scanned photo and a contract PDF were classified and shown; a non-PDF shows the current error; layout checked at 390 px; drop on the picker and full name on hover work. GIF outside the repository: `C:\PTA-Tech\evidencias-s2-03\triagem-carteira.gif`.
- [x] 8.3 Check by hand in a desktop browser that the PDF is drawn and that keyboard focus can leave the viewer; record the browser used
  - Chrome 158.0.8127.108 (64-bit, Stable): the PDF was drawn and keyboard focus could leave the viewer.
- [x] 8.4 Write `docs/changes/s2-03-web-document-triage.md` from the template, including the ADR evaluation (none, design D9), and add its row to `docs/changes/README.md`
  - Done: the change document, its owners and the index row in `docs/changes/README.md`.
- [x] 8.5 Obtain explicit confirmation immediately before archiving
  - The squad lead confirmed the archive in chat on 2026-12-04, after approving web PR #18 with the defaults of questions 4 and 5 (no notice on the screen, the browser's own PDF viewer).

## 9. File choice appearance

- [x] 9.1 Red: write Testing Library tests for the scenarios of "File choice states and accessibility" (empty area, card with name, size and "Trocar", refused files without a card, label and keyboard); run them and record the failures
  - Red (Node 24): `vitest run triage-file-picker` → 6 failed on the missing texts, card and area; 1 passed (label and keyboard, behavior that must be preserved).
- [x] 9.2 Green: restyle the file choice (design D14) without changing the file check, messages, or state ownership
  - Green (Node 24): `vitest run document-triage triage-page` → 148 passed; typecheck and lint pass; `document-triage.spec.ts` passes unchanged (13). The first e2e run failed 2 axe tests: fading the whole area while pending broke text contrast; the drawn button is grayed instead.
- [x] 9.3 Refactor with the tests green; run `pnpm typecheck`, `pnpm verify`, `openspec validate s2-03-web-document-triage --strict`, and the triage e2e spec, and add the change to the change document
  - Run (Node 24, Windows): `verify` (633 tests), `build`, and strict validation pass; `document-triage.spec.ts` 13 passed, unchanged. `test:e2e` 107 passed, 1 failed (Escape test of `e2e/review-fixes.spec.ts`, line 87). `test:coverage` passed 3 of 4 runs; in the first, a 60 s answer test of `triage-screen.test.tsx` timed out and 31 later tests of the file failed.
