## Why

The document triage agent calls a paid external model, and F23 / US-023 asks
that every run be recorded so that an administrator can audit what the agent did
and follow what one document costs. The back end now records each run and serves
the history to administrators (`GET /api/v1/triage/runs`, back end change
`s3-05-agent-run-log`); the web has no screen for it yet.

## What Changes

- Add the administrator screen "Execuções do agente" at `/execucoes-do-agente`,
  listed last in the `ADMIN` menu. No other role sees the entry or can open the
  screen, and the screen makes no request for them.
- Show the average cost per document at the top, in US dollars and labelled as
  an estimate; when no cost was calculated, say so instead of showing zero.
- List the runs newest first in a table: date and time, result, document type,
  estimated cost, duration, tokens, tools called, and tools refused, with
  Portuguese labels.
- Convert the cost from millionths of a cent to US dollars exactly, with a
  documented rule for values below one cent.
- Render tool names, especially the refused ones, as plain text only, and make
  an empty refused name visible.
- Handle loading, failure with retry, empty history, `401`, `403`, and a
  response outside the contract.

### In scope

- The route, the menu entry, the screen, its states, and its tests (unit tests
  with MSW, Playwright with axe).

### Out of scope

- Any back end change, and any other screen. Existing screens are not restyled.
- A `limit` selector, pagination, filters, sorting, export, or charts: the back
  end default of 50 runs is used.
- Automatic refresh or a refresh button (see design.md).
- Converting the cost to another currency.

## Capabilities

### New Capabilities

- `agent-run-log`: the administrator history of the document triage agent runs,
  with the average estimated cost per document. The name matches the back end
  capability that records the runs.

### Modified Capabilities

None. The `ADMIN` menu list is also written in the `auth` requirement "Role menu
and page access" of the change `s1-04-web-authentication`, which is not archived
yet, so there is no main `auth` spec to modify. This change states the new entry
in its own capability, as `s2-09-web-my-orders` did for orders, and its tasks
reconcile the `auth` list before archiving.

## Impact

- **Business:** administrators can see how each triage run ended, which tools the
  model asked for, including refused ones, and what a document costs on average.
- **Security and privacy:** the screen shows only what the back end returns, which
  holds no document content. Refused tool names are untrusted text chosen by the
  model (up to 64 characters): they are never interpreted as markup or links. The
  runs are not kept after the screen closes. Access is enforced by the back end
  (`ADMIN` only); the web hides the entry and the screen from other roles and
  sends no request for them.
- **API contract:** consumes `GET /api/v1/triage/runs` with the session cookie and
  without `limit`: `{ averageCostPerDocumentMicrocents: integer | null, runs:
Array<{ id, startedAt (date-time with offset), documentType: "order" |
"contract" | "other" | null, result: one of 7 values, toolsCalled: string[],
toolsRefused: string[], durationMs: integer, inputTokens: integer,
outputTokens: integer, estimatedCostMicrocents: integer | null }> }`, newest
  first; `401` and `403` as Problem Details. Every response is validated at
  runtime; one outside the contract is shown as a failure.
- **Code:** a new feature folder `src/features/agent-run-log`, a route and a menu
  entry composed in `src/app`, and a one-indicator layout added to the shared
  indicator group without changing its current layouts.
- **Dependencies:** none added. The back end pull request of S3-05 must be
  deployed for the screen to work outside tests.
