## Context

See proposal.md for the motivation and specs/agent-run-log/spec.md for the
behavior. After the first version of this change, the screen was prototyped and
the prototype was approved; this design describes that prototype in the terms
of the repository. The screen follows the administrator screen "Sincronização
com o ERP" (`add-erp-sync-runs-admin`, `redesign-erp-sync-status`):

- `src/app/role-access.ts` lists each role's menu entries and allowed pages;
  `RolePage` (`src/app/routes/role-page.tsx`) renders a level-1 heading "Você
  não tem acesso a esta página" for any other role and never mounts the
  feature, so the feature makes no request for them (ADR-0001). `SyncRunsRoute`
  gives the screen the session `ApiClient` and an `onUnauthorized` that
  refetches the identity.
- `SyncRunsScreen` puts a `MetricGroup` above a `SyncRunsTable`: a framed
  section with a `SectionHeader`, one DOM built with ARIA table roles (a grid
  row from the `md` viewport breakpoint, stacked labelled values below it), the
  states, and the focus moved to each state.
- `MetricGroup` has layouts for three and four items, always draws an icon next
  to each label, clamps the note to two lines, and uses `rounded-lg` (8 px).
  `MetricGroupSkeleton` always draws three cells.
- `SectionHeader` is the navy band (`bg-surface-institutional`) of every
  administrator section: an amber `LineIcon` of 17 px, a 16 px semibold white
  title, and an optional `aside` text in white at 75 %, with no live role.
- `RequestFailure` (shared) shows a failure with a reason chosen by kind of
  failure (`getFailureReason`), no retry for `400`, and, for `403`, only the
  text "Você não tem acesso a esta página"; each screen gives it its look through
  `className`, `buttonClassName`, and `noAccessClassName`.
- The signed-in frame (`app-shell.css`): the menu is 232 px wide (64 px when
  collapsed); from 861 px the work area has an 8 px margin on the right and
  scrolls by itself (`overflow: auto`), and every page's `main` gets a 32 px
  gutter on both sides and below. The dark theme sets `data-theme="dark"` on
  `html` and swaps the `--color-*` tokens inside `.shell`; the toggle already
  lives in the menu.
- A feature may not import another feature, so the `erp-sync` date formatter and
  timestamp schema cannot be reused directly; `orders` and
  `user-administration` keep their own copy too.

## Goals / Non-Goals

**Goals:**

- The approved prototype, built from the portal's existing components, tokens,
  and states, with no change to how existing screens look.
- Costs converted without floating point.
- Untrusted text from the model shown safely.

**Non-Goals:**

- Promoting the date and timestamp helpers to `src/shared` (a separate refactor
  that would touch three features).
- Anything the back end does not return, such as totals per period.
- A theme toggle on the screen, pagination, filters, or a refresh button.
- Any change to the no-access page of `RolePage`, on this route or any other.

## Decisions

### D1. Feature and capability name: `agent-run-log`

New folder `src/features/agent-run-log` with `types/agent-run.ts`,
`api/get-agent-runs.ts`, `queries/agent-runs-query.ts`, `lib/` (money, duration,
date, labels and tones, count, completed count), and `components/` (screen,
indicators, history, states). The capability uses the same name as the back end
capability that records the runs.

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
added to the menu icon map (`nav-icon.tsx`), in the same 1.6 stroke as the
others: a small robot head, as in the approved print. In `role-page.tsx` the only edit is the new entry of `featurePages`; its
no-access branch is not touched.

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

### D6. Columns and texts

Order: when, how it ended, what it read, what it cost, then what explains the
cost (duration, tokens), then the tools, whose text is the longest and least
predictable, last so that it does not push the numeric columns around.

- "Data e hora" and "Tokens" hold two lines each (date over time, input over
  output), with the second line muted, so the eight columns fit the width of
  the page without a sideways scroll.
- The tools are two real columns, "Ferramentas chamadas" and "Ferramentas
  recusadas", one name per line, instead of a second line under another value:
  each list then has its own header, its own "Nenhuma", and a cell that grows
  only downwards.
- "—" stands for "not known" (document type, cost); "Nenhuma" stands for "an
  empty list" (tools). Both are centered like any value.
- The result labels describe what happened without promising a retry or naming
  internals. "Limite de rodadas" is used for the 6-turn limit because each model
  call is a round of the conversation.

