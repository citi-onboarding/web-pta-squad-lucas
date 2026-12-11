## Context

The dashboard already has an inactive monthly tab, a shared tab bar and authenticated API clients. The provided DistriLux prototype supplies the summary and chart layout. The task adds a month drilldown to that layout.

## Goals and Boundaries

Keep the prototype colors, bar chart, summary cards, and best-month highlight while reusing the current dashboard shell and theme. Add seller and category sections with their data-source notes. Defer individual-month comparisons.

## Decisions

- Use the existing tab bar. Mount the monthly view only when selected. Keep the unselected chart's month detail unloaded until a bar is activated.
- Validate the monthly API envelopes using the dashboard's existing Zod request pattern. Use separate TanStack Query keys for the series and each month. Scope retry to the failed request and use the existing identity recheck for a `401`.
- Use native buttons for the bars, rendered on a zero-based scale with CSS and the portal theme. This keeps the chart keyboard-operable without adding a charting dependency. Group the bars by year and keep horizontal scrolling inside the chart for narrow widths.
- Derive the aggregate cards from the returned series. Sum available calendar years in cents and format chart labels in millions as in the prototype. Use full BRL precision in the detail and accessible bar labels. Compare equivalent completed year-to-date periods and disclose that window beside the percentage. Break best-month ties by choosing the earliest month, and omit the highlight for a zero-only series.
- Render category amounts from the detail response with a visible source and the reported coverage. Keep the title-based total separate from order-item amounts.

## Risks and Trade-offs

- A missing endpoint or failed request leaves the existing tabs usable and gives a retry state in the monthly tab. Deploy the companion backend before enabling the web change.
- The two monetary views can differ because the order-item period, coverage, and stored amounts can differ from issued titles. Explain their source within the category section.
