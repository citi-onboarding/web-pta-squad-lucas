## Context

`src/features/customers` owns the search and the card; the search text lives in `?q=` (`useSearchText`) and failures are kept during a retry by `useKeptFailure`. The redesign is implemented in the working tree; the cycle 0 run shows 19 broken tests in this area, three of them first marked as possible regressions (`ciclo0-falhas.md`).

## Goals / Non-Goals

**Goals:** the behaviour in the delta spec, keeping the address, cancellation, role and failure rules of `s2-02-web-customer-search`.

**Non-Goals:** the order builder, the risk evaluation, accent folding.

## Decisions

### D1. Shorter pause, immediate clearing

`SEARCH_RULES.debounceMs` is 120 ms; an empty text is applied with no wait and requests the list; any other text, a single character included, waits for the pause and is requested (see D6). Earlier requests are still cancelled by the query's abort signal. Rejected: keeping 300 ms (João found it slow); searching on every keystroke (one request per character for a fast typist). The cycle 0 failure "searches the trimmed text once, 300 ms after typing stops" (`['mara', 'maracatu']`) is the test typing slower than the new pause, not a regression; the test types with no delay and asserts one request.

### D2. Overdue total from the credit, not a sum

The "Total vencido" row shows `credit.overdueCents` from the server, not a sum made in the browser, as the credit section does. The extra row explains the cycle 0 failures that counted 4 rows instead of 3: the tests count body rows only after the change.

### D3. Retry indicator kept

`RequestFailure` (`src/shared/components`) shows a turning indicator while a retry runs (João kept it on 2026-12-06). "Meus pedidos" uses the same component and gets the indicator too, with no change of behaviour.

### D4. Delta against an unarchived base

`openspec/specs/customers` does not exist; the base requirements are ADDED by `s2-02-web-customer-search`, still active. The MODIFIED blocks copy the full requirements with identical headers and keep every base scenario name, adding new ones. `openspec validate --strict` does not check MODIFIED headers against a base, so archiving `s2-02-web-customer-search` first is a hard dependency, re-checked in a scratch copy of `openspec/` in Consolidation.

### D5. No ADR

Local to the feature and reversible.

### D6. No minimum length (from one character)

The backend accepts `q` of 1 character for the name (contains), the customer code (starts with) and the CNPJ digits (starts with), as a follow-up of the prefix search. The minimum of 2 is removed from the page: `SEARCH_RULES.minLength`, the hint "Digite pelo menos 2 caracteres." and the rule that kept the last results on screen for one character no longer exist. A text that is empty after the trim, spaces only included, lists the customers as before, so no case is left that needs a hint. Rejected: keeping the hint for spaces only (spaces are an empty text, not a short one); applying a single character at once (the pause avoids one request per keystroke). The triage customer search keeps its own minimum of 2 and is not part of this change. The web must be deployed after the backend: an older backend answers an empty list for one character.

## Risks / Trade-offs

- [More search requests with 120 ms] → bounded by cancellation and by the pause; the backend limit of 20 results is unchanged. A single character returns the first 20 by name, so the person refines the text.
- [The row click duplicates the link] → the link stays the only focusable target, so keyboard and screen reader paths do not change.

## Migration Plan

No migration. Rollback is reverting the merge.
