## Context

See proposal.md for the motivation and specs/agent-run-log/spec.md for the
behavior. The screen follows the administrator screen "Sincronização com o ERP"
(`add-erp-sync-runs-admin`, `redesign-erp-sync-status`):

- `src/app/role-access.ts` lists each role's menu entries and allowed pages;
  `RolePage` shows "Você não tem acesso a esta página" for any other role and
  never mounts the feature, so the feature makes no request for them
  (ADR-0001). `SyncRunsRoute` gives the screen the session `ApiClient` and an
  `onUnauthorized` that refetches the identity.
- `SyncRunsScreen` puts a `MetricGroup` above a `SyncRunsTable`: a framed
  section with a `SectionHeader`, a responsive table built with ARIA table roles
  (one grid row on wide screens, stacked labelled values on narrow ones), the
  states, and the focus moved to each state.
- `RequestFailure` (shared) shows a failure with a reason chosen by kind of
  failure, no retry for `400`, and the no-access text for `403`.
- A feature may not import another feature, so the `erp-sync` date formatter and
  timestamp schema cannot be reused directly; `orders` and
  `user-administration` keep their own copy too.

## Goals / Non-Goals

**Goals:**

- Same look, states, and access pattern as the sync screen, with no change to
  existing screens.
- Costs converted without floating point.
- Untrusted text from the model shown safely.

**Non-Goals:**

- Promoting the date and timestamp helpers to `src/shared` (a separate refactor
  that would touch three features).
- Anything the back end does not return, such as totals per period.

## Decisions

### D1. Feature and capability name: `agent-run-log`

New folder `src/features/agent-run-log` with `types/agent-run.ts`,
`api/get-agent-runs.ts`, `queries/agent-runs-query.ts`, `lib/` (money, duration,
date, labels, count), and `components/` (screen and table). The capability uses
the same name as the back end capability that records the runs.

Rejected: putting it in `document-triage`. That feature is the seller and
manager upload flow, which `ADMIN` cannot open, and its query keys and states
would mix two audiences. Its classification words are copied ("Pedido",
"Contrato", "Outro documento") rather than imported, so both screens name a
document the same way.

### D2. Route `/execucoes-do-agente`, label "Execuções do agente"

