---
change_id: s3-05-web-agent-run-history
date: 2026-12-09
status: in-progress
owners: [Benja]
tags: [agent-run-log, triage, admin, cost]
related_adrs: []
openspec_change: openspec/changes/s3-05-web-agent-run-history/
---

# Administrator history of the triage agent runs

## Objective

Let an administrator audit what the document triage agent did and follow what one document costs (F23, US-023): a screen with the average estimated cost per document, the completed runs, and the list of runs, newest first. The back end already records and serves the runs (back end change `s3-05-agent-run-log`).

## Change made

The new feature `src/features/agent-run-log` adds the screen "Execuções do agente" at `/execucoes-do-agente`, listed last in the `ADMIN` menu. It reads `GET /api/v1/triage/runs` once with the session, validates the response with Zod, and shows:

- Two indicators: the average cost per document (an estimate, "—" and "Sem custo calculado" when no cost exists) and "Execuções concluídas", counted on the web from the runs shown.
- A framed section with a navy header and a count note, holding the runs as one DOM with ARIA table roles: a table of eight columns on a wide container and one card per run below it.
- The cost converted from millionths of a cent to US dollars with BigInt only (design D5), and tool names rendered as text nodes isolated in `<bdi>`, never as links or markup (design D7).
- Loading, failure with retry, empty, `401`, `403` and contract-violation states.

Additive changes to shared code, each reverted in one file:

