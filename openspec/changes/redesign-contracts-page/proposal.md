## Why

"Contratos e avisos" listed every contract in one long table with a fixed legend. In the web redesign approved by João on 2026-12-05 and 2026-12-06 the page got the identity of the dashboard: four indicators counted from the statuses the API computes, a framed table with its count, a search and a status filter, and a legend that opens on demand. This change specifies that page.

## What Changes

- **Header (BREAKING for copy):** title "Contratos e avisos" and subtitle "Acompanhe a vigência dos contratos e os prazos de notificação."; the explanation of the order and of the notice deadline moves into the legend.
- **Indicators:** "Contratos vencidos", "Avisos vencidos", "Próximos avisos" and "Em dia", counted from the status code of every contract received; not interactive.
- **Table section:** "Contratos de fornecimento" with "N contratos" or "N de M contratos" while filtering, a status dot beside the status text.
- **Search and filter (new, web only):** by customer name, customer code or contract number, and by status; both only hide rows and keep the API order.
- **Legend on demand:** "Entenda as situações dos contratos" opens the four meanings and the deadline formula.

### In scope

The `/contratos` page of `MANAGER`, its states, search, filter, indicators and legend.

### Out of scope

- Any status computed in the browser: the four statuses still come from the API.
- Sorting the table, pagination, exporting.
- Backend and API contract changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `contracts`: modifies "Page explanation" and "Status legend"; adds the status indicators, the table section with its count, and the search and status filter. "API order is preserved" still holds and now also covers filtered rows.

## Impact

- **Business:** a manager sees at once how many notices are due and finds a contract by customer or number.
- **Security:** no change; manager-only access, the `401` session check and the server text kept out of the page are unchanged. The search text is not sent anywhere.
- **API contract:** unchanged. Consumes the contracts endpoint as before; search and filter are done over the rows received.
- **Code:** `src/features/contracts/components/contracts-page.tsx`, `src/shared/components` (`MetricGroup`, `SectionHeader`, `SearchField`, `LineIcon`, toolbar controls), the contracts tests, `src/app/role-access.test.tsx` and `e2e/contracts.spec.ts`.