Paths are one Portuguese segment (`/usuarios`, `/carga`, `/sincronizacao`). The
label says what the list holds, in the words of the sync screen ("Histórico de
execuções"), and is short enough for the collapsed menu tooltip. The entry is
last in the `ADMIN` menu, so the destination stays "Usuários". A new path is
added to the menu icon map (a gauge or pulse line in the same stroke style).

Rejected: `/triagem/execucoes` (sits under a page `ADMIN` cannot open and could
be matched by a prefix rule of the menu highlight); "Agente de IA" (does not say
it is a history); "Custos do agente" (the screen is an audit first, cost second).

### D3. Request and cache

`agentRunsQueryOptions(client)`: key `["agent-run-log", "runs"]` (no input
changes the response: no `limit` is sent and the session is a cookie),
`retry: false` and a manual "Tentar novamente", as on the sync screen, and
`gcTime: 0`, so administrator data does not outlive the screen. No
`refetchInterval`: a run is recorded only after it ends, so nothing on the screen
is "in progress" to follow. The shared client already turns off refetch on
window focus. Opening the screen again requests fresh data.

Rejected: a refresh button (the sync screen has none; reopening the page does
the same); polling (no state changes while the screen is open that the
administrator is waiting for); sending `limit` or a selector (not asked; the
default 50 matches the sync screen).

### D4. Contract schema

`z.object` (unknown extra fields are ignored, as in `erp-sync`, so an additive
back end field does not break the screen) with:

- `result` and `documentType` as strict enums, `documentType` nullable;
- `startedAt` parsed with `parseAbsolute` through a feature-local copy of the
  absolute timestamp schema;
- costs, tokens, and the average as `z.number().int().min(0)` that must also be
  safe integers, costs and average nullable; `durationMs` as `z.number().int()`
  (the back end sets no lower bound; the screen shows a negative value as
  "0 ms", as the sync screen clamps its duration);
- tool names as strings; a refused name longer than 64 code points
  (`Array.from(name).length`) is refused. The back end cuts at 64, so a longer
  name means the contract broke, and the guard keeps a regression from showing
  long model text.

A refused response is an `ApiContractError`, so it becomes the failure state
before any rendering.

### D5. Money rule, with integers only

The value is a safe integer of millionths of a cent. Formatting works on
`BigInt`: the integer part is `m / 10^8`, the fraction its remainder as eight
digits, and the rounding is done on those digits. It never divides by `10^8` in
floating point. The rule (spec "Money in US dollars"):

| Millionths of a cent | Shown            | Why                                     |
| -------------------- | ---------------- | --------------------------------------- |
| `null`               | `—`              | not calculated, never zero              |
| `0`                  | `US$ 0,00`       | a configured free price                 |
| `1`                  | `US$ 0,00000001` | smallest stored value, still not hidden |
| `12345`              | `US$ 0,0001235`  | four significant digits                 |
| `1000000`            | `US$ 0,01`       | zeros after two decimals dropped        |
| `1785000`            | `US$ 0,01785`    | the back end example                    |
| `1785001`            | `US$ 0,01785`    | the eighth digit is noise               |
| `99999999`           | `US$ 1,00`       | rounding reaches one dollar             |
| `123456789`          | `US$ 1,23`       | from one dollar on, cents               |
| `150000000000`       | `US$ 1.500,00`   | thousands separator                     |

Four significant digits show a typical run (one to three cents) to a thousandth
of a cent, enough to compare runs and the average, while all eight stored
decimals would show estimate noise. From one dollar on the cent is the natural
unit. The decimal comma follows the Portuguese screens; `US$` keeps the dollar
apart from the reais shown elsewhere in the portal.

Rejected: `Intl.NumberFormat` with `maximumSignificantDigits` on a float (the
division is inexact); always two decimals (most runs would read `US$ 0,02` or
`US$ 0,00`); always eight decimals (noise).

### D6. Column order and texts

Order: when, how it ended, what it read, what it cost, then what explains the
cost (duration, tokens), then the tools, whose text is the longest and least
predictable, last so that it does not push the numeric columns around. Tokens
share one column ("3.700 entrada · 450 saída") to keep eight columns inside the
page width. The result labels describe what happened without promising a retry
or naming internals. "Limite de rodadas" is used for the 6-turn limit because
each model call is a round of the conversation.

### D7. Untrusted tool names

Names are React text nodes only, never `dangerouslySetInnerHTML`, never an
`href`. Refused names go in a list, one per line, each wrapped in straight
double quotes: the quotes mark them as model text and make an empty name visible
as `""`. Each name sits in a `<bdi>`, so a direction control character inside a
name cannot reorder the rest of the cell. Cells use the sync table's
`overflow-wrap: anywhere`, so a 64-character name without spaces wraps.

### D8. Indicator and count

The indicator reuses `MetricGroup`. It has layouts for three and four items
only, so a one-item layout (full width) is added; the existing layouts do not
change. The count line under the section heading uses 50 as the threshold
because the request uses the back end default: with 50 runs there may be older
ones, so the text says "mais recentes"; below that, the list is the whole
history. The indicator detail says the average covers every run with a cost, so
it is not read as the average of the rows shown.

### D9. States

The table follows `SyncRunsTable` (focus on the state, status for loading) and
uses `RequestFailure` for failures, which also gives the `403` no-access text
and no retry on `400`. `401` and `403` call `onUnauthorized`, as the orders list
does for `403`, so a role that changed during the session updates the menu. The
indicator is rendered only from a valid response, never during loading or
failure.

### D10. No ADR

The screen follows ADR-0001 (session and route protection in `src/app`) and
ADR-0003 (feature placement). The money rule and the labels are local and easy
to change. No decision here is cross-cutting or hard to reverse.

## Risks / Trade-offs

- [A refused name can carry up to 64 characters of the document, such as a
  CNPJ, chosen by a manipulated model] → It is shown only to `ADMIN`, as text,
  quoted, isolated, and nowhere else. This is accepted in back end ADR-0016.
- [The 64-character guard turns one bad row into a failure of the whole screen]
  → It only fires if the back end breaks its own contract; showing the text
  would be worse.
- [Rounding to four significant digits shows two different costs as equal
  (1785000 and 1785001)] → Accepted; the cost is an estimate.
- [Date and timestamp helpers are copied a fourth time] → Kept to the existing
  pattern; promoting them to `src/shared` is a separate refactor.
- [The `auth` menu list in `s1-04-web-authentication` names three `ADMIN`
  entries] → A consolidation task updates it before either change is archived.
- [The back end may not be deployed when the web is] → The screen shows the
  failure state; tests and Playwright use MSW and stubs.

## Migration Plan

Additive. Deploy after the back end S3-05 pull request. Rollback is reverting
the change; the back end route keeps working without the screen.
