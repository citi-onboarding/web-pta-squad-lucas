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

### D4. Layout

- Heading "Carga do histórico", then the run line and the idempotence sentence in `text-text-secondary`.
- One `section` card per file (`aria-labelledby` its file name heading, in monospace), with `MetricGroup` of four items: "Lidas", "Carregadas" with detail "N com correção", "Descartadas", "Pendentes". Numbers with `Intl.NumberFormat("pt-BR")`.
- Below, two blocks side by side on wide screens and stacked on narrow ones: "Correções por tipo" (a simple list: label, count) and "Problemas por tipo" (one native `details`/`summary` per group: label, outcome tag, count; open lists its problems as buttons "Linha N · key").
- Outcome tags: "Pendente" in the warning tone, "Descartada" neutral, "Vale o ERP" info; the word always carries the meaning, color is secondary.

Native `details` is chosen over a custom accordion: keyboard and screen reader behavior come for free and there is no open-state to keep in React.

### D5. Labels

The table of the spec lives in `lib/load-labels.ts` as one plain record (corrections and problems share one map since their codes never collide); `labelFor(code)` returns the code when unknown. The back end keeps sending codes (back end design D5).

### D6. Issue dialog

`ModalDialog` with the problem label as title. Body: file and "Linha N", the outcome tag, then "Linha original" as a `dl` of column and value ("—" for empty). States inside the dialog: loading status, `404` text, other failures with `RequestFailure` and its retry. `401` and `403` call `onUnauthorized`, as the report does (decided in the final review of 2026-12-10, under the user's authorization to decide by recommendation). `ModalDialog` already returns the focus to the opener. The column names and values sit side by side from the `sm` breakpoint and stacked below it, so a long column name never breaks inside a word.

### D7. States

Loading: heading, `MetricGroupSkeleton` with four cells and the status "Carregando a carga do histórico…". Empty: a centered note "Nenhuma carga registrada." plus the explanation. Failure: `RequestFailure` titled "Não foi possível carregar a carga do histórico.". `401` calls `onUnauthorized`; `403` calls it and shows only the heading and the no-access text, as the agent run screen does.

### D8. Existing tests

Tests that used `/carga` as "a page without feature" switch to another placeholder path of the `ADMIN` or other menus when one exists, or mock the report with MSW when they only need the page to open. No assertion about other pages changes.

### D9. Shared timestamp schema

The schema that reads an API timestamp as an instant was identical in `erp-sync`, `agent-run-log` and this feature, so the cycle 1 Refactor promoted it to `src/shared/lib/absolute-timestamp.ts` with its own test (AGENTS.md: promote genuinely shared code). The two other features only change their import; their behavior and tests are unchanged.

### D10. No ADR

A local, reversible screen inside one feature, following the existing pattern. Reevaluated in `citi-close-change`.

## Risks / Trade-offs

- **Back end not deployed yet.** The screen depends on the back end change; until both are merged, `/carga` in a deployed environment shows the failure state. Mitigation: merge the back end first, as in earlier sprints.
- **Empty report until the load runs again.** The empty state explains it.
- **New problem codes.** A code added later in the load appears as the code itself until a label is added; nothing breaks.
- **Original rows are personal data.** Only `ADMIN` reaches them; nothing is logged or cached beyond the query cache of the open session.
- **Many problems in one group** (37 today at most): listed in full inside the open group; no pagination.
