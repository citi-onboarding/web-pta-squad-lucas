## Context

`openspec/specs/contracts` is consolidated. `src/features/contracts/components/contracts-page.tsx` renders inside the frame; the status code and the deadline come from the API and `statusText` only words them. The redesign is implemented in the working tree and was approved in the preview (search and filter approved on 2026-12-05, hover removal on 2026-12-06).

## Goals / Non-Goals

**Goals:** the page in the delta spec over the same query.

**Non-Goals:** sorting, pagination, any status computed in the browser, the frame.

## Decisions

### D1. Indicators count every contract received

The four indicators count `status.kind` over the whole answer, not over the filtered rows, so that a search never changes the picture of the portfolio. Rejected: counting the visible rows (the numbers would jump while typing); computing statuses from dates (the API owns the rule).

### D2. Search and filter only hide rows

Both filters are a `filter` over the cached answer, case-insensitive with `toLowerCase`, keeping the API order. They are page state, not address state: the page is not shared by link today. Rejected: query parameters on the endpoint (backend change); accent-insensitive matching (not requested; customer names come from the ERP as typed).

### D3. Legend on demand

The legend moved into a native `details` element, closed by default, which is keyboard operable without code. The order and the deadline formula, formerly the subtitle, are its last line.

### D4. Shared building blocks

`MetricGroup` (no hover, `redesign-commercial-dashboard` D1), `SectionHeader`, `SearchField` and the toolbar `select` style are shared with the dashboard and the users page.

### D5. No ADR

Local to the page and reversible.

## Risks / Trade-offs

- [A closed legend hides the meanings] → the status text itself is unchanged and explicit ("Avisar até 15/12/2026"); the legend is one click away.
- [Search without accent folding] → recorded; it can be added later without changing the order or the counts.

## Migration Plan

No migration. Rollback is reverting the merge.