Rejected: tokens on one line in the table ("3.700 entrada · 450 saída" needs
about 190 px and would push the table past the page width); tools joined by
", " (a long list becomes one paragraph and a repeated name is easy to miss).

### D7. Untrusted tool names

Names are React text nodes only, never `dangerouslySetInnerHTML`, never an
`href`, each in a `<bdi>`, so a direction control character inside a name cannot
reorder the rest of the cell. Both lists are in the monospace stack
(`font-mono`), one name per line.

- Called names come from the back end's own tool set (today at most 16
  characters, such as `list_receivables`) and use `overflow-wrap: break-word`:
  a name is never broken while it fits; only a name wider than its cell, which
  the back end does not send today, wraps instead of being cut.
- Refused names are model text: each one is wrapped in straight double quotes,
  which mark it as quoted text and make an empty name visible as `""`, is shown
  in the danger color, and uses `overflow-wrap: anywhere`, so a 64-character
  name without spaces wraps inside its own cell.

### D8. Indicators: two items and the completed count

The indicators reuse `MetricGroup` with a new two-item layout, added next to the
three- and four-item ones; those layouts, their tests, and every screen that
uses them stay unchanged.

- The icon becomes optional in `Metric`: an item without `icon` draws no icon.
  Every existing caller passes one, so nothing else changes.
- The two-item layout: flex row with wrap; cell 1 grows 1.6 from a basis of
  340 px and cell 2 grows 1 from 240 px, so at full width they split about
  60/40 and they stack when the block is narrower than about 582 px. The rule
  between them is vertical side by side and horizontal when stacked. The note
  is not clamped in this layout, so no text is cut at 320 px.
- "Execuções concluídas" is counted on the front end from the runs received,
  `runs.filter(r => r.result === "success").length` of `runs.length`. The back
  end sends no such total, and the note "Das execuções exibidas abaixo." says
  that it covers only the rows shown, while the cost note says the average
  covers every run with a cost.
- `MetricGroupSkeleton` gets an optional item count, defaulting to three, so the
  loading state draws two placeholder cells, and optional labels, drawn above the
  bars when given.
- The count note of the panel heading uses 50 as its threshold because the
  request uses the back end default: with 50 runs there may be older ones, so
  the text says "mais recentes".

Rejected: a one-item layout with the completed count elsewhere (the prototype
shows both together); a second `dl` built in the feature (a parallel copy of a
shared component); counting the completed runs on the back end (not in its
contract, and the note already limits the claim to the rows shown).

### D9. States

- **Loading:** the indicator block as `MetricGroupSkeleton` with two cells,
  each keeping its label above the placeholder bars (approved print 4; the
  skeleton gets optional labels, so its other callers do not change), then the
  history panel with its header, whose right side is "Carregando execuções…" as
  a status, and five placeholder rows in `bg-surface-track`.
- **Failure:** no indicator block. The panel header has no count. The body
  centers a decorative circled-alert icon tile and `RequestFailure` with
  `title` "Não foi possível carregar as execuções.". Its reason comes from
  `getFailureReason`, unchanged. Its `className` centers the text, and its
  `buttonClassName` makes the button amber with navy text, at least 44 px high
  (`min-h-11`), with the workspace's focus ring. `RequestFailure` itself is not
  changed.
- **Empty:** the indicators with "—" / "Sem custo calculado" and "0 de 0". The
  header count is "0 execuções registradas.". The body centers a list icon tile,
  "Nenhuma execução registrada." in the text color, and "As execuções aparecem
  aqui assim que o agente ler um documento." muted; the body receives the focus.
- **`401` and `403`:** both call `onUnauthorized`, as the orders list does for
  `403`, so a role that changed during the session updates the menu. On `403`
  the screen renders no indicator block and no history panel, only its heading
  and the existing no-access text of `RequestFailure`, in its default look.

The indicators are rendered only from a valid response, never during a failure.

### D10. No ADR

The screen follows ADR-0001 (session and route protection in `src/app`) and
ADR-0003 (feature placement). The money rule and the labels are local and easy
to change. The shared changes are additive (`MetricGroup` two-item layout and
optional icon, `MetricGroupSkeleton` count and labels, `SectionHeader` status, and the
`list` and `circleAlert` names and the `danger` tone of `LineIcon`, used only by
the failure tile). None changes a contract, data, or
access, and each is reverted in one file. No decision here is cross-cutting or
hard to reverse.

