## Context

See `proposal.md` for the motivation. The current state that shapes the approach:

- `src/app/role-access.ts` already lists `{ path: "/carga", title: "Carga do histórico" }` for `ADMIN` only. `src/app/routes/role-page.tsx` renders `featurePages[path]` when the role has the page, the shared no-access text when it does not, and `PlaceholderPage` ("Em construção") otherwise. `/carga` has no feature yet.
- `src/features/agent-run-log` (S3-05) is the closest pattern: `api/*.ts` receives an injected `ApiClient` and validates with Zod; `queries/*` holds the TanStack Query options; the screen maps the request state to a view (`unauthorized`, `forbidden`, `error`, `loading`, `empty`, data); the route in `src/app/routes` calls `onUnauthorized` to refetch the identity.
- Shared pieces: `MetricGroup` (four items, a detail line under the value), `MetricGroupSkeleton`, `SectionHeader`, `RequestFailure` (`getFailureReason` and a retry button), `ModalDialog` (native dialog, focus returned to the opener, Escape), `LineIcon`, `parseAbsolute`.
- Existing tests assume `/carga` is a placeholder: `src/app/offline.test.tsx`, `src/app/sign-out.test.tsx`, `src/app/agent-run-log-pages.test.tsx` and `e2e/internal-frame.spec.ts` open it or its menu entry.
- The back end contract is design D5 of the back end change `s3-10-history-load-report`, including `correctionsByType`.
- Prototype: `pCarga` in the offline prototype. One box per file with "Lidas", "Carregadas" (detail "N com correção"), "Descartadas", "Pendentes"; a collapsible table "Correções e descartes por tipo de problema"; "Pendências" rows that expand to "Linha original". Its "Rodar a carga de novo" button and "por Lucas Moura" are out of scope.

## Goals / Non-Goals

**Goals:**

- Replace the placeholder with the report, keeping menu, routing and the no-access page untouched.
- One feature folder `src/features/historical-load`, no import from other features.
- A response outside the contract never shows a partial report.

**Non-Goals:**

- Running the load, history of runs, filters, export, refresh button.
- Restyling shared components.

## Decisions

### D1. Feature and capability `historical-load`

Folder `src/features/historical-load` with `api/get-load-report.ts`, `api/get-load-issue.ts`, `types/load-report.ts` (Zod), `queries/load-report-query.ts` and `queries/load-issue-query.ts`, `lib/load-labels.ts` (labels of D5), `lib/format-count.ts`, and `components/` (screen, file card, problem groups, issue dialog). The route `src/app/routes/historical-load-route.tsx` is added to `featurePages` for `/carga`, with `onUnauthorized` as in `agent-runs-route.tsx`.

Alternative rejected: placing the screen inside `agent-run-log` or `erp-sync`. Different capability; features must not share code.

### D2. Requests and cache

Report: query key `["historical-load", "report"]`, `staleTime: Infinity`, no refetch on focus, interval or reconnect; one retry is left to the explicit "Tentar novamente". Issue: key `["historical-load", "issue", id]`, fetched only while its dialog is open (the dialog is mounted only then, keyed by the problem, which also gives `ModalDialog` the right opener to return the focus to), same no-refetch rule, `retry: false` so `404` and the retry button stay deterministic. Both paths are relative (`api/v1/historical-load/...`) and use the session cookie only.

### D3. Contract schemas

`loadReportSchema`: `run` is `null` or `{ runId: uuid, recordedAt: ISO string }`; `files[]` with `sourceFile` (non-empty string), five non-negative integers, `correctionsByType[]` (`correctionType` string, `count` positive integer), `issueGroups[]` (`problemType` string, `outcome` `PENDING | DISCARDED | ERP_PREVAILED | null`, `count` positive integer, `issues[]` with `id` uuid, `rowNumber` positive integer, `key` string or `null`). `run: null` with a non-empty `files` is outside the contract. `loadIssueSchema`: the D5 detail with `row` as `null` or a record of string to string-or-null. `recordedAt` is parsed with `parseAbsolute`.

### D4. Layout (cycles 1 and 2; replaced by D11 in cycle 3)

