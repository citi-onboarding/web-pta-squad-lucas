---
change_id: s3-10-web-history-load-report
date: 2026-12-10
status: in-progress
owners: [João]
tags: [historical-load, admin, report]
related_adrs: []
openspec_change: openspec/changes/archive/2026-12-10-s3-10-web-history-load-report/
---

# Administrator report of the historical load

## Objective

Let an administrator check what the latest run of the historical load did with each spreadsheet (F12, RN-16, RN-09): the numbers read, loaded, corrected, discarded and pending, the corrections and problems by type, and the original row and reason of each problem. Until now "Carga do histórico" opened the "under construction" page. The back end records and serves the report (back end change `s3-10-history-load-report`).

## Change made

The new feature `src/features/historical-load` replaces the placeholder of `/carga` (`ADMIN` only; the menu entry, its position and the no-access page are unchanged). The route `src/app/routes/historical-load-route.tsx` is added to `featurePages`.

- `GET api/v1/historical-load/report` is requested once with the session cookie (query key `["historical-load", "report"]`, `staleTime: Infinity`, no automatic refetch, `retry: false`) and validated with Zod; `run: null` with files is rejected as outside the contract.
- The page is an audit view in four parts (design D11, cycle 3, requested by the user after cycle 2):
  - "Visão geral da carga": the totals of the run ("Linhas lidas", "carregadas", "descartadas", "pendentes"), a bar of loaded, discarded and pending rows in their real proportions, the loaded share ("99,39% das linhas carregadas") and the rows loaded with a correction. That total is the sum of each file's corrected rows, never of the corrections by type, because one row can carry several corrections (design D13).
  - "Arquivos de origem": a table with one row per file (source name "Clientes", "Pedidos" or "Títulos" over the file name; loaded, discarded and pending counts). One file is current at a time, the first when the page opens, marked with `aria-current`, a soft blue background and an amber edge. Choosing a row changes the analysis only; the address stays `/carga`.
  - "Análise do arquivo · <name>": the four numbers of the file, "Correções por tipo" (with the rows corrected) and, below it, "Problemas por tipo". Each group is a disclosure button (`aria-expanded`) that opens, in 220 ms, a table of "Linha de origem" and "Identificador" with the first five records, "N de M registros" and "Ver todos os registros" / "Mostrar menos". Choosing another file closes the groups.
  - The note "Reprocessar os mesmos arquivos não duplica os registros." at the end of the page.
- Choosing a record mounts a `ModalDialog` keyed by the problem, so `GET api/v1/historical-load/issues/{id}` is requested only while the dialog is open (`retry: false`) and the focus returns to the chosen problem. The dialog (cycle 4, design D19) is titled "Detalhes da ocorrência", with a close button "Fechar detalhes" in its header and "Fechar" at its foot. It starts with the problem label as its heading and one line of text "file · Linha N · outcome"; then, for the three known files, a summary of the main fields taken by exact column name (`lib/row-summary.ts`: "Razão social" and "Código do cliente", "Número do pedido" and "Produto", "Título" and "Valor original"), a field left out when its column is missing or empty; then "Dados da linha original", a table of "Campo de origem" and "Valor" in the column order received, values unchanged and "—" for an empty one, followed by the note "Valores originais do arquivo de origem, preservados para auditoria." The dialog is 35rem wide and fits the screen height, its body scrolling between the fixed header and foot.
- Outcomes ("Pendente", "Descartada", "Vale o ERP") are plain text in the groups and the dialog, with no pill: `warning`, slate gray and navy (cycle 4, design D18).
- The labels of the 33 correction and problem codes of the spec live in one record in `lib/load-labels.ts`; an unknown code is shown as itself.

Shared code, each change additive:

- `MetricGroupSkeleton` accepts four items; the three- and four-item grid layouts moved to `src/shared/components/metric-group-layout.ts`, shared by `MetricGroup` and its skeleton.
- `ModalDialog` takes the version of the finance queue branch (`S3-07-finance-queue`, `7e7c14d`) unchanged: a navy 25% backdrop with a 3 px blur, no border, `rounded-xl`, an optional exit with fade (`animateExit`), `size="wide"` and `shortRise`. Two opt-in props are added on top of it: `closeLabel` (a close button in the header) and `fitViewport` (the dialog capped at the viewport height, the body scrolling). Every other dialog of the portal takes the new backdrop and borderless look, as it will when the finance queue merges; none sets the new props (design D19).
- The schema that reads an API timestamp as an instant, identical in `erp-sync`, `agent-run-log` and this feature, was promoted to `src/shared/lib/absolute-timestamp.ts` with its own test (design D9). The two other features only changed their import.

Existing tests that used `/carga` as a placeholder were adjusted without changing an assertion (design D8): `offline`, `sign-out`, `role-access` and `internal-frame` answer the report through MSW or the Playwright mock, and the `ADMIN` `/carga` placeholder case of `internal-frame` became `FINANCE` `/financeiro/fila`.