### D11. Responsive rule: one DOM, threshold at the sum of the column minimums

The history is one DOM with ARIA table roles, the technique of `SyncRunsTable`.
It switches between the table and the cards with a container query on the
history body (`@container`), not with a viewport breakpoint. The table needs the
sum of the column minimums of D12, which is 940 px. So the body is a table when
its own width is at least 940 px (`@min-[940px]:`), which is a panel of 942 px
with its borders, and a list of cards below that. The header row is visually
hidden in cards and stays exposed (`sr-only`), as in the sync table.

The table must fit a 1280 px window with the menu expanded even when the work
area has a classic 17 px scrollbar, as on Windows. On the frame of the
repository:

```text
1280 window - 232 menu - 8 right margin - 64 gutters - 17 scrollbar - 2 borders
  = 957 px of history body >= 940 px of column minimums (17 px to spare)
without a scrollbar: 974 px
```

With the menu expanded the table starts at a window of 1246 px without a
scrollbar and 1263 px with a 17 px one; with the menu collapsed (64 px), at
1078 px and 1095 px. At 1024 px the body gets 718 px or less, so cards are
shown.

Rejected: a viewport breakpoint (the collapsible menu changes the space at the
same viewport width); a second markup for the cards (two copies to keep in
step, and duplicated text for assistive technology); a horizontal scroll inside
the panel (the approved prototype has none, and the brief forbids it); the
prototype's minimums, which add up to 972 px (a classic scrollbar would turn the
table into cards at 1280 px).

### D12. Table and card geometry

Targets read from the prototype, applied with Tailwind arbitrary values:

- Grid columns, whose minimums add up to 940 px:

  ```text
  minmax(108px,.9fr) minmax(116px,1.3fr) minmax(99px,.9fr) minmax(118px,1fr)
  minmax(93px,.8fr) minmax(116px,1fr) minmax(149px,1.2fr) minmax(141px,1.2fr)
  ```

  They are the prototype's minimums (112, 120, 102, 122, 96, 120, 154, 146)
  scaled by 940/972 and rounded, with the same `fr` growth. At 1280 px the
  columns measure 108, 147, 102, 118, 93, 116, 149, and 141 px without a
  scrollbar, and 108, 133, 99, 118, 93, 116, 149, and 141 px with a 17 px one.
  The prototype had 112, 122, 102, 122, 96, 120, 154, and 146 px: the room freed
  goes mostly to "Resultado".

- Header cells: padding 14 px 16 px; text 12 px semibold, muted, on
  `bg-surface-table-head`.
- Body cells: padding 18 px 16 px; text 13 px with tabular numbers; tool names
  12 px monospace; the second lines (time, output tokens) 13 px muted.
- Every cell centers its content on both axes (a flex column with
  `items-center`, `justify-center`, and `text-center`). Columns 2 to 8 have a 1 px left border
  (`border-border-default`) in the header and in every row; rows are separated
  by a 1 px bottom border. Rows have no hover color: they are not interactive.
- "Custo estimado" and "Duração" never wrap (`whitespace-nowrap`). At the
  column minimum, a few long values are wider than the space between the
  paddings and use part of the 16 px, without reaching a rule or being cut:
  measured with Geist, `US$ 0,0001235` by 9 px, `US$ 0,00000001` by 17 px, and
  "1 min 15 s" by 2 px, shared by both sides. "documento" is 1 px wider than its
  space and is not broken.
- Cards: padding 16 px; a first line in 16 px with the result label on the left
  and the date and time, muted, on the right; then six lines in a grid of
  `118px minmax(0,1fr)`, each with an 11 px vertical padding and a 1 px rule
  between lines. The name is 14 px semibold, the value 13 px, left aligned, so
  every value starts at the same x in every card.

Indicator block (D8): cell padding 22 px 28 px; label 13.5 px, weight 500,
muted; value 32 px, weight 650, letter spacing −0.01em; note 13 px muted, line
height 1.45; radius 14 px (`rounded-card`, the existing `--radius-card` token).
These apply to the two-item layout only. The three- and four-item layouts keep
`rounded-lg`, 14 px labels with icons, a weight-500 value, and a 12 px clamped
note. So the two blocks look alike but not identical (see Risks).

### D13. Result tone, without a dot

