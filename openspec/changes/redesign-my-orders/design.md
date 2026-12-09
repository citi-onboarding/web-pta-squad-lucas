## Context

`s2-09-web-my-orders` (not yet archived) adds the order tracking requirements to `orders`; this change modifies five of them and must be archived after it. The screens live in `src/features/orders` and are composed by `src/app/routes/my-orders-route.tsx` and `src/app/routes/my-order-route.tsx`. The redesigned pages already share `SectionHeader`, `MetricGroup`, `selectClass` (`src/shared/components`), the tinted page surface (`data-surface="tinted"`) and, inside orders, `BackLink`, `Notice`, `Spinner` and the panel, table and button classes of `components/styles.ts`. The approved preview is implemented in the working tree, without tests or commit.

## Goals / Non-Goals

**Goals:** the delta spec with the same queries, query keys, address parameters, retries, failure rules and session handling of S2-09; only presentation and the texts listed in the proposal change.

**Non-Goals:** a new shared table component; the page fade on address changes; dark tokens beyond what axe requires.

## Decisions

### D1. Reuse the redesigned building blocks

The list is a `panel` with `SectionHeader` ("Pedidos", icon `shoppingCart`), a toolbar with `selectClass`, and a table with the `head` and `cell` classes already used by "Pedidos em montagem". The detail uses `BackLink`, `MetricGroup` and two `SectionHeader` blocks. Rejected: a new generic table component in `src/shared` (two callers with different columns; the gain does not pay the abstraction).

### D2. Whole row opens the order, the link stays the keyboard target

As in "Pedidos em montagem" and Clientes em risco, the row handles the click and the first cell holds the real link. The row is not focusable and has no role change, so keyboard and screen reader users meet one link per order. Rejected: a link around the whole row (invalid inside a table) and `role="link"` on the row (duplicates the link for assistive technology).

### D3. Status mark: dot before the text

The chip with a colored border becomes a dot in the status tone before the label, the pattern of Contratos e avisos (decision of João, 2026-12-09). Neutral statuses use the muted text tone, success `success`, attention `brand-amber` and failure `danger`. In the detail heading the mark sits beside the title with no backing, as in the list. Rejected: a filled chip (no redesigned page uses it).

### D4. Filter labels for assistive technology only

The selects keep `<label>` elements, visually hidden, so their accessible names stay "Cliente" and "Status" and the tests and axe keep finding them; their first options carry the visible meaning, as the filters of Contratos e avisos. "Limpar filtros" appears only with an active filter, so an idle toolbar shows only what can be used. Trade-off: a visible label is clearer for some users; consistency with the other toolbars was preferred.

### D5. Table with its own scroll at phone width

The orders table keeps its columns at every width and scrolls inside a focusable region named "Tabela de pedidos" (`min-w-3xl`), as Contratos and Clientes em atraso (decision of João, 2026-12-09). Rejected: a stacked card per order below `sm` (a second rendering of the same row and more tests, for a screen sellers mostly use on desktop; the app covers the phone).

### D6. Footer of the items holds the saved portal total

The items carry portal prices, so their sum is the saved portal total (`reviewedTotalCents`), not the ERP total. The footer row shows that amount and is labelled "Total do pedido" when both totals are equal and "Total salvo no portal" when they differ, so the table never shows a total that its lines do not add up to. Rejected: the ERP total in the footer (would contradict the subtotals above it) and no footer (the prototype has one).

### D7. Creation date split for the indicator

`formatDateTime` stays the single formatter; the summary splits its `DD/MM/AAAA HH:mm` output into the date (value) and "às HH:mm" (detail) so that the large figure fits a third of the width. No second date formatter is introduced.

### D8. Load more keeps the disabled button

"Carregar mais" keeps `disabled` while the next page loads, as S2-09 specifies, and shows a spinner; the count line reads "Carregando mais pedidos…" during that time. Rejected: `aria-disabled` (keeps focus, but changes a specified behavior outside this change's scope).

## Risks / Trade-offs

- [Many S2-09 tests assert the old copy ("Cliente C0102", "Nº no ERP 4321", visible labels, stacked rows at 375 px)] → Red rewrites them against the delta spec and proves the failures on a clean `origin/develop` worktree before the preview is used as Green.
- [The page fade runs when a filter changes the address] → out of scope; kept as is and recorded in the change document.
- [Hidden labels] → accessible names unchanged; axe runs in both themes.
- [Archive order] → archive only after `s2-09-web-my-orders`.

## Migration Plan

Front-end only, no data or contract change. Rollback is reverting the commit.