- Heading "Carga do histórico", then the run line and the idempotence sentence in `text-text-secondary`.
- One `section` card per file (`aria-labelledby` its file name heading, in monospace), with `MetricGroup` of four items: "Lidas", "Carregadas" with detail "N com correção", "Descartadas", "Pendentes". Numbers with `Intl.NumberFormat("pt-BR")`.
- Below, two blocks side by side on wide screens and stacked on narrow ones: "Correções por tipo" (a simple list: label, count) and "Problemas por tipo" (one native `details`/`summary` per group: label, outcome tag, count; open lists its problems as buttons "Linha N · key").
- Outcome tags: "Pendente" in the warning tone, "Descartada" neutral, "Vale o ERP" info; the word always carries the meaning, color is secondary.

Native `details` is chosen over a custom accordion: keyboard and screen reader behavior come for free and there is no open-state to keep in React.

### D5. Labels

The table of the spec lives in `lib/load-labels.ts` as one plain record (corrections and problems share one map since their codes never collide); `labelFor(code)` returns the code when unknown. The back end keeps sending codes (back end design D5).

### D6. Issue dialog (replaced by D19 in cycle 4)

`ModalDialog` with the problem label as title. Body: file and "Linha N", the outcome tag, then "Linha original" as a `dl` of column and value ("—" for empty). States inside the dialog: loading status, `404` text, other failures with `RequestFailure` and its retry. `401` and `403` call `onUnauthorized`, as the report does (decided in the final review of 2026-12-10, under the user's authorization to decide by recommendation). `ModalDialog` already returns the focus to the opener. The column names and values sit side by side from the `sm` breakpoint and stacked below it, so a long column name never breaks inside a word.

### D7. States

Loading: heading, `MetricGroupSkeleton` with four cells and the status "Carregando a carga do histórico…". Empty: a centered note "Nenhuma carga registrada." plus the explanation. Failure: `RequestFailure` titled "Não foi possível carregar a carga do histórico.". `401` calls `onUnauthorized`; `403` calls it and shows only the heading and the no-access text, as the agent run screen does.

### D8. Existing tests

Tests that used `/carga` as "a page without feature" switch to another placeholder path of the `ADMIN` or other menus when one exists, or mock the report with MSW when they only need the page to open. No assertion about other pages changes.

### D9. Shared timestamp schema

The schema that reads an API timestamp as an instant was identical in `erp-sync`, `agent-run-log` and this feature, so the cycle 1 Refactor promoted it to `src/shared/lib/absolute-timestamp.ts` with its own test (AGENTS.md: promote genuinely shared code). The two other features only change their import; their behavior and tests are unchanged.

### D11. Audit layout (cycle 3)

Requested by the user on 2026-12-10 after cycle 2: the card per file repeated the same large blocks, used little of the width, and grew with every open group. The page becomes an audit view in four parts, inside the existing shell, with no breadcrumb and no new route.

1. **Heading.** "Carga do histórico" and, in `text-text-secondary`, "Última carga: …". No banner. The idempotence sentence moves to a note at the end of the page, with the `shield` line icon.
2. **"Visão geral da carga".** A `section` with the shared `SectionHeader` (icon `database`, aside "N arquivos processados") over one white surface: four totals ("Linhas lidas", "Linhas carregadas", "Linhas descartadas", "Linhas pendentes") split by rules, values in navy. They use a metric strip of this feature, shared with the file analysis in a smaller size, two by two on phones and four across on wide screens; the shared `MetricGroup` stacks four items in one column on phones and is used by other screens, so it is not changed (decided after the browser check of cycle 3). Below it, the distribution: a bar of three parts whose widths are the real shares (`flex-grow` set to each count, no minimum width), the loaded share "N,NN% das linhas carregadas" and the corrected total. The bar is `aria-hidden`; the totals and the share carry the meaning in text.
3. **"Arquivos de origem".** A `section` with `SectionHeader` (icon `fileText`) holding a native `table`: "Arquivo" (source name over the file name, two lines), "Carregadas", "Descartadas", "Pendentes" and a chevron column with no header text. The first cell holds a `button` named by the source name and file name, stretched over the row (`after:absolute after:inset-0`), so the whole row is clickable and the table keeps its semantics. The current row has `aria-current="true"` on its button, a soft blue background (`bg-highlight`), a 3 px amber accent on its left edge and a semibold name. Hover uses a lighter `bg-highlight/60`. Selection changes the background with a 150 ms transition.
4. **"Análise do arquivo · <name>".** A `section` with `SectionHeader` (icon `fileCheck`), the file name in secondary text under the band, then a compact strip of the four numbers of the file (smaller than the overview values), "Correções por tipo" (a table with a `surface-table-head` header: title and "N linhas com correção"; columns "Tipo de correção" and "Ocorrências"), and, below it, "Problemas por tipo". The analysis is keyed by the file, so choosing another file resets the open groups and the "see all" state.

Alternative rejected: keeping the cards and only shrinking them. The repetition and the empty space next to an open group were the problems named; a shared overview, one table of files and one analysis panel remove both.

### D12. Source names

`lib/source-names.ts` maps the three file names the load reads (`Clientes - Comercial.xlsx`, `Pedidos 2025-2026 - Comercial.xlsx`, `titulos.csv`, the constants of the back end load) to "Clientes", "Pedidos" and "Títulos". Any other name has no source name: the row and the panel title use the file name, shown once. The map is presentation only; the API keeps sending file names.

### D13. Totals and share

`lib/load-totals.ts` sums the five counts over the files. The corrected total is the sum of each file's `correctedCount`, never the sum of `correctionsByType`, because one row can carry several corrections (the back end counts a row once as corrected and once per distinct type; Pedidos has 777 corrected rows and 428 + 361 = 789 corrections). The share is `loaded / read`, formatted with `Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })` and `%`; with `read = 0` there is no share and the bar is empty. Pending counts above zero use the `warning` token (4.92:1 on white, 8.40:1 dark), not the amber brand color, which fails contrast as text; on the selected row the count kept `warning` once cycle 4 moved the selection to `surface-hover` (4.73:1; it was navy semibold on the `highlight` of cycle 3, 4.24:1); the amber stays in icons, the selection accent and the pending part of the bar.

### D14. Problem groups and records

Each group is a disclosure: a `button` with `aria-expanded` and `aria-controls`, the chevron rotating 90° with the opening. The body opens with a `grid-template-rows` transition from `0fr` to `1fr` in 220 ms (`motion-reduce:transition-none`), and the open row gets the soft blue background. Native `details` is dropped here because its opening cannot be animated across the browsers the portal supports and the "see all" state lives in React anyway. The records are a table of "Linha de origem" and "Identificador" ("—" for no key). The first cell of each record is a `button` with the visible row number and the accessible name "Linha N · key" (or "Linha N"), stretched over the row, which opens the dialog of D6 as before. The first five records are shown; the footer says "N de M registros" and, with more than five, offers "Ver todos os registros" and then "Mostrar menos". `M` is the number of records received in the group.

### D15. Loading and motion

The loading state keeps the status "Carregando a carga do histórico…" and shows skeletons in the shape of the page: the overview band with `MetricGroupSkeleton` of four items and a bar placeholder, and the files band with three row placeholders. The only motion is the selection background (150 ms), the chevron and the group opening (220 ms; closing is immediate because the records are unmounted), and the portal's `animate-results-in` fade (240 ms, opacity only) of the analysis content when the file changes; all are removed under `prefers-reduced-motion`. No layout shift: the panels keep their place when the selection changes.

### D16. Colors of the request against the portal (replaced by D18 in cycle 4)

The request asks for soft blue on hover and selection. The other clickable tables of the portal use the warm `surface-hover` on hover. This screen follows the request with the existing `highlight` token (`#eaeef9`, dark `#223250`), so no token is added; the choice is local to the feature and easy to revert. Discards use the neutral tag, pending the warning tag and "Vale o ERP" the info tag, as in cycle 1. Monospace is no longer used for file names.

### D17. Tests of cycle 3

The screen tests of cycle 1 that asserted the card layout (one region per file, metrics inside a card, problem groups as `details`) are rewritten for the new layout from the same scenarios; the schema, API, query, label, dialog and page tests keep their assertions. The test harness gets helpers for the overview, the files table, the analysis panel and the groups. `e2e/historical-load.spec.ts` follows the new layout (selection, group, "see all", dialog, keyboard path, axe in both themes at 1280 and 390 px).

### D18. Outcomes as text and the portal's hover (cycle 4)

On 2026-12-10 the user asked to remove every outcome pill and to use the portal's hover color. The outcome is plain text, `shrink-0`, with no fill, border or rounding: "Pendente" in `warning` semibold (4.92:1 on white, 4.73:1 on `surface-hover`), "Descartada" in `slate-600` medium (7.58:1, remapped by the dark theme) and "Vale o ERP" in `brand-navy` semibold. One component, `OutcomeText` (`components/outcome-text.tsx`), renders it for the problem groups and the dialog. The user chose the warm `surface-hover` (`#fffaee`, dark `#2e3445`) for everything: hover on the file rows, the group buttons and the record rows; the selected file row (still announced with `aria-current` and marked by the amber inset); and the button of an open group, whose records stay on the card surface so their own hover shows. The `highlight` token is no longer used by the feature.

### D19. Audit dialog and the shared `ModalDialog` (cycle 4)

The finance queue (branch `S3-07-finance-queue`, `7e7c14d`, not yet in `develop`) gave `ModalDialog` the look the user asked for: a navy 25% backdrop with a 3 px blur, no border, `rounded-xl`, `shadow-2xl`, an entrance and an optional exit (`animateExit`, 90 ms) with fade and a short rise, a `wide` size (35rem) and `shortRise`. The user chose to copy that file unchanged, so the two branches carry the same hunks, and to add two opt-in props on top of it: `closeLabel` renders a discreet close button (an inline X, at least 36 px, white focus outline) at the end of the navy header, closing through the same exit as the footer; `fitViewport` caps the dialog at `100dvh - 2rem` as a flex column (only while open, so a closed dialog stays hidden) and lets the body scroll between the fixed header and footer. Other dialogs of the portal take the new backdrop and border, as they will when the finance queue merges; they do not set the new props.

The audit dialog sets `animateExit`, `shortRise`, `size="wide"`, `fitViewport` and `closeLabel="Fechar detalhes"`, with the fixed title "Detalhes da ocorrência". Its body: the problem label as an `h3`; one line of text "file · Linha N · outcome"; the summary as a `dl` on `surface-table-head`, two columns, labels secondary and values navy semibold; "Dados da linha original" as a table (`th` "Campo de origem", "Valor"; each column name a row header in secondary text, each value navy; rows `py-1.5`, alternate rows on `surface-muted`, `break-words`); the audit note in secondary text. The summary fields are a fixed map from the three known file names to column names (`Nº Pedido` uses U+00BA, as in the spreadsheet header); values are never formatted. The row stays a table at every width, the name column 40% wide, since the prototype at 375 px kept the names on one or two lines.

Code layout: the choice of summary fields and the rule that leaves out an empty or missing column are the pure function `rowSummaryFor` in `lib/row-summary.ts` (own test); `RowSummary` (`components/row-summary.tsx`) only renders it, `OriginalRowTable` (`components/original-row-table.tsx`) renders "Dados da linha original" with its note and the no-row text, and `load-issue-dialog.tsx` keeps the query, the states and the composition.

Merging risk: the finance queue's `ModalDialog` and this one differ only in the two props; the second branch to merge resolves a small conflict in that file.

### D20. Tests of cycle 4

`modal-dialog.test.tsx` takes the finance queue's tests of the copied behavior and adds the close button (named, closes through the exit, absent without `closeLabel`) and `fitViewport` (body scroll class only when set). `load-issue-dialog.test.tsx` is rewritten from the requirement "Problem detail with the original row and reason": fixed title, heading, metadata line, the three summaries, a missing or empty field, an unknown file, no outcome, the table and the note, and the close button returning the focus. `load-report-screen.test.tsx` asserts that outcomes have no pill (the exact text node, with no border or background class) where it checked tags. The colors are checked in the browser and by axe in `e2e/historical-load.spec.ts` (both themes, 1280 and 390 px), which also opens the dialog with "Fechar detalhes" and checks the viewport fit at a short height.

### D10. No ADR (also for cycles 3 and 4)

A local, reversible screen inside one feature, following the existing pattern. In cycle 4 the shared `ModalDialog` takes the finance queue's version plus two opt-in props: a visual, reversible change already made in another branch, not a new architectural decision. Reevaluated in `citi-close-change`.

## Risks / Trade-offs

- **Back end not deployed yet.** The screen depends on the back end change; until both are merged, `/carga` in a deployed environment shows the failure state. Mitigation: merge the back end first, as in earlier sprints.
- **Empty report until the load runs again.** The empty state explains it.
- **New problem codes.** A code added later in the load appears as the code itself until a label is added; nothing breaks.
- **Original rows are personal data.** Only `ADMIN` reaches them; nothing is logged or cached beyond the query cache of the open session.
- **Many problems in one group** (37 today at most): listed in full inside the open group; no pagination.
