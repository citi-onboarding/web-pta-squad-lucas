## Why

The document triage agent calls a paid external model, and F23 / US-023 asks
that every run be recorded so that an administrator can audit what the agent did
and follow what one document costs. The back end now records each run and serves
the history to administrators (`GET /api/v1/triage/runs`, back end change
`s3-05-agent-run-log`); the web has no screen for it yet. The screen was
prototyped and approved; this change describes that prototype.

## What Changes

- Add the administrator screen "Execuções do agente" at `/execucoes-do-agente`,
  listed last in the `ADMIN` menu. No other role sees the entry or can open the
  screen, and the screen makes no request for them.
- Show two indicators at the top: the average cost per document, in US dollars
  and labelled as an estimate ("—" and "Sem custo calculado" when no cost was
  calculated), and "Execuções concluídas", the completed runs out of the runs
  shown, counted on the web.
- List the runs newest first in a framed section with a navy header and a count
  note: a table of eight columns (date and time, result, document type,
  estimated cost, duration, tokens, tools called, tools refused) on a wide
  screen, and one card per run when the width does not fit the eight columns,
  with the same content and no sideways scroll.
- Show the result as a label whose color and weight follow its tone (neutral,
  warning, danger), with no status dot.
- Convert the cost from millionths of a cent to US dollars exactly, with a
  documented rule for values below one cent.
- Render tool names, especially the refused ones, as plain text only, one per
  line, and make an empty refused name visible.
- Handle loading, failure with retry, and empty history in the look of the
  prototype, plus `401`, `403`, and a response outside the contract.

### In scope

- The route, the menu entry, the screen, its states, and its tests (unit tests
  with MSW, Playwright with axe in the light and dark themes).
- Additive changes to shared components: a two-item layout and an optional icon
  in the indicator group, a two-cell loading placeholder, a status note in the
  section header, and two line icons (list and circled alert).

### Out of scope

- Any back end change.
- A light/dark toggle on the screen. The prototype draws one in its header, but
  the screen uses the portal's existing theme, switched from the menu.
- A `limit` selector, pagination, filters, sorting, export, or charts: the back
  end default of 50 runs is used.
- Automatic refresh or a refresh button (see design.md).
- Converting the cost to another currency.
- Restyling any other screen, the existing indicator layouts, the section
  header, or the failure component.
- Any change to the no-access page: other roles see it exactly as it is today.

## Capabilities

### New Capabilities

- `agent-run-log`: the administrator history of the document triage agent runs,
  with the average estimated cost per document and the completed runs. The name
  matches the back end capability that records the runs.

### Modified Capabilities

None. The `ADMIN` menu list is also written in the `auth` requirement "Role menu
and page access" of the change `s1-04-web-authentication`, which is not archived
yet, so there is no main `auth` spec to modify. This change states the new entry
in its own capability, as `s2-09-web-my-orders` did for orders, and its tasks
reconcile the `auth` list before archiving.

## Impact

- **Business:** administrators can see how each triage run ended, which tools the
  model asked for, including refused ones, how many recent runs completed, and
  what a document costs on average.
- **Security and privacy:** the screen shows only what the back end returns, which
  holds no document content. Refused tool names are untrusted text chosen by the
  model (up to 64 characters): they are never interpreted as markup or links. The
  runs are not kept after the screen closes. Access is enforced by the back end
  (`ADMIN` only); the web hides the entry and the screen from other roles and
  sends no request for them.
- **API contract:** consumes `GET /api/v1/triage/runs` with the session cookie
  and without `limit`, newest first, with `401` and `403` as Problem Details.
  Every response is validated at runtime; one outside the contract is shown as
  a failure. The body:

  ```text
  {
    averageCostPerDocumentMicrocents: integer | null,
    runs: Array<{
      id, startedAt (date-time with offset),
      documentType: "order" | "contract" | "other" | null,
      result: one of 7 values,
      toolsCalled: string[], toolsRefused: string[],
      durationMs: integer, inputTokens: integer, outputTokens: integer,
      estimatedCostMicrocents: integer | null
    }>
  }
  ```

- **Code:** a new feature folder `src/features/agent-run-log`; a route, a menu
  entry, and a menu icon composed in `src/app`; additive changes to
  `MetricGroup`, `MetricGroupSkeleton`, `SectionHeader`, and `LineIcon` that
  leave their current uses unchanged.
- **Dependencies:** none added. The back end pull request of S3-05 must be
  deployed for the screen to work outside tests.