`getResultTone(result)` returns `neutral`, `warning`, or `danger` (spec table).
The label is a `span` with `data-tone`. `neutral` uses `text-text-primary` in the
regular weight; `warning` uses `text-warning font-semibold`; `danger` uses
`text-danger font-semibold`. The words always state the result, so the color
only adds emphasis. All the emphasis of the screen is spent on the failed runs.

Rejected: the status dot of `SyncRunsTable` (it only repeats the word, and in
this table it would add a second marker per row in a column that is already the
emphasis); an icon per result (decoration without new meaning); a colored pill
background (heavier, and a second color role for the same meaning).

### D14. Panel header: the shared `SectionHeader`

The history panel uses `SectionHeader` with `icon="list"` (a new `LineIcon`, in
amber like every icon of the band), the title "Histórico de execuções", and the
count note as `aside`. Loading needs the aside to be a live status, so
`SectionHeader` gets one additive, optional prop that gives the aside
`role="status"`. Existing callers do not pass it and do not change.

The prototype's header measures 17 px for the title, 18 px 24 px of padding, and
an 18 px icon. The shared band has 16 px, 8 px 16 px, and 17 px. The shared
band wins: it is what every other administrator section uses, and the brief
says to reuse it and not to restyle existing components.

Rejected: a feature-local header with the prototype's measures (a second navy
band that drifts from the others); changing `SectionHeader`'s measures (it would
restyle about twenty sections on other screens).

### D15. Visual rules (binding for the implementation)

- Keep the portal's font stack, tokens, colors, radii, and component structure.
  Add no blur or glass, no platform-specific convention, no new palette, no new
  typeface, and no signature element; do not restyle components the portal
  already has.
- Contrast: text at least 4.5:1 (3:1 for large or bold large text). Never
  convey status by color alone. Icon-only controls need an accessible name.
  Keyboard focus must be visible.
- Typography: hierarchy by size and weight; no thin weights on small text.
- Color: one color, one meaning. Amber and navy keep the roles they already
  have (amber for the icons of the navy band and the primary action; navy for
  the band and the headings).
- Layout: aligned and grouped, no extra decoration. Emphasis is spent in one
  place, the failed results; remove any element that adds nothing.
- States: loading appears immediately; errors say what happened and how to
  recover, without apologizing; empty states point to the next step.
- Copy: Portuguese, sentence case, labels say what happens, no jargon.

### D16. Prototype values mapped to the repository's tokens

Every prototype color has a token that plays the same role, so no token is
added. The repository's value is used, not the prototype's hex.

| Role                 | Prototype light | Token (light value)                     | Prototype dark | Token (dark value) |
| -------------------- | --------------- | --------------------------------------- | -------------- | ------------------ |
| Page                 | `#f3f5f9`       | `surface-page` (`#f3f5f8`), "tinted"    | `#0a0f1f`      | `#111a2d`          |
| Panel                | `#ffffff`       | `surface-card` (`#fff`)                 | `#111a31`      | `#19253b`          |
| Border and rules     | `#dde2ec`       | `border-default` (`#e0e4ea`)            | `#25304d`      | `#30405b`          |
| Text                 | `#0b1633`       | `text-primary` (`#182230`)              | `#e9edf7`      | `#edf2fb`          |
| Headings and values  | `#0b1633`       | `brand-navy` (`#0b1633`)                | `#e9edf7`      | `#edf2fb`          |
| Muted text           | `#586277`       | `text-secondary` (`#475569`)            | `#9eabc7`      | `#aab9d1`          |
| Table header surface | `#eef1f7`       | `surface-table-head` (`#f0f3f8`)        | `#1a2542`      | `#162136`          |
| Navy band            | `#0b1633`       | `surface-institutional` (`#15213c`)     | `#16254d`      | `#202e46`          |
| Amber                | `#f4a524`       | `brand-amber` (`#f4a524`)               | `#f4a524`      | `#f4a524`          |
| Warning text         | `#9a5b00`       | `warning` (`#a16207`)                   | `#f4b740`      | `#f5b446`          |
| Danger text          | `#b42318`       | `danger` (`#b42318`)                    | `#ff9b90`      | `#ff9a9d`          |
| Placeholders         | not given       | `surface-track` (`#e9ecf2`)             | not given      | `#162136`          |
| Button text on amber | `#0b1633`       | navy pinned as in `new-order-action`    | `#0b1633`      | `#0b1633`          |
| Card radius          | 14 px           | `--radius-card` (14 px, `rounded-card`) | 14 px          | 14 px              |