The work followed three TDD cycles: the report screen (`b8d03f3`), the problem detail (`32f8ec6`), the consolidation and reviews (`fbc3feb`), the audit layout (cycle 3, spec and design D11 to D17 first, then Red, Green and Refactor by a Sonnet workflow with QA, and a design and code review), and the audit dialog with outcomes as text (cycle 4, requested by the user after cycle 3: a prototype approved first and reverted, then spec and design D18 to D20, then Red, Green and Refactor by a Sonnet executor with the user's confirmation at each phase).

## Resulting behavior

- `ADMIN` opens "Carga do histórico" and sees "Última carga: DD/MM/AAAA às HH:mm" in their time zone, the overview of the run, the source files with the first one current, its analysis, and the idempotence note at the end. `MANAGER`, `SELLER` and `FINANCE` see "Você não tem acesso a esta página" with no request; a visitor without a session goes to sign-in.
- Choosing another file shows its four numbers, its corrections by type ("Nenhuma correção" when none) and its problem groups ("Nenhum problema registrado" when none), with every group closed.
- Opening a group lists its first five records in the order received, all of them on demand. Choosing one opens the dialog with the original row; without a recorded row it says "Linha original não registrada nesta carga."; a `404` says "Esta pendência não existe mais. Atualize a página."; a `401` or `403` makes the portal check the session again (with the no-access text on `403`); other failures offer "Tentar novamente". Escape, "Fechar" or "Fechar detalhes" return the focus to the problem.
- While loading, the screen announces "Carregando a carga do histórico…"; with no run recorded it says "Nenhuma carga registrada."; a failure or a response outside the contract shows "Não foi possível carregar a carga do histórico." with "Tentar novamente" and no partial report.

## Impact

- **API:** consumes the two routes of the back end change `s3-10-history-load-report` (design D5), so the web is deployed after the back end. Until then `/carga` shows its failure state. No back end change here.
- **Production data:** the report stays empty ("Nenhuma carga registrada.") until the load runs again in production after the back end deploy; older pending rows have no original row until then.
- **Navigation and access:** no new route or menu entry; `/carga` now renders the feature instead of the placeholder. Access is enforced by the back end.
- **Security and privacy:** original rows hold customer data. They are shown only to `ADMIN`, fetched only while a dialog is open, kept only in the query cache of the session, never logged and never stored in the browser.
- **Shared components:** additive, except `ModalDialog`, which takes the finance queue version (see Change made). Whichever of this branch and `S3-07-finance-queue` merges second resolves a small conflict in `src/shared/components/modal-dialog.tsx` and its test, limited to the two props added here.
- **Compatibility:** no dependency, environment variable or build change.
- **Risks:** a group with many problems lists all of them (37 at most today), with no pagination. A new problem code appears as its code until a label is added.

### ADR evaluation

`Not applicable`. The criteria of `docs/adr/README.md` were applied to the decisions of this change:

- **Durable boundary or data contract:** the web consumes the back end contract and changes none; the back end records its decision in back end ADR-0021.
- **Significant dependency or infrastructure:** none was added.
- **Security, privacy or compatibility invariant:** access follows ADR-0001; showing personal data only to `ADMIN` follows the back end authorization and sets no new rule.
- **Recurring disagreement:** none.
- **Placement:** one feature folder, no feature imports another (ADR-0003). Promoting the timestamp schema to `src/shared` is a local, reversible move without a trade-off (design D9).

## Validations executed

Run on 2026-12-10, Linux, Node 22.22.1, pnpm 12.5.1, branch `S3-10-history-load-report` after the final reviews (working tree of the consolidation commit).

| Command                                                              | Result                                                                                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                  | passed: all matched files use Prettier code style                                                                 |
| `pnpm verify`                                                        | passed: typecheck and lint with no errors, 2511 of 2511 tests in 159 files, OpenSpec 29 of 29 items, skills check |
| `pnpm test:coverage`                                                 | passed: 2511 of 2511 in 159 files; all files 85.26% statements, 93.01% branches, 91.29% functions, 85.7% lines    |
| `pnpm build`                                                         | passed, with the Vite chunk-size warning                                                                          |
| `pnpm test:e2e`                                                      | passed: 312 of 312 in 14.5 minutes                                                                                |
| `pnpm exec openspec validate s3-10-web-history-load-report --strict` | valid (also covered by the 29 of 29 above)                                                                        |

Test counts through the change: cycle 1 Red 142 of 148 failing as expected, Green and Refactor 148 of 148; cycle 2 Red 17 of 18 failing as expected, Green 160 of 160 in the feature, Refactor 166 of 166 with the page tests; after the final reviews 177 of 177. In the run before the final reviews, `pnpm test:e2e` gave 311 passed and 1 failed (`document-triage.spec.ts:600`, axe at 390 px in the dark theme, a screen this change does not touch); it passed in this run, so it is intermittent, as the change document of `s3-05-web-agent-run-history` already reported for the same test.

After cycle 3 (audit layout), same environment:

| Command              | Result                                                                                                                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`  | passed                                                                                                                                                                                                                                                                           |
| `pnpm verify`        | passed: typecheck and lint with no errors, 2558 of 2558 tests in 161 files, OpenSpec 29 of 29 items, skills check                                                                                                                                                                |
| `pnpm test:coverage` | passed: 2558 of 2558; all files 85.48% statements, 92.89% branches, 91.47% functions, 85.9% lines                                                                                                                                                                                |
| `pnpm build`         | passed, with the Vite chunk-size warning                                                                                                                                                                                                                                         |
| `pnpm test:e2e`      | 312 passed, 1 failed: `internal-frame.spec.ts:413` (pointer highlight on `/clientes` and the dashboard, not touched here); it is intermittent on the base `5d11ec8` too (2 of 8 runs failed with `--repeat-each=4`, same assertion). `e2e/historical-load.spec.ts` passed 7 of 7 |

Cycle 3 test counts: Red 76 of 216 failing as expected, Green 216 of 216, after the refactor and review 217 of 217.

After cycle 4 (audit dialog and outcomes as text), same environment, on the working tree of the cycle 4 commit:

| Command                                                                            | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                                | passed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `pnpm verify`                                                                      | passed: typecheck and lint with no errors, OpenSpec 29 of 29 items, skills check                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `pnpm test:coverage`                                                               | passed when run alone: 2590 of 2590 in 162 files; all files 85.56% statements, 92.99% branches, 91.53% functions, 85.97% lines. A first run, while a Playwright run of the change was still active, failed 12 tests in 7 unrelated files (auth connection sequence and others, on timeouts and an unhandled `400` of the mock login)                                                                                                                                                                     |
| `pnpm build`                                                                       | passed, with the Vite chunk-size warning                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `pnpm test:e2e`                                                                    | 314 passed, 1 failed: `review-fixes.spec.ts:116` ("Escape does not close the dialog while a new invitation is pending"). With the finance queue `ModalDialog`, Escape was pressed before the pending state showed; the finance queue branch fixed the same test by waiting for "Cancelar" to be disabled first, and that version of the file was taken unchanged. `pnpm exec playwright test e2e/review-fixes.spec.ts --repeat-each=3`: 9 of 9. The full suite was not rerun after this test-only change |
| `pnpm exec playwright test e2e/historical-load.spec.ts e2e/internal-frame.spec.ts` | 76 of 76                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

Cycle 4 test counts: Red 34 of 250 failing as expected, Green 250 of 250 (`pnpm test` 2583 of 2583), Refactor 257 of 257 (`pnpm test` 2590 of 2590).

End to end against the back end branch: the demo API on a disposable PostgreSQL, with the load run twice on the real spreadsheets, showed the same numbers as the terminal (Clientes 139, 120, 2 corrected, 16, 3; Pedidos 15.359, 15.329, 777, 30, 0; titulos.csv 8.313, 8.216, 364, 43, 54), row 415 of `titulos.csv` with its columns in the CSV order, and the no-access page for `MANAGER`.

## Related artifacts

- [Proposal](../../openspec/changes/archive/2026-12-10-s3-10-web-history-load-report/proposal.md)
- [Specification](../../openspec/changes/archive/2026-12-10-s3-10-web-history-load-report/specs/historical-load/spec.md)
- [Design](../../openspec/changes/archive/2026-12-10-s3-10-web-history-load-report/design.md)
- [Tasks](../../openspec/changes/archive/2026-12-10-s3-10-web-history-load-report/tasks.md)
- Back end change `s3-10-history-load-report` and its ADR-0021 (in the back end repository)
- ADR: Not applicable (see the evaluation above)

## Usage

Sign in as `ADMIN` and choose "Carga do histórico" in the menu. The numbers appear after the historical load runs against the database with the back end of S3-10.

## Implementation notes

- The dialog is mounted only while open instead of using `enabled` on the query: the same "request only when open" rule, and `ModalDialog` reads its opener on mount, so the focus returns to the problem chosen this time.
- A native modal dialog hands the focus to the browser itself past its last control; the keyboard e2e test accepts the body there and checks that the focus never lands on the page behind the dialog.
- Since cycle 4 the hover, the selected file row and the button of an open group use the portal's warm `surface-hover`, as the user asked (design D18, replacing the soft blue `highlight` of cycle 3); the records of an open group stay on the card surface so their own hover shows. The pending count keeps `warning` on the selected row (4.73:1).
- The bar keeps the real proportions, so the discarded and pending parts are a few pixels wide in the current data (0.37% and 0.24%); the numbers carry the meaning in text.
- A group opens with a 220 ms transition and closes at once, because its records are unmounted while closed so they are never reachable.
- Follow-ups not done here: the failure-state classes and the time formatting are copies of `agent-run-log` (promoting them touches two other features); showing pending groups before discarded ones needs the back end order and both specs to change.
