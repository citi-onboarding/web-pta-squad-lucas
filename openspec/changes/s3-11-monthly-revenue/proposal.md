## Why

Managers and finance users need the monthly evolution view from the DistriLux prototype to see revenue trends and investigate an individual month (F15). The dashboard currently shows a disabled placeholder for this view.

## What Changes

- Enable the `Evolução mensal` tab on the commercial dashboard. Show year summary cards, the best month, and a chronological bar chart using the prototype's year colors and amber highlight.
- Open the selected month's seller and product category breakdowns. Explain the order-item basis for category amounts and display coverage information returned by the backend.
- Keep individual-month year-over-year comparisons outside this delivery. Preserve the prototype's aggregate year-to-date comparison using comparable completed months when data is available.

## Capabilities

### New Capabilities

- `dashboard`: Monthly revenue evolution and selected-month detail in the commercial dashboard.

### Modified Capabilities

None.

## Impact

- The existing `/painel` access rules continue to allow managers and finance users. The companion backend must expose the monthly series and detail for this tab.
- Use the dashboard's existing styling, query, and accessibility conventions. Keep the weekly and overdue tabs available through their existing flows.
