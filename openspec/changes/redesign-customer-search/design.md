## Context

`src/features/customers` owns the search and the card; the search text lives in `?q=` (`useSearchText`) and failures are kept during a retry by `useKeptFailure`. The redesign is implemented in the working tree; the cycle 0 run shows 19 broken tests in this area, three of them first marked as possible regressions (`ciclo0-falhas.md`).

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec, keeping the address, cancellation, role and failure rules of `s2-02-web-customer-search`.

**Non-Goals:** the order builder, the risk evaluation, accent folding.

## Decisions

### D1. Shorter pause, immediate clearing

`SEARCH_RULES.debounceMs` is 120 ms; a text below the minimum, empty included, is applied with no wait. An empty text requests the list; a single character requests nothing and keeps the last requested text on screen, below the hint. Earlier requests are still cancelled by the query's abort signal. Rejected: keeping 300 ms (João found it slow); searching on every keystroke (one request per character for a fast typist). The cycle 0 failure "searches the trimmed text once, 300 ms after typing stops" (`['mara', 'maracatu']`) is the test typing slower than the new pause, not a regression; the test types with no delay and asserts one request.

### D2. Overdue total from the credit, not a sum

The "Total vencido" row shows `credit.overdueCents` from the server, not a sum made in the browser, as the credit section does. The extra row explains the cycle 0 failures that counted 4 rows instead of 3: the tests count body rows only after the change.

### D3. Retry indicator kept

`RequestFailure` (`src/shared/components`) shows a turning indicator while a retry runs (João kept it on 2026-12-06). "Meus pedidos" uses the same component and gets the indicator too, with no change of behaviour.

### D4. Delta against an unarchived base

`openspec/specs/customers` does not exist; the base requirements are ADDED by `s2-02-web-customer-search`, still active. The MODIFIED blocks copy the full requirements with identical headers and keep every base scenario name, adding new ones. `openspec validate --strict` does not check MODIFIED headers against a base, so archiving `s2-02-web-customer-search` first is a hard dependency, re-checked in a scratch copy of `openspec/` in Consolidation.

### D5. No ADR

Local to the feature and reversible.

## Risks / Trade-offs

- [More search requests with 120 ms] → bounded by cancellation and by the 2-character minimum; the backend limit of 20 results is unchanged.
- [The row click duplicates the link] → the link stays the only focusable target, so keyboard and screen reader paths do not change.

## Migration Plan

No migration. Rollback is reverting the merge.