The muted text maps to `text-secondary`, not `text-muted`: `text-muted`
(`#64748b`) gives only 4.28:1 on the light table header. The dark page uses the
work area's surface (`--shell-work`/`surface-page`), as the other tinted pages
do. In the dark theme `brand-navy` turns light, so the amber button pins its text
to `#0b1633` with `[--color-brand-navy:#0b1633]`, as `new-order-action.tsx`
already does.

Contrast of the mapped tokens, computed (WCAG relative luminance):

| Pair                                     | Light   | Dark    |
| ---------------------------------------- | ------- | ------- |
| `warning` on `surface-card`              | 4.92:1  | 8.40:1  |
| `danger` on `surface-card`               | 6.57:1  | 7.57:1  |
| `text-secondary` on `surface-card`       | 7.58:1  | 7.72:1  |
| `text-secondary` on `surface-table-head` | 6.81:1  | 8.10:1  |
| white on `surface-institutional`         | 15.97:1 | 13.63:1 |
| amber icon on `surface-institutional`    | 7.80:1  | 6.66:1  |
| navy text on amber button                | 8.71:1  | 8.71:1  |

How it is checked: axe in Playwright on every state at 1280, 1024, and 390 px in
both themes, plus a Playwright check that reads the computed color of each
`[data-tone="warning"]` and `[data-tone="danger"]` label and of its background
and requires a ratio of at least 4.5:1 in both themes.

### D17. Decisions where the prints and the written design disagreed

Recorded on 2026-12-08, after comparing the approved prints with this design.
The user chose each one:

1. Column minimums: the 940 px of D12, not the prototype's 972 px, so the table
   still fits a 1280 px window with a classic scrollbar (D11).
2. Subtitle: the spec's "Veja o que o agente de triagem fez em cada documento e
   quanto custou.", not the print's text.
3. Money: the spec's rule (D5), which drops the zeros after the second decimal
   ("US$ 0,0221"), not the print's "US$ 0,02210".
4. Panel header: the shared `SectionHeader`, unchanged (D14), not the print's
   17 px title and larger padding.
5. Page gutter: the frame's 32 px, unchanged, not the prototype's 28 px.
6. Failure reason: `getFailureReason`, unchanged (D9), not the print's
   "Houve uma falha ao buscar o histórico…".
7. Page title: the size and weight of the sync screen's title, not the print's
   28 px and weight 650; on a narrow screen it follows the portal's behavior.
8. Menu icon: a small robot head (D2), not the list drawn in part 3A.

Also kept: the labels in the loading indicator cells (print 4, D9), no theme
toggle on the screen, the existing no-access page untouched, and the real menu
labels ("Carga do histórico", "Sincronização com o ERP").

## Risks / Trade-offs

- [A refused name can carry up to 64 characters of the document, such as a
  CNPJ, chosen by a manipulated model] → It is shown only to `ADMIN`, as text,
  quoted, isolated, and nowhere else. This is accepted in back end ADR-0016.
- [The 64-character guard turns one bad row into a failure of the whole screen]
  → It only fires if the back end breaks its own contract; showing the text
  would be worse.
- [Rounding to four significant digits shows two different costs as equal
  (1785000 and 1785001)] → Accepted; the cost is an estimate.
- [The column minimums are 32 px narrower than the prototype's, so values below
  a tenth of a cent use part of the cell padding (D12)] → They stay on one line
  and clear of the rules; giving "Custo estimado" more room would change the
  proportions between the columns.
- [The two-item indicator block is styled from the prototype and does not match
  the sync screen's four-item block exactly (radius, label size, value weight,
  note size, no icon)] → Kept inside the new layout so that no existing screen
  changes; aligning the others is a separate decision.
- [Date and timestamp helpers are copied a fourth time] → Kept to the existing
  pattern; promoting them to `src/shared` is a separate refactor.
- [The `auth` menu list in `s1-04-web-authentication` names three `ADMIN`
  entries] → A consolidation task updates it before either change is archived.
- [The back end may not be deployed when the web is] → The screen shows the
  failure state; tests and Playwright use MSW and stubs.

## Migration Plan

Additive. Deploy after the back
end S3-05 pull request. Rollback is reverting the change; the back end route
keeps working without the screen.