- `MetricGroup` gets a two-item layout and an optional icon; `MetricGroupSkeleton` gets `items` and `labels`. The three- and four-item layouts are untouched (the markup of the sync screen's group is identical before and after).
- `SectionHeader` gets `announceAside`; `LineIcon` gets `list` and `circleAlert` and a `danger` tone.
- The menu icon of the entry is a small robot head, added to the shared icon set in the style of the existing icons (design D2, decision 8 of D17).

The `ADMIN` list of the `auth` requirement "Role menu and page access" (change `s1-04-web-authentication`, not archived yet) now ends with "Execuções do agente".

The work followed the cycle Red (`51930e8`), Green A (`a05dc80`), Green B (`fe8cb5b`) and Refactor (`3eac1cc`). The Refactor split the table into shell, row (`agent-run-row.tsx`) and tool list (`tool-names.tsx`), moved the column list and layout constants to non-component files, extracted the two-item layout helpers of the shared group, and replaced a nested conditional of the screen with one function. The rendered markup of 33 states (widths 1280 and 390 px, both themes, the sync screen's group) was identical before and after.

## Resulting behavior

- `ADMIN` sees "Execuções do agente" last in the menu and the screen at `/execucoes-do-agente`. Other roles see no entry and the existing "Você não tem acesso a esta página"; no request is made for them. A visitor without a session is taken to sign-in.
- The first indicator shows the average cost per document in US dollars, labelled as an estimate; with no calculated cost it shows "—" and "Sem custo calculado". The second shows the completed runs out of the runs shown.
- On a container of at least 940 px (the sum of the eight column minimums) the runs are a table; below it each run is a card with the same content. The page never scrolls sideways.
- The result is a label whose color and weight follow its tone (neutral, warning, danger), with no status dot.
- Refused tool names appear quoted, in the danger color, one per line, and an empty refused name stays visible. Names are never interpreted as markup or as an address.
- While loading, the indicators show their labels over placeholders. A failure shows the reason from the shared failure function and a retry button. An empty history has its own state. `401` and `403` leave the screen as the other administrator screens do.
- A response outside the contract is shown as a failure, never partially.

## Visual decisions

The screen was prototyped and approved before it was specified. The decisions that define its look:

- **Two indicators**, not three or four: the average cost per document and the completed runs.
- **Eight columns**: date and time, result, document type, estimated cost, duration, tokens, tools called, tools refused.
- **Result without a dot**, with the label colored and weighted by tone (neutral, warning, danger).
- **Navy panel header**: the shared `SectionHeader`, unchanged, with the count note.
- **Card layout below about 940 px**: one DOM, switched by a container query at 940 px, the sum of the column minimums. There is no horizontal scroll.

Eight points where the prints and the written design disagreed were decided by the user on 2026-12-08 (design D17): keep the 940 px minimums, the spec's subtitle, the spec's money format ("US$ 0,0221"), the shared `SectionHeader`, the portal's 32 px page gutter, the shared failure-reason function, the portal's page-title size, and replace the first menu icon with the robot head. Kept as well: the labels in the loading indicator cells, no theme toggle on the screen, and the existing no-access page.

Token mapping of design D16 (no token was added; the repository's value is used, not the prototype's hex):

| Role                 | Token (light value)                     | Dark value |
| -------------------- | --------------------------------------- | ---------- |
| Page                 | `surface-page` (`#f3f5f8`)              | `#111a2d`  |
| Panel                | `surface-card` (`#fff`)                 | `#19253b`  |
| Border and rules     | `border-default` (`#e0e4ea`)            | `#30405b`  |
| Text                 | `text-primary` (`#182230`)              | `#edf2fb`  |
| Headings and values  | `brand-navy` (`#0b1633`)                | `#edf2fb`  |
| Muted text           | `text-secondary` (`#475569`)            | `#aab9d1`  |
| Table header surface | `surface-table-head` (`#f0f3f8`)        | `#162136`  |
| Navy band            | `surface-institutional` (`#15213c`)     | `#202e46`  |
| Amber                | `brand-amber` (`#f4a524`)               | `#f4a524`  |
| Warning text         | `warning` (`#a16207`)                   | `#f5b446`  |
| Danger text          | `danger` (`#b42318`)                    | `#ff9a9d`  |
| Placeholders         | `surface-track` (`#e9ecf2`)             | `#162136`  |
| Button text on amber | navy pinned, as in `new-order-action`   | `#0b1633`  |
| Card radius          | `--radius-card` (14 px, `rounded-card`) | 14 px      |

The muted text maps to `text-secondary`, not `text-muted`, because `text-muted` gives only 4.28:1 on the light table header. In the dark theme `brand-navy` turns light, so the amber button pins its text with `[--color-brand-navy:#0b1633]`. Contrast of the mapped pairs (computed, WCAG): `warning` on `surface-card` 4.92:1 light and 8.40:1 dark, `danger` 6.57:1 and 7.57:1, `text-secondary` on `surface-card` 7.58:1 and 7.72:1, on `surface-table-head` 6.81:1 and 8.10:1, white on `surface-institutional` 15.97:1 and 13.63:1, navy on the amber button 8.71:1 in both themes.

## Impact

- **API:** the web consumes one existing endpoint of the back end change `s3-05-agent-run-log`, so it is deployed after the back end. If the back end is not deployed yet the screen shows its failure state. Rollback is reverting the change; the back end route keeps working without the screen. No back end change.
- **Navigation and access:** one new route and one new `ADMIN` menu entry. Access is enforced by the back end; the web only hides the entry and shows the existing no-access page.
- **Security and privacy:** refused tool names are model text that can carry up to 64 characters of a document, such as a CNPJ, chosen by a manipulated model (back end ADR-0016). They are shown only to `ADMIN`, as quoted text, isolated, and nowhere else. The screen uses no `dangerouslySetInnerHTML`, builds no address from model text, writes no log and stores nothing in the browser.
- **Shared components:** additive only (see Change made). Existing screens render identical markup.
- **Compatibility:** no dependency, environment variable, database or contract change.
- **Risks:** the date and timestamp helpers are copied a fourth time, because a feature may not import another (promoting them to `src/shared` is a separate refactor). The cost is shown with four significant digits, so two close costs can look equal; it is an estimate.

### ADR evaluation

`Not applicable`. The criteria of `docs/adr/README.md` were applied to the decisions of this change:

- **Durable boundary or data contract:** the change adds a consumer of an existing back end contract and changes none. The back end shape and the 64-character name guard are decided in back end ADR-0016.
- **Significant dependency or infrastructure:** none was added.
- **Security, privacy or compatibility invariant:** the text-only rendering of tool names applies the invariant that back end ADR-0016 and the repository rules already state; it does not set a new one. Access follows ADR-0001 (session and route protection in `src/app`).
- **Recurring disagreement:** none. The print-versus-design conflicts were settled once, in design D17.
- **Placement:** the feature follows ADR-0003 (feature placement) and no feature imports another.

The money rule, the labels, the 940 px threshold and the additive shared changes are local and easy to change, each in one file, with no cross-cutting or hard-to-reverse consequence (design D10).

## Validations executed

Run on 2026-12-09, Windows, Node 24.22.1 (the repository asks for Node 22), pnpm 12.5.1, branch `S3-05-agent-run-log` at `3eac1cc` plus the documentation edits of this consolidation.

| Command                                                                             | Result                                                                                                                                                                 |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm format:check`                                                                 | **failed**: 647 files reported, none of them a file this change wrote except `metric-group.test.tsx` (see below)                                                       |
| `pnpm format:check --end-of-line auto`                                              | passed: all matched files use Prettier code style                                                                                                                      |
| `pnpm verify`                                                                       | passed: typecheck and lint with no errors, 1498 of 1498 tests in 124 files, OpenSpec 23 of 23 items (including this change), skills check (7 `citi-*`, 6 `openspec-*`) |
| `pnpm test:coverage`                                                                | passed: 1498 of 1498 in 124 files; all files 82.2% statements, 92.25% branches, 89.39% functions, 82.51% lines                                                         |
| `pnpm build`                                                                        | passed, with the Vite chunk-size warning                                                                                                                               |
| `pnpm test:e2e`                                                                     | **256 passed, 10 failed** in 12.0 minutes (see below); every Playwright file of this change passed                                                                     |
| `pnpm exec openspec validate s3-05-web-agent-run-history --strict --no-interactive` | valid (also covered by the 23 of 23 above)                                                                                                                             |

Test counts through the change: 1332 of 1350 at Red (the failing tests are the expected ones), 1437 of 1498 after Green A, 1498 of 1498 after Green B and after the Refactor. The coverage thresholds of the repository apply to `src/shared/lib` only, and they passed. For this change: `agent-run-log/lib` 100% statements, 95.83% branches, 100% functions and lines; `agent-run-log/components` 98.18%, 100%, 95.83% and 98.03%.

`pnpm format:check` fails on a Windows checkout with `core.autocrlf=true`, because the files are checked out with CRLF line endings and Prettier asks for LF. This is the same on `develop`, was reported by earlier change documents, and is why `--end-of-line auto` is used; CI runs on Linux. The one file of this change in the list is the existing `metric-group.test.tsx`, which is also CRLF.

### Browser tests that failed

Ten tests of other screens failed in `pnpm test:e2e`:

- `dashboard.spec.ts:73` at 1280 px and at 390 px, and `dashboard.spec.ts:126`
- `erp-sync-runs.spec.ts:88` and `:220`
- `erp-sync-status.spec.ts:65`
- `my-orders.spec.ts:341` and `:368`
- `review-fixes.spec.ts:116`
- `document-triage.spec.ts:599`

This change is not the cause. The six files were run again against an export of the commit where the branch started (`8ea59b8`, built and served in a scratch folder): they failed on the same ten tests, plus `erp-sync-status.spec.ts:111`, which passed on this branch (52 passed and 11 failed of 63). The failures are axe color-contrast checks that run while the page is still fading in, and `review-fixes.spec.ts:116`, an intermittent test already documented in the change document of `s2-09-web-my-orders`. None of these files covers the agent run history, the menu entry or a shared component this change touched in a way that alters its markup. They are not fixed here.

The history Playwright files (`agent-run-log.spec.ts`, `agent-run-log-scrollbar.spec.ts`) and `auth.spec.ts`, which lists the `ADMIN` menu, passed: 49 of 49 when run alone after the Refactor.

## Related artifacts

- [Proposal](../../openspec/changes/s3-05-web-agent-run-history/proposal.md)
- [Specification](../../openspec/changes/s3-05-web-agent-run-history/specs/agent-run-log/spec.md)
- [Design](../../openspec/changes/s3-05-web-agent-run-history/design.md)
- [Tasks](../../openspec/changes/s3-05-web-agent-run-history/tasks.md)
- [Auth requirement "Role menu and page access"](../../openspec/changes/s1-04-web-authentication/specs/auth/spec.md), where the `ADMIN` list gained the new entry
- ADR: Not applicable (see the ADR evaluation under Impact). The back end decision is ADR-0016 (back end repository).

## Usage

Sign in as an administrator and open "Execuções do agente" (`/execucoes-do-agente`). The back end must serve `GET /api/v1/triage/runs`.

## Implementation notes

- The history shows the back end default of the last 50 runs. There is no limit selector, pagination, filter, sorting, export, chart or refresh button.
- "Execuções concluídas" is counted on the web from the runs shown, so it describes those runs and not the whole history.
- The two-item indicator block follows the prototype and does not match the sync screen's four-item block exactly (radius, label size, value weight, note size, no icon). Aligning them is a separate decision.
- Task 5.2 of the task list (screenshots against the prototype prints) is recorded in the report of the Green B phase; the remaining differences were intended (design D12, D14, D16, D17).
